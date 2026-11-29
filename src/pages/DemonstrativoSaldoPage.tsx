// Demonstrativo — regras de saldo negativo: NOVA em vigor × antiga (referência).
//
// A regra NOVA está EM VIGOR no Ajuste Automático real: o núcleo é o MESMO
// (calcularRegraNovaDia em ajusteInventarioService, consumido via
// demonstrativoSaldoService) que alimenta a flag do Kardex e o prefill.
// A regra ANTIGA (soma dos mergulhos) aparece só como referência do que
// deixou de ser usado.
import { useMemo, useState } from 'react'
import { FlaskConical, CheckCircle2, CircleSlash } from 'lucide-react'
import { useSigef } from '@/context/SigefContext'
import type { MovimentoKardex } from '@/types/sigef'
import {
  calcularDeficitsNegativos,
  deficitDoDia,
  somarDeficitsDoDia,
} from '@/services/ajusteInventarioService'
import { PageHead, CardS, Pill, num, dataBR } from '@/components/shell'
import { TabelaWrap, Th, Td, TdNum } from '@/components/tabelaPadrao'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// ===== Linhas de movimento do demonstrativo =====

interface LinhaDemo {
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

/** Sequência de exemplo realista (CH-1040, 01/10/2026, saldo antes do dia 10):
 * entradas +30 (08:12) e +20 (14:00); saídas −55 (09:40, bloqueada), −10
 * (11:05) e −5 (16:30). Regra em vigor: saldo positivo anterior à sequência
 * (40) − saldos negativos em sequência (15+25+5+10 = 55) → 15 a corrigir. */
const EXEMPLO_DIAS: DiaDemo[] = [
  {
    data: '2026-10-01',
    saldoAnteriorAoDia: 10,
    linhas: [
      {
        tipo: 'ENTRADA',
        documento: 'NF-e 12345 · compra',
        historico: 'Entrada por compra — fornecedor Aços Sul Ltda',
        quantidade: 30,
        saldoDepois: 40,
      },
      {
        tipo: 'SAIDA',
        documento: 'NF-e 5501 · venda',
        historico: 'Saída por venda — cliente Metalúrgica Leste (exige mais do que havia)',
        quantidade: 55,
        saldoDepois: -15,
      },
      {
        tipo: 'SAIDA',
        documento: 'NF-e 5502 · venda',
        historico: 'Saída por venda — cliente Metalúrgica Leste',
        quantidade: 10,
        saldoDepois: -25,
      },
      {
        tipo: 'ENTRADA',
        documento: 'NF-e 12351 · compra',
        historico: 'Entrada por compra — fornecedor Aços Sul Ltda',
        quantidade: 20,
        saldoDepois: -5,
      },
      {
        tipo: 'SAIDA',
        documento: 'NF-e 5503 · venda',
        historico: 'Saída por venda — cliente Ferragens Centro',
        quantidade: 5,
        saldoDepois: -10,
      },
    ],
  },
]

/** Reconstrói dia a dia e linha a linha a MESMA sequência a partir de dados
 * reais do Kardex da empresa ativa. */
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
    const entrada = m.quantidadeEntrada > 0 ? m.quantidadeEntrada : 0
    const saida = m.quantidadeSaida > 0 ? m.quantidadeSaida : 0
    const saldoDepois = m.saldoQuantidade
    const linha: LinhaDemo = {
      tipo: m.bloqueadoSaldoNegativo ? 'BLOQUEADA' : entrada > 0 ? 'ENTRADA' : 'SAIDA',
      documento: m.documentoRef || '—',
      historico: m.historico,
      quantidade: entrada > 0 ? entrada : saida,
      saldoDepois,
    }
    const anterior = porDia.get(dia)
    if (!anterior) {
      porDia.set(dia, { data: dia, saldoAnteriorAoDia: saldo, linhas: [linha] })
    } else {
      anterior.linhas.push(linha)
    }
    saldo = saldo + entrada - saida
  })
  return [...porDia.values()]
}

// ===== Página =====

