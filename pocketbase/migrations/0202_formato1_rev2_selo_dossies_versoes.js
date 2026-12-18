/// <reference path="../pb_data/types.d.ts" />
// 0202 — PARTE 2-A Rev.2 — CORRETIVA: campos do selo Rev.2 em dossies_versoes
//
// Contexto: 0201 foi aplicada (list_migrations) mas os campos NÃO constam no
// schema vivo (db_show_schema: dossies_versoes segue só com lead/versao/
// dados_entrada/motivo/criado_por/created) — a gravação do selo Rev.2 pela
// PARTE 1 (POST /dossie/normalizar, hooks de montagem) falharia em campo
// inexistente. Reaplica a mesma definição declarativa de 0200/0201, agora
// verificando o estado real do campo pós-save (o getByName do fields pode
// divergir do persistido — lição da 0201).
// Idempotente: no-op se o campo já existir; no-op em banco vazio.
// NÃO ALTERA: nenhum hook, nenhuma coleção além de dossies_versoes, nenhum
// dado armazenado (dados_entrada/dados_completos permanecem intocados).

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('dossies_versoes')

    function temCampo(col, nome) {
      const flds = col.fields
      for (let i = 0; i < flds.length; i++) {
        if (String(flds[i].name || '') === nome) return true
      }
      return false
    }

    if (!temCampo(col, 'formato1_rev2')) {
      col.fields.add(new JsonField({ name: 'formato1_rev2', required: false }))
    }
    if (!temCampo(col, 'versao_formato')) {
      col.fields.add(new TextField({ name: 'versao_formato', required: false }))
    }
    if (!temCampo(col, 'legado')) {
      col.fields.add(new BoolField({ name: 'legado', required: false }))
    }

    app.save(col)

    // Prova pós-save: se algum campo não persistiu, FALHA A MIGRATION
    // (nada continua sem o selo Rev.2 gravável).
    const colRe = app.findCollectionByNameOrId('dossies_versoes')
    const faltando = []
    const esperados = ['formato1_rev2', 'versao_formato', 'legado']
    for (let e = 0; e < esperados.length; e++) {
      if (!temCampo(colRe, esperados[e])) faltando.push(esperados[e])
    }
    if (faltando.length > 0) {
      throw new Error(
        '0202: campos do selo Rev.2 não persistiram em dossies_versoes: ' + faltando.join(', '),
      )
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('dossies_versoes')
    const nomes = ['formato1_rev2', 'versao_formato', 'legado']
    for (let i = 0; i < nomes.length; i++) {
      try {
        col.fields.removeByName(nomes[i])
      } catch (_) {}
    }
    app.save(col)
  },
)
