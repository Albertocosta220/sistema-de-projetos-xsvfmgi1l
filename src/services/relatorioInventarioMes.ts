import { MovimentoKardex, Produto } from '@/types/sigef'

/**
 * Relatório de Inventário do Mês (por competência YYYY-MM):
 * entradas, saídas, ajustes e saldo final por produto da empresa ativa,
 * a custo médio. Fonte de verdade: o Kardex (movimentos NÃO estornados
 * e não bloqueados) dentro da competência.
 */

export interface LinhaInventarioMes {
  codigoInventario: string
  descricao: string
  unidade: string
  quantidadeEntradas: number
  valorEntradas: number
  quantidadeSaidas: number
  valorSaidas: number
  quantidadeAjustes: number
  valorAjustes: number
  quantidadeInicial: number
  valorInicial: number
  saldoFinalQuantidade: number
  saldoFinalValor: number
  custoMedioFinal: number
}

export interface RelatorioInventarioMes {
  competencia: string
  linhas: LinhaInventarioMes[]
  totais: {
    quantidadeEntradas: number
    valorEntradas: number
    quantidadeSaidas: number
    valorSaidas: number
    quantidadeAjustes: number
    valorAjustes: number
    saldoFinalQuantidade: number
    saldoFinalValor: number
  }
}

const MES_INICIO = (competencia: string): string => `${competencia}-01`
const MES_FIM = (competencia: string): string => {
  const [ano, mes] = competencia.split('-').map(Number)
  if (!ano || !mes) return competencia
  const d = new Date(Date.UTC(ano, mes, 1)) // 1º dia do mês seguinte
  return d.toISOString().slice(0, 10)
}

const DENTRO_DA_COMPETENCIA = (dataMovimento: string, competencia: string): boolean => {
  const d = (dataMovimento || '').slice(0, 10)
  return d >= MES_INICIO(competencia) && d < MES_FIM(competencia)
}

const movValido = (m: MovimentoKardex): boolean => !m.estornado && !m.bloqueadoSaldoNegativo

export function montarRelatorioInventarioMes(
  competencia: string,
  produtos: Produto[],
  kardex: MovimentoKardex[],
): RelatorioInventarioMes {
  const movs = kardex
    .filter((m) => movValido(m) && DENTRO_DA_COMPETENCIA(m.dataMovimento, competencia))
    .sort((a, b) => new Date(a.dataMovimento).getTime() - new Date(b.dataMovimento).getTime())

  const porProduto = new Map<string, LinhaInventarioMes>()
  const linha = (p: Produto): LinhaInventarioMes => {
    let l = porProduto.get(p.codigoInventario)
    if (!l) {
      l = {
        codigoInventario: p.codigoInventario,
        descricao: p.descricao,
        unidade: p.unidade,
        quantidadeEntradas: 0,
        valorEntradas: 0,
        quantidadeSaidas: 0,
        valorSaidas: 0,
        quantidadeAjustes: 0,
        valorAjustes: 0,
        quantidadeInicial: 0,
        valorInicial: 0,
        saldoFinalQuantidade: 0,
        saldoFinalValor: 0,
        custoMedioFinal: 0,
      }
      porProduto.set(p.codigoInventario, l)
    }
    return l
  }

  // Saldo inicial: último saldo válido anterior ao mês (mesma regra do
  // calcularItensInventario — último movimento do produto no Kardex).
  const antesDoMes = kardex
    .filter((m) => movValido(m) && (m.dataMovimento || '').slice(0, 10) < MES_INICIO(competencia))
    .sort((a, b) => new Date(a.dataMovimento).getTime() - new Date(b.dataMovimento).getTime())
  for (const p of produtos) {
    const movsProduto = antesDoMes.filter((m) => m.codigoInventario === p.codigoInventario)
    const ultimo = movsProduto[movsProduto.length - 1]
    if (ultimo) {
      const l = linha(p)
      l.quantidadeInicial = ultimo.saldoQuantidade
      l.valorInicial = ultimo.saldoValorTotal
      l.saldoFinalQuantidade = ultimo.saldoQuantidade
      l.saldoFinalValor = ultimo.saldoValorTotal
      l.custoMedioFinal = ultimo.custoMedioUnitario
    }
  }

  for (const p of produtos) linha(p) // garante linha mesmo sem movimento

  for (const m of movs) {
    const l = porProduto.get(m.codigoInventario)
    if (!l) continue
    if (m.quantidadeEntrada > 0) {
      l.quantidadeEntradas += m.quantidadeEntrada
      l.valorEntradas += m.valorTotalEntrada
    } else if (m.quantidadeSaida > 0) {
      l.quantidadeSaidas += m.quantidadeSaida
      l.valorSaidas += m.valorTotalSaida
    }
    if (m.tipo === 'AJUSTE_INVENTARIO_ENTRADA' || m.tipo === 'AJUSTE_INVENTARIO_SAIDA') {
      l.quantidadeAjustes += m.quantidadeEntrada - m.quantidadeSaida
      l.valorAjustes += m.valorTotalEntrada - m.valorTotalSaida
    }
    l.saldoFinalQuantidade = m.saldoQuantidade
    l.saldoFinalValor = m.saldoValorTotal
    l.custoMedioFinal = m.custoMedioUnitario
  }

  const linhas = [...porProduto.values()].sort((a, b) => a.descricao.localeCompare(b.descricao))
  const totais = linhas.reduce(
    (acc, l) => ({
      quantidadeEntradas: acc.quantidadeEntradas + l.quantidadeEntradas,
      valorEntradas: acc.valorEntradas + l.valorEntradas,
      quantidadeSaidas: acc.quantidadeSaidas + l.quantidadeSaidas,
      valorSaidas: acc.valorSaidas + l.valorSaidas,
      quantidadeAjustes: acc.quantidadeAjustes + l.quantidadeAjustes,
      valorAjustes: acc.valorAjustes + l.valorAjustes,
      saldoFinalQuantidade: acc.saldoFinalQuantidade + l.saldoFinalQuantidade,
      saldoFinalValor: acc.saldoFinalValor + l.saldoFinalValor,
    }),
    {
      quantidadeEntradas: 0,
      valorEntradas: 0,
      quantidadeSaidas: 0,
      valorSaidas: 0,
      quantidadeAjustes: 0,
      valorAjustes: 0,
      saldoFinalQuantidade: 0,
      saldoFinalValor: 0,
    },
  )

  return { competencia, linhas, totais }
}
