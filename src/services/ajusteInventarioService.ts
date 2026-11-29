// Módulo "Ajuste de Inventário com duas pontas" — SIGEF-ME
// Partidas dobradas em razonete em T sobre as contas 3.3.9.01 (Débito) e
// 3.3.9.02 (Crédito), saldo/custo lidos do Kardex REAL e relatório de
// inventário do mês (entradas, saídas, ajustes e saldo final por produto).
import { AjusteInventario, LancamentoPartida, MovimentoKardex, Produto } from '@/types/sigef'

export const CONTA_AJUSTE_DEBITO = {
  codigo: '3.3.9.01',
  nome: 'Ajustes de Inventário — Débito',
}
export const CONTA_AJUSTE_CREDITO = {
  codigo: '3.3.9.02',
  nome: 'Ajustes de Inventário — Crédito',
}

export type CodigoContaAjuste = '3.3.9.01' | '3.3.9.02'

export interface SaldoProduto {
  quantidade: number
  custoMedio: number
  valorTotal: number
}

// ===== Partidas dobradas (razonete em T) =====

export interface MovimentoRazonete {
  id: string
  data: string
  ajusteId: string
  historico: string
  debito: number
  credito: number
  estorno: boolean
}

export interface LinhaRazonete {
  contaCodigo: CodigoContaAjuste
  contaNome: string
  movimentos: MovimentoRazonete[]
  totalDebito: number
  totalCredito: number
}

/**
 * Deriva as partidas dobradas dos ajustes (cabeçalhos) — 2 lançamentos por
 * ajuste ATIVO (débito na 3.3.9.01 pela entrada no destino, crédito na
 * 3.3.9.02 pela baixa na origem, mesmo valor) e, para ajuste ESTORNADO,
 * o par original + o par invertido (débito↔crédito) vinculado ao original,
 * fazendo o razonete fechar em zero.
 */
export function montarLancamentosAjuste(ajustes: AjusteInventario[]): LancamentoPartida[] {
  const lancamentos: LancamentoPartida[] = []
  ajustes.forEach((a) => {
    if (a.status === 'ATIVO') {
      lancamentos.push({
        id: `lanc-${a.id}-d`,
        ajusteId: a.id,
        data: a.data,
        competencia: a.competencia,
        contaCodigo: CONTA_AJUSTE_DEBITO.codigo,
        contaNome: CONTA_AJUSTE_DEBITO.nome,
        debito: a.valorTotal,
        credito: 0,
        valor: a.valorTotal,
        historico: `Entrada no destino ${a.codigoDestino} (${a.descricaoDestino}) — ${a.motivo}`,
        estorno: false,
      })
      lancamentos.push({
        id: `lanc-${a.id}-c`,
        ajusteId: a.id,
        data: a.data,
        competencia: a.competencia,
        contaCodigo: CONTA_AJUSTE_CREDITO.codigo,
        contaNome: CONTA_AJUSTE_CREDITO.nome,
        debito: 0,
        credito: a.valorTotal,
        valor: a.valorTotal,
        historico: `Baixa da origem ${a.codigoOrigem} (${a.descricaoOrigem}) — ${a.motivo}`,
        estorno: false,
      })
    } else {
      // Ajuste estornado: mantém o par original para auditoria e lança o par
      // invertido (débito↔crédito) marcado como estorno.
      lancamentos.push({
        id: `lanc-${a.id}-d`,
        ajusteId: a.id,
        data: a.data,
        competencia: a.competencia,
        contaCodigo: CONTA_AJUSTE_DEBITO.codigo,
        contaNome: CONTA_AJUSTE_DEBITO.nome,
        debito: a.valorTotal,
        credito: 0,
        valor: a.valorTotal,
        historico: `Entrada no destino ${a.codigoDestino} (${a.descricaoDestino}) — ${a.motivo}`,
        estorno: false,
      })
      lancamentos.push({
        id: `lanc-${a.id}-c`,
        ajusteId: a.id,
        data: a.data,
        competencia: a.competencia,
        contaCodigo: CONTA_AJUSTE_CREDITO.codigo,
        contaNome: CONTA_AJUSTE_CREDITO.nome,
        debito: 0,
        credito: a.valorTotal,
        valor: a.valorTotal,
        historico: `Baixa da origem ${a.codigoOrigem} (${a.descricaoOrigem}) — ${a.motivo}`,
        estorno: false,
      })
      lancamentos.push({
        id: `lanc-${a.id}-est-d`,
        ajusteId: a.id,
        data: a.estornadoEm ?? a.data,
        competencia: a.competencia,
        contaCodigo: CONTA_AJUSTE_CREDITO.codigo,
        contaNome: CONTA_AJUSTE_CREDITO.nome,
        debito: a.valorTotal,
        credito: 0,
        valor: a.valorTotal,
        historico: `ESTORNO — reversão da baixa da origem ${a.codigoOrigem}`,
        estorno: true,
      })
      lancamentos.push({
        id: `lanc-${a.id}-est-c`,
        ajusteId: a.id,
        data: a.estornadoEm ?? a.data,
        competencia: a.competencia,
        contaCodigo: CONTA_AJUSTE_DEBITO.codigo,
        contaNome: CONTA_AJUSTE_DEBITO.nome,
        debito: 0,
        credito: a.valorTotal,
        valor: a.valorTotal,
        historico: `ESTORNO — reversão da entrada no destino ${a.codigoDestino}`,
        estorno: true,
      })
    }
  })
  return lancamentos
}

