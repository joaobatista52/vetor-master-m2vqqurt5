/// <reference path="../pb_data/types.d.ts" />

/**
 * FORMATO 1 Rev.2 — PARTE 1 (migration)
 * Fonte da verdade: docs/ESPECIFICACAO_FORMATO1_SECOES.md (espelho V1.0, 18/12/26)
 *   - Seção 3.3: versão+hash do instrumento no CABEÇALHO do bloco secoes (uma vez).
 *   - Seção 3.2: pergunta_id composto setor.secao.item por resposta.
 *   - Seção 5.1: Tabela 5.1 (cardinalidade por setor, 12 setores).
 *   - Seção 8.2: dossiê sem pergunta_id é LEGADO e permanece registro histórico.
 *   - Seção 8.3: migração de legado é reconstrução — nunca heurística.
 *
 * Esta migration NÃO compila dossiê nenhum (nem Aurora): apenas dá ao registro de
 * versões (dossies_versoes) os campos do Rev.2 e marca como LEGADO as entradas
 * já existentes (todas anteriores a esta especificação — sem pergunta_id e sem
 * cabeçalho de instrumento). Retrocompatibilidade: dossiê sem versao_formato
 * é Rev.1; Beatek permanece intocada (chavesFormato1Presentes e a idempotência
 * 0→1 da montagem não são tocados aqui).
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

    // Backfill: entradas anteriores à Rev.2 são legado (Seção 8.2) — todos os
    // registros existentes foram gravados antes desta especificação. Não-op em
    // banco vazio; nunca atribui pergunta_id (reconstrução é vedada aqui).
    const recs = app.findRecordsByFilter('dossies_versoes', '', '-created', 0, 0)
    for (let i = 0; i < recs.length; i++) {
      const rec = recs[i]
      if (!rec.get('legado')) {
        rec.set('legado', true)
      }
      if (!rec.get('versao_formato')) {
        rec.set('versao_formato', 'formato1_rev1')
      }
      if (rec.get('formato1_rev2') === undefined || rec.get('formato1_rev2') === null) {
        rec.set('formato1_rev2', false)
      }
      app.save(rec)
    }
  },
  (app) => {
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
