import { useEffect, useRef } from 'react'
import type { MensagemChat } from '@/lib/assistenteHistorico'
import { cnMensagem, rotuloHora } from '@/lib/assistenteHistorico'

interface Props {
  mensagens: MensagemChat[]
  enviando: boolean
  nomeUsuario: string
  /** Envia a pergunta para o estado no dono do chat (tela ou painel flutuante). */
  onEnviar: (texto: string) => void
  /** Limpa o histórico (confirmado pelo dono). */
  onLimpar: () => void
  /** Rola o log para a última mensagem quando ela muda. */
  onMensagensMudaram?: () => void
  /** Id único do textarea/label — /assistente e painel flutuante têm ids próprios. */
  idCampo?: string
  alturaLog?: string
}

/**
 * Renderiza o log de mensagens do Assistente SIGEF (bolhas + "escrevendo…"),
 * seguido do form de envio. Reusado pela tela /assistente e pelo painel
 * flutuante. O texto vai como NODE DE TEXTO — nunca HTML gerado.
 */
export default function CorpoChatAssistente({
  mensagens,
  enviando,
  nomeUsuario,
  onEnviar,
  onLimpar,
  onMensagensMudaram,
  idCampo = 'msg-assistente',
  alturaLog = 'min-h-0 flex-1',
}: Props) {
  return (
    <>
      <div
        className={`${alturaLog} space-y-3 overflow-y-auto p-4`}
        role="log"
        aria-live="polite"
        aria-label="Conversa com o assistente"
      >
        {mensagens.length === 0 && (
          <div className="mx-auto max-w-lg rounded-xl bg-[#EFF6FF] p-4 text-sm text-[#1E3A8A]">
            <p className="font-semibold text-[#1D4ED8]">Olá! Sou o Assistente SIGEF.</p>
            <p className="mt-1">
              Pergunte, por exemplo: "como importo XMLs?", "como corrijo saldo negativo?" ou "o que
              é a régua A03?". Também explico leiautes EFD, Reforma Tributária (IBS/CBS) e qualquer
              aba do sistema.
            </p>
          </div>
        )}

        {mensagens.map((m) => (
          <div
            key={m.id}
            className={cnMensagem(m.papel)}
            aria-label={m.papel === 'usuario' ? 'Sua mensagem' : 'Resposta do assistente'}
          >
            <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{m.texto}</div>
            <div className="mt-1 text-[10px] opacity-70">
              {m.papel === 'usuario' ? nomeUsuario : 'Assistente SIGEF'} · {rotuloHora(m.quando)}
            </div>
          </div>
        ))}

        {enviando && (
          <div className="max-w-[85%] rounded-2xl bg-[#EFF6FF] px-4 py-2 text-sm text-[#1E3A8A]">
            Assistente SIGEF está escrevendo…
          </div>
        )}

        <div data-fim-chat />
      </div>

      <FormEnviarAssistente
        idCampo={idCampo}
        enviando={enviando}
        onEnviar={onEnviar}
        onLimpar={onLimpar}
      />
    </>
  )
}

/** Form de envio controlado (texto em state local). */
function FormEnviarAssistente({
  idCampo,
  enviando,
  onEnviar,
  onLimpar,
}: {
  idCampo: string
  enviando: boolean
  onEnviar: (texto: string) => void
  onLimpar: () => void
}) {
  return (
    <form
      className="flex items-end gap-2 border-t p-3"
      onSubmit={(e) => {
        e.preventDefault()
        const form = e.currentTarget
        const input = form.querySelector<HTMLTextAreaElement>(`#${idCampo}`)
        const texto = input?.value.trim()
        if (!texto) return
        onEnviar(texto)
        if (input) input.value = ''
      }}
    >
      <label htmlFor={idCampo} className="sr-only">
        Sua mensagem para o assistente
      </label>
      <textarea
        id={idCampo}
        rows={2}
        placeholder="Escreva sua pergunta… (Enter envia, Shift+Enter quebra linha)"
        className="min-h-[44px] w-full resize-none rounded-lg border border-[var(--sig-border)] bg-white px-3 py-2 text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/30"
      />
      <button
        type="submit"
        disabled={enviando}
        aria-busy={enviando}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {enviando ? 'Enviando…' : 'Enviar'}
      </button>
      <button
        type="button"
        onClick={onLimpar}
        className="inline-flex h-10 shrink-0 items-center rounded-lg border px-3 text-sm text-[var(--sig-muted)] hover:bg-[#EFF6FF]"
      >
        Limpar
      </button>
    </form>
  )
}