/** Agrupa os lançamentos por conta (3.3.9.01 primeiro) para o razonete em T. */
export function montarRazonete(lancamentos: LancamentoPartida[]): LinhaRazonete[] {
  const porConta = new Map<CodigoContaAjuste, LinhaRazonete>()
  lancamentos.forEach((l) => {
    const conta = l.contaCodigo as CodigoContaAjuste
    if (!porConta.has(conta)) {
      porConta.set(conta, {
        contaCodigo: conta,
        contaNome: l.contaNome,
        movimentos: [],
        totalDebito: 0,
        totalCredito: 0,
      })
    }
    const linha = porConta.get(conta)!
    linha.movimentos.push({
      id: l.id,
      data: l.data,
      ajusteId: l.ajusteId,
      historico: l.historico,
      debito: l.debito,
      credito: l.credito,
      estorno: l.estorno,
    })
    linha.totalDebito += l.debito
    linha.totalCredito += l.credito
  })
  const ordenadas = [...porConta.values()].sort((a, b) =>
    a.contaCodigo.localeCompare(b.contaCodigo),
  )
  return ordenadas
}

// ===== Kardex real =====

/** Saldo e custo médio do produto pelo ÚLTIMO movimento do Kardex (real). */
export function saldoAtualProduto(
  kardex: MovimentoKardex[],
  codigoInventario: string,
): SaldoProduto {
  const movs = kardex.filter((k) => k.codigoInventario === codigoInventario)
  const ultimo = movs[movs.length - 1]
  if (!ultimo) return { quantidade: 0, custoMedio: 0, valorTotal: 0 }
  return {
    quantidade: ultimo.saldoQuantidade,
    custoMedio: ultimo.custoMedioUnitario > 0 ? ultimo.custoMedioUnitario : 0,
    valorTotal: ultimo.saldoValorTotal,
  }
}

// ===== Ajuste automático de saldo negativo (Kardex) =====

export interface DeficitDia {
  /** Data (YYYY-MM-DD) do dia com sequência de saldo negativo. */
  data: string
  /** "Saldo negativo a corrigir" do dia pela REGRA NOVA (aprovada): saldo
   * positivo anterior à sequência − todos os saldos negativos em sequência
   * desse dia. Ex.: 40 − (15+25+5+10) = 15. */
  deficit: number
}

export interface DeficitProduto {
  codigoInventario: string
  dias: DeficitDia[]
  /** Soma dos déficits de TODOS os dias com sequência negativa (múltiplos
   * dias: cada dia contribui com o seu "saldo negativo a corrigir"). */
  deficitTotal: number
  /** Saldo final (último movimento) do produto no Kardex. */
  saldoFinal: number
}

const EPS_DEficit = 1e-9

