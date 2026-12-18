/// <reference path="../pb_data/types.d.ts" />
// 0202 — PARTE 2-A Rev.2 — CORRETIVA: campos do selo Rev.2 em dossies_versoes
//
// Contexto: 0200/0201 constam como "applied" (list_migrations) mas os campos
// NÃO materializaram no schema vivo (db_show_schema: dossies_versoes segue só
// com lead/versao/dados_entrada/motivo/criado_por/created) — a gravação do
// selo Rev.2 pela PARTE 1 (POST /dossie/normalizar, hooks de montagem) falharia
// em campo inexistente.
//
// Causa da reprovação anterior (QA): `new JsonField(...)` — construtor
// INEXISTENTE na JSVM do PocketBase. Padrão idiomático do projeto (0132/0133):
// JSONField p/ estrutura, TextField p/ string, BoolField p/ booleano.
//
// Estratégia idempotente (sem tocar em dados):
//  1. getByName p/ descobrir quais campos AINDA faltam (no-op se já existirem);
//  2. save(col) UMA vez se algo foi adicionado;
//  3. save(col) de novo SEMPRE (toque mínimo, sem reescrever nenhum registro) —
//     é o que materializa a coleção no schema vivo mesmo quando a 1ª save não
//     persistiu (lição da 0201, onde a save única não foi suficiente);
//  4. Prova pós-save: campo faltando => FALHA A MIGRATION (nada continua sem o
//     selo Rev.2 gravável).
// NÃO ALTERA: nenhum hook, nenhuma coleção além de dossies_versoes, nenhum
// registro (dados_entrada/dados_completos/legado/viva permanecem intocados —
// Beatek beatekteste2026 e Aurora t8zia1qyovt9cof preservadas).

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('dossies_versoes')

    function temCampo(col, nome) {
      try {
        col.fields.getByName(nome)
        return true
      } catch (_) {
        return false
      }
    }

    let adicionou = false
    if (!temCampo(col, 'formato1_rev2')) {
      // JSONField (não JsonField) — padrão do projeto (0132/0133).
      col.fields.add(new JSONField({ name: 'formato1_rev2', maxSize: 2000000 }))
      adicionou = true
    }
    if (!temCampo(col, 'versao_formato')) {
      col.fields.add(new TextField({ name: 'versao_formato', required: false }))
      adicionou = true
    }
    if (!temCampo(col, 'legado')) {
      col.fields.add(new BoolField({ name: 'legado', required: false }))
      adicionou = true
    }
    app.save(col)

    // Re-save SEMPRE (mesmo sem adição): força a materialização da coleção no
    // schema vivo mesmo quando a 1ª save não persistiu (o caso 0200/0201).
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
      } catch (_) {
        // campo já ausente — idempotente
      }
    }
    app.save(col)
  },
)
