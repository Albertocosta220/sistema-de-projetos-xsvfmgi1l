/// <reference path="../pb_data/types.d.ts" />
/**
 * 1775300003_assistente_sigef.js
 *
 * Agente nativo da Skip Cloud "Assistente SIGEF": assistente persistente com
 * memória, instruções = manual completo do sistema (passo a passo de todas as
 * abas). O texto do manual é injetado nas instruções aqui, na migração — para
 * atualizar o assistente, edite src/manual/* e regra a migração.
 */
migrate(
  (app) => {
    // ---- 1. Conteúdo do manual, embutido no bundle do hook -----------------
    // O hook pocketbase/hooks/assistente_sigef.pb.js lê este JSON via
    // $os.getenv? Não — ele lê o arquivo ao lado (mesmo diretório de hooks).
    // Aqui gravamos o conteúdo compilado do manual em um registro kv_sigef
    // para o hook consumir de forma independente de build do front.
    const conteudo = require(`${__hooks}/manual_conteudo.json`)

    const colecao = app.findCollectionByNameOrId('kv_sigef')
    const existente = app.findFirstRecordByFilter(colecao, "chave = 'assistente-sigef-instrucoes'")

    const instrucoes = [
      'Você é o Assistente SIGEF, atendente virtual do sistema SIGEF-ME (AFC-Flow Inventário),',
      'um sistema brasileiro de estoque e fiscal para MEI/ME (multiempresa).',
      'Responda SEMPRE em português do Brasil, com passos numerados curtos e claros,',
      'citando o nome da aba/tela e o caminho no menu quando existir.',
      'Se a pergunta não for sobre o sistema, responda educadamente que você só',
      'conhece o funcionamento do SIGEF-ME.',
      '',
      '=== MANUAL DO SISTEMA (fonte oficial das suas respostas) ===',
      typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo, null, 2),
      '=== FIM DO MANUAL ===',
    ].join('\n')

    if (existente) {
      existente.set('valorJson', { instrucoes, atualizadoEm: new Date().toISOString() })
      app.save(existente)
    } else {
      const rec = new Record(colecao)
      rec.set('chave', 'assistente-sigef-instrucoes')
      rec.set('valorJson', { instrucoes, atualizadoEm: new Date().toISOString() })
      app.save(rec)
    }

    // ---- 2. Definição do agente nativo (persistente, com memória) ----------
    $ai.agents.define({
      id: 'assistente-sigef',
      name: 'Assistente SIGEF',
      description:
        'Atendente do SIGEF-ME: explica passo a passo todas as abas e ferramentas do sistema.',
      instructions: instrucoes,
      // Ferramentas sobre as coleções do sistema: o agente pode consultar
      // cadastros reais ao responder (ex.: "quantos produtos tenho?").
      tools: [
        {
          name: 'listar_empresas',
          description: 'Lista as empresas cadastradas no sistema (nome, CNPJ, situação).',
          type: 'query',
          collection: 'empresas',
          op: 'list',
        },
        {
          name: 'listar_usuarios',
          description: 'Lista os usuários do sistema (nome, login, perfil, ativo).',
          type: 'query',
          collection: 'usuarios',
          op: 'list',
        },
      ],
      model: { provider: 'openai', name: 'gpt-4o-mini' },
    })
  },
  (app) => {
    // rollback: remove o agente e a chave de instruções
    try {
      $ai.agents.remove('assistente-sigef')
    } catch (_) {}
    try {
      const colecao = app.findCollectionByNameOrId('kv_sigef')
      const rec = app.findFirstRecordByFilter(colecao, "chave = 'assistente-sigef-instrucoes'")
      if (rec) app.delete(rec)
    } catch (_) {}
  },
)
