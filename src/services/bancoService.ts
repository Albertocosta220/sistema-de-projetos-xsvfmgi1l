import pb from '@/lib/pocketbase/client'
import { ClientResponseError } from 'pocketbase'
import { toast } from '@/hooks/use-toast'

/**
 * Camada de persistência no PocketBase (Skip Cloud) com espelho local.
 *
 * Todo o sistema continua lendo/escrevendo por chaves string (mesmas assinaturas
 * síncronas de antes — as telas não mudam), mas agora:
 *   1. na carga, `hidratar()` lê TODAS as coleções do banco e as mescla com o
 *      espelho local (listas: união por chave natural, remoto prevalece em
 *      conflito; stores/chaves simples: remoto prevalece quando existe);
 *   2. a reconciliação roda a CADA boot e é idempotente: só grava o que falta
 *      no banco ou está com colunas/JSON diferentes (comparação antes de gravar).
 *      Não há flag "migrado": uma migração que falhou é refeita sozinha;
 *   3. 400 "Failed to create record" na criação é reconciliação normal em TODOS
 *      os casos — unicidade (chave já existe) ou validação rejeitada no POST:
 *      busca pela chave natural e PATCH no registro existente; se ele sumiu,
 *      uma nova tentativa de criação. Falha de PATCH/recriação loga o body de
 *      erro do PocketBase (status + campo) no console. Uma chave que falha não
 *      impede as demais de subir.
 *   4. nada local é apagado: dados locais sem registro remoto são enviados.
 *
 * Sem rede, o app segue funcionando pelo espelho local e reenvia na próxima
 * gravação ou abertura (aviso discreto via toast quando a sincronização falha).
 */

export type EstadoSync = 'sincronizado' | 'salvando' | 'offline' | 'erro'

/** Chaves que ficam APENAS neste navegador (preferência/sessão/flags one-shot). */
const CHAVES_LOCAIS = new Set([
  'sigef-sessao',
  'sigef_empresa_ativa_id',
  'sigef-seeds-removidos',
  'sigef_dedup_v40',
])

const PREFIXO = 'sigef'
const ehChaveSincronizavel = (chave: string) =>
  chave.startsWith(PREFIXO) && !CHAVES_LOCAIS.has(chave)

// ============ Cache em memória (inicializado do localStorage) ============

const mem = new Map<string, string>()
let memIniciada = false

function iniciarMem() {
  if (memIniciada) return
  memIniciada = true
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(PREFIXO)) {
        const v = localStorage.getItem(k)
        if (v != null) mem.set(k, v)
      }
    }
  } catch {
    // localStorage indisponível: segue só em memória
  }
}

/** Lê o valor BRUTO (string) da chave — do cache hidratado do banco. */
export function lerRaw(chave: string): string | null {
  iniciarMem()
  const v = mem.get(chave)
  return v === undefined ? null : v
}

/** Lê e faz JSON.parse com proteção — null/undefined em caso de lixo. */
export function lerJson<T>(chave: string): T | null {
  const raw = lerRaw(chave)
  if (raw == null) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    console.error(`[SIGEF] conteúdo inválido para ${chave}; ignorado`)
    return null
  }
}

/** Grava no cache + espelho local + fila de sincronização com o banco. */
export function gravarRaw(chave: string, valor: string): void {
  iniciarMem()
  mem.set(chave, valor)
  try {
    localStorage.setItem(chave, valor)
  } catch {
    // cota/privacidade: segue em memória e no banco
  }
  if (ehChaveSincronizavel(chave)) enfileirar(chave)
}

export function gravarJson(chave: string, valor: unknown): void {
  gravarRaw(chave, JSON.stringify(valor))
}

