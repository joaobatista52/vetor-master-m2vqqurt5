/// <reference path="../pb_data/types.d.ts" />
// 0205 — PARTE 2-A Rev.2 — CORRETIVA DEFINITIVA: campos do selo Rev.2 em dossies_versoes
//
// Contexto 18/12/26 (rodada de verificação v0.0.349+): 0200/0201/0202 constam
// "applied" (e 0203/0204 foram aplicadas no servidor fora da árvore), porém o
// SCHEMA VIVO de dossies_versoes (db_describe_object, preview e produção) ainda
// lista APENAS: lead, versao, dados_entrada, motivo, criado_por, created.
// formato1_rev2, versao_formato, legado, instrumento_versao e instrumento_hash
// NÃO materializaram. Contraprova do padrão: a 0132 usou o MESMO padrão
// fields.add + app.save na coleção leads e valor_contratado/data_conversao
// constam no schema vivo — o padrão funciona; a falha é específica de
// dossies_versoes.
//
// Estratégia desta 0205:
//   1. UP idiomático provado (0132): fields.getByName → fields.add, app.save
//      SEMPRE;
//   2. Prova de persistência RE-FETCH: re-lê a coleção do banco APÓS o save e
//      FALHA a migration se qualquer campo do selo não persistir (nada segue
//      em silêncio — foi o modo de falha de 0200–0204);
//   3. Backfill legado (Seção 8.2 da espec.): registros anteriores à Rev.2 são
//      legado — idempotente, no-op em banco vazio; NUNCA atribui pergunta_id
//      (reconstrução é vedada em migration, Seção 8.3);
//   4. DOWN NO-OP (precedente 0123/0202): o selo Rev.2 é permanente — remover
//      os campos destruiria a rastreabilidade de dossiês legados.
//
// NÃO ALTERA: nenhum hook, nenhuma outra coleção, nenhum dados_completos
// (Beatek beatekteste2026 e Aurora t8zia1qyovt9cof preservadas).

migrate(
  (app) => {
    const NOMES_SELO = [
      'formato1_rev2',
      'versao_formato',
      'legado',
      'instrumento_versao',
      'instrumento_hash',
    ]

    const col = app.findCollectionByNameOrId('dossies_versoes')
    let adicionou = []
    for (let i = 0; i < NOMES_SELO.length; i++) {
      const nome = NOMES_SELO[i]
      try {
        col.fields.getByName(nome)
      } catch (_) {
        if (nome === 'formato1_rev2' || nome === 'legado') {
          col.fields.add(new BoolField({ name: nome }))
        } else {
          // versao_formato: vazio/ausente = Rev.1 (regra de transição, Seção 8.1)
          col.fields.add(new TextField({ name: nome }))
        }
        adicionou.push(nome)
      }
    }
    // Save SEMPRE — materializa a coleção no schema vivo mesmo sem adds novos.
    app.save(col)

    // PROVA DE PERSISTÊNCIA (re-fetch do banco): se qualquer campo do selo não
    // tiver persistido, a migration FALHA AQUI — nunca mais falha silenciosa.
    const colRe = app.findCollectionByNameOrId('dossies_versoes')
    const faltando = []
    for (let e = 0; e < NOMES_SELO.length; e++) {
      try {
        colRe.fields.getByName(NOMES_SELO[e])
      } catch (_) {
        faltando.push(NOMES_SELO[e])
      }
    }
    if (faltando.length > 0) {
      throw new Error(
        '0205: campos do selo Rev.2 NÃO persistiram em dossies_versoes (re-fetch pós-save): ' +
          faltando.join(', '),
      )
    }
    console.log(
      '[0205] selo Rev.2 materializado em dossies_versoes — adicionados: ' +
        (adicionou.length > 0 ? adicionou.join(', ') : '(nenhum — já presentes)') +
        ' | verificados pós-save: ' +
        NOMES_SELO.join(', '),
    )

    // Backfill legado (Seção 8.2), idempotente — no-op em banco vazio; nunca
    // atribui pergunta_id; só regrava registro que mudou.
    const recs = app.findRecordsByFilter('dossies_versoes', '', '-created', 500, 0)
    let backfill = 0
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
        backfill++
      }
    }
    console.log('[0205] backfill legado: ' + backfill + ' registro(s) regravado(s)')

    // Sonda de execução: prova no banco que o código desta migration RODOU
    // (mesmo que o campo não persista, o registro de execução fica consultável
    // — distingue "migration não executada" de "save do campo falhou").
    try {
      const colLog = app.findCollectionByNameOrId('logs_auditoria')
      const recLog = new Record(colLog)
      recLog.set('action', 'MIGRATION_0205_EXECUTADA')
      recLog.set('resource', 'dossies_versoes')
      recLog.set(
        'details',
        '0205 executada em ' +
          new Date().toISOString() +
          ' — adicionados: ' +
          adicionou.join(', ') +
          ' | backfill: ' +
          backfill +
          ' | re-fetch pós-save: ' +
          NOMES_SELO.join(','),
      )
      app.save(recLog)
    } catch (_) {
      // sonda nunca bloqueia a migration
    }
  },
  (app) => {
    // DOWN: no-op deliberado (precedente 0123/0202) — o selo Rev.2 é permanente;
    // remover os campos destruiria a rastreabilidade de dossiês legados.
  },
)