/**
 * REGRA NOVA (aprovada pelo usuário, em vigor no cálculo REAL do Ajuste
 * Automático): "sempre é o saldo positivo anterior − saldos negativos do
 * período do dia". Núcleo compartilhado pelo ajuste real (prefill e flag do
 * Kardex) e pelo demonstrativo /demonstrativo-saldo.
 *
 * Um dia contribui com déficit quando alguma linha deixa o saldo negativo em
 * sequência: soma-se a MAGNITUDE de cada saldo negativo em sequência (não o
 * acumulado) e subtrai-se do último saldo positivo ANTES da sequência abrir.
 * O resultado, quando negativo, é o "saldo negativo a corrigir" do dia.
 * Ex. (CH-1040, 01/10/2026): saldo antes do dia 10; +30, −55 (bloqueada),
 * −10, +20, −5 → positivo anterior 40; negativos 15+25+5+10 = 55; 40−55 = 15.
 */
export function calcularRegraNovaDia(
  movsDoDia: { quantidadeEntrada: number; quantidadeSaida: number }[],
  saldoInicialDia: number,
): number {
  let saldo = saldoInicialDia
  let saldoPositivoAnterior = 0
  let somaNegativos = 0
  let emSequencia = false

  movsDoDia.forEach((m) => {
    const anterior = saldo
    saldo = anterior + (m.quantidadeEntrada || 0) - (m.quantidadeSaida || 0)
    const negativo = saldo < -EPS_DEficit
    if (negativo) {
      if (!emSequencia) {
        emSequencia = true
        saldoPositivoAnterior = anterior > EPS_DEficit ? anterior : 0
      }
      somaNegativos += -saldo
    } else {
      emSequencia = false
    }
  })

  const resultado = saldoPositivoAnterior - somaNegativos
  return resultado < 0 ? Number((-resultado).toFixed(6)) : 0
}

/**
 * Percorre o Kardex do produto em ordem cronológica e calcula o "saldo
 * negativo a corrigir" por dia pela REGRA NOVA (ver calcularRegraNovaDia):
 * saldo positivo anterior à sequência − todos os saldos negativos em
 * sequência do dia. deficitTotal soma todos os dias com sequência negativa.
 */
export function calcularDeficitsNegativos(
  kardex: MovimentoKardex[],
  codigoInventario: string,
): DeficitProduto {
  const movs = kardex
    .filter((k) => k.codigoInventario === codigoInventario)
    .sort((a, b) => a.dataMovimento.localeCompare(b.dataMovimento))

  // Agrupa os movimentos por dia, guardando o saldo ACUMULADO logo antes do
  // primeiro movimento de cada dia (saldo inicial do dia).
  const porDia = new Map<string, { saldoInicial: number; movs: MovimentoKardex[] }>()
  let saldo = 0
  movs.forEach((m) => {
    const dia = m.dataMovimento.slice(0, 10)
    if (!porDia.has(dia)) porDia.set(dia, { saldoInicial: saldo, movs: [] })
    const diaInfo = porDia.get(dia)!
    diaInfo.movs.push(m)
    saldo = saldo + (m.quantidadeEntrada || 0) - (m.quantidadeSaida || 0)
  })

  const dias = [...porDia.entries()]
    .map(([data, { saldoInicial, movs: movsDia }]) => ({
      data,
      deficit: calcularRegraNovaDia(movsDia, saldoInicial),
    }))
    .filter((d) => d.deficit > 0.0000001)
    .sort((a, b) => a.data.localeCompare(b.data))

  const ultimo = movs[movs.length - 1]
  return {
    codigoInventario,
    dias,
    deficitTotal: Number(dias.reduce((s, d) => s + d.deficit, 0).toFixed(6)),
    saldoFinal: ultimo ? ultimo.saldoQuantidade : 0,
  }
}

/** Déficit do dia (YYYY-MM-DD) — "saldo negativo a corrigir" daquele dia
 * (regra nova: saldo positivo anterior − negativos em sequência). */
export function deficitDoDia(deficit: DeficitProduto, data: string): number {
  return deficit.dias.find((d) => d.data === data)?.deficit ?? 0
}

/** Soma de TODOS os dias com sequência negativa (todos os dias) — quantidade
 * que o Ajuste Automático lança como entrada no produto debitado. */
