// Seletor de mês + botões de atualização (mês selecionado / ano todo),
// pedido do usuário para as telas de Importar, Kardex, Bloco K e SPED.
// "TODOS" mostra o período inteiro; um mês "AAAA-MM" filtra pelos
// movimentos/arquivos cuja data começa com esse prefixo.
import { useMemo } from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatarCompetencia } from '@/components/SeletorCompetencia'

export const MES_TODOS = 'TODOS'

export function mesDaData(data: string): string {
  return (data || '').slice(0, 7)
}

export type OpcaoMes = { valor: string; rotulo: string }

/** Lista dos meses (AAAA-MM) presentes nas datas fornecidas, do mais recente
 * para o mais antigo, com rótulo "jan/2025". */
export function mesesDisponiveis(datas: string[]): OpcaoMes[] {
  const set = new Set<string>()
  datas.forEach((d) => {
    const m = mesDaData(d)
    if (/^\d{4}-\d{2}$/.test(m)) set.add(m)
  })
  return [...set]
    .sort()
    .reverse()
    .map((m) => ({ valor: m, rotulo: formatarCompetencia(m) }))
}

export function SeletorMes({
  valor,
  onValor,
  opcoes,
  onAtualizarMes,
  onAtualizarAno,
  ocupado = false,
  className = '',
}: {
  valor: string
  onValor: (v: string) => void
  opcoes: OpcaoMes[]
  /** Recalcula/atualiza apenas os dados do mês selecionado. */
  onAtualizarMes: () => void
  /** Recalcula/atualiza o ano inteiro do mês selecionado. */
  onAtualizarAno: () => void
  ocupado?: boolean
  className?: string
}) {
  const anoSelecionado = useMemo(() => (valor === MES_TODOS ? '' : valor.slice(0, 4)), [valor])
  const mesSelecionado = valor === MES_TODOS ? '' : valor

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <label className="field !gap-1 !mb-0">
        <span className="text-xs font-semibold text-slate-600">Mês</span>
        <select
          className="sig-input !w-auto text-xs font-bold"
          value={valor}
          onChange={(e) => onValor(e.target.value)}
          aria-label="Filtrar por mês"
        >
          <option value={MES_TODOS}>Todos os meses</option>
          {valor !== MES_TODOS && !opcoes.some((o) => o.valor === valor) ? (
            <option value={valor}>{formatarCompetencia(valor)}</option>
          ) : null}
          {opcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.rotulo}
            </option>
          ))}
        </select>
      </label>
      <Button
        variant="outline"
        size="sm"
        disabled={ocupado || !mesSelecionado}
        onClick={onAtualizarMes}
        className="text-xs gap-1.5"
        title="Recalcular/atualizar os dados do mês selecionado"
      >
        <RefreshCw
          aria-hidden="true"
          className={`size-3.5 ${ocupado ? 'animate-spin motion-reduce:animate-none' : ''}`}
        />
        Atualizar mês
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={ocupado || !anoSelecionado}
        onClick={onAtualizarAno}
        className="text-xs gap-1.5"
        title="Recalcular/atualizar o ano inteiro do mês selecionado"
      >
        <RefreshCw
          aria-hidden="true"
          className={`size-3.5 ${ocupado ? 'animate-spin motion-reduce:animate-none' : ''}`}
        />
        Atualizar ano
      </Button>
    </div>
  )
}