export function removerChave(chave: string): void {
  iniciarMem()
  mem.delete(chave)
  try {
    localStorage.removeItem(chave)
  } catch {
    // silencioso
  }
  if (!ehChaveSincronizavel(chave)) return
  const colecao = colecaoDaChave(chave)
  if (colecao.chaveLocal) return // listas são reescritas inteiras, não apagadas por chave
  // Exclusão propagada ao banco: o registro correspondente é apagado.
  const ehStore = colecao === EMPRESA_STORES
  const valor = ehStore ? chave.slice(CHAVE_EMPRESA_STORE.length) : chave
  const campo = ehStore ? 'empresaId' : 'chave'
  const existente = remotos.get(colecao.nome)?.get(valor)
  void (async () => {
    try {
      if (existente) {
        await pb.collection(colecao.nome).delete(existente.id)
        remotos.get(colecao.nome)?.delete(valor)
      } else {
        // id remoto desconhecido: busca o registro antes de apagar
        const encontrados = await pb
          .collection(colecao.nome)
          .getFullList({ filter: `${campo} = "${escaparFiltro(valor)}"` } as any)
        for (const r of encontrados) {
          await pb.collection(colecao.nome).delete(r.id)
        }
      }
    } catch (e) {
      console.warn('[SIGEF] exclusão de chave não sincronizada com o banco:', chave, e)
    }
  })()
}

/**
 * Medida de emergência do boot: apaga TODAS as chaves do sistema (lixo
 * corrompido que derrubaria a inicialização) — usada só quando o boot falha.
 */
export function limparChavesSigef(): void {
  iniciarMem()
  const chaves: string[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(PREFIXO)) chaves.push(k)
    }
  } catch {
    // sem storage: nada a limpar
  }
  mem.clear()
  chaves.forEach((k) => {
    try {
      localStorage.removeItem(k)
    } catch {
      // silencioso
    }
  })
}

// ============ Estado de sincronização (observável p/ UI) ============

let estado: EstadoSync = 'sincronizado'
const ouvintes = new Set<(e: EstadoSync) => void>()

export function estadoSync(): EstadoSync {
  return estado
}

export function observarSync(fn: (e: EstadoSync) => void): () => void {
  ouvintes.add(fn)
  fn(estado)
  return () => ouvintes.delete(fn)
}

function avisarFalhaSync() {
  try {
    toast({
      title: 'Sincronização com o banco pendente',
      description:
        'Seus dados continuam salvos neste navegador e serão enviados na próxima tentativa.',
    })
  } catch {
    // aviso é best-effort
  }
}

function mudarEstado(novo: EstadoSync) {
  if (estado === novo) return
  estado = novo
  if (novo === 'erro' || novo === 'offline') avisarFalhaSync()
  ouvintes.forEach((fn) => {
    try {
      fn(novo)
    } catch {
      // ouvinte quebrado não derruba a sincronização
    }
  })
}

// ============ Coleções do banco ============

interface Colecao {
  /** Nome da coleção no PocketBase. */
  nome: string
  /** Campo com o JSON completo do registro. */
  campoJson: string
  /** Chave do localStorage quando a coleção guarda uma LISTA (um registro por item). */
  chaveLocal?: string
  /** Chave natural (valor que identifica o registro no banco). */
  chaveDe: (x: any) => string
  /** Coluna que guarda a chave natural no banco (índice único) — usada no PATCH de fallback. */
  campoChave: string
  /** Campos-coluna preenchidos além do JSON (sempre gravados, nunca só dadosJson). */
  colunas: (x: any) => Record<string, unknown>
}

const CHAVE_EMPRESA_STORE = 'sigef_store_empresa_'

const USUARIOS: Colecao = {
  nome: 'usuarios',
  campoJson: 'dadosJson',
  chaveLocal: 'sigef-usuarios',
  chaveDe: (x) => String(x?.login ?? ''),
  campoChave: 'login',
  colunas: (x) => ({
    login: String(x?.login ?? ''),
    nome: String(x?.nome ?? ''),
    perfilId: String(x?.perfilId ?? ''),
    ativo: !!x?.ativo,
  }),
}

const PERFIS: Colecao = {
  nome: 'perfis',
  campoJson: 'dadosJson',
  chaveLocal: 'sigef-perfis',
  chaveDe: (x) => String(x?.nome ?? ''),
  campoChave: 'nome',
  colunas: (x) => ({
    nome: String(x?.nome ?? ''),
    descricao: String(x?.descricao ?? ''),
    sistema: !!x?.sistema,
  }),
}

