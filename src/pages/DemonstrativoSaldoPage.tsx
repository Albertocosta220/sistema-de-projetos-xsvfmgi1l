// Demonstrativo — nova regra de saldo negativo (PROPOSTA, não aplicada).
//
// Tela isolada e aditiva: NÃO altera calcularDeficitsNegativos,
// somarDeficitsDoDia, kardexEngine, AjustesPage (prefill) nem KardexPage.
// Mostra lado a lado a regra ATUAL (soma dos mergulhos negativos do dia,
// espelhando a lógica de calcularDeficitsNegativos) e a regra NOVA pedida
// pelo usuário: saldo positivo anterior à sequência − todos os saldos
// negativos em sequência do dia.
import { useMemo, useState } from 'react'
import { FlaskConical, PlayCircle } from 'lucide-react'
import { useSigef } from '@/context/SigefContext'
import type { MovimentoKardex } from '@/types/sigef'
import {
  calcularDeficitsNegativos,
  deficitDoDia,
  somarDeficitsDoDia,
} from '@/services/ajusteInventarioService'
import { PageHead, CardS, Pill, num, dataBR } from '@/components/shell'
import { TabelaWrap, Th, Td, TdNum } from '@/components/tabelaPadrao'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ===== Linhas de movimento do demonstrativo =====

interface LinhaDemo {
  ordem: number
  tipo: 'ENTRADA' | 'SAIDA' | 'BLOQUEADA'
  documento: string
  historico: string
  quantidade: number
  saldoDepois: number
}

interface DiaDemo {
  data: string
  saldoAnteriorAoDia: number
  linhas: LinhaDemo[]
}

/** Sequência de exemplo realista de UM dia (01/10/2026): um produto com
 * saldo positivo no início do dia, uma série de saídas que mergulha o saldo
 * em negativo em sequência, e uma entrada no fim. */
const EXEMPLO_DIAS: DiaDemo[] = [
  {
    data: '2026-09-30',
    saldoAnteriorAoDia: 0,
    linhas: [
      {
        ordem: 1,
        tipo: 'ENTRADA',
        documento: 'NF-e 1050/S1',
        historico: 'Compra — fornecedor Alfa',
        quantidade: 40,
        saldoDepois: 40,
      },
      {
        ordem: 2,
        tipo: 'SAIDA',
        documento: 'NF-e 2201/S1',
        historico: 'Venda — cliente 01',
        quantidade: 15,
        saldoDepois: 25,
      },
    ],
  },
  {
    // O dia do problema: sequência negativa em 01/10/2026.
    data: '2026-10-01',
    saldoAnteriorAoDia: 25,
    linhas: [
      {
        ordem: 3,
        tipo: 'SAIDA',
        documento: 'NF-e 2215/S1',
        historico: 'Venda — cliente 02',
        quantidade: 10,
        saldoDepois: 15,
      },
      {
        ordem: 4,
        tipo: 'SAIDA',
        documento: 'NF-e 2220/S1',
        historico: 'Venda — cliente 03',
        quantidade: 30,
        saldoDepois: -15,
      },
      {
        ordem: 5,
        tipo: 'SAIDA',
        documento: 'NF-e 2227/S1',
        historico: 'Venda — cliente 04 (mergulha a sequência)',
        quantidade: 12,
        saldoDepois: -27,
      },
      {
        ordem: 6,
        tipo: 'BLOQUEADA',
        documento: 'NF-e 2231/S1',
        historico: 'Venda — cliente 05 (bloqueada pelo motor — Regra A03)',
        quantidade: 8,
        saldoDepois: -27,
      },
      {
        ordem: 7,
        tipo: 'ENTRADA',
        documento: 'NF-e 1060/S1',
        historico: 'Compra — reposição do fornecedor Alfa',
        quantidade: 20,
        saldoDepois: -7,
      },
      {
        ordem: 8,
        tipo: 'SAIDA',
        documento: 'NF-e 2240/S1',
        historico: 'Venda — cliente 06',
        quantidade: 5,
        saldoDepois: -12,
      },
      {
        ordem: 9,
        tipo: 'ENTRADA',
        documento: 'NF-e 1061/S1',
        historico: 'Compra — reposição final',
        quantidade: 12,
        saldoDepois: 0,
      },
    ],
  },
]

/** Reconstrói dia a dia e linha a linha a MESMA sequência a partir de dados
 * reais do Kardex da empresa ativa (um produto com saldo negativo no fim). */
