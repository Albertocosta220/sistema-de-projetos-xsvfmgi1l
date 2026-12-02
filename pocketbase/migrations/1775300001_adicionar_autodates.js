/// <reference path="../pb_data/types.d.ts" />

/**
 * Correção: as coleções empresas, usuarios, perfis, empresa_stores e kv_sigef
 * foram criadas SEM os campos autodate `created` e `updated`. Sem eles, o
 * PocketBase rejeita com 400 qualquer listagem que use sort=-created (o padrão
 * do frontend, services/bancoService.ts) e falha a criação de registros
 * ("Failed to create record").
 *
 * Esta migração adiciona os dois campos autodate a cada uma das 5 coleções,
 * de forma idempotente (pula coleção ou campo já existente):
 *   created — autodate, apenas onCreate
 *   updated — autodate, onCreate e onUpdate
 */
migrate(
  (app) => {
    const nomes = ['empresas', 'usuarios', 'perfis', 'empresa_stores', 'kv_sigef']

    nomes.forEach((nome) => {
      let col
      try {
        col = app.findCollectionByNameOrId(nome)
      } catch {
        console.log('[1775300001] coleção ausente, pulando: ' + nome)
        return
      }

      if (!col.fields.getByName('created')) {
        col.fields.add(new AutodateField({ name: 'created', onCreate: true, onUpdate: false }))
      }
      if (!col.fields.getByName('updated')) {
        col.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      }

      app.save(col)
      console.log('[1775300001] autodates garantidos em: ' + nome)
    })
  },
  (app) => {
    // down: remove os campos autodate adicionados (sem apagar registros)
    ;['empresas', 'usuarios', 'perfis', 'empresa_stores', 'kv_sigef'].forEach((nome) => {
      try {
        const col = app.findCollectionByNameOrId(nome)
        ;['created', 'updated'].forEach((campo) => {
          const f = col.fields.getByName(campo)
          if (f && f.type === 'autodate') {
            col.fields.removeByName(campo)
          }
        })
        app.save(col)
      } catch {
        // coleção já removida (down idempotente)
      }
    })
  },
)
