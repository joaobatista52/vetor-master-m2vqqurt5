/// <reference path="../pb_data/types.d.ts" />
// 0207 — PARTE 2-A Rev.2 — CORRETIVA (verificação v0.0.351): campos do selo
// Rev.2 em dossies_versoes.
//
// Prova 18/12/26 (rodada de verificação pós-0205): 0200–0206 constam "applied"
// (list_migrations), porém:
//   - db_describe_object('dossies_versoes') lista APENAS lead, versao,
//     dados_entrada, motivo, criado_por, created;
//   - GET /api/collections/dossies_versoes/records?filter=legado=true e
//     filter=formato1_rev2=false retornam 400 no banco vivo (coluna ausente
//     em runtime — não é cache de leitura);
//   - a sonda MIGRATION_0205_EXECUTADA (logs_auditoria) NÃO existe => o UP da
//     0205 nunca chegou a executar na instância atual.
//
// Estratégia (idêntica à 0205, padrão idiomático provado em 0015/0061/0064/
// 0124/0132): fields.getByName → fields.add, app.save SEMPRE, prova de
// persistência por re-fetch (FALHA se não persistir), backfill legado
// idempotente (Seção 8.2 da espec., nunca atribui pergunta_id — Seção 8.3),
// DOWN no-op (precedente 0123/0202/0205).
//
// NÃO ALTERA: nenhum hook, nenhuma outra coleção, nenhum dados_completos
// (Beatek beatekteste2026 e Aurora t8zia1qyovt9cof preservadas — leitura apenas).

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
    // tiver persistido, a migration FALHA AQUI — nunca falha silenciosa.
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
        '0207: campos do selo Rev.2 NÃO persistiram em dossies_versoes (re-fetch pós-save): ' +
          faltando.join(', '),
      )
    }
    console.log(
      '[0207] selo Rev.2 materializado em dossies_versoes — adicionados: ' +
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
    console.log('[0207] backfill legado: ' + backfill + ' registro(s) regravado(s)')

    // Sonda de execução: prova no banco que o código desta migration RODOU
    // (distingue "migration não executada" de "save do campo falhou").
    try {
      const colLog = app.findCollectionByNameOrId('logs_auditoria')
      const recLog = new Record(colLog)
      recLog.set('action', 'MIGRATION_0207_EXECUTADA')
      recLog.set('resource', 'dossies_versoes')
      recLog.set(
        'details',
        '0207 executada em ' +
          new Date().toISOString() +
          ' — adicionados: ' +
          (adicionou.length > 0 ? adicionou.join(', ') : '(nenhum — já presentes)') +
          ' | backfill: ' +
          backfill +
          ' | re-fetch pós-save OK: ' +
          NOMES_SELO.join(','),
      )
      app.save(recLog)
    } catch (_) {
      // sonda nunca bloqueia a migration
    }
  },
  (app) => {
    // DOWN: no-op deliberado (precedente 0123/0202/0205) — o selo Rev.2 é
    // permanente; remover os campos destruiria a rastreabilidade de dossiês
    // legados (espec. Seção 8.2).
  },
)
