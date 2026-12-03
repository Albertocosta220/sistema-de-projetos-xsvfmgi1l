import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { MES_TODOS, SeletorMes, mesesDisponiveis, mesDaData } from '@/components/SeletorMes'
import { useSigef } from '@/context/SigefContext'
import { useAuth } from '@/context/AuthContext'
import { AlertOctagon, Download, FileSpreadsheet, Filter, RotateCcw, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Table, TableBody, TableHeader, TableRow } from '@/components/ui/table'
import {
  TabelaWrap,
  Td,
  TdNum,
  Th,
  TrTotais,
  TdTotal,
  TrVazio,
  Valor,
} from '@/components/tabelaPadrao'
import { Pill, dataHoraBR, num, brl } from '@/components/shell'
import {
  calcularDeficitsNegativos,
  dataHoraVerificacaoAgora,
  montarMotivoReclassificacao,
  somarDeficitsDoDia,
} from '@/services/ajusteInventarioService'

/** Rótulos curtos para a coluna fixa "Situação" — a pill nunca estoura os
 * 116px da coluna nem empurra as demais. */
const ROTULO_TIPO: Record<string, string> = {
  ENTRADA_COMPRA: 'Entrada',
  SAIDA_VENDA: 'Saída',
  AJUSTE_INVENTARIO_ENTRADA: 'Ajuste (+)',
  AJUSTE_INVENTARIO_SAIDA: 'Ajuste (−)',
}

