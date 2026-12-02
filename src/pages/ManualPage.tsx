import { useMemo, useState } from 'react'
import { PageHead, Pill } from '@/components/shell'
import { buscarNoManual, type GrupoManual, type SecaoManual } from '@/manual/conteudoManual'

const GRUPOS: GrupoManual[] = ['Operacional', 'Fiscal', 'Sistema', 'Geral']

function Secao({ secao }: { secao: SecaoManual }) {
  return (
    <section id={secao.id} className="card-s scroll-mt-6 p-6">
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-lg font-semibold text-[var(--petroleo)]">{secao.titulo}</h2>
        {secao.rota && (
          <Pill tone="t-accent">
            rota <code>{secao.rota}</code>
          </Pill>
        )}
        <Pill tone="t-muted">{secao.grupo}</Pill>
      </div>

      <div className="mt-4 grid gap-6 md:grid-cols-[2fr,1fr]">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--sig-muted)]">
            Para que serve
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[var(--sig-fg)]">{secao.paraQueServe}</p>

          <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-[var(--sig-muted)]">
            Passo a passo
          </h3>
          <ol className="mt-2 space-y-2">
            {secao.passos.map((passo, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-[var(--sig-fg)]">
                <span
                  aria-hidden
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[10px] font-bold text-[#2563EB]"
                >
                  {i + 1}
                </span>
                <span>{passo}</span>
              </li>
            ))}
          </ol>
        </div>

        <aside aria-label={`Dicas de ${secao.titulo}`} className="rounded-xl bg-[#EFF6FF] p-4">
          <h3 className="text-sm font-semibold text-[#1D4ED8]">Dicas e atenções</h3>
          <ul className="mt-2 space-y-2">
            {secao.dicas.map((dica, i) => (
              <li key={i} className="text-sm leading-relaxed text-[#1E3A8A]">
                • {dica}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  )
}

export default function ManualPage() {
  const [busca, setBusca] = useState('')
  const secoesFiltradas = useMemo(() => buscarNoManual(busca), [busca])

  const porGrupo = useMemo(() => {
    const map = new Map<GrupoManual, SecaoManual[]>()
    secoesFiltradas.forEach((s) => {
      const lista = map.get(s.grupo) ?? []
      lista.push(s)
      map.set(s.grupo, lista)
    })
    return map
  }, [secoesFiltradas])

  const abrirSecao = (id: string) => {
    setBusca('')
    // Depois de limpar a busca, a seção volta a existir — rola na próxima tick.
    requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  return (
    <div className="sig-page">
      <PageHead
        titulo="Manual de funcionamento"
        subtitulo="Passo a passo de todas as abas e ferramentas do SIGEF-ME."
      />

      <div className="mt-4 flex flex-col gap-4 lg:flex-row">
        {/* Menu lateral de seções */}
        <nav aria-label="Seções do manual" className="lg:w-64 lg:shrink-0">
          <div className="card-s p-4 lg:sticky lg:top-4">
            <label htmlFor="busca-manual" className="text-xs font-semibold text-[var(--sig-muted)]">
              Buscar no manual
            </label>
            <input
              id="busca-manual"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Ex.: saldo negativo, A03, importar XML…"
              autoComplete="off"
              className="mt-1 w-full rounded-lg border border-[var(--sig-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/30"
            />

            <ul className="mt-4 space-y-1">
              {GRUPOS.map((grupo) => {
                const secoes = porGrupo.get(grupo) ?? []
                if (!secoes.length) return null
                return (
                  <li key={grupo}>
                    <p className="px-2 pt-2 text-[10px] font-bold uppercase tracking-wider text-[var(--sig-muted)]">
                      {grupo}
                    </p>
                    <ul>
                      {secoes.map((s) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            onClick={() => abrirSecao(s.id)}
                            className="w-full rounded-md px-2 py-1.5 text-left text-sm text-[var(--sig-fg)] hover:bg-[#EFF6FF] hover:text-[#2563EB] focus-visible:bg-[#EFF6FF] focus-visible:text-[#2563EB]"
                          >
                            {s.titulo}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
            </ul>

            {busca && (
              <p className="mt-3 border-t pt-2 text-xs text-[var(--sig-muted)]" role="status">
                {secoesFiltradas.length} seção(ões) encontrada(s)
              </p>
            )}
          </div>
        </nav>

        {/* Conteúdo */}
        <div className="min-w-0 flex-1 space-y-6">
          {secoesFiltradas.length === 0 ? (
            <div className="card-s p-8 text-center">
              <p className="text-sm text-[var(--sig-muted)]">
                Nenhuma seção encontrada para "{busca}". Tente outro termo (ex.: "kardex",
                "inventário", "SPED").
              </p>
            </div>
          ) : (
            secoesFiltradas.map((s) => <Secao key={s.id} secao={s} />)
          )}
        </div>
      </div>
    </div>
  )
}
