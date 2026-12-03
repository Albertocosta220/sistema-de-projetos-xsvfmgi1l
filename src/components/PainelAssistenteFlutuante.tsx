import { useEffect, useRef } from 'react'
import CorpoChatAssistente from '@/components/ChatAssistente'
import type { MensagemChat } from '@/lib/assistenteHistorico'

/**
 * Painel de chat sobreposto do Assistente SIGEF, aberto pelo botão flutuante
 * no canto inferior direito (todas as telas logadas). Reusa o MESMO endpoint
 * e o MESMO histórico por usuário da tela /assistente — é a mesma conversa.
 * Foco entra no painel ao abrir, fecha com Escape e devolve o foco.
 */
export default function PainelAssistenteFlutuante({
  aberto,
  onFechar,
  mensagens,
  enviando,
  nomeUsuario,
  onEnviar,
  onLimpar,
}: {
  aberto: boolean
  onFechar: () => void
  mensagens: MensagemChat[]
  enviando: boolean
  nomeUsuario: string
  onEnviar: (texto: string) => void
  onLimpar: () => void
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Foco no painel ao abrir; Escape fecha (o campo volta a ter foco ao fechar).
  useEffect(() => {
    if (!aberto) return
    const antes = document.activeElement as HTMLElement | null
    const t = setTimeout(() => containerRef.current?.focus(), 0)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKeyDown)
      antes?.focus?.()
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Assistente SIGEF — chat flutuante"
      className="fixed bottom-20 right-4 z-50 flex h-[min(560px,72dvh)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-[var(--sig-border)] bg-white shadow-2xl outline-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4"
    >
      <div className="flex items-center justify-between bg-[#2563EB] px-4 py-3 text-white">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">Assistente SIGEF</p>
          <p className="truncate text-[11px] opacity-80">
            Mesma conversa da tela Assistente IA · histórico por usuário
          </p>
        </div>
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar painel do assistente"
          className="rounded-md p-1 text-white/90 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      <CorpoChatAssistente
        mensagens={mensagens}
        enviando={enviando}
        nomeUsuario={nomeUsuario}
        onEnviar={onEnviar}
        onLimpar={onLimpar}
        idCampo="msg-assistente-flutuante"
        alturaLog="flex-1 min-h-0"
      />
    </div>
  )
}
