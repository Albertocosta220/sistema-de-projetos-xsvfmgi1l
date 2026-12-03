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
 * A autenticação do SIGEF é a sessão local do app (usuários na coleção
 * 'usuarios', não contas de auth do PocketBase): por isso NÃO há token de
 * registro para validar aqui. O hook recebe o id do usuário da sessão e só
 * aceita se ele existir e estiver ativo na coleção 'usuarios'.
 *
 * A tela /assistente fala SSE com fetch + streamAgentChat (src/lib/skipAi.ts).
 * POST /backend/v1/assistente/chat  body: { message, conversation_id?, usuario_id }
 */
routerAdd('POST', '/backend/v1/assistente/chat', (e) => {
  try {
    const body = e.requestInfo().body || {}
    const message = typeof body.message === 'string' ? body.message.trim() : ''
    const conversationId =
      typeof body.conversation_id === 'string' && body.conversation_id ? body.conversation_id : null
    const usuarioId =
      typeof body.usuario_id === 'string' && body.usuario_id ? body.usuario_id.trim() : ''

    if (!usuarioId) return e.unauthorizedError('sessão do usuário necessária')
    if (!message) return e.badRequestError('message é obrigatória')

    // O usuário precisa existir e estar ativo na coleção 'usuarios'.
    let usuarioAtivo = false
    try {
      $app.findFirstRecordByFilter('usuarios', 'id = {:id} && ativo = true', { id: usuarioId })
      usuarioAtivo = true
    } catch (_) {
      usuarioAtivo = false
    }
    if (!usuarioAtivo) return e.unauthorizedError('usuário inválido ou inativo')

    // O agente roda sempre no contexto do usuário — a memória
    // e as ferramentas (empresas/usuarios) ficam escopadas por pessoa.
    const conv = $ai
      .agent('assistente-sigef')
      .getOrCreateConversation({ user_id: usuarioId, id: conversationId })

    const iter = $ai.agent('assistente-sigef').chat({
      user_id: usuarioId,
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
})