const EMPRESAS: Colecao = {
  nome: 'empresas',
  campoJson: 'dadosJson',
  chaveLocal: 'sigef_empresas_lista',
  chaveDe: (x) => String(x?.localId || x?.id || ''),
  campoChave: 'localId',
  colunas: (x) => ({
    localId: String(x?.localId || x?.id || ''),
    cnpj: String(x?.cnpj ?? ''),
    nomeFantasia: String(x?.nomeFantasia ?? ''),
    razaoSocial: String(x?.razaoSocial ?? ''),
  }),
}

/** Uma store inteira por empresa (documento fiscal único). */
const EMPRESA_STORES: Colecao = {
  nome: 'empresa_stores',
  campoJson: 'dadosJson',
  chaveDe: (x) => String(x?.empresaId ?? ''),
  campoChave: 'empresaId',
  colunas: (x) => ({ empresaId: String(x?.empresaId ?? '') }),
}

/** Chaves simples (chave → valorJson). */
const KV: Colecao = {
  nome: 'kv_sigef',
  campoJson: 'valorJson',
  chaveDe: (x) => String(x?.chave ?? ''),
  campoChave: 'chave',
  colunas: (x) => ({ chave: String(x?.chave ?? '') }),
}

const LISTAS: Colecao[] = [USUARIOS, PERFIS, EMPRESAS]

function colecaoDaChave(chave: string): Colecao {
  const lista = LISTAS.find((c) => c.chaveLocal === chave)
  if (lista) return lista
  return chave.startsWith(CHAVE_EMPRESA_STORE) ? EMPRESA_STORES : KV
}