export default function KardexPage() {
  const { produtos, kardex, cancelarNFe, reprocessarNotas, recalcularKardex } = useSigef()
  const { temPermissao } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Seletor de mês (pedido do usuário): filtra o extrato pelo mês; "TODOS"
  // mostra o histórico inteiro. Atualizar mês/ano reaproveita o motor
  // cronológico do Kardex (recalcularKardex do contexto).
  const [mesFiltro, setMesFiltro] = useState<string>(MES_TODOS)
  const [atualizando, setAtualizando] = useState(false)

  const executarAtualizacao = (alcance: 'mes' | 'ano') => {
    setAtualizando(true)
    try {
      recalcularKardex()
      toast.success(
        alcance === 'mes'
          ? `Kardex recalculado — lançamentos de ${mesFiltro} atualizados.`
          : `Kardex recalculado — ano ${mesFiltro.slice(0, 4)} inteiro atualizado.`,
      )
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('[SIGEF] atualização do kardex falhou:', e)
      toast.error('Falha ao recalcular o Kardex. Veja o console para detalhes.')
    } finally {
      setAtualizando(false)
    }
  }

  const movsDoMes = kardex.filter(
    (m) => mesFiltro === MES_TODOS || mesDaData(m.dataMovimento) === mesFiltro,
  )

  // Filtro por produto
  const [produtoSelecionado, setProdutoSelecionado] = useState<string>(
    produtos[0]?.codigoInventario || 'TODOS',
  )

  const movsFiltrados = movsDoMes.filter((m) => {
    if (produtoSelecionado === 'TODOS') return true
    return m.codigoInventario === produtoSelecionado
  })

  // Produto em destaque
  const prodAtual = produtos.find((p) => p.codigoInventario === produtoSelecionado)

  // Estatísticas do produto selecionado
  const ultimoMov = movsFiltrados[movsFiltrados.length - 1]
  const saldoQtdAtual = ultimoMov ? ultimoMov.saldoQuantidade : 0
  const custoMedioAtual = ultimoMov ? ultimoMov.custoMedioUnitario : 0
  const saldoValorAtual = ultimoMov ? ultimoMov.saldoValorTotal : 0

  const saidasBloqueadasProd = movsFiltrados.filter((m) => m.bloqueadoSaldoNegativo).length

  // Totais do extrato exibido (respeitam o filtro de produto): entradas e saídas
  // somadas; saldo final = último movimento. Bloqueadas/estornadas não somam valor.
  const totQtdEntrada = movsFiltrados.reduce((s, m) => s + (m.quantidadeEntrada || 0), 0)
  const totValorEntrada = movsFiltrados.reduce((s, m) => s + (m.valorTotalEntrada || 0), 0)
  const totQtdSaida = movsFiltrados.reduce((s, m) => s + (m.quantidadeSaida || 0), 0)
  const totValorSaida = movsFiltrados.reduce((s, m) => s + (m.valorTotalSaida || 0), 0)

  // Ajuste automático: déficits por produto a partir do Kardex real, pela
  // REGRA NOVA (em vigor): por dia, saldo positivo anterior à sequência
  // negativa − todos os saldos negativos em sequência do dia; deficitTotal
  // soma os dias com sequência negativa. IMPORTANTE: o motor CLAMPA o saldo
  // físico a zero (saída que mergulharia abaixo de zero vira linha BLOQUEADA
  // — Regra A03), então o "saldo negativo" real é o DÉFICIT VIRTUAL
  // (entradas − saídas, incluindo as bloqueadas) — é esse valor, e não o
  // saldoQuantidade clampado, que marca o produto com saldo negativo.
  const deficits = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calcularDeficitsNegativos>>()
    ;(produtoSelecionado === 'TODOS'
      ? produtos
      : produtos.filter((p) => p.codigoInventario === produtoSelecionado)
    ).forEach((p) => {
      map.set(p.codigoInventario, calcularDeficitsNegativos(kardex, p.codigoInventario))
    })
    return map
  }, [kardex, produtos, produtoSelecionado])

  // Produtos com déficit virtual (saldo negativo real) e SEM regra "Não
  // vincular estoque" — que por definição não entram no Kardex.
  const produtosComDeficit = useMemo(() => {
    const set = new Set<string>()
    deficits.forEach((d, codigo) => {
      if (d.deficitTotal > 0.0001) set.add(codigo)
    })
    return set
  }, [deficits])

  const produtoComDeficit =
    produtoSelecionado !== 'TODOS' && produtosComDeficit.has(produtoSelecionado)
      ? produtoSelecionado
      : ''

  const podeAjustar = temPermissao('acao-aprovar-ajuste')

  /**
   * Volta do ajuste gravado: rola até a ÚLTIMA linha do produto ajustado e a
   * destaca por alguns segundos, para o usuário seguir para a próxima flag.
   */
  const produtoAjustado = (location.state as { produtoAjustado?: string } | null)?.produtoAjustado
  const [destaqueProduto, setDestaqueProduto] = useState('')
  useEffect(() => {
    if (!produtoAjustado) return
    setDestaqueProduto(produtoAjustado)
    window.history.replaceState({}, '')
    const rolagem = window.setTimeout(() => {
      const linhas = document.querySelectorAll<HTMLElement>(
        `[data-produto-kardex="${produtoAjustado}"]`,
      )
      linhas[linhas.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 150)
    const limpar = window.setTimeout(() => setDestaqueProduto(''), 6000)
    return () => {
      window.clearTimeout(rolagem)
      window.clearTimeout(limpar)
    }
  }, [produtoAjustado])

  /** Última linha (id) de cada produto no Kardex — usada para exibir a flag
   * também na linha final do produto, não só nas linhas bloqueadas. */
  const ultimaLinhaPorProduto = useMemo(() => {
    const map = new Map<string, string>()
    kardex.forEach((m) => map.set(m.codigoInventario, m.id))
    return map
  }, [kardex])

  /** Envia o prefill de ajuste automático para a tela /ajustes. */
  const irParaAjusteAutomatico = (codigo: string) => {
    const d = deficits.get(codigo)
    // Saldo negativo REAL = déficit virtual (entradas − saídas, inclusive as
    // bloqueadas); o saldoQuantidade do motor fica clampado em zero.
    if (!d || d.deficitTotal <= 0.0001) {
      toast.info('Este produto não está mais com saldo negativo no Kardex.')
      return
    }
    // Valor do ajuste = "saldo negativo a corrigir" (REGRA NOVA, em vigor):
    // por dia, saldo positivo anterior − negativos em sequência; somado
    // entre os dias com sequência negativa do produto.
    const quantidade = somarDeficitsDoDia(d)
    if (!(quantidade > 0)) {
      toast.info('Nenhum saldo negativo a ajustar para este produto.')
      return
    }
    const { data, hora } = dataHoraVerificacaoAgora()
    navigate('/ajustes', {
      state: {
        prefillAjuste: {
          produto: codigo,
          data,
          hora,
          quantidade: Number(quantidade.toFixed(2)),
          motivo: montarMotivoReclassificacao(`${data} ${hora}`),
        },
      },
    })
  }

  // Exportar extrato Kardex em CSV
  const exportarKardexCsv = () => {
    const cabecalho = [
      'Data Movimento',
      'Codigo Produto',
      'Tipo Operacao',
      'Documento',
      'Historico',
      'Qtd Entrada',
      'Custo Unit Entrada',
      'Valor Total Entrada',
      'Qtd Saida',
      'Custo Unit Saida',
      'Valor Total Saida',
      'Saldo Quantidade',
      'Custo Medio Ponderado',
      'Saldo Valor Total',
    ]

    const linhas = movsFiltrados.map((m) => [
      `"${m.dataMovimento}"`,
      `"${m.codigoInventario}"`,
      `"${m.tipo}"`,
      `"${m.documentoRef}"`,
      `"${m.historico}"`,
      m.quantidadeEntrada.toFixed(4).replace('.', ','),
      m.custoUnitarioEntrada.toFixed(4).replace('.', ','),
      m.valorTotalEntrada.toFixed(2).replace('.', ','),
      m.quantidadeSaida.toFixed(4).replace('.', ','),
      m.custoUnitarioSaida.toFixed(4).replace('.', ','),
      m.valorTotalSaida.toFixed(2).replace('.', ','),
      m.saldoQuantidade.toFixed(4).replace('.', ','),
      m.custoMedioUnitario.toFixed(4).replace('.', ','),
      m.saldoValorTotal.toFixed(2).replace('.', ','),
    ])

    const csvContent =
      '\uFEFF' + [cabecalho.join(';'), ...linhas.map((l) => l.join(';'))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kardex_${produtoSelecionado}_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  return (
    <div className="space-y-3">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-tight text-slate-900">
            Kardex Fiscal — Custo Médio Ponderado (CMP)
          </h1>
          <p className="text-xs text-slate-500 max-w-[70ch]">
            Extrato cronológico com replay de movimentações, dedução de tributos, bloqueio de saídas
            negativas e recálculo após estorno
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <SeletorMes
            valor={mesFiltro}
            onValor={setMesFiltro}
            opcoes={mesesDisponiveis(kardex.map((k) => k.dataMovimento || ''))}
            onAtualizarMes={() => executarAtualizacao('mes')}
            onAtualizarAno={() => executarAtualizacao('ano')}
            ocupado={atualizando}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={reprocessarNotas}
            className="text-xs flex items-center gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            <span>Recalcular Kardex</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={exportarKardexCsv}
            className="text-xs flex items-center gap-1.5"
          >
            <Download className="size-3.5" />
            <span>Exportar CSV</span>
          </Button>
        </div>
      </div>

      {/* Barra de Filtro e Resumo do Produto */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Filter className="size-4 text-slate-500 shrink-0" />
          <div className="w-full sm:w-72">
            <Select value={produtoSelecionado} onValueChange={setProdutoSelecionado}>
              <SelectTrigger className="text-xs font-medium" aria-label="Filtrar por produto">
                <SelectValue placeholder="Selecione o produto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS" className="text-xs font-bold">
                  Todos os Produtos (Visão Geral)
                </SelectItem>
                {produtos.map((p) => (
                  <SelectItem
                    key={p.codigoInventario}
                    value={p.codigoInventario}
                    className="text-xs"
                  >
                    <span className="font-mono font-bold text-blue-700 mr-2">
                      {p.codigoInventario}
                    </span>
                    <span>{p.descricao.substring(0, 35)}...</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {prodAtual && produtoSelecionado !== 'TODOS' && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
            <div>
              <span className="block text-[var(--sig-muted)]">Saldo físico</span>
              <strong className="text-slate-900 font-mono tabular-nums text-sm">
                {num(saldoQtdAtual, 3)} {prodAtual.unidade}
              </strong>
            </div>

            <div>
              <span className="block text-[var(--sig-muted)]">Custo médio vigente</span>
              <strong className="text-blue-700 font-mono tabular-nums text-sm">
                {brl(custoMedioAtual)}
              </strong>
            </div>

            <div>
              <span className="block text-[var(--sig-muted)]">Valor total escriturado</span>
              <strong className="text-slate-900 font-mono tabular-nums text-sm">
                {brl(saldoValorAtual)}
              </strong>
            </div>

            {produtoComDeficit && (
              <Button
                type="button"
                size="sm"
                className="h-7 text-xs gap-1.5"
                disabled={!temPermissao('acao-aprovar-ajuste')}
                onClick={() => irParaAjusteAutomatico(produtoComDeficit)}
              >
                <Wand2 aria-hidden="true" className="size-3.5" />
                Ajustar automaticamente
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Alerta de Saídas Bloqueadas */}
      {saidasBloqueadasProd > 0 && (
        <div
          role="alert"
          className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-900"
        >
          <AlertOctagon className="size-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm">
            <span className="font-bold">
              Atenção: identificada(s) {saidasBloqueadasProd} tentativa(s) de saída com saldo
              insuficiente (Regra A03)!
            </span>
            <p className="text-rose-800 mt-0.5">
              Conforme Parecer Normativo CST nº 26/1976 e RIR/2018 Art. 304, estoques fiscais não
              podem operar com saldo negativo. As saídas excedentes foram bloqueadas no Kardex e
              impedem o encerramento do inventário.
            </p>
          </div>
        </div>
      )}

      {/* Tabela do Kardex */}
      <Card className="border-slate-200 py-3 gap-2">
        <CardHeader className="px-4 pt-2 pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <FileSpreadsheet className="size-4 text-blue-700" />
            Extrato de movimentações cronológicas ({movsFiltrados.length} lançamentos)
          </CardTitle>
          <CardDescription className="text-xs">
            Cada entrada recalcula o Custo Médio Unitário com base no valor líquido de tributos
            recuperáveis. Cada saída baixa quantidade mantendo o custo médio ponderado.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <TabelaWrap className="kardex-wrap">
            {/* min-width garante colunas legíveis; o .kardex-wrap concentra a
                rolagem (vertical e horizontal) e sustenta o cabeçalho sticky. */}
            <Table className="kardex-tabela min-w-[900px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <Th className="w-[84px]">Data / hora</Th>
                  <Th className="w-[92px]">Produto</Th>
                  <Th className="w-[112px]">Doc</Th>
                  <Th className="w-[116px] min-w-[116px] max-w-[116px]">Situação</Th>
                  <Th>Histórico do movimento</Th>
                  <Th className="text-right bg-emerald-50/50">Qtd entrada</Th>
                  <Th className="text-right bg-emerald-50/50">Custo unit</Th>
                  <Th className="text-right bg-emerald-50/50">Total entrada</Th>
                  <Th className="text-right bg-blue-50/50">Qtd saída</Th>
                  <Th className="text-right bg-blue-50/50">Total saída</Th>
                  <Th className="text-right bg-slate-100">Saldo físico</Th>
                  <Th className="text-right bg-slate-100 text-blue-800">Custo médio (CMP)</Th>
                  <Th className="text-right bg-slate-100">Saldo valor total</Th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movsFiltrados.length === 0 ? (
                  <TrVazio
                    colSpan={13}
                    mensagem="Nenhuma movimentação para o produto selecionado."
                    acao="Importe uma NF-e em Importar, ou selecione “Todos os Produtos” para ver a visão geral."
                  />
                ) : (
                  movsFiltrados.map((m) => {
                    const isEntrada =
                      m.tipo === 'ENTRADA_COMPRA' || m.tipo === 'AJUSTE_INVENTARIO_ENTRADA'
                    const isSaida = m.tipo === 'SAIDA_VENDA' || m.tipo === 'AJUSTE_INVENTARIO_SAIDA'
                    const isBloqueado = m.bloqueadoSaldoNegativo
                    const isEstornado = m.estornado
                    // Linha com saldo negativo: destaque + flag clicável.
                    // Saldo negativo REAL = déficit virtual do produto
                    // (deficitTotal pela REGRA NOVA — em vigor), porque o
                    // motor clampa o saldoQuantidade a zero. A flag aparece
                    // na(s) linha(s) bloqueada(s) (onde o déficit nasceu) e
                    // na última linha do produto — é ela que o usuário vê ao
                    // rolar o extrato.
                    const deficitProd = deficits.get(m.codigoInventario)
                    const saldoNegativo =
                      produtosComDeficit.has(m.codigoInventario) &&
                      (m.bloqueadoSaldoNegativo ||
                        ultimaLinhaPorProduto.get(m.codigoInventario) === m.id)
                    const emDestaque = destaqueProduto === m.codigoInventario

                    return (
                      <TableRow
                        key={m.id}
                        data-produto-kardex={m.codigoInventario}
                        className={
                          emDestaque
                            ? 'bg-[#EFF6FF] ring-2 ring-inset ring-[#2563EB]'
                            : saldoNegativo
                              ? 'bg-amber-50 hover:bg-amber-100 border-l-4 border-l-amber-500'
                              : isBloqueado
                                ? 'bg-rose-50/80 hover:bg-rose-100/80 border-l-4 border-l-rose-600'
                                : isEstornado
                                  ? 'bg-slate-100/60 line-through text-slate-400'
                                  : isEntrada
                                    ? 'hover:bg-emerald-50/30'
                                    : 'hover:bg-blue-50/30'
                        }
                      >
                        {/* Data */}
                        <Td className="whitespace-nowrap font-mono tabular-nums text-[var(--sig-muted)]">
                          {dataHoraBR(m.dataMovimento)}
                        </Td>

                        {/* Produto */}
                        <Td
                          className="max-w-[92px] truncate font-mono font-bold text-blue-800"
                          title={m.codigoInventario}
                        >
                          {m.codigoInventario}
                        </Td>

                        {/* Documento */}
                        <Td
                          className="max-w-[112px] truncate whitespace-nowrap"
                          title={m.documentoRef}
                        >
                          <span className="block truncate font-semibold text-slate-800">
                            {m.documentoRef}
                          </span>
                        </Td>

                        {/* Situação: coluna de largura FIXA — flag clicável
                            (abre o Ajuste Automático já preenchido) ou pill do
                            tipo; nunca empurra nem quebra as outras colunas. */}
                        <Td className="w-[116px] min-w-[116px] max-w-[116px] whitespace-nowrap">
                          {saldoNegativo ? (
                            <button
                              type="button"
                              aria-label={`Ajustar automaticamente o saldo negativo de ${m.codigoInventario} (a corrigir ${num(somarDeficitsDoDia(deficitProd), 2)})`}
                              title={`Saldo negativo — clique para ajustar automaticamente (saldo negativo a corrigir: ${num(somarDeficitsDoDia(deficitProd), 2)})`}
                              disabled={!podeAjustar}
                              className="kardex-flag motion-reduce:transition-none"
                              onClick={() => irParaAjusteAutomatico(m.codigoInventario)}
                            >
                              <Wand2 aria-hidden="true" className="size-3 shrink-0" />
                              <span className="kardex-flag-text">
                                Saldo neg. · {num(somarDeficitsDoDia(deficitProd), 2)}
                              </span>
                            </button>
                          ) : (
                            <Pill
                              tone={isBloqueado ? 't-vermelho' : isEntrada ? 't-verde' : 't-accent'}
                            >
                              {isBloqueado ? 'Bloqueado' : ROTULO_TIPO[m.tipo] || m.tipo}
                            </Pill>
                          )}
                        </Td>

                        {/* Histórico */}
                        <Td className="max-w-[180px] truncate text-slate-700" title={m.historico}>
                          {m.historico}
                        </Td>

                        {/* Entrada */}
                        <TdNum className="bg-emerald-50/30 text-emerald-800">
                          {m.quantidadeEntrada > 0 ? num(m.quantidadeEntrada, 2) : '—'}
                        </TdNum>
                        <TdNum className="bg-emerald-50/30 text-slate-600">
                          {m.custoUnitarioEntrada > 0 ? num(m.custoUnitarioEntrada, 4) : '—'}
                        </TdNum>
                        <TdNum className="bg-emerald-50/30 font-bold text-emerald-900">
                          {m.valorTotalEntrada > 0 ? brl(m.valorTotalEntrada) : '—'}
                        </TdNum>

                        {/* Saída */}
                        <TdNum
                          className={`bg-blue-50/30 ${isBloqueado ? 'text-rose-700 font-bold' : 'text-blue-800'}`}
                        >
                          {m.quantidadeSaida > 0 ? num(m.quantidadeSaida, 2) : '—'}
                        </TdNum>
                        <TdNum className="bg-blue-50/30 font-bold text-blue-900">
                          {m.valorTotalSaida > 0 ? brl(m.valorTotalSaida) : '—'}
                        </TdNum>

                        {/* Saldo resultante CMP */}
                        <TdNum
                          className={`bg-slate-50 font-bold ${
                            saldoNegativo ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          <Valor v={m.saldoQuantidade} fmt={(n) => num(n, 2)} />
                        </TdNum>
                        <TdNum className="bg-slate-50 font-bold text-blue-900">
                          {brl(m.custoMedioUnitario)}
                        </TdNum>
                        <TdNum className="bg-slate-50 font-bold text-slate-900">
                          <Valor v={m.saldoValorTotal} fmt={brl} />
                        </TdNum>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
              {movsFiltrados.length > 0 && (
                <TrTotais colSpan={4} titulo={`Totais do extrato (${movsFiltrados.length})`}>
                  <TdNum className="bg-emerald-50/50 text-emerald-800">
                    {num(totQtdEntrada, 3)}
                  </TdNum>
                  <TdNum className="bg-emerald-50/50" />
                  <TdNum className="bg-emerald-50/50 font-bold text-emerald-900">
                    {brl(totValorEntrada)}
                  </TdNum>
                  <TdNum className="bg-blue-50/50 text-blue-800">{num(totQtdSaida, 3)}</TdNum>
                  <TdNum className="bg-blue-50/50 font-bold text-blue-900">
                    {brl(totValorSaida)}
                  </TdNum>
                  <TdNum className="bg-slate-100">{num(saldoQtdAtual, 3)}</TdNum>
                  <TdNum className="bg-slate-100 font-bold text-blue-900">
                    {brl(custoMedioAtual)}
                  </TdNum>
                  <TdNum className="bg-slate-100 font-bold">
                    <Valor v={saldoValorAtual} fmt={brl} />
                  </TdNum>
                  <TdTotal valor={saldoValorAtual} fmt={brl} />
                </TrTotais>
              )}
            </Table>
          </TabelaWrap>
        </CardContent>
      </Card>
    </div>
  )
}
