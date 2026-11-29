// Demonstrativo — regras de saldo negativo: EM VIGOR (nova) × Referência
// (antiga). Este módulo é a simulação exibida em /demonstrativo-saldo; o
// NÚCLEO da regra nova é o MESMO usado pelo Ajuste Automático real
// (calcularRegraNovaDia, em ajusteInventarioService) — sem duplicação.
import type { MovimentoKardex } from '@/types/sigef'
import { calcularRegraNovaDia } from '@/services/ajusteInventarioService'

export interface MovimentoDemo {
  ordem: number
  hora: string
  tipo: 'ENTRADA' | 'SAIDA'
  documento: string
  historico: string
  quantidade: number
}

export interface LinhaDemo {
  mov: MovimentoDemo
  saldoAntes: number
  saldoDepois: number
  /** Saída maior que o saldo disponível — no motor real vira linha BLOQUEADA (Regra A03). */
  bloqueada: boolean
  /** Saldo após o movimento é negativo, dentro da sequência negativa do dia. */
  negativaEmSequencia: boolean
}

export interface BlocoCalculo {
  // ===== Regra NOVA (EM VIGOR no Ajuste Automático real) =====
  /** Mergulhos abaixo de zero por movimento (mesma aritmética da regra antiga). */
  mergulhos: { ordem: number; mergulho: number }[]
  /** Déficit do dia pela regra antiga: soma dos mergulhos (traz o saldo a 0,00). */
  deficitDia: number
  // ===== Regra NOVA (em vigor) =====
  /** Último saldo positivo antes de a sequência negativa do dia começar. */
  saldoPositivoAnterior: number
  /** Soma das magnitudes dos saldos negativos em sequência no dia. */
  somaNegativosSequencia: number
  /** saldoPositivoAnterior − somaNegativosSequencia (pode sair positivo). */
  resultadoNovo: number
  /** O "saldo negativo a corrigir" EM VIGOR no ajuste real: |resultadoNovo|
   * quando negativo (núcleo compartilhado calcularRegraNovaDia). */
  saldoNegativoACorrigir: number
  saldoFinalDia: number
  /** Saldo do produto após lançar a entrada do ajuste proposto. */
  saldoAposCorrecao: number
}

export interface DemonstrativoDia {
  data: string
  produto: string
  descricao: string
  saldoInicialDia: number
  linhas: LinhaDemo[]
  calc: BlocoCalculo
}

const EPS = 1e-9

/**
 * Recalcula o dia linha a linha (aritmética sem clamp, igual à usada pelo
 * cálculo de déficits) e monta os DOIS blocos de cálculo lado a lado:
 * regra NOVA em vigor (saldo positivo anterior − saldos negativos em
 * sequência do dia, via núcleo compartilhado) × regra antiga (soma dos
 * mergulhos), mantida só como referência.
 */
export function calcularDemonstrativo(
  data: string,
  produto: string,
  descricao: string,
  saldoInicialDia: number,
  movs: MovimentoDemo[],
): DemonstrativoDia {
  const linhas: LinhaDemo[] = []
  const mergulhos: { ordem: number; mergulho: number }[] = []
  // Regra NOVA (EM VIGOR, núcleo compartilhado com o ajuste real — mesma
  // fórmula exata de calcularRegraNovaDia alimenta o prefill, a flag do
  // Kardex e este demonstrativo).
  const saldoNegativoACorrigir = calcularRegraNovaDia(
    movs.map((m) => ({
      quantidadeEntrada: m.tipo === 'ENTRADA' ? m.quantidade : 0,
      quantidadeSaida: m.tipo === 'SAIDA' ? m.quantidade : 0,
    })),
    saldoInicialDia,
  )

  let saldo = saldoInicialDia
  let deficitDia = 0
  let saldoPositivoAnterior = 0
  let somaNegativos = 0
  let emSequencia = false

  movs.forEach((m) => {
    const saldoAntes = saldo
    saldo = saldoAntes + (m.tipo === 'ENTRADA' ? m.quantidade : -m.quantidade)
    const bloqueada = m.tipo === 'SAIDA' && m.quantidade > saldoAntes + EPS

    // Regra ANTIGA (referência) — mergulho; o ajuste real usa a NOVA.
    const precisavaAntes = Math.max(0, -saldoAntes)
    const precisaDepois = Math.max(0, -saldo)
    const mergulho = precisaDepois - precisavaAntes
    if (mergulho > 1e-7) {
      mergulhos.push({ ordem: m.ordem, mergulho })
      deficitDia += mergulho
    }

    // Regra NOVA (EM VIGOR) — sequência negativa do dia (mesma aritmética do
    // núcleo compartilhado, aqui linha a linha para o bloco de exibição).
    const negativo = saldo < -EPS
    if (negativo) {
      if (!emSequencia) {
        emSequencia = true
        saldoPositivoAnterior = saldoAntes > EPS ? saldoAntes : 0
      }
      somaNegativos += -saldo
    } else {
      emSequencia = false
    }

    linhas.push({
      mov: m,
      saldoAntes,
      saldoDepois: saldo,
      bloqueada,
      negativaEmSequencia: negativo,
    })
  })

  deficitDia = Number(deficitDia.toFixed(6))
  somaNegativos = Number(somaNegativos.toFixed(6))

  return {
    data,
    produto,
    descricao,
    saldoInicialDia,
    linhas,
    calc: {
      mergulhos,
      deficitDia,
      saldoPositivoAnterior,
      somaNegativosSequencia: somaNegativos,
      resultadoNovo: Number((saldoPositivoAnterior - somaNegativos).toFixed(6)),
      saldoNegativoACorrigir,
      saldoFinalDia: Number(saldo.toFixed(6)),
      saldoAposCorrecao: Number((saldo + saldoNegativoACorrigir).toFixed(6)),
    },
  }
}