// Escapa aspas duplas para uso em filtro do PocketBase.
const escaparFiltro = (v: string) => v.replace(/"/g, '\\"')

// ============ Índice dos registros remotos (id + assinatura do conteúdo) ============

interface RegistroRemoto {
  id: string
  /** Conteúdo como está no banco (colunas + JSON) — serve para não regravar igual. */
  assinatura: string
}

/** colecao → (chave natural → registro remoto). */
const remotos = new Map<string, Map<string, RegistroRemoto>>()

function mapaDe(c: Colecao): Map<string, RegistroRemoto> {
  let m = remotos.get(c.nome)
  if (!m) {
    m = new Map()
    remotos.set(c.nome, m)
  }
  return m
}

function assinaturaRemota(c: Colecao, r: any): string {
  return JSON.stringify({ ...c.colunas(r), [c.campoJson]: String(r?.[c.campoJson] ?? '') })
}

/**
 * Chave natural de um registro remoto. Em listas, a chave vem do JSON completo
 * (cobre o legado com colunas vazias); senão, das colunas.
 */
function chaveDoRegistro(c: Colecao, r: any): string {
  if (c.chaveLocal) {
    const doJson = c.chaveDe(itemDoRegistro(c, r))
    if (doJson) return doJson
  }
  return c.chaveDe(r)
}

function indexarRemotos(c: Colecao, registros: any[]) {
  const mapa = new Map<string, RegistroRemoto>()
  for (const r of registros) {
    const k = chaveDoRegistro(c, r)
    if (k && r?.id) mapa.set(k, { id: r.id, assinatura: assinaturaRemota(c, r) })
  }
  remotos.set(c.nome, mapa)
}

/** Busca o registro existente pela chave natural (índice único da coleção). */
async function buscarPorChave(c: Colecao, chave: string): Promise<any | null> {
  try {
    return await pb
      .collection(c.nome)
      .getFirstListItem(`${c.campoChave} = "${escaparFiltro(chave)}"` as any)
  } catch (e: any) {
    if (e?.status === 404) return null
    throw e
  }
}

/** Log de diagnóstico com o body de erro do PocketBase (não só o status). */
function logarErroPB(acao: string, c: Colecao, chave: string, e: unknown) {
  const detalhe =
    e instanceof ClientResponseError
      ? JSON.stringify({
          status: e.status,
          message: e.response?.message,
          data: e.response?.data,
        })
      : String(e)
  console.error(`[SIGEF] ${acao} falhou em ${c.nome} [${chave}]:`, detalhe)
}

/**
 * Cria ou atualiza o registro SOMENTE se o conteúdo for diferente do que está no banco.
 *
 * O fallback de PATCH cobre TODOS os 400 de criação — não só os de unicidade:
 * um 400 pode ser "chave já existe" OU uma validação rejeitada no POST
 * (campo required, limite de tamanho) que o PATCH no registro já existente
 * resolve. Em qualquer 400: busca pela chave natural e PATCH; se o PATCH
 * também falhar, o erro exato vai ao console para diagnóstico.
 */
async function upsertRegistro(c: Colecao, chave: string, dados: Record<string, unknown>) {
  const assinatura = JSON.stringify(dados)
  const mapa = mapaDe(c)
  const atual = mapa.get(chave)
  if (atual && atual.assinatura === assinatura) return
  if (atual) {
    try {
      await pb.collection(c.nome).update(atual.id, dados)
      mapa.set(chave, { id: atual.id, assinatura })
      return
    } catch (e: any) {
      if (e?.status !== 404) {
        logarErroPB('PATCH', c, chave, e)
        throw e
      }
      mapa.delete(chave) // apagado fora do app: recria abaixo
    }
  }
  try {
    const criado = await pb.collection(c.nome).create(dados)
    mapa.set(chave, { id: criado.id, assinatura })
  } catch (e: any) {
    if (e?.status !== 400) throw e
    // 400 na criação: a chave pode já existir (unicidade) ou o POST pode ter
    // sido rejeitado por validação que o PATCH resolve. Reconcilia: busca pela
    // chave natural e PATCH no existente — nunca erro fatal.
    try {
      const existente = await buscarPorChave(c, chave)
      if (existente?.id) {
        await pb.collection(c.nome).update(existente.id, dados)
        mapa.set(chave, { id: existente.id, assinatura })
        return
      }
    } catch (e2: any) {
      logarErroPB('fallback PATCH após 400 no POST', c, chave, e2)
      throw e2
    }
    // Sumiu entre o 400 e a busca (ou nunca existiu e a validação rejeitou o
    // POST): uma única nova tentativa de criação.
    try {
      const recriado = await pb.collection(c.nome).create(dados)
      mapa.set(chave, { id: recriado.id, assinatura })
    } catch (e2: any) {
      logarErroPB('recriação após 400', c, chave, e2)
      throw e2
    }
  }
}

/** Apaga do banco os registros cuja chave saiu da lista local. */
async function removerAusentes(c: Colecao, chavesAtuais: Set<string>) {
  const mapa = remotos.get(c.nome)
  if (!mapa) return
  for (const [k, reg] of [...mapa.entries()]) {
    if (chavesAtuais.has(k)) continue
    try {
      await pb.collection(c.nome).delete(reg.id)
    } catch {
      // já removido em outro lugar
    }
    mapa.delete(k)
  }
}

/** Item da lista a partir do registro: JSON completo; sem JSON útil, reconstrói das colunas. */
function itemDoRegistro(c: Colecao, r: any): any {
  try {
    const obj = JSON.parse(String(r?.[c.campoJson] ?? ''))
    if (obj && typeof obj === 'object') return obj
  } catch {
    // JSON ausente/corrompido: usa as colunas abaixo
  }
  return { ...c.colunas(r) }
}

// ============ Escritas no banco ============

/** Lê a lista local (array) ou [] se ausente/inválida. */
function lerListaLocal(chave: string): unknown[] {
  const raw = mem.get(chave)
  if (raw == null) return []
  try {
    const p = JSON.parse(raw)
    return Array.isArray(p) ? p : []
  } catch {
    return []
  }
}

async function escreverChaveNoBanco(chave: string): Promise<void> {
  const raw = mem.get(chave)
  if (raw === undefined) return
  const c = colecaoDaChave(chave)

  if (c.chaveLocal) {
    // Lista: um registro por item; colunas e JSON sempre juntos.
    let lista: unknown[]
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return
      lista = parsed
    } catch {
      return // conteúdo inválido: não sobrescreve o banco com lixo
    }
    const atuais = new Set<string>()
    for (const item of lista) {
      const k = c.chaveDe(item)
      if (!k) continue
      atuais.add(k)
      await upsertRegistro(c, k, { ...c.colunas(item), [c.campoJson]: JSON.stringify(item) })
    }
    await removerAusentes(c, atuais)
    return
  }

  if (c === EMPRESA_STORES) {
    try {
      JSON.parse(raw)
    } catch {
      return // store inválida: não grava
    }
    const k = chave.slice(CHAVE_EMPRESA_STORE.length)
    if (!k) return
    await upsertRegistro(c, k, { ...c.colunas({ empresaId: k }), [c.campoJson]: raw })
    return
  }

  // Chave simples → kv_sigef
  await upsertRegistro(c, chave, { ...c.colunas({ chave }), [c.campoJson]: raw })
}

