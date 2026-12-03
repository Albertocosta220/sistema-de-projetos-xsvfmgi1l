import { useRef, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { streamAgentChat } from '@/lib/skipAi'

/**
 * Liga a tela /assistente ao agente nativo 'assistente-sigef' (definido na
 * migração 1775300003) via hook POST /backend/v1/assistente/chat, que faz
 * streaming SSE. O histórico da conversa fica no servidor (conversa do agente)
 * E localmente por usuário (localStorage, chave sigef-assistente-chat:<id>).
 */

export const AGENTE_SLUG = 'assistente-sigef'

export const ROTA_CHAT = '/backend/v1/assistente/chat'

export interface ErroChat {
  mensagem: string
}

/** Envia uma mensagem ao assistente e devolve o texto completo da resposta. */
export async function enviarMensagemAssistente(opts: {
  texto: string
  usuarioId: string
  conversationId?: string | null
  signal?: AbortSignal
  onParcial?: (acumulado: string) => void
}): Promise<{ texto: string; conversationId: string }> {
  const controller = opts.signal ? undefined : new AbortController()

  // A sessão do app é local (coleção 'usuarios'), não uma conta de auth do
  // PocketBase: o id do usuário logado vai no corpo e o hook confere se ele
  // está ativo. Não há token de registro a enviar.
  const res = await fetch(`${pb.baseURL}${ROTA_CHAT}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: opts.texto,
      conversation_id: opts.conversationId ?? null,
      usuario_id: opts.usuarioId,
    }),
    signal: opts.signal ?? controller?.signal,
  })

  const resultado = await streamAgentChat(res, {
    onChunk: (_delta, acumulado) => opts.onParcial?.(acumulado),
    signal: opts.signal,
  })

  return {
    texto: resultado.content,
    conversationId: res.headers.get('X-Conversation-Id') || resultado.conversation_id,
  }
}

/** Hook mínimo de estado de envio (sem histórico — histórico fica na tela). */
export function useEnvioAssistente() {
  const [enviando, setEnviando] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const abortar = () => {
    abortRef.current?.abort()
    abortRef.current = null
  }

  return { enviando, setEnviando, abortRef, abortar }
}
