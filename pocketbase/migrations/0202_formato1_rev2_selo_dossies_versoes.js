/// <reference path="../pb_data/types.d.ts" />
// 0202 — PARTE 2-A Rev.2 — CORRETIVA: campos do selo Rev.2 em dossies_versoes
//
// Contexto 18/12/26: 0200/0201 constam como "applied" (list_migrations) mas os
// campos NÃO materializaram no schema vivo (db_describe_object e db_query 400
// "missing field" em versao_formato/legado). Padrão fields.add É válido nesta
// instância (0124/0132 materializaram: custo_gateway_usd, valor_contratado...).
// A assinatura "applied + campos ausentes" é consistente com o DOWN de 0200/0201
// (removeByName + save) removendo o que o UP criou. Por isso, nesta 0202:
//   UP  — padrão idiomático provado do projeto (0015/0061/0064/0124/0132):
//         try { col.fields.getByName(x) } catch { col.fields.add(new ...Field) },
//         app.save(col) SEMPRE, backfill legado, e FALHA se não materializar;
//   DOWN — NO-OP deliberado (precedente 0123, l.231-233): nada destrutivo — os
//         campos do selo Rev.2 são permanentes (espec. Seção 8.2: legado é
//         registro histórico); reverter não pode apagar o selo.
//
// NÃO ALTERA: nenhum hook, nenhuma outra coleção, nenhum dados_completos
// (Beatek beatekteste2026 e Aurora t8zia1qyovt9cof preservadas); nunca atribui
// pergunta_id (reconstrução de legado é vedada em migration, Seção 8.3).
// Idempotente: reexecutar é no-op.

migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('dossies_versoes')

      // 1. Campos do selo Rev.2 (mesma definição da 0200/0201).
      try {
        col.fields.getByName('formato1_rev2')
      } catch (_) {
        col.fields.add(new BoolField({ name: 'formato1_rev2' }))
      }
      try {
        col.fields.getByName('versao_formato')
      } catch (_) {
        // Vazio/ausente = Rev.1 (regra de transição, Seção 8.1)
        col.fields.add(new TextField({ name: 'versao_formato' }))
      }
      try {
        col.fields.getByName('legado')
      } catch (_) {
        col.fields.add(new BoolField({ name: 'legado' }))
      }
      try {
        col.fields.getByName('instrumento_versao')
      } catch (_) {
        col.fields.add(new TextField({ name: 'instrumento_versao' }))
      }
      try {
        col.fields.getByName('instrumento_hash')
      } catch (_) {
        col.fields.add(new TextField({ name: 'instrumento_hash' }))
      }

      // 2. Save SEMPRE — materializa a coleção no schema vivo.
      app.save(col)

      // 3. Backfill legado (Seção 8.2), idempotente — no-op em banco vazio;
      // nunca atribui pergunta_id; só regrava registro que mudou.
      const recs = app.findRecordsByFilter('dossies_versoes', '', '-created', 500, 0)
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

      // 4. Prova pós-save: campo faltando => FALHA A MIGRATION (nada continua
      // sem o selo Rev.2 gravável — foi o modo silencioso de 0200/0201).
      const colRe = app.findCollectionByNameOrId('dossies_versoes')
      const esperados = [
        'formato1_rev2',
        'versao_formato',
        'legado',
        'instrumento_versao',
        'instrumento_hash',
      ]
      const faltando = []
      for (let e = 0; e < esperados.length; e++) {
        try {
          colRe.fields.getByName(esperados[e])
        } catch (_) {
          faltando.push(esperados[e])
        }
      }
      if (faltando.length > 0) {
        throw new Error(
          '0202: campos do selo Rev.2 não persistiram em dossies_versoes: ' + faltando.join(', '),
        )
      }
      console.log('[0202] selo Rev.2 materializado em dossies_versoes: ' + esperados.join(', '))
    } catch (err) {
      console.error(
        '[0202] falhou: ' + (err && err.message ? err.message : String(err)),
      )
      throw err
    }
  },
  (app) => {
    // DOWN: no-op deliberado (precedente 0123) — o selo Rev.2 é permanente;
    // remover os campos destruiria a rastreabilidade de dossiês legados.
  },
)
