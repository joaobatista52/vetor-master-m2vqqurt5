/// <reference path="../pb_data/types.d.ts" />

/**
 * Fase 2-A — BLOCO 2, PARTE 2: vínculo conversão ⇄ sessão de devolutiva.
 *
 * Regra central do titular (17/12/26): a conversão só ocorre NA devolutiva,
 * para TODO lead. Esta migration é aditiva e sem backfill — nenhuma linha
 * existente de conversoes, leads, pacotes_v2 ou dossiês é tocada; Beatek e
 * Aurora (avô honrado) intocadas.
 *
 * Campo novo em `conversoes`:
 *   - devolutiva_sessao (text): id do registro em devolutiva_sessoes que
 *     comprovou a devolutiva da lead (gate fail-closed do hook
 *     conversao_devolutiva_gate.js grava este vínculo em toda conversão nova).
 *
 * Lições aplicadas: índice só em etapa separada, sobre a collection
 * recarregada do banco (lição 0214). Zero IA.
 */
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('conversoes')
    } catch (_) {
      col = null
    }
    if (!col) return
    if (col.fields.getByName('devolutiva_sessao')) return
    col.fields.add(new TextField({ name: 'devolutiva_sessao' }))
    app.save(col)

    const col2 = app.findCollectionByNameOrId('conversoes')
    if (col2.fields.getByName('devolutiva_sessao')) {
      col2.addIndex('idx_conversoes_devolutiva_sessao', false, 'devolutiva_sessao', '')
      app.save(col2)
    }
  },
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('conversoes')
    } catch (_) {
      return
    }
    try {
      col.removeIndex('idx_conversoes_devolutiva_sessao')
    } catch (_) {}
    try {
      const f = col.fields.getByName('devolutiva_sessao')
      if (f) col.fields.removeByName('devolutiva_sessao')
    } catch (_) {}
    app.save(col)
  },
)