function montarDiasDoKardexReal(
  kardex: MovimentoKardex[],
  codigoInventario: string,
): DiaDemo[] | null {
  const movs = kardex
    .filter((k) => k.codigoInventario === codigoInventario)
    .sort((a, b) => a.dataMovimento.localeCompare(b.dataMovimento))
  if (movs.length === 0) return null

  const porDia = new Map<string, DiaDemo>()
  let saldo = 0
  movs.forEach((m) => {
    const dia = m.dataMovimento.slice(0, 10)
    saldo = saldo + (m.quantidadeEntrada || 0) - (m.quantidadeSaida || 0)
    // O saldo anterior ao dia é o saldo da ÚLTIMA linha do dia anterior — a
    // reconstrução usa o saldo do movimento anterior (Kardex é cronológico).
    const anterior = porDia.get(dia)
    const linha: LinhaDemo = {
      ordem: 0,
      tipo: m.bloqueadoSaldoNegativo ? 'BLOQUEADA' : m.quantidadeEntrada > 0 ? 'ENTRADA' : 'SAIDA',
      documento: m.documentoRef || '—',
      historico: m.historico,
      quantidade: m.quantidadeEntrada > 0 ? m.quantidadeEntrada : m.quantidadeSaida,
      saldoDepois: m.saldoQuantidade,
    }
    if (!anterior) {
      porDia.set(dia, {
        data: dia,
        saldoAnteriorAoDia: saldo - linhaQuantidadeLiquida(linha),
        linhas: [linha],
      })
    } else {
      anterior.linhas.push(linha)
    }
  })
  return [...porDia.values()]
}

function linhaQuantidadeLiquida(l: LinhaDemo): number {
  return l.tipo === 'ENTRADA' ? l.quantidade : -l.quantidade
}

// ===== Cálculo da REGRA NOVA (proposta) — espelho isolado do motor real =====

/** Para cada dia: soma dos POSITIVOS antes da primeira sequência negativa −
 * soma de TODOS os saldos negativos em sequência do dia (só o mergulho abaixo
 * de zero, não o acumulado). Resultado = "saldo negativo a corrigir". */
function calcularRegraNovaPorDia(dia: DiaDemo): {
  somaPositivos: number
  somaNegativos: number
  aCorrigir: number
} {
  let somaPositivos = 0
  let somaNegativos = 0
  let sequenciaAberta = false

  // 1ª passada: soma das quantidades ENTRADAS do dia até abrir a sequência
  // negativa (o usuário chamou de "soma dos positivos do dia antes dela").
  dia.linhas.forEach((l) => {
    if (!sequenciaAberta && l.saldoDepois >= 0 && l.tipo === 'ENTRADA') {
      somaPositivos += l.quantidade
    }
    if (l.saldoDepois < 0) sequenciaAberta = true
  })

  // 2ª passada: soma de TODOS os saldos negativos em sequência do dia (a
  // quantidade abaixo de zero em cada linha — sem duplicar o acumulado).
  let anterior = dia.saldoAnteriorAoDia
  dia.linhas.forEach((l) => {
    const negAntes = Math.min(0, anterior)
    const negDepois = Math.min(0, l.saldoDepois)
    somaNegativos += negDepois - negAntes // negativo
    anterior = l.saldoDepois
  })
  somaNegativos = Math.abs(somaNegativos)

  return {
    somaPositivos: Number(somaPositivos.toFixed(6)),
    somaNegativos: Number(somaNegativos.toFixed(6)),
    aCorrigir: Number((somaPositivos - somaNegativos).toFixed(6)),
  }
}

// ===== Página =====