export function somarDeficitsDoDia(deficit: DeficitProduto | undefined): number {
  return Number((deficit?.deficitTotal ?? 0).toFixed(6))
}

/** Data e hora locais da verificação (YYYY-MM-DD / HH:MM) para o prefill. */
export function dataHoraVerificacaoAgora(): { data: string; hora: string } {
  const agora = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    data: `${agora.getFullYear()}-${pad(agora.getMonth() + 1)}-${pad(agora.getDate())}`,
    hora: `${pad(agora.getHours())}:${pad(agora.getMinutes())}`,
  }
}

/** Histórico pré-montado do ajuste automático: Reclassificação de Produtos. */
export function montarMotivoReclassificacao(dataHora: string): string {
  return `Reclassificação de Produtos — ${dataHora}`
}

/** Prefill do Ajuste Automático vindo do Kardex (via location.state):
 * produto debitado (destino, travado), data/hora da verificação, quantidade
 * = "saldo negativo a corrigir" (regra nova) e histórico pré-montado. */
export interface PrefillAjusteAutomatico {
  produto: string
  data: string
  hora: string
  quantidade: number
  motivo: string
}

// ===== Validações =====

export type ValidacaoAjuste = { ok: true; motivo?: undefined } | { ok: false; motivo: string }

/**
 * Valida o ajuste em duas pontas: origem ≠ destino, quantidade positiva,
 * saldo disponível na origem (regra de saldo negativo — mesmo padrão do
 * bloqueio de saídas, Regra A03) e custo médio real existente no Kardex.
 */
export function validarAjuste(param: {
  codigoOrigem: string
  codigoDestino: string
  quantidade: number
  saldoOrigem: SaldoProduto
}): ValidacaoAjuste {
  if (!param.codigoOrigem) return { ok: false, motivo: 'Selecione o produto de ORIGEM (baixa).' }
  if (!param.codigoDestino)
    return { ok: false, motivo: 'Selecione o produto de DESTINO (entrada).' }
  if (param.codigoOrigem === param.codigoDestino)
    return { ok: false, motivo: 'Origem e destino devem ser produtos diferentes.' }
  if (!(param.quantidade > 0))
    return { ok: false, motivo: 'Informe uma quantidade maior que zero.' }
  if (param.saldoOrigem.quantidade <= 0)
    return {
      ok: false,
      motivo: `Sem saldo disponível para ${param.codigoOrigem}: o ajuste deixaria o estoque da origem negativo (saldo atual: 0).`,
    }
  if (param.quantidade > param.saldoOrigem.quantidade + 0.0001)
    return {
      ok: false,
      motivo: `Quantidade maior que o saldo disponível de ${param.codigoOrigem}: solicitado ${param.quantidade}, saldo ${param.saldoOrigem.quantidade}. O ajuste deixaria a origem negativa e foi bloqueado.`,
    }
  if (param.saldoOrigem.custoMedio <= 0)
    return {
      ok: false,
      motivo: `Produto de origem ${param.codigoOrigem} sem custo médio no Kardex real — o ajuste não pode ser lançado.`,
    }
  return { ok: true }
}

// ===== Relatório de inventário do mês =====

export interface LinhaRelatorioInventario {
  codigoInventario: string
  descricao: string
  unidade: string
  saldoInicialQtd: number
  saldoInicialValor: number
  entradasQtd: number
  entradasValor: number
  saidasQtd: number
  saidasValor: number
  ajustesQtd: number // líquido (entradas − saídas de ajustes)
  ajustesValor: number
  saldoFinalQtd: number
  saldoFinalValor: number
  custoMedioFinal: number
}

export interface TotaisRelatorioInventario {
  saldoInicialQtd: number
  saldoInicialValor: number
  entradasQtd: number
  entradasValor: number
  saidasQtd: number
  saidasValor: number
  ajustesQtd: number
  ajustesValor: number
  saldoFinalQtd: number
  saldoFinalValor: number
}

export interface ResumoRelatorioInventario {
  competencia: string
  linhas: LinhaRelatorioInventario[]
  totais: TotaisRelatorioInventario
}

