// Tela "Ajustes" — Ajuste de Inventário em Duas Pontas (SIGEF-ME)
// Filtros (período, produto, status), tabela de ajustes, dialog de novo
// ajuste (origem/destino/quantidade/motivo), estorno e razonete em T
// (partidas dobradas 3.3.9.01 / 3.3.9.02).
import { Fragment, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, FlaskConical, RotateCcw, Trash2 } from 'lucide-react'
import { useSigef } from '@/context/SigefContext'
import { useAuth } from '@/context/AuthContext'
import type { AjusteInventario } from '@/types/sigef'
import {
  montarLancamentosAjuste,
  montarRazonete,
  saldoAtualProduto,
} from '@/services/ajusteInventarioService'
import type { PrefillAjusteAutomatico, SaldoProduto } from '@/services/ajusteInventarioService'
import type { MovimentoKardex } from '@/types/sigef'
import { PageHead, CardS, Pill, brl, num, dataBR, dataHoraBR } from '@/components/shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TabelaWrap, Th, Td, TdNum, TrTotais } from '@/components/tabelaPadrao'

const hoje = () => new Date().toISOString().slice(0, 10)

function PillStatus({ status }: { status: AjusteInventario['status'] }) {
  return (
    <Pill tone={status === 'ATIVO' ? 't-verde' : 't-muted'}>
      {status === 'ATIVO' ? 'Ativo' : 'Estornado'}
    </Pill>
  )
}

/** Saldo + custo médio calculáveis para um código de inventário. */
interface InfoSaldoConta {
  temMovimentos: boolean
  saldo: SaldoProduto
}

/**
 * Mesma leitura de saldo do Kardex (saldoAtualProduto — último movimento do
 * código de inventário) marcada com a existência de movimentos, para o diálogo
 * saber diferenciar "saldo zero real" de "sem saldo calculável" (—).
 */
function infoSaldoConta(kardex: MovimentoKardex[], codigo: string): InfoSaldoConta {
  if (!codigo)
    return { temMovimentos: false, saldo: { quantidade: 0, custoMedio: 0, valorTotal: 0 } }
  const temMovimentos = kardex.some((k) => k.codigoInventario === codigo)
  return { temMovimentos, saldo: saldoAtualProduto(kardex, codigo) }
}

/** Descrição do produto do cadastro (de-para) para um código de inventário. */
function descricaoProduto(
  produtos: { codigoInventario: string; descricao: string }[],
  codigo: string,
): string {
  return produtos.find((p) => p.codigoInventario === codigo)?.descricao ?? ''
}

/**
 * Código + descrição do produto da conta, exibidos logo abaixo do campo
 * (ex.: "VB0023 — Chapa de aço…").
 */
function LinhaCodigoDescricao({ codigo, descricao }: { codigo: string; descricao: string }) {
  if (!codigo) return null
  return (
    <span
      className="block text-[length:var(--fs-small)] truncate"
      title={descricao ? `${codigo} — ${descricao}` : codigo}
    >
      {descricao ? (
        <>
          <strong>{codigo}</strong> — {descricao}
        </>
      ) : (
        <strong>{codigo}</strong>
      )}
    </span>
  )
}

/**
 * Saldo de estoque da conta exibido junto ao campo dela no diálogo de ajuste.
 * Negativo (devedor) em vermelho; credor (positivo ou zero) em azul — paleta
 * global de ação/pills. Sem saldo calculável (produto sem movimento no Kardex)
 * mostra apenas "—".
 */
function LinhaSaldoConta({ codigo, info }: { codigo: string; info: InfoSaldoConta | null }) {
  if (!codigo || !info) return null
  const negativo = info.saldo.quantidade < 0
  return (
    <span className="block text-[length:var(--fs-small)] text-[var(--sig-muted)]">
      Saldo de estoque:{' '}
      {info.temMovimentos ? (
        <strong
          className={negativo ? 'text-rose-600' : 'text-[#2563EB]'}
          title={negativo ? 'Saldo devedor (negativo)' : 'Saldo credor'}
        >
          {num(info.saldo.quantidade)}
          {negativo ? ' (devedor)' : ' (credor)'}
        </strong>
      ) : (
        <span aria-label="Saldo não calculável">—</span>
      )}
      {' · custo médio '}
      {info.temMovimentos ? brl(info.saldo.custoMedio) : '—'}
    </span>
  )
}

