import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
  resumoDoRegistro,
  type CampoVisualizado,
  type RegistroSped,
} from '@/services/spedLeiaute'

/**
 * Visualizador registro a registro do arquivo SPED gerado:
 * - Clique numa linha (C100, C170 e demais blocos) abre o detalhe do registro,
 *   com cada campo em coluna própria conforme o leiaute EFD (nome do campo,
 *   posição, conteúdo).
 * - Linha azul: o COD_ITEM do registro está cadastrado no catálogo
 *   (de-para/código de inventário existente) — `codigosCatalogo`.
 * - Filtro por descrição do produto no cabeçalho (sem acento).
 */
export function VisualizadorSped({
  arquivoSpedTxt,
  codigosCatalogo,
}: {
  arquivoSpedTxt: string
  codigosCatalogo: Set<string>
}) {
  const registros = useMemo(() => analisarArquivoSped(arquivoSpedTxt), [arquivoSpedTxt])
  const [selecionado, setSelecionado] = useState<RegistroSped | null>(null)
  const [busca, setBusca] = useState('')

  const buscaNorm = normalizar(busca)

  const filtrados = useMemo(() => {
    if (!buscaNorm) return registros
    return registros.filter((reg) =>
      normalizar(reg.campos.map((c) => c.valor).join(' ')).includes(buscaNorm),
    )
  }, [registros, buscaNorm])

  const codigosCatalogoNorm = useMemo(
    () => new Set(Array.from(codigosCatalogo).map((c) => c.trim().toUpperCase())),
    [codigosCatalogo],
  )

  /** Registro é do catálogo quando seu COD_ITEM está cadastrado (C170/K200/H010/0200). */
  const noCatalogo = (reg: RegistroSped): boolean => {
    const campoItem = reg.campos.find((c) => c.cod === 'COD_ITEM')
    if (!campoItem) return false
    return codigosCatalogoNorm.has(campoItem.valor.trim().toUpperCase())
  }

  const conteudoCampo = (c: CampoVisualizado): string => (c.valor === '' ? '—' : c.valor)

  const posicaoCampo = (c: CampoVisualizado): string =>
    c.ini > 0 && c.fim >= c.ini ? `${c.ini}–${c.fim}` : '—'

  return (
    <div>
      {/* Filtro por descrição do produto no cabeçalho */}
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <label htmlFor="filtro-desc-sped" className="text-xs font-medium text-slate-700">
          Filtrar por descrição do produto:
        </label>
        <Input
          id="filtro-desc-sped"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Ex.: parafuso"
          className="max-w-xs h-8 text-xs"
          type="search"
        />
        <span className="text-xs text-slate-500" role="status">
          {filtrados.length} registro(s) de {registros.length}
        </span>
      </div>

      <div className="rounded-lg border border-slate-200 overflow-auto max-h-[520px]">
        <Table>
          <TableHeader className="sticky top-0 bg-slate-100 z-10">
            <TableRow className="text-xs">
              <TableHead className="w-[110px]">Registro</TableHead>
              <TableHead className="w-[90px]">Linha</TableHead>
              <TableHead>Campos principais</TableHead>
              <TableHead className="w-[60px] text-right">Abrir</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtrados.map((reg, i) => {
              const catalogo = noCatalogo(reg)
              return (
                <TableRow
                  key={`${reg.registro}-${reg.numeroLinha}-${i}`}
                  className={`text-xs cursor-pointer ${
                    catalogo ? 'bg-blue-50 hover:bg-blue-100' : 'hover:bg-slate-50'
                  }`}
                  onClick={() => setSelecionado(reg)}
                >
                  <TableCell className="font-mono font-bold text-blue-800 whitespace-nowrap">
                    |{reg.registro}|
                  </TableCell>
                  <TableCell className="font-mono text-slate-500 tabular-nums">
                    {reg.numeroLinha}
                  </TableCell>
                  <TableCell className="max-w-[420px] truncate">{resumoDoRegistro(reg)}</TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelecionado(reg)
                      }}
                      className="text-blue-700 underline underline-offset-2 text-xs"
                      aria-label={`Abrir detalhe do registro ${reg.registro} na linha ${reg.numeroLinha}`}
                    >
                      Detalhar
                    </button>
                  </TableCell>
                </TableRow>
              )
            })}
            {filtrados.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-xs text-slate-500">
                  Nenhum registro corresponde ao filtro &quot;{busca}&quot;.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Painel de detalhe: cada campo em coluna própria conforme o leiaute EFD */}
      {selecionado && (
        <div
          className="mt-4 rounded-lg border border-slate-200 bg-white p-4"
          role="region"
          aria-label={`Detalhe do registro ${selecionado.registro} na linha ${selecionado.numeroLinha}`}
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Badge className="bg-blue-800 text-white text-xs font-mono">
                |{selecionado.registro}|
              </Badge>
              <span>
                Registro {selecionado.registro} — linha {selecionado.numeroLinha} — campos do
                leiaute EFD
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setSelecionado(null)}
              className="text-xs text-slate-500 underline underline-offset-2"
              aria-label="Fechar detalhe do registro"
            >
              Fechar
            </button>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="w-[90px]">Posição</TableHead>
                  <TableHead className="w-[150px]">Campo</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Conteúdo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selecionado.campos.map((c, i) => (
                  <TableRow
                    key={`${c.cod}-${i}`}
                    className={
                      c.cod === 'COD_ITEM' && codigosCatalogoNorm.has(c.valor.trim().toUpperCase())
                        ? 'bg-blue-50 text-xs'
                        : 'text-xs'
                    }
                  >
                    <TableCell className="font-mono text-slate-500 whitespace-nowrap">
                      {posicaoCampo(c)}
                    </TableCell>
                    <TableCell className="font-mono font-bold text-blue-800 whitespace-nowrap">
                      {c.cod}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{c.nome}</TableCell>
                    <TableCell className="font-mono break-all">{conteudoCampo(c)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}

/** Minúsculas e sem acento — filtro tolerante como no resto do sistema. */
function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

// reexportado para tipagem externa sem custo
export type { RegistroSped }
