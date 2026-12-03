import { useMemo, useState } from 'react'
import { ChevronRight, Filter, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  analisarArquivoSped,
  LAYOUT_C100,
  LAYOUT_C170,
  LAYOUT_C190,
  LAYOUT_C990,
  LAYOUT_H005,
  LAYOUT_H010,
  LAYOUT_K200,
  LAYOUT_REGISTRO,
} from '@/services/spedLeiaute'

interface Props {
  arquivoSpedTxt: string
  codigosCatalogo: Set<string>
}

/**
 * Visualizador registro a registro do arquivo SPED TXT gerado: lista clicável
 * de linhas, e o detalhe campo a campo conforme o leiaute EFD (nome do campo,
 * posição inicial/final, valor da linha). Filtro por descrição do produto no
 * cabeçalho; linha em azul quando o COD_ITEM está no catálogo de produtos.
 */
export function VisualizadorSped({ arquivoSpedTxt, codigosCatalogo }: Props) {
  const [filtroDescricao, setFiltroDescricao] = useState('')
  const [selecionado, setSelecionado] = useState<number | null>(null)

  const registros = useMemo(() => analisarArquivoSped(arquivoSpedTxt), [arquivoSpedTxt])

  const filtrados = useMemo(() => {
    const termo = filtroDescricao.trim().toLowerCase()
    if (!termo) return registros
    return registros.filter(
      (r) =>
        r.descricaoProduto.toLowerCase().includes(termo) ||
        r.registro.toLowerCase().includes(termo) ||
        r.codItem.toLowerCase().includes(termo),
    )
  }, [registros, filtroDescricao])

  const atual = selecionado !== null ? registros[selecionado] : undefined
  const layout =
    atual?.registro === 'C100'
      ? LAYOUT_C100
      : atual?.registro === 'C170'
        ? LAYOUT_C170
        : atual?.registro === 'C190'
          ? LAYOUT_C190
          : atual?.registro === 'H005'
            ? LAYOUT_H005
            : atual?.registro === 'H010'
              ? LAYOUT_H010
              : atual?.registro === 'K200'
                ? LAYOUT_K200
                : atual?.registro === 'C990'
                  ? LAYOUT_C990
                  : LAYOUT_REGISTRO

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
          <Input
            value={filtroDescricao}
            onChange={(e) => setFiltroDescricao(e.target.value)}
            placeholder="Filtrar pela descrição do produto, código ou registro…"
            className="pl-8 h-8 text-xs"
            aria-label="Filtrar registros pela descrição do produto"
          />
          {filtroDescricao && (
            <button
              type="button"
              onClick={() => setFiltroDescricao('')}
              aria-label="Limpar filtro de descrição"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <span className="text-[11px] text-slate-500" role="status">
          {filtrados.length} de {registros.length} registros
        </span>
      </div>

      <div className="overflow-auto max-h-[440px] rounded-lg border border-slate-200">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-slate-50">
            <TableRow className="text-xs">
              <TableHead className="w-[36px]">#</TableHead>
              <TableHead className="w-[90px]">Registro</TableHead>
              <TableHead>Conteúdo resumido</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-xs text-slate-500 py-6">
                  Nenhum registro corresponde ao filtro informado.
                </TableCell>
              </TableRow>
            )}
            {filtrados.map((r) => {
              const idxGlobal = registros.indexOf(r)
              const azulCatalogo = r.registro === 'C170' && codigosCatalogo.has(r.codItem)
              return (
                <TableRow
                  key={idxGlobal}
                  data-registro={r.registro}
                  className={
                    azulCatalogo
                      ? 'bg-[#EFF6FF] text-xs cursor-pointer hover:bg-blue-100'
                      : r.registro === 'C170' && r.codItem
                        ? 'text-xs cursor-pointer hover:bg-slate-50'
                        : 'text-xs cursor-pointer hover:bg-slate-50'
                  }
                  onClick={() => setSelecionado(idxGlobal)}
                >
                  <TableCell className="font-mono text-[10px] text-slate-400">
                    {idxGlobal + 1}
                  </TableCell>
                  <TableCell>
                    <span className="font-mono font-bold text-blue-800">|{r.registro}|</span>
                  </TableCell>
                  <TableCell className="font-mono text-[11px] truncate max-w-[520px]">
                    {r.linha.length > 120 ? r.linha.slice(0, 120) + '…' : r.linha}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={selecionado !== null} onOpenChange={(open) => !open && setSelecionado(null)}>
        <DialogContent className="max-w-3xl max-h-[85dvh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm">
              <span className="font-mono font-bold text-blue-800">|{atual?.registro}|</span>
              <span className="text-slate-500 text-xs">
                Linha {selecionado !== null ? selecionado + 1 : '—'} do arquivo ·{' '}
                {atual?.campos.length ?? 0} campos
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Detalhe campo a campo conforme o leiaute EFD-ICMS/IPI (Guia Prático): posição
              inicial/final, conteúdo da linha.
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-auto -mx-1 px-1">
            <Table>
              <TableHeader className="sticky top-0 bg-white">
                <TableRow className="text-xs">
                  <TableHead className="w-[46px]">#</TableHead>
                  <TableHead className="w-[110px]">Campo</TableHead>
                  <TableHead>Descrição (leiaute)</TableHead>
                  <TableHead className="w-[80px] text-right">Início</TableHead>
                  <TableHead className="w-[80px] text-right">Fim</TableHead>
                  <TableHead>Valor da linha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {atual?.campos.map((c, i) => {
                  const def = layout[i] as { nome?: string; desc?: string } | undefined
                  return (
                    <TableRow key={i} className={i === 0 ? 'bg-slate-50 text-xs' : 'text-xs'}>
                      <TableCell className="font-mono text-[10px] text-slate-400">
                        {i + 1}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-slate-700">
                        {def?.nome ?? c.chave}
                      </TableCell>
                      <TableCell className="text-[11px] text-slate-500">
                        {def?.desc ?? '—'}
                      </TableCell>
                      <TableCell className="text-right font-mono text-[11px]">{c.posIni}</TableCell>
                      <TableCell className="text-right font-mono text-[11px]">{c.posFim}</TableCell>
                      <TableCell
                        className="font-mono text-[11px] break-all max-w-[260px]"
                        title={c.valor}
                      >
                        {c.valor || <span className="text-slate-300">(vazio)</span>}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="pt-2 flex justify-end border-t border-slate-100">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelecionado(null)}
              className="text-xs"
            >
              <ChevronRight className="size-3.5 mr-1" />
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