export default function DemonstrativoSaldoPage() {
  const { kardex, produtos } = useSigef()

  // Produtos reais com algum momento de saldo negativo no Kardex (déficit
  // atual > 0) — candidatos ao seletor "dados reais".
  const produtosComDeficit = useMemo(
    () =>
      produtos
        .map((p) => calcularDeficitsNegativos(kardex, p.codigoInventario))
        .filter((d) => d.deficitTotal > 0),
    [produtos, kardex],
  )

  const [fonte, setFonte] = useState<'EXEMPLO' | 'REAL'>('EXEMPLO')
  const [produtoReal, setProdutoReal] = useState('')

  const produtoSelecionado = produtoReal || produtosComDeficit[0]?.codigoInventario || ''
  const diasReais = useMemo(() => {
    if (fonte !== 'REAL' || !produtoSelecionado) return null
    return montarDiasDoKardexReal(kardex, produtoSelecionado)
  }, [fonte, produtoSelecionado, kardex])

  const dias = fonte === 'EXEMPLO' ? EXEMPLO_DIAS : diasReais

  const deficitAtual = useMemo(() => {
    if (fonte === 'EXEMPLO') {
      // Mesma leitura da regra ATUAL aplicada ao exemplo, reconstruída como
      // MovimentoKardex para reutilizar a função real SEM alterá-la.
      const movs: MovimentoKardex[] = []
      let saldo = 0
      EXEMPLO_DIAS.forEach((d) =>
        d.linhas.forEach((l) => {
          const entrada = l.tipo === 'ENTRADA' ? l.quantidade : 0
          const saida = l.tipo === 'SAIDA' ? l.quantidade : 0
          saldo = saldo + entrada - saida
          movs.push({
            id: `demo-${d.data}-${l.ordem}`,
            dataMovimento: `${d.data}T12:00:00`,
            codigoInventario: 'DEMO',
            tipo: entrada > 0 ? 'ENTRADA_COMPRA' : 'SAIDA_VENDA',
            documentoRef: l.documento,
            historico: l.historico,
            quantidadeEntrada: entrada,
            custoUnitarioEntrada: 0,
            valorTotalEntrada: 0,
            quantidadeSaida: saida,
            custoUnitarioSaida: 0,
            valorTotalSaida: 0,
            saldoQuantidade: saldo,
            custoMedioUnitario: 0,
            saldoValorTotal: 0,
          })
        }),
      )
      const d = calcularDeficitsNegativos(movs, 'DEMO')
      const dia1 = d.dias.find((x) => x.data === '2026-10-01')
      return {
        dia: dia1?.deficit ?? 0,
        total: somarDeficitsDoDia(d),
      }
    }
    const d = produtosComDeficit.find((x) => x.codigoInventario === produtoSelecionado)
    return {
      dia: deficitDoDia(d, dias?.[dias.length - 1]?.data ?? ''),
      total: somarDeficitsDoDia(d),
    }
  }, [fonte, produtoSelecionado, produtosComDeficit, dias])

  const totalNova = useMemo(() => {
    if (!dias) return 0
    return dias.reduce((s, d) => s + calcularRegraNovaPorDia(d).aCorrigir, 0)
  }, [dias])

  return (
    <div className="sig-page">
      <PageHead
        titulo="Demonstrativo — nova regra de saldo negativo (proposta)"
        subtitulo="Compara a regra ATUAL (déficit por mergulho) com a regra NOVA pedida: saldo positivo anterior − todos os negativos em sequência do dia."
        acoes={
          <Pill tone="t-ambar">
            <FlaskConical aria-hidden="true" className="size-3.5 mr-1 inline" />
            Demonstrativo
          </Pill>
        }
      />

      <CardS className="border border-amber-300 bg-amber-50">
        <p className="text-[length:var(--fs-body)] text-amber-900">
          <strong>Este é apenas um demonstrativo.</strong> Nada mudou no ajuste real. A nova regra
          só entra em vigor se você aprovar — até lá, o Ajuste Automático, o prefill e a gravação
          continuam exatamente como estão.
        </p>
      </CardS>

      <CardS titulo="Fonte dos dados">
        <div className="flex flex-wrap items-end gap-3">
          <div className="field min-w-[220px]">
            <label className="text-[length:var(--fs-small)] font-medium" htmlFor="demo-fonte">
              Origem da sequência
            </label>
            <Select value={fonte} onValueChange={(v) => setFonte(v as 'EXEMPLO' | 'REAL')}>
              <SelectTrigger id="demo-fonte" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EXEMPLO">Exemplo (01/10/2026)</SelectItem>
                <SelectItem value="REAL" disabled={produtosComDeficit.length === 0}>
                  Dados reais do Kardex
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          {fonte === 'REAL' && produtosComDeficit.length > 0 && (
            <div className="field min-w-[260px]">
              <label className="text-[length:var(--fs-small)] font-medium" htmlFor="demo-produto">
                Produto com saldo negativo
              </label>
              <Select value={produtoSelecionado} onValueChange={setProdutoReal}>
                <SelectTrigger id="demo-produto" className="w-full">
                  <SelectValue placeholder="Escolha o produto" />
                </SelectTrigger>
                <SelectContent>
                  {produtosComDeficit.map((d) => (
                    <SelectItem key={d.codigoInventario} value={d.codigoInventario}>
                      {d.codigoInventario} — déficit atual {num(d.deficitTotal)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {fonte === 'REAL' && produtosComDeficit.length === 0 && (
            <p className="text-[length:var(--fs-small)] text-[var(--sig-muted)]">
              Nenhum produto do Kardex real tem déficit negativo hoje. Use o exemplo.
            </p>
          )}
        </div>
      </CardS>

      {dias?.map((dia) => {
        const nova = calcularRegraNovaPorDia(dia)
        const negativo = nova.aCorrigir < 0
        return (
          <div key={dia.data} className="grid gap-4 lg:grid-cols-2">
            <CardS
              titulo={`Movimentos do dia ${dataBR(`${dia.data}T12:00:00`)}`}
              sub={`Saldo antes do dia: ${num(dia.saldoAnteriorAoDia)}`}
            >
              <TabelaWrap>
                <table className="w-full text-[length:var(--fs-body)]">
                  <thead>
                    <tr>
                      <Th>#</Th>
                      <Th>Tipo</Th>
                      <Th>Documento</Th>
                      <Th className="text-right">Qtd.</Th>
                      <Th className="text-right">Saldo após</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {dia.linhas.map((l, i) => (
                      <tr key={i} className={l.saldoDepois < 0 ? 'bg-rose-50' : ''}>
                        <Td>{i + 1}</Td>
                        <Td>
                          <Pill
                            tone={
                              l.tipo === 'ENTRADA'
                                ? 't-verde'
                                : l.tipo === 'BLOQUEADA'
                                  ? 't-vermelho'
                                  : 't-accent'
                            }
                          >
                            {l.tipo === 'ENTRADA'
                              ? 'Entrada'
                              : l.tipo === 'BLOQUEADA'
                                ? 'Bloqueada'
                                : 'Saída'}
                          </Pill>
                        </Td>
                        <Td>
                          <span className="block max-w-[200px] truncate" title={l.historico}>
                            {l.documento}
                          </span>
                        </Td>
                        <TdNum>{num(l.quantidade)}</TdNum>
                        <TdNum className={l.saldoDepois < 0 ? 'text-rose-700 font-bold' : ''}>
                          {num(l.saldoDepois)}
                        </TdNum>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TabelaWrap>
            </CardS>

            <div className="grid gap-4">
              <CardS
                titulo="Regra ATUAL (em vigor)"
                sub="calcularDeficitsNegativos / somarDeficitsDoDia — soma dos mergulhos abaixo de zero."
              >
                <div className="grid gap-2 text-[length:var(--fs-body)]">
                  <div className="flex items-center justify-between rounded-xl bg-[#EFF6FF] px-3 py-2">
                    <span>Déficit do dia (mergulhos somados)</span>
                    <strong className="font-mono text-rose-700">{num(deficitAtual.dia)}</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-xl px-3 py-2 text-[var(--sig-muted)]">
                    <span>Déficit total (todos os dias)</span>
                    <strong className="font-mono">{num(deficitAtual.total)}</strong>
                  </div>
                </div>
              </CardS>

              <CardS
                titulo="Regra NOVA (proposta)"
                sub="Saldo positivo antes da sequência − TODOS os saldos negativos em sequência do dia."
              >
                <div className="grid gap-2 text-[length:var(--fs-body)]">
                  <div className="flex items-center justify-between rounded-xl bg-[#EFF6FF] px-3 py-2">
                    <span>Saldo positivo antes da sequência</span>
                    <strong className="font-mono text-[#2563EB]">+{num(nova.somaPositivos)}</strong>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#EFF6FF] px-3 py-2">
                    <span>Saldos negativos em sequência (soma)</span>
                    <strong className="font-mono text-rose-700">−{num(nova.somaNegativos)}</strong>
                  </div>
                  <div
                    className={`flex items-center justify-between rounded-xl border-2 px-3 py-3 ${
                      negativo ? 'border-rose-300 bg-rose-50' : 'border-[#2563EB] bg-[#EFF6FF]'
                    }`}
                  >
                    <span className="font-semibold">Saldo negativo a corrigir</span>
                    <strong
                      className={`font-mono text-xl ${negativo ? 'text-rose-700' : 'text-[#2563EB]'}`}
                    >
                      {num(Math.abs(nova.aCorrigir))}
                    </strong>
                  </div>
                </div>
              </CardS>
            </div>
          </div>
        )
      })}

      <CardS titulo="Resumo da proposta">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border bg-white p-4">
            <span className="text-[length:var(--fs-small)] text-[var(--sig-muted)] block">
              Regra ATUAL — déficit que o Ajuste Automático usaria hoje
            </span>
            <strong className="font-mono text-xl text-rose-700 block mt-1">
              {num(deficitAtual.total)}
            </strong>
          </div>
          <div className="rounded-2xl border-2 border-[#2563EB] bg-[#EFF6FF] p-4">
            <span className="text-[length:var(--fs-small)] text-[#2563EB] block">
              Regra NOVA — saldo negativo a corrigir (proposta)
            </span>
            <strong className="font-mono text-xl text-[#2563EB] block mt-1">
              {num(Math.abs(totalNova))}
            </strong>
          </div>
        </div>
        <p className="text-[length:var(--fs-small)] text-[var(--sig-muted)] mt-3">
          Regra nova proposta: soma dos saldos positivos do dia anteriores à primeira sequência
          negativa, menos a soma de todos os saldos negativos em sequência naquele dia — apenas o
          mergulho abaixo de zero, nunca o acumulado. O resultado é a quantidade que o ajuste
          lançaria como entrada no produto debitado.
        </p>
      </CardS>
    </div>
  )
}