// ===== Exemplo (dados fictícios, dia 01/10/2026) =====

const MOVimentos_EXEMPLO: MovimentoDemo[] = [
  {
    ordem: 1,
    hora: '08:12',
    tipo: 'ENTRADA',
    documento: 'NF-e 12345 · compra',
    historico: 'Entrada por compra — fornecedor Aços Sul Ltda',
    quantidade: 30,
  },
  {
    ordem: 2,
    hora: '09:40',
    tipo: 'SAIDA',
    documento: 'NF-e 5501 · venda',
    historico: 'Saída por venda — cliente Metalúrgica Leste (exige mais do que havia)',
    quantidade: 55,
  },
  {
    ordem: 3,
    hora: '11:05',
    tipo: 'SAIDA',
    documento: 'NF-e 5502 · venda',
    historico: 'Saída por venda — cliente Metalúrgica Leste',
    quantidade: 10,
  },
  {
    ordem: 4,
    hora: '14:00',
    tipo: 'ENTRADA',
    documento: 'NF-e 12351 · compra',
    historico: 'Entrada por compra — fornecedor Aços Sul Ltda',
    quantidade: 20,
  },
  {
    ordem: 5,
    hora: '16:30',
    tipo: 'SAIDA',
    documento: 'NF-e 5503 · venda',
    historico: 'Saída por venda — cliente Ferragens Centro',
    quantidade: 5,
  },
]

/** Exemplo fixo exibido por padrão: CH-1040, dia 01/10/2026, saldo inicial 10. */
export function demonstrativoExemplo(): DemonstrativoDia {
  return calcularDemonstrativo('2026-10-01', 'CH-1040', 'Chapa de aço 1040 (un)', 10, [
    ...MOVimentos_EXEMPLO,
  ])
}

// ===== Dados reais (Kardex da empresa ativa) =====

export interface OpcaoReal {
  codigoInventario: string
  descricao: string
  data: string
  saldoInicialDia: number
  movs: MovimentoDemo[]
}

function tipoDe(m: MovimentoKardex): 'ENTRADA' | 'SAIDA' | null {
  if ((m.quantidadeEntrada || 0) > EPS) return 'ENTRADA'
  if ((m.quantidadeSaida || 0) > EPS) return 'SAIDA'
  return null
}

/**
 * Varre o Kardex real em ordem cronológica (saldo recalculado sem clamp,
 * mesma aritmética do cálculo de déficits) e lista os dias em que o saldo do
 * produto mergulhou abaixo de zero — candidatos ao demonstrativo.
 */
export function listarDiasReaisComNegativo(
  kardex: MovimentoKardex[],
  descricoes: Map<string, string>,
  limite = 60,
): OpcaoReal[] {
  const porProduto = new Map<string, MovimentoKardex[]>()
  kardex.forEach((k) => {
    if (k.estornado) return
    if (!tipoDe(k)) return
    const lista = porProduto.get(k.codigoInventario) ?? []
    lista.push(k)
    porProduto.set(k.codigoInventario, lista)
  })

  const opcoes: OpcaoReal[] = []
  for (const [codigo, movs] of porProduto) {
    const ordenados = [...movs].sort((a, b) => a.dataMovimento.localeCompare(b.dataMovimento))
    let saldo = 0
    let diaAtual = ''
    let movsDia: MovimentoDemo[] = []
    let saldoInicialDia = 0
    let diaTemNegativo = false

    const fecharDia = () => {
      if (!diaAtual || !diaTemNegativo) return
      if (opcoes.length >= limite) return
      opcoes.push({
        codigoInventario: codigo,
        descricao: descricoes.get(codigo) ?? '',
        data: diaAtual,
        saldoInicialDia,
        movs: movsDia,
      })
    }

    ordenados.forEach((m) => {
      const dia = m.dataMovimento.slice(0, 10)
      if (dia !== diaAtual) {
        fecharDia()
        diaAtual = dia
        movsDia = []
        saldoInicialDia = saldo
        diaTemNegativo = false
      }
      const tipo = tipoDe(m)!
      const quantidade = tipo === 'ENTRADA' ? m.quantidadeEntrada : m.quantidadeSaida
      movsDia.push({
        ordem: movsDia.length + 1,
        hora: m.dataMovimento.slice(11, 16),
        tipo,
        documento: m.documentoRef || '—',
        historico: m.historico,
        quantidade,
      })
      saldo = saldo + (tipo === 'ENTRADA' ? quantidade : -quantidade)
      if (saldo < -EPS) diaTemNegativo = true
    })
    fecharDia()
  }
  return opcoes
}