/** Relatório por competência (YYYY-MM): entradas, saídas, ajustes e saldo
 * final por produto, a custo médio — a partir do Kardex já reprocessado. */
export function montarRelatorioInventarioMes(
  produtos: Produto[],
  kardex: MovimentoKardex[],
  competencia: string,
): ResumoRelatorioInventario {
  const vazia: ResumoRelatorioInventario = {
    competencia,
    linhas: [],
    totais: {
      saldoInicialQtd: 0,
      saldoInicialValor: 0,
      entradasQtd: 0,
      entradasValor: 0,
      saidasQtd: 0,
      saidasValor: 0,
      ajustesQtd: 0,
      ajustesValor: 0,
      saldoFinalQtd: 0,
      saldoFinalValor: 0,
    },
  }
  if (!/^\d{4}-\d{2}$/.test(competencia)) return vazia

  const linhas: LinhaRelatorioInventario[] = produtos.map((p) => {
    const movs = kardex.filter(
      (k) => k.codigoInventario === p.codigoInventario && !k.bloqueadoSaldoNegativo && !k.estornado,
    )
    const anteriores = movs.filter((k) => k.dataMovimento.slice(0, 7) < competencia)
    const doMes = movs.filter((k) => k.dataMovimento.slice(0, 7) === competencia)

    const ultAnterior = anteriores[anteriores.length - 1]
    const saldoInicialQtd = ultAnterior ? ultAnterior.saldoQuantidade : 0
    const saldoInicialValor = ultAnterior ? ultAnterior.saldoValorTotal : 0

    let entradasQtd = 0
    let entradasValor = 0
    let saidasQtd = 0
    let saidasValor = 0
    let ajustesQtd = 0
    let ajustesValor = 0
    doMes.forEach((k) => {
      if (k.tipo === 'ENTRADA_COMPRA') {
        entradasQtd += k.quantidadeEntrada
        entradasValor += k.valorTotalEntrada
      } else if (k.tipo === 'SAIDA_VENDA') {
        saidasQtd += k.quantidadeSaida
        saidasValor += k.valorTotalSaida
      } else if (k.tipo.startsWith('AJUSTE_INVENTARIO')) {
        ajustesQtd += k.quantidadeEntrada - k.quantidadeSaida
        ajustesValor += k.valorTotalEntrada - k.valorTotalSaida
      }
    })

    const ultMes = doMes[doMes.length - 1]
    const saldoFinalQtd = ultMes ? ultMes.saldoQuantidade : saldoInicialQtd
    const saldoFinalValor = ultMes ? ultMes.saldoValorTotal : saldoInicialValor
    const custoMedioFinal = ultMes
      ? ultMes.custoMedioUnitario
      : ultAnterior
        ? ultAnterior.custoMedioUnitario
        : 0

    return {
      codigoInventario: p.codigoInventario,
      descricao: p.descricao,
      unidade: p.unidade,
      saldoInicialQtd,
      saldoInicialValor,
      entradasQtd,
      entradasValor,
      saidasQtd,
      saidasValor,
      ajustesQtd,
      ajustesValor,
      saldoFinalQtd,
      saldoFinalValor,
      custoMedioFinal,
    }
  })

  const totais = linhas.reduce<TotaisRelatorioInventario>(
    (acc, l) => ({
      saldoInicialQtd: acc.saldoInicialQtd + l.saldoInicialQtd,
      saldoInicialValor: acc.saldoInicialValor + l.saldoInicialValor,
      entradasQtd: acc.entradasQtd + l.entradasQtd,
      entradasValor: acc.entradasValor + l.entradasValor,
      saidasQtd: acc.saidasQtd + l.saidasQtd,
      saidasValor: acc.saidasValor + l.saidasValor,
      ajustesQtd: acc.ajustesQtd + l.ajustesQtd,
      ajustesValor: acc.ajustesValor + l.ajustesValor,
      saldoFinalQtd: acc.saldoFinalQtd + l.saldoFinalQtd,
      saldoFinalValor: acc.saldoFinalValor + l.saldoFinalValor,
    }),
    vazia.totais,
  )

  return { competencia, linhas, totais }
}