export default function DemonstrativoSaldoPage() {
  const { kardex, produtos } = useSigef()

  // Produtos reais com "saldo negativo a corrigir" pela REGRA EM VIGOR —
  // candidatos ao seletor "dados reais".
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

  // Regra EM VIGOR: mesmo motor do ajuste real, alimentado com o dia exibido.
  const emVigor = useMemo(() => {
    if (!dias || dias.length === 0) return { dia: 0, total: 0 }
    const movs: MovimentoKardex[] = []
    let saldo = 0
    dias.forEach((d) =>
      d.linhas.forEach((l, i) => {
        const entrada = l.tipo === 'ENTRADA' ? l.quantidade : 0
        const saida = l.tipo === 'SAIDA' ? l.quantidade : 0
        saldo = saldo + entrada - saida
        movs.push({
          id: `demo-${d.data}-${i}`,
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
    const ultimoDia = dias[dias.length - 1].data
    return {
      dia: deficitDoDia(d, ultimoDia),
      total: somarDeficitsDoDia(d),
    }
  }, [dias])

  // Referência: regra ANTIGA (soma dos mergulhos abaixo de zero) — o que o
  // ajuste real usaria se a regra nova NÃO tivesse sido aprovada.
  const referencia = useMemo(() => {
    if (!dias) return 0
    let mergulhoTotal = 0
    let saldo = 0
    dias.forEach((d) => {
      saldo = d.saldoAnteriorAoDia
      let precisavaAntes = Math.max(0, -saldo)
      d.linhas.forEach((l) => {
        const delta =
          (l.tipo === 'ENTRADA' ? l.quantidade : 0) - (l.tipo === 'SAIDA' ? l.quantidade : 0)
        saldo = saldo + delta
        const precisaDepois = Math.max(0, -saldo)
        const mergulho = precisaDepois - precisavaAntes
        if (mergulho > 1e-7) mergulhoTotal += mergulho
        precisavaAntes = precisaDepois
      })
    })
    return Number(mergulhoTotal.toFixed(6))
  }, [dias])

  return (
    <div className="sig-page">
      <PageHead
        titulo="Demonstrativo — regra de saldo negativo"
        subtitulo="Regra NOVA em vigor no Ajuste Automático: saldo positivo anterior à sequência − todos os saldos negativos em sequência do dia. A antiga (soma dos mergulhos) fica como referência."
        acoes={
          <Pill tone="t-verde">
            <CheckCircle2 aria-hidden="true" className="size-3.5 mr-1 inline" />
            Em vigor
          </Pill>
        }
      />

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
                <SelectItem value="EXEMPLO">Exemplo (CH-1040 · 01/10/2026)</SelectItem>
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
                      {d.codigoInventario} — a corrigir {num(d.deficitTotal)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {fonte === 'REAL' && produtosComDeficit.length === 0 && (
            <p className="text-[length:var(--fs-small)] text-[var(--sig-muted)]">
              Nenhum produto do Kardex real está com saldo negativo hoje. Use o exemplo.
            </p>
          )}
        </div>
      </CardS>

      {dias?.map((dia) => {
        const negativo = dia.linhas.some((l) => l.saldoDepois < 0)
        return (
          <CardS
            key={dia.data}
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
                        <span className="block max-w-[280px] truncate" title={l.historico}>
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
            {!negativo && (
              <p className="text-[length:var(--fs-small)] text-[var(--sig-muted)] mt-2">
                Este dia não tem sequência negativa — nada a corrigir nele.
              </p>
            )}
          </CardS>
        )
      })}

      <div className="grid gap-4 lg:grid-cols-2">
        <CardS
          titulo="Regra NOVA — em vigor"
          sub="Saldo positivo antes da sequência − TODOS os saldos negativos em sequência do dia. É o valor que a flag do Kardex e o prefill do ajuste já usam."
        >
          <div className="grid gap-2 text-[length:var(--fs-body)]">
            <div className="flex items-center justify-between rounded-xl border-2 border-[#2563EB] bg-[#EFF6FF] px-3 py-3">
              <span className="font-semibold">Saldo negativo a corrigir</span>
              <strong className="font-mono text-xl text-[#2563EB]">{num(emVigor.total)}</strong>
            </div>
            <div className="flex items-center justify-between rounded-xl px-3 py-2 text-[var(--sig-muted)]">
              <span>No último dia com sequência negativa</span>
              <strong className="font-mono">{num(emVigor.dia)}</strong>
            </div>
            <p className="text-[length:var(--fs-small)] text-[var(--sig-muted)]">
              No exemplo CH-1040: 40 (saldo positivo anterior) − 55 (15+25+5+10 em sequência) ={' '}
              <strong>15</strong>.
            </p>
          </div>
        </CardS>

        <CardS
          titulo="Regra ANTIGA — referência (substituída)"
          sub="Soma dos mergulhos abaixo de zero. Foi substituída e não é mais usada pelo Ajuste Automático."
        >
          <div className="grid gap-2 text-[length:var(--fs-body)]">
            <div className="flex items-center justify-between rounded-xl px-3 py-3">
              <span>Déficit pela regra antiga</span>
              <strong className="font-mono text-xl text-[var(--sig-muted)]">
                {num(referencia)}
              </strong>
            </div>
            <p className="text-[length:var(--fs-small)] text-[var(--sig-muted)] flex items-start gap-1">
              <CircleSlash aria-hidden="true" className="size-3.5 mt-0.5 shrink-0" />
              No exemplo CH-1040 daria 30 — deixou de ser usada.
            </p>
          </div>
        </CardS>
      </div>
    </div>
  )
}