// ============ Fila de gravação (debounce) ============

const fila = new Set<string>()
let timer: ReturnType<typeof setTimeout> | null = null

function enfileirar(chave: string) {
  fila.add(chave)
  mudarEstado('salvando')
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    void descarregar()
  }, 700)
}

async function descarregar(): Promise<void> {
  timer = null
  if (!indexado) {
    // Sem leitura do banco não há como saber o que já existe: tenta de novo antes de gravar.
    try {
      await hidratar()
    } catch {
      // tratado abaixo
    }
    if (!indexado) {
      mudarEstado('offline') // fila preservada: próxima gravação ou abertura tenta de novo
      return
    }
  }
  await drenar()
}

async function drenar(): Promise<void> {
  const pendentes = [...fila]
  fila.clear()
  if (pendentes.length === 0) {
    if (estado === 'salvando') mudarEstado('sincronizado')
    return
  }
  // Falha em UMA chave não impede as demais de subir: cada chave é isolada.
  let falhou = false
  for (const chave of pendentes) {
    try {
      await escreverChaveNoBanco(chave)
    } catch (e) {
      falhou = true
      console.error('[SIGEF] falha ao sincronizar chave com o banco:', chave, e)
      fila.add(chave) // devolve à fila: a próxima gravação (ou abertura) tenta de novo
    }
  }
  if (falhou) mudarEstado('erro')
  else mudarEstado('sincronizado')
}

// ============ Hidratação: banco ⇄ espelho local (reconciliação idempotente) ============

async function buscarTodos(colecao: string): Promise<any[]> {
  return pb.collection(colecao).getFullList({ sort: '-created', batch: 500 } as any)
}

let indexado = false
/** Promessa da hidratação em curso — chamadas concorrentes esperam a mesma. */
let promessaHidratacao: Promise<void> | null = null

/** Empresa derivada de uma store (empresa_stores.dadosJson.empresa): usado para
 * reconstruir a lista de empresas quando a coleção `empresas` está vazia. */
function empresaDaStore(dadosJson: string): any | null {
  try {
    const loja = JSON.parse(String(dadosJson ?? ''))
    const emp = loja?.empresa
    if (emp && typeof emp === 'object' && typeof emp.id === 'string' && emp.id) return emp
  } catch {
    // store corrompida: não contribui com empresa
  }
  return null
}

/**
 * Lê o banco e reconcilia com o espelho local. Roda a cada abertura do app:
 * - listas (usuarios, perfis, empresas): união por chave natural; o remoto
 *   prevalece em conflito; itens só locais são enviados ao banco;
 * - empresas: as stores de empresa_stores cujo id não está na coleção `empresas`
 *   contribuem com a empresa embutida (dadosJson.empresa) — a lista do Painel é
 *   reconstruída mesmo quando a subida antiga só gravou a store;
 * - stores e chaves simples: o remoto prevalece quando existe; chaves só locais
 *   são enviadas;
 * - tudo que falta no banco ou está com colunas/JSON diferentes é gravado
 *   (quem já está igual não é regravado nem duplicado).
 * Se a leitura falhar, mantém o espelho local e tenta de novo na próxima gravação.
 */
export function hidratar(): Promise<void> {
  if (indexado) return Promise.resolve()
  if (!promessaHidratacao) {
    promessaHidratacao = executarHidratacao().finally(() => {
      promessaHidratacao = null
    })
  }
  return promessaHidratacao
}

