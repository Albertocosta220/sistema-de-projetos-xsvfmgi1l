/// <reference path="../pb_data/types.d.ts" />

/**
 * Limite de tamanho dos campos de JSON.
 *
 * Causa raiz dos 400 "Failed to create record" na produção: os campos
 * dadosJson/valorJson foram criados como `text` SEM limite (`max` 0) e o
 * PocketBase aplica então o limite padrão de 5.000 caracteres. Todo payload
 * grande (stores de empresa com documentos/kardex, lista de empresas,
 * certificado A1 com pfxBase64) é rejeitado; só as chaves pequenas sobem.
 *
 * Esta migração levanta o limite `max` dos campos de texto de conteúdo para
 * 20.000.000 caracteres (texto ilimitado na prática) nas 5 coleções:
 *   empresas.dadosJson, usuarios.dadosJson, perfis.dadosJson,
 *   empresa_stores.dadosJson, kv_sigef.valorJson.
 *
 * Idempotente: pula coleção ausente e campo que já está com o limite desejado.
 */
migrate(
  (app) => {
    const MAX_JSON = 20000000

    const alvos = [
      ['empresas', 'dadosJson'],
      ['usuarios', 'dadosJson'],
      ['perfis', 'dadosJson'],
      ['empresa_stores', 'dadosJson'],
      ['kv_sigef', 'valorJson'],
    ]

    alvos.forEach(([nome, campo]) => {
      let col
      try {
        col = app.findCollectionByNameOrId(nome)
      } catch {
        console.log('[1775300002] coleção ausente, pulando: ' + nome)
        return
      }

      const f = col.fields.getByName(campo)
      if (!f) {
        console.log('[1775300002] campo ausente, pulando: ' + nome + '.' + campo)
        return
      }

      if (f.max === MAX_JSON) {
        console.log('[1775300002] limite já aplicado: ' + nome + '.' + campo)
        return
      }

      f.max = MAX_JSON
      app.save(col)
      console.log('[1775300002] limite de ' + nome + '.' + campo + ' → ' + MAX_JSON)
    })
  },
  (app) => {
    // down: restaura o limite padrão (0 = 5.000 caracteres no PocketBase)
    const alvos = [
      ['empresas', 'dadosJson'],
      ['usuarios', 'dadosJson'],
      ['perfis', 'dadosJson'],
      ['empresa_stores', 'dadosJson'],
      ['kv_sigef', 'valorJson'],
    ]
    alvos.forEach(([nome, campo]) => {
      try {
        const col = app.findCollectionByNameOrId(nome)
        const f = col.fields.getByName(campo)
        if (!f) return
        f.max = 0
        app.save(col)
      } catch {
        // coleção já removida (down idempotente)
      }
    })
  },
)
