import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

/**
 * Padrão visual único de tabelas (v0.0.60):
 * - cabeçalho sentence case (nunca uppercase), células com ritmo vertical uniforme,
 * - números sempre à direita, mono e tabular-nums, sem quebra de linha,
 * - textos longos truncados com tooltip (title),
 * - linha de totais no rodapé (TrTotais/TdTotal) com negativo em vermelho,
 * - estado vazio com mensagem e próxima ação (TrVazio).
 */

export function Th({ className, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        'py-2 pl-3 pr-3 text-left text-[11px] font-semibold text-[var(--sig-muted)] whitespace-nowrap',
        className,
      )}
      {...props}
    />
  )
}

export function Td({
  className,
  title,
  children,
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td title={title} className={cn('py-2 pl-3 pr-3 text-xs align-middle', className)} {...props}>
      {children}
    </td>
  )
}

/** Célula numérica: à direita, mono, tabular figures e sem quebra de linha. */
export function TdNum({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={cn(
        'py-2 pl-3 pr-3 text-right font-mono text-xs tabular-nums whitespace-nowrap',
        className,
      )}
      {...props}
    />
  )
}

/** Texto longo truncado com tooltip — nunca quebra a linha da tabela. */
export function TdTrunc({
  texto,
  className,
  max = 'max-w-[220px]',
  mono = false,
}: {
  texto: string | null | undefined
  className?: string
  max?: string
  mono?: boolean
}) {
  return (
    <td className={cn('py-2 pl-3 pr-3 text-xs align-middle', className)}>
      <div className={cn('truncate', max, mono && 'font-mono')} title={texto || ''}>
        {texto || '—'}
      </div>
    </td>
  )
}

/** Linha de estado vazio: mensagem + próxima ação, alinhada à coluna de dados. */
export function TrVazio({
  colSpan,
  mensagem,
  acao,
}: {
  colSpan: number
  mensagem: string
  acao?: string
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-8 text-center text-xs text-[var(--sig-muted)]">
        <span className="block">{mensagem}</span>
        {acao ? <span className="mt-1 block text-[11px] opacity-80">{acao}</span> : null}
      </td>
    </tr>
  )
}

/** Linha de totais do rodapé da tabela. */
export function TrTotais({
  children,
  titulo = 'Totais',
  colSpan = 1,
}: {
  children: ReactNode
  titulo?: string
  colSpan?: number
}) {
  return (
    <tfoot>
      <tr className="border-t-2 border-[var(--sig-line,#e2e8f0)] bg-[var(--sig-bg-sub,#f8fafc)] font-bold">
        <td className="py-2 pl-3 pr-3 text-xs whitespace-nowrap" colSpan={colSpan}>
          {titulo}
        </td>
        {children}
      </tr>
    </tfoot>
  )
}

/** Célula de total numérica: negativo recebe sinal natural do formatter + vermelho. */
export function TdTotal({
  valor,
  fmt,
  className,
}: {
  valor: number
  fmt: (n: number) => string
  className?: string
}) {
  return (
    <td
      className={cn(
        'py-2 pl-3 pr-3 text-right font-mono text-xs tabular-nums whitespace-nowrap font-bold',
        valor < 0 && 'text-rose-700',
        className,
      )}
    >
      {fmt(valor)}
    </td>
  )
}

/** Span numérico com negativo em vermelho (para uso dentro de células livres). */
export function Valor({
  v,
  fmt,
  className,
}: {
  v: number
  fmt: (n: number) => string
  className?: string
}) {
  return (
    <span className={cn('font-mono tabular-nums', v < 0 && 'text-rose-700', className)}>
      {fmt(v)}
    </span>
  )
}

/** Wrapper padrão de tabela com scroll horizontal só quando necessário. */
export function TabelaWrap({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('overflow-x-auto', className)}>{children}</div>
}
