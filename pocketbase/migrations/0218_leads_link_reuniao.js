///
/// Fase 2-A — E-mail de devolutiva agendada/reagendada.
///
/// Adiciona o campo `link_reuniao` (text, opcional) na coleção `leads`.
/// Idempotente: se o campo já existir, a migration é no-op.
/// Nenhum backfill: leads existentes ficam com link_reuniao vazio.
///
migrate(
  (app) => {
    const c = app.findCollectionByNameOrId('leads')
    let existe = false
    try {
      c.fields.getByName('link_reuniao')
      existe = true
    } catch (_) {
      existe = false
    }
    if (!existe) {
      c.fields.add(new TextField({ name: 'link_reuniao', type: 'text' }))
      app.save(c)
    }
  },
  (app) => {
    const c = app.findCollectionByNameOrId('leads')
    try {
      c.fields.removeByName('link_reuniao')
      app.save(c)
    } catch (_) {}
  },
)
