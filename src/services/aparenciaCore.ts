// Núcleo da aparência SIGEF-ME — 12 temas + fonte/densidade/largura/extensão.
// Persistência no BANCO COMPARTILHADO (kv_sigef via bancoService, chave
// 'sigef-aparencia'); aplicação via variáveis CSS.
import { lerRaw, gravarRaw, removerChave } from './bancoService'

export type TemaId =
  | 'noite'
  | 'claro'
  | 'cyberpunk'
  | 'dracula'
  | 'luxury'
  | 'esmeralda'
  | 'corporativo'
  | 'nord'
  | 'por-do-sol'
  | 'floresta'
  | 'retro'
  | 'synthwave'

export type Densidade = 'compacta' | 'confortavel' | 'espacosa'

export interface Aparencia {
  tema: TemaId
  fonte: number // 9..22 px
  densidade: Densidade
  largura: number // 720 | 1100 | 1400 | 0 (100%)
  extensao: number // 0.6..2.2
}

export interface Paleta {
  accent: string
  accentHover: string
  fundo: string
  cartao: string
  texto: string
  textoSuave: string
  borda: string
  sucesso: string
  alerta: string
  erro: string
}

export const TEMAS: Record<TemaId, Paleta> = {
  noite: {
    accent: '#60A5FA',
    accentHover: '#3B82F6',
    fundo: '#111827',
    cartao: '#1F2937',
    texto: '#F9FAFB',
    textoSuave: '#9CA3AF',
    borda: '#374151',
    sucesso: '#34D399',
    alerta: '#FBBF24',
    erro: '#F87171',
  },
  claro: {
    accent: '#2563EB',
    accentHover: '#1D4ED8',
    fundo: '#F8FAFC',
    cartao: '#FFFFFF',
    texto: '#0F172A',
    textoSuave: '#64748B',
    borda: '#E2E8F0',
    sucesso: '#059669',
    alerta: '#D97706',
    erro: '#DC2626',
  },
  cyberpunk: {
    accent: '#FDE047',
    accentHover: '#FACC15',
    fundo: '#0A0A0F',
    cartao: '#14141B',
    texto: '#F0FDF4',
    textoSuave: '#86EFAC',
    borda: '#26262F',
    sucesso: '#4ADE80',
    alerta: '#FDE047',
    erro: '#FB7185',
  },
  dracula: {
    accent: '#BD93F9',
    accentHover: '#A78BFA',
    fundo: '#282A36',
    cartao: '#343746',
    texto: '#F8F8F2',
    textoSuave: '#BFBFBF',
    borda: '#44475A',
    sucesso: '#50FA7B',
    alerta: '#F1FA8C',
    erro: '#FF5555',
  },
  luxury: {
    accent: '#D4AF37',
    accentHover: '#B8962E',
    fundo: '#0C0C0C',
    cartao: '#161616',
    texto: '#F5F5F4',
    textoSuave: '#A8A29E',
    borda: '#2C2C2C',
    sucesso: '#4ADE80',
    alerta: '#EAB308',
    erro: '#EF4444',
  },
  esmeralda: {
    accent: '#10B981',
    accentHover: '#059669',
    fundo: '#022C22',
    cartao: '#064E3B',
    texto: '#ECFDF5',
    textoSuave: '#6EE7B7',
    borda: '#065F46',
    sucesso: '#34D399',
    alerta: '#FBBF24',
    erro: '#F87171',
  },
  corporativo: {
    accent: '#1E40AF',
    accentHover: '#1E3A8A',
    fundo: '#F1F5F9',
    cartao: '#FFFFFF',
    texto: '#1E293B',
    textoSuave: '#64748B',
    borda: '#CBD5E1',
    sucesso: '#15803D',
    alerta: '#B45309',
    erro: '#B91C1C',
  },
  nord: {
    accent: '#88C0D0',
    accentHover: '#5E81AC',
    fundo: '#2E3440',
    cartao: '#3B4252',
    texto: '#ECEFF4',
    textoSuave: '#D8DEE9',
    borda: '#4C566A',
    sucesso: '#A3BE8C',
    alerta: '#EBCB8B',
    erro: '#BF616A',
  },
  'por-do-sol': {
    accent: '#F97316',
    accentHover: '#EA580C',
    fundo: '#1C0A0A',
    cartao: '#2B1111',
    texto: '#FFF7ED',
    textoSuave: '#FDBA74',
    borda: '#442222',
    sucesso: '#4ADE80',
    alerta: '#FBBF24',
    erro: '#F87171',
  },
  floresta: {
    accent: '#22C55E',
    accentHover: '#16A34A',
    fundo: '#14231A',
    cartao: '#1D3226',
    texto: '#F0FDF4',
    textoSuave: '#86EFAC',
    borda: '#2A4636',
    sucesso: '#4ADE80',
    alerta: '#EAB308',
    erro: '#F87171',
  },
  retro: {
    accent: '#B45309',
    accentHover: '#92400E',
    fundo: '#F5EFE0',
    cartao: '#FDFAF3',
    texto: '#43301E',
    textoSuave: '#8A6D4B',
    borda: '#E4D9C2',
    sucesso: '#6B8E23',
    alerta: '#B45309',
    erro: '#B91C1C',
  },
  synthwave: {
    accent: '#E879F9',
    accentHover: '#D946EF',
    fundo: '#191036',
    cartao: '#241952',
    texto: '#F5F3FF',
    textoSuave: '#C4B5FD',
    borda: '#3B2A6E',
    sucesso: '#22D3EE',
    alerta: '#FDE047',
    erro: '#FB7185',
  },
}

