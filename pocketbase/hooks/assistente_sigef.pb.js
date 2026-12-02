/// <reference path="../pb_data/types.d.ts" />
/**
 * Hook do Assistente SIGEF — roteia o chat da tela /assistente para o agente
 * nativo definido na migração 1775300003 ($ai.agents.define, slug
 * 'assistente-sigef').
 *
 * Contrato (skill skip-agents):
 *   $ai.agent(slug).getOrCreateConversation({ user_id, id })  → conversa persistente
 *   $ai.agent(slug).chat({ user_id, conversation_id, message, stream })  → iterator SSE
 *   $response.stream(e, iter)  → resposta text/event-stream
 *
 * A tela /assistente fala SSE com fetch + streamAgentChat (src/lib/skipAi.ts).
 * POST /backend/v1/assistente/chat  body: { message, conversation_id? }
 */
routerAdd(
  'POST',
  '/backend/v1/assistente/chat',
  (e) => {
    try {
      const body = e.requestInfo().body || {}
      const message = typeof body.message === 'string' ? body.message.trim() : ''
      const conversationId =
        typeof body.conversation_id === 'string' && body.conversation_id
          ? body.conversation_id
          : null

      // O agente roda sempre no contexto do usuário autenticado — a memória
      // e as ferramentas (empresas/usuarios) ficam escopadas por pessoa.
      const userId = e.auth?.id
      if (!userId) return e.unauthorizedError('login necessário')
      if (!message) return e.badRequestError('message é obrigatória')

      const conv = $ai
        .agent('assistente-sigef')
        .getOrCreateConversation({ user_id: userId, id: conversationId })

      const iter = $ai.agent('assistente-sigef').chat({
        user_id: userId,
        conversation_id: conv.id,
        message: message,
        stream: true,
      })

      e.response.header().set('Content-Type', 'text/event-stream')
      e.response.header().set('Cache-Control', 'no-cache')
      e.response.header().set('X-Conversation-Id', conv.id)
      return $response.stream(e, iter)
    } catch (err) {
      // AI indisponível não deve derrubar a tela: 503 com mensagem amigável.
      if (typeof SkipAiConfigError !== 'undefined' && err instanceof SkipAiConfigError) {
        return e.json(503, { error: 'Assistente temporariamente indisponível. Tente novamente.' })
      }
      return e.json(500, { error: 'Falha ao consultar o assistente: ' + (err.message || err) })
    }
  },
  $apis.requireAuth(),
)
