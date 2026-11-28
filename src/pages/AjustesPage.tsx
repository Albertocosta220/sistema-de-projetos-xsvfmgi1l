// Tela "Ajustes" — Ajuste de Inventário em Duas Pontas (SIGEF-ME)
// Filtros (período, produto, status), tabela de ajustes, dialog de novo
// ajuste (origem/destino/quantidade/motivo), estorno e razonete em T
// (partidas dobradas 3.3.9.01 / 3.3.9.02).
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeftRight, RotateCcw, Trash2 } from 'lucide-react'
import { useSigef } from '@/context/SigefContext'
import { useAuth } from '@/context/AuthContext'
import type { AjusteInventario } from '@/types/sigef'
import {
  montarLancamentosAjuste,
  montarRazonete,
  saldoAtualProduto,
} from '@/services/ajusteInventarioService'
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

export default function AjustesPage() {
  const { ajustes, produtos, kardex, criarAjuste, estornarAjuste, excluirAjuste } = useSigef()
  const { temPermissao } = useAuth()
  const podeProcessar = temPermissao('acao-aprovar-ajuste')

  const [periodo, setPeriodo] = useState('')
  const [produtoFiltro, setProdutoFiltro] = useState('')
  const [statusFiltro, setStatusFiltro] = useState<'TODOS' | 'ATIVO' | 'ESTORNADO'>('TODOS')
  const [dialogoAberto, setDialogoAberto] = useState(false)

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

  const saldoOrigem = saldoAtualProduto(kardex, codigoOrigem)

  const limparForm = () => {
    setData(hoje())
    setCodigoOrigem('')
    setCodigoDestino('')
    setQuantidade('')
    setMotivo('')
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
    } else {
      toast.error(res.mensagem)
    }
  }

  const totalValor = listaFiltrada
    .filter((a) => a.status === 'ATIVO')
    .reduce((s, a) => s + a.valorTotal, 0)

  return (
    <div className="sig-page">
      <PageHead
        eyebrow="Operacional"
        titulo="Ajustes"
        subtitulo="Ajuste de inventário em duas pontas: baixa na origem + entrada no destino, partida dobrada nas contas 3.3.9.01 / 3.3.9.02."
        acoes={
          <Button
            type="button"
            onClick={abrirDialogo}
            disabled={!podeProcessar}
            title={podeProcessar ? undefined : 'Sem permissão para processar notas'}
          >
            <ArrowLeftRight aria-hidden="true" className="size-4 mr-2" />
            Novo ajuste
          </Button>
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
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Novo ajuste em duas pontas</DialogTitle>
            <DialogDescription>
              Baixa a quantidade no produto de origem e entra a mesma quantidade no destino, pelo
              custo médio real do Kardex da origem.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            <div className="field">
              <Label htmlFor="ajuste-data">Data do ajuste</Label>
              <Input
                id="ajuste-data"
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="field">
                <Label htmlFor="ajuste-origem">Origem (baixa)</Label>
                <Select value={codigoOrigem || 'ESCOLHA'} onValueChange={setCodigoOrigem}>
                  <SelectTrigger id="ajuste-origem" className="w-full">
                    <SelectValue placeholder="Produto de origem" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ESCOLHA" disabled>
                      Produto de origem
                    </SelectItem>
                    {produtos.map((p) => (
                      <SelectItem key={p.codigoInventario} value={p.codigoInventario}>
                        {p.codigoInventario} — {p.descricao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="field">
                <Label htmlFor="ajuste-destino">Destino (entrada)</Label>
                <Select value={codigoDestino || 'ESCOLHA'} onValueChange={setCodigoDestino}>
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
              />
              {codigoOrigem ? (
                <span className="text-[length:var(--fs-small)] text-[var(--sig-muted)]">
                  Saldo atual de {codigoOrigem}: {num(saldoOrigem.quantidade)} · custo médio{' '}
                  {brl(saldoOrigem.custoMedio)}
                </span>
              ) : null}
            </div>
            <div className="field">
              <Label htmlFor="ajuste-motivo">Motivo</Label>
              <Textarea
                id="ajuste-motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                rows={2}
                placeholder="Ex.: sucatamento de itens avariados"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogoAberto(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={submeter} disabled={!podeProcessar}>
              Lançar ajuste
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