async function executarHidratacao(): Promise<void> {
  iniciarMem()

  let registros: Record<string, any[]>
  try {
    const [empresas, usuarios, perfis, stores, kvs] = await Promise.all([
      buscarTodos('empresas'),
      buscarTodos('usuarios'),
      buscarTodos('perfis'),
      buscarTodos('empresa_stores'),
      buscarTodos('kv_sigef'),
    ])
    registros = {
      empresas,
      usuarios,
      perfis,
      empresa_stores: stores,
      kv_sigef: kvs,
    }
  } catch (e) {
    console.error('[SIGEF] banco indisponível na hidratação; usando espelho local:', e)
    mudarEstado('offline')
    return
  }

  for (const c of [...LISTAS, EMPRESA_STORES, KV]) {
    indexarRemotos(c, registros[c.nome] ?? [])
  }

  // Empresas derivadas das stores: quando a coleção `empresas` não tem o id
  // (subida que só gravou empresa_stores), a store contribui com a empresa
  // embutida. A coleção tem prioridade quando o id já existe nela.
  const idsEmpresasNoBanco = new Set(
    (registros[EMPRESAS.nome] ?? []).map((r) => chaveDoRegistro(EMPRESAS, r)).filter(Boolean),
  )
  const empresasDerivadas: any[] = []
  for (const s of registros[EMPRESA_STORES.nome] ?? []) {
    if (!s?.empresaId || idsEmpresasNoBanco.has(s.empresaId)) continue
    const emp = empresaDaStore(s.dadosJson)
    if (emp) empresasDerivadas.push(emp)
  }

  // Listas: união local + remoto (remoto prevalece na mesma chave natural).
  for (const c of LISTAS) {
    const locais = lerListaLocal(c.chaveLocal!)
    const porChave = new Map<string, unknown>()
    const semChave: unknown[] = []
    for (const item of locais) {
      const k = c.chaveDe(item)
      if (!k) semChave.push(item)
      else if (!porChave.has(k)) porChave.set(k, item)
    }
    for (const r of registros[c.nome] ?? []) {
      const item = itemDoRegistro(c, r)
      const k = chaveDoRegistro(c, r)
      if (k) porChave.set(k, item)
    }
    const final = [...porChave.values(), ...semChave]
    if (final.length === 0 && !mem.has(c.chaveLocal!)) continue
    aplicarChave(c.chaveLocal!, JSON.stringify(final))
  }
  // Empresas derivadas das stores: entram na lista local sem apagar nem
  // duplicar (id é a chave natural); local prevalece no mesmo id.
  if (empresasDerivadas.length > 0) {
    const locais = lerListaLocal(EMPRESAS.chaveLocal!)
    const porId = new Map<string, any>()
    for (const e of locais)
      if (e && typeof e === 'object' && typeof (e as any).id === 'string')
        porId.set((e as any).id, e)
    for (const e of empresasDerivadas) if (!porId.has(e.id)) porId.set(e.id, e)
    aplicarChave(EMPRESAS.chaveLocal!, JSON.stringify([...porId.values()]))
  }

  // Stores e chaves simples: remoto prevalece quando existe.
  for (const s of registros[EMPRESA_STORES.nome] ?? []) {
    if (!s?.empresaId) continue
    aplicarChave(`${CHAVE_EMPRESA_STORE}${s.empresaId}`, s.dadosJson ?? '')
  }
  for (const kv of registros[KV.nome] ?? []) {
    if (!kv?.chave) continue
    aplicarChave(kv.chave, kv.valorJson ?? '')
  }

  indexado = true

  // Reconciliação: envia ao banco o que é só local ou está com colunas erradas.
  // Quem já está igual no banco não é regravado (comparação em escreverChaveNoBanco).
  const chaves = [...mem.keys()].filter(ehChaveSincronizavel)
  if (chaves.length === 0) {
    mudarEstado('sincronizado')
    return
  }
  chaves.forEach((k) => fila.add(k))
  await drenar()
}

/** Aplica o valor remoto/mesclado ao cache e ao espelho local (SEM reenfileirar). */
function aplicarChave(chave: string, valor: string) {
  mem.set(chave, valor)
  try {
    localStorage.setItem(chave, valor)
  } catch {
    // espelho local cheio: o banco é a fonte
  }
}