export const LARGURAS = [720, 1100, 1400, 0] as const

const PADRAO: Aparencia = {
  tema: 'claro',
  fonte: 16,
  densidade: 'confortavel',
  largura: 1400,
  extensao: 1,
}

const CHAVE = 'sigef-aparencia'

const TEMAS_VALIDOS = Object.keys(TEMAS) as TemaId[]
const DENSIDADES_VALIDAS: Densidade[] = ['compacta', 'confortavel', 'espacosa']

function fix(n: number, min: number, max: number, padrao: number): number {
  if (typeof n !== 'number' || Number.isNaN(n)) return padrao
  return Math.min(max, Math.max(min, n))
}

export function normalizarAparencia(bruta: unknown): Aparencia {
  if (!bruta || typeof bruta !== 'object') return { ...PADRAO }
  const o = bruta as Partial<Aparencia>
  return {
    tema: TEMAS_VALIDOS.includes(o.tema as TemaId) ? (o.tema as TemaId) : PADRAO.tema,
    fonte: fix(o.fonte, 9, 22, PADRAO.fonte),
    densidade: DENSIDADES_VALIDAS.includes(o.densidade as Densidade)
      ? (o.densidade as Densidade)
      : PADRAO.densidade,
    largura: (LARGURAS as readonly number[]).includes(o.largura as number)
      ? (o.largura as number)
      : PADRAO.largura,
    extensao: fix(o.extensao, 0.6, 2.2, PADRAO.extensao),
  }
}

export function carregarAparencia(): Aparencia {
  try {
    const raw = lerRaw(CHAVE)
    return normalizarAparencia(raw ? JSON.parse(raw) : null)
  } catch {
    return { ...PADRAO }
  }
}

/** Persiste no cache + espelho local e enfileira a sincronização com o banco. */
export function salvarAparencia(a: Aparencia): void {
  try {
    gravarRaw(CHAVE, JSON.stringify(a))
  } catch {
    // storage indisponível (modo privado, quota) — mantém só em memória.
  }
}

/** Aplica a aparência como variáveis CSS em :root. */
export function aplicarAparencia(a: Aparencia): void {
  salvarAparencia(a)
  aplicarAparenciaSemSalvar(a)
}

export function aplicarAparenciaSemSalvar(a: Aparencia): void {
  if (typeof document === 'undefined') return
  const p = TEMAS[a.tema] ?? TEMAS.claro
  const root = document.documentElement
  const set = (nome: string, valor: string) => root.style.setProperty(nome, valor)

  set('--sig-accent', p.accent)
  set('--sig-accent-hover', p.accentHover)
  set('--sig-fundo', p.fundo)
  set('--sig-cartao', p.cartao)
  set('--sig-texto', p.texto)
  set('--sig-texto-suave', p.textoSuave)
  set('--sig-border', p.borda)
  set('--sig-sucesso', p.sucesso)
  set('--sig-alerta', p.alerta)
  set('--sig-erro', p.erro)
  set('--sig-fonte-tamanho', `${a.fonte}px`)
  set('--sig-densidade', String(a.densidade))
  set('--sig-largura', a.largura === 0 ? '100%' : `${a.largura}px`)
  set('--sig-extensao', String(a.extensao))
}

export function restaurarPadrao(): void {
  try {
    removerChave(CHAVE)
  } catch {
    // ignora
  }
  aplicarAparenciaSemSalvar({ ...PADRAO })
}
