/// <reference path="../pb_data/types.d.ts" />

/**
 * FORMATO 1 Rev.2 — PARTE 1-B (migration corretiva 0201)
 *
 * 0200 consta como "applied" mas os campos não materializaram na coleção viva
 * `dossies_versoes` (provado 18/12/26: db_describe_object não lista
 * formato1_rev2; filtro pelo campo retorna 400; re-apply + re-deploy não mudam).
 * Sem estes campos, os hooks Rev.2 deployados (dossie_montar_pacote_core/evento,
 * dossie_formato1) falham ao gravar dossies_versoes.
 *
 * Faz o mesmo que a 0200 pretendia, com re-declaração explícita dos campos e
 * backfill legado/Rev.1 (Seções 8.2/8.1 da especificação). Não compila dossiê
 * nenhum, nunca atribui pergunta_id, não toca em leads/dados_completos
 * (Beatek permanece intocada — idempotência 0→1 preservada).
 *
 * Idempotente: reexecutar sobre o estado final é no-op.
 */
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('dossies_versoes')

    function temCampo(nome) {
      try {
        collection.fields.getByName(nome)
        return true
      } catch (_) {
        return false
      }
    }

    if (!temCampo('formato1_rev2')) {
      collection.fields.add(new BoolField({ name: 'formato1_rev2' }))
    }
    if (!temCampo('versao_formato')) {
      // Vazio/ausente = Rev.1 (regra de transição, Seção 8.1 da especificação)
      collection.fields.add(new TextField({ name: 'versao_formato' }))
    }
    if (!temCampo('legado')) {
      collection.fields.add(new BoolField({ name: 'legado' }))
    }
    if (!temCampo('instrumento_versao')) {
      collection.fields.add(new TextField({ name: 'instrumento_versao' }))
    }
    if (!temCampo('instrumento_hash')) {
      collection.fields.add(new TextField({ name: 'instrumento_hash' }))
    }
    app.save(collection)

    // Backfill: entradas anteriores à Rev.2 são legado (Seção 8.2) — nunca
    // atribui pergunta_id (reconstrução é vedada em migration). No-op em
    // banco vazio.
    const recs = app.findRecordsByFilter('dossies_versoes', '', '-created', 0, 0)
    for (let i = 0; i < recs.length; i++) {
      const rec = recs[i]
      let mudou = false
      if (!rec.get('legado')) {
        rec.set('legado', true)
        mudou = true
      }
      if (!rec.get('versao_formato')) {
        rec.set('versao_formato', 'formato1_rev1')
        mudou = true
      }
      if (rec.get('formato1_rev2') === undefined || rec.get('formato1_rev2') === null) {
        rec.set('formato1_rev2', false)
        mudou = true
      }
      if (mudou) {
        app.save(rec)
      }
    }
  },
  (app) => {
    // Down: apenas em cópia fresca (histórico é re-replayado do zero). Em
    // produção, rever os campos quebraria os hooks Rev.2 — remove igual à 0200.
    const collection = app.findCollectionByNameOrId('dossies_versoes')
    const nomes = [
      'formato1_rev2',
      'versao_formato',
      'legado',
      'instrumento_versao',
      'instrumento_hash',
    ]
    for (let i = 0; i < nomes.length; i++) {
      try {
        collection.fields.removeByName(nomes[i])
      } catch (_) {
        // campo já ausente — idempotente
      }
    }
    app.save(collection)
  },
)