export default function AjustesPage() {
  const { ajustes, produtos, kardex, criarAjuste, estornarAjuste, excluirAjuste } = useSigef()
  const { temPermissao } = useAuth()
  const podeProcessar = temPermissao('acao-aprovar-ajuste')
  const navigate = useNavigate()
  const location = useLocation()

  // Prefill do Ajuste Automático vindo da flag do Kardex (location.state).
  const prefill = (location.state as { prefillAjuste?: PrefillAjusteAutomatico } | null)
    ?.prefillAjuste

  const [periodo, setPeriodo] = useState('')
  const [produtoFiltro, setProdutoFiltro] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<'TODOS' | 'ATIVO' | 'ESTORNADO'>('TODOS')
  const [dialogoAberto, setDialogoAberto] = useState(false)
  // Origem em prefill = conta/produto de crédito informada pelo usuário.
  const [origemPrefill, setOrigemPrefill] = useState('')

  // Form do novo ajuste
  const [data, setData] = useState(hoje())
  const [codigoOrigem, setCodigoOrigem] = useState('')
  const [codigoDestino, setCodigoDestino] = useState('')
  const [quantidade, setQuantidade] = useState('')
  const [motivo, setMotivo] = useState('')

  const listaFiltrada = useMemo(
    () =>
      ajustes
        .filter((a) => (periodo ? a.competencia === periodo.slice(0, 7) : true))
        .filter((a) =>
          produtoFiltro
            ? a.codigoOrigem === produtoFiltro || a.codigoDestino === produtoFiltro
            : true,
        )
        .filter((a) => (statusFiltro === 'TODOS' ? true : a.status === statusFiltro))
        .sort((a, b) =>
          a.data < b.data ? 1 : a.data > b.data ? -1 : b.criadoEm.localeCompare(a.criadoEm),
        ),
    [ajustes, periodo, produtoFiltro, statusFiltro],
  )

  const lancamentos = useMemo(() => montarLancamentosAjuste(listaFiltrada), [listaFiltrada])
  const razonete = useMemo(() => montarRazonete(lancamentos), [lancamentos])

  // Saldo de estoque das contas do diálogo: débito (destino, conhecido desde a
  // abertura — no prefill é o produto com saldo negativo do Kardex) e crédito
  // (origem, assim que o usuário escolhe). Mesmo cálculo do Kardex
  // (saldoAtualProduto — último movimento de cada código de inventário).
  const infoSaldoOrigem = useMemo<InfoSaldoConta>(
    () => infoSaldoConta(kardex, codigoOrigem),
    [kardex, codigoOrigem],
  )
  const infoSaldoDestino = useMemo<InfoSaldoConta>(
    () => infoSaldoConta(kardex, codigoDestino),
    [kardex, codigoDestino],
  )

  // Descrição do produto do cadastro (de-para) para cada conta do diálogo —
  // exibida junto ao código: "VB0023 — Chapa de aço…" no débito e no crédito.
  const descOrigem = useMemo(
    () => descricaoProduto(produtos, codigoOrigem),
    [produtos, codigoOrigem],
  )
  const descDestino = useMemo(
    () => descricaoProduto(produtos, codigoDestino),
    [produtos, codigoDestino],
  )

  const limparForm = () => {
    setData(hoje())
    setCodigoOrigem('')
    setCodigoDestino('')
    setQuantidade('')
    setMotivo('')
    setOrigemPrefill('')
  }

  const abrirDialogo = () => {
    limparForm()
    setDialogoAberto(true)
  }

  const submeter = () => {
    const qtd = Number((quantidade || '').replace(',', '.'))
    const res = criarAjuste({ data, codigoOrigem, codigoDestino, quantidade: qtd, motivo })
    if (res.ok) {
      setDialogoAberto(false)
      // Ajuste Automático: volta ao Kardex na linha do produto ajustado, para
      // o usuário seguir para a próxima flag até acabarem os saldos negativos.
      if (prefill) {
        navigate('/kardex', { state: { produtoAjustado: codigoDestino }, replace: true })
      }
    } else {
      toast.error(res.mensagem)
    }
  }

  // Prefill: abre o diálogo já montado (uma vez por navegação) — data/hora da
  // verificação, quantidade = soma dos déficits, destino travado no produto
  // debitado e histórico "Reclassificação de Produtos"; a ORIGEM (conta
  // crédito) fica livre para o usuário informar.
  const [prefillAplicado, setPrefillAplicado] = useState(false)
  useEffect(() => {
    if (!prefill || prefillAplicado) return
    setData(prefill.data)
    setCodigoDestino(prefill.produto)
    setQuantidade(String(prefill.quantidade))
    setMotivo(prefill.motivo)
    setOrigemPrefill('')
    setCodigoOrigem('')
    setPrefillAplicado(true)
    setDialogoAberto(true)
    window.history.replaceState({}, '')
  }, [prefill, prefillAplicado])

  const totalValor = listaFiltrada
    .filter((a) => a.status === 'ATIVO')
    .reduce((s, a) => s + a.valorTotal, 0)

  return (
    <div className="sig-page">
      <PageHead
        titulo="Ajustes"
        subtitulo="Ajuste de inventário em duas pontas: baixa na origem + entrada no destino, partida dobrada nas contas 3.3.9.01 / 3.3.9.02."
        acoes={
          <>
            <Button
              type="button"
              onClick={abrirDialogo}
              disabled={!podeProcessar}
              title={podeProcessar ? undefined : 'Sem permissão para processar notas'}
            >
              <ArrowLeftRight aria-hidden="true" className="size-4 mr-2" />
              Novo ajuste
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/demonstrativo-saldo')}
              title="Abre o demonstrativo da regra de saldo negativo (nova regra em vigor; a antiga fica como referência)"
            >
              <FlaskConical aria-hidden="true" className="size-4 mr-2" />
              Demonstrativo
            </Button>
          </>
        }
      />

      <CardS titulo="Filtros">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="field">
            <Label htmlFor="filtro-periodo">Período</Label>
            <Input
              id="filtro-periodo"
              type="month"
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
            />
          </div>
          <div className="field">
            <Label htmlFor="filtro-produto">Produto (origem ou destino)</Label>
            <Select
              value={produtoFiltro || 'TODOS'}
              onValueChange={(v) => setProdutoFiltro(v === 'TODOS' ? '' : v)}
            >
              <SelectTrigger id="filtro-produto" className="w-full">
                <SelectValue placeholder="Todos os produtos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos os produtos</SelectItem>
                {produtos.map((p) => (
                  <SelectItem key={p.codigoInventario} value={p.codigoInventario}>
                    {p.codigoInventario} — {p.descricao}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="field">
            <Label htmlFor="filtro-status">Status</Label>
            <Select
              value={statusFiltro}
              onValueChange={(v) => setStatusFiltro(v as typeof statusFiltro)}
            >
              <SelectTrigger id="filtro-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos</SelectItem>
                <SelectItem value="ATIVO">Ativos</SelectItem>
                <SelectItem value="ESTORNADO">Estornados</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Pill tone="t-accent">{listaFiltrada.length} ajuste(s)</Pill>
          </div>
        </div>
      </CardS>

      <CardS
        titulo="Ajustes lançados"
        sub="Saída na origem + entrada no destino, mesmo cabeçalho (data/motivo)."
      >
        <TabelaWrap>
          <table className="w-full text-[length:var(--fs-body)]">
            <thead>
              <tr>
                <Th>Data</Th>
                <Th>Origem (baixa)</Th>
                <Th>Destino (entrada)</Th>
                <Th className="text-right">Quantidade</Th>
                <Th className="text-right">Custo unit.</Th>
                <Th className="text-right">Valor total</Th>
                <Th>Motivo</Th>
                <Th>Status</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody>
              {listaFiltrada.length === 0 ? (
                <tr>
                  <Td colSpan={9}>Nenhum ajuste encontrado com os filtros atuais.</Td>
                </tr>
              ) : (
                listaFiltrada.map((a) => (
                  <tr key={a.id}>
                    <Td>{dataBR(`${a.data}T12:00:00`)}</Td>
                    <Td>
                      <strong>{a.codigoOrigem}</strong>
                      <span className="block text-[length:var(--fs-small)] text-[var(--sig-muted)]">
                        {a.descricaoOrigem}
                      </span>
                    </Td>
                    <Td>
                      <strong>{a.codigoDestino}</strong>
                      <span className="block text-[length:var(--fs-small)] text-[var(--sig-muted)]">
                        {a.descricaoDestino}
                      </span>
                    </Td>
                    <TdNum>{num(a.quantidade)}</TdNum>
                    <TdNum>{brl(a.custoUnitario)}</TdNum>
                    <TdNum>{brl(a.valorTotal)}</TdNum>
                    <Td>
                      <span title={a.motivo} className="block max-w-[220px] truncate">
                        {a.motivo}
                      </span>
                    </Td>
                    <Td>
                      <PillStatus status={a.status} />
                    </Td>
                    <Td>
                      <div className="flex justify-end gap-1.5">
                        {a.status === 'ATIVO' && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            disabled={!podeProcessar}
                            onClick={() => estornarAjuste(a.id)}
                          >
                            <RotateCcw aria-hidden="true" className="size-3.5" />
                            Estornar
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs gap-1 text-rose-600 hover:text-rose-700"
                          disabled={!podeProcessar}
                          aria-label={`Excluir ajuste de ${a.codigoOrigem} para ${a.codigoDestino}`}
                          onClick={() => excluirAjuste(a.id)}
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
            {listaFiltrada.length > 0 && (
              <tfoot>
                <TrTotais>
                  <Td>Total (ajustes ativos)</Td>
                  <Td />
                  <Td />
                  <Td />
                  <Td />
                  <TdNum>{brl(totalValor)}</TdNum>
                  <Td />
                  <Td />
                  <Td />
                </TrTotais>
              </tfoot>
            )}
          </table>
        </TabelaWrap>
      </CardS>

      <CardS
        titulo="Razonete em T — 3.3.9.01 Débito / 3.3.9.02 Crédito"
        sub="Partidas dobradas derivadas dos ajustes filtrados. Ajustes estornados mantêm o par original e o par invertido (fecham em zero)."
      >
        {razonete.length === 0 ? (
          <p className="text-sm text-[var(--sig-muted)]">Nenhuma partida lançada no período.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {razonete.map((conta) => (
              <div key={conta.contaCodigo} className="rounded-2xl border bg-white p-4">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div>
                    <strong className="text-sm">{conta.contaCodigo}</strong>
                    <span className="block text-[length:var(--fs-small)] text-[var(--sig-muted)]">
                      {conta.contaNome}
                    </span>
                  </div>
                  <Pill tone="t-accent">
                    D {brl(conta.totalDebito)} · C {brl(conta.totalCredito)}
                  </Pill>
                </div>
                <TabelaWrap>
                  <table className="w-full text-[length:var(--fs-body)]">
                    <thead>
                      <tr>
                        <Th>Data</Th>
                        <Th>Histórico</Th>
                        <Th className="text-right">Débito</Th>
                        <Th className="text-right">Crédito</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {conta.movimentos.map((m) => (
                        <tr key={m.id}>
                          <Td>{dataBR(`${m.data}T12:00:00`)}</Td>
                          <Td>
                            <span
                              className={`block max-w-[280px] truncate ${m.estorno ? 'text-rose-600' : ''}`}
                              title={m.historico}
                            >
                              {m.historico}
                            </span>
                          </Td>
                          <TdNum>{m.debito > 0 ? brl(m.debito) : '—'}</TdNum>
                          <TdNum>{m.credito > 0 ? brl(m.credito) : '—'}</TdNum>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <TrTotais>
                        <Td>Totais</Td>
                        <Td />
                        <TdNum>{brl(conta.totalDebito)}</TdNum>
                        <TdNum>{brl(conta.totalCredito)}</TdNum>
                      </TrTotais>
                    </tfoot>
                  </table>
                </TabelaWrap>
              </div>
            ))}
          </div>
        )}
      </CardS>

      <Dialog open={dialogoAberto} onOpenChange={setDialogoAberto}>
        <DialogContent className="sm:max-w-xl py-4 gap-3">
          <DialogHeader className="space-y-1">
            <DialogTitle>
              {prefill ? 'Ajuste automático — lançamento gerado' : 'Novo ajuste em duas pontas'}
            </DialogTitle>
            <DialogDescription>
              {prefill
                ? 'Débito lançado no produto com saldo negativo (conta 3.3.9.01). Resta apenas informar a conta de crédito (origem), que será creditada pelo mesmo valor.'
                : 'Baixa a quantidade no produto de origem e entra a mesma quantidade no destino, pelo custo médio real do Kardex da origem.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <div className="field">
              <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                <div className="field">
                  <Label htmlFor="ajuste-data">
                    {prefill ? 'Data/hora da verificação' : 'Data do ajuste'}
                  </Label>
                  <Input
                    id="ajuste-data"
                    type="date"
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                    autoComplete="off"
                    className="h-8"
                  />
                </div>
                {prefill ? (
                  <span className="text-[length:var(--fs-small)] text-[var(--sig-muted)] pb-1">
                    Hora da verificação: {prefill.hora}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="field">
                <Label htmlFor="ajuste-origem">
                  {prefill ? 'Conta de crédito (informe)' : 'Origem (baixa)'}
                </Label>
                <Select value={codigoOrigem || 'ESCOLHA'} onValueChange={setCodigoOrigem}>
                  <SelectTrigger id="ajuste-origem" className="w-full">
                    <SelectValue
                      placeholder={prefill ? 'Informe a conta de crédito' : 'Produto de origem'}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ESCOLHA" disabled>
                      {prefill ? 'Conta de crédito' : 'Produto de origem'}
                    </SelectItem>
                    {produtos.map((p) => (
                      <SelectItem key={p.codigoInventario} value={p.codigoInventario}>
                        {p.codigoInventario} — {p.descricao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {codigoOrigem ? (
                  <Fragment key="info-origem">
                    <LinhaCodigoDescricao codigo={codigoOrigem} descricao={descOrigem} />
                    <LinhaSaldoConta codigo={codigoOrigem} info={infoSaldoOrigem} />
                  </Fragment>
                ) : null}
              </div>
              <div className="field">
                <Label htmlFor="ajuste-destino">
                  {prefill ? 'Débito gerado (produto do Kardex)' : 'Destino (entrada)'}
                </Label>
                <Select
                  value={codigoDestino || 'ESCOLHA'}
                  onValueChange={setCodigoDestino}
                  disabled={!!prefill}
                >
                  <SelectTrigger id="ajuste-destino" className="w-full">
                    <SelectValue placeholder="Produto de destino" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ESCOLHA" disabled>
                      Produto de destino
                    </SelectItem>
                    {produtos.map((p) => (
                      <SelectItem key={p.codigoInventario} value={p.codigoInventario}>
                        {p.codigoInventario} — {p.descricao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {codigoDestino ? (
                  <Fragment key="info-destino">
                    <LinhaCodigoDescricao codigo={codigoDestino} descricao={descDestino} />
                    <LinhaSaldoConta codigo={codigoDestino} info={infoSaldoDestino} />
                  </Fragment>
                ) : null}
              </div>
            </div>
            <div className="field">
              <Label htmlFor="ajuste-qtd">Quantidade</Label>
              <Input
                id="ajuste-qtd"
                type="text"
                inputMode="decimal"
                value={quantidade}
                onChange={(e) => setQuantidade(e.target.value)}
                autoComplete="off"
                placeholder="Ex.: 10"
                className="h-8"
              />
              {prefill ? (
                <span className="text-[length:var(--fs-mini)] text-[var(--sig-muted)] leading-snug">
                  Quantidade = saldo negativo a corrigir (regra em vigor: saldo positivo anterior −
                  saldos negativos em sequência do dia).
                </span>
              ) : null}
            </div>
            <div className="field">
              <Label htmlFor="ajuste-motivo">Motivo</Label>
              <Textarea
                id="ajuste-motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                rows={1}
                placeholder="Ex.: sucatamento de itens avariados"
                className="min-h-8 py-1"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDialogoAberto(false)}
            >
              Cancelar
            </Button>
            <Button type="button" size="sm" onClick={submeter} disabled={!podeProcessar}>
              {prefill ? 'Gravar ajuste' : 'Lançar ajuste'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
