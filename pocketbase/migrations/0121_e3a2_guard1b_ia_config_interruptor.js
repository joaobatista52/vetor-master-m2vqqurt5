migrate(
  (app) => {
    // E3-A-2-GUARD-1b — collection ia_config (interruptor geral de IA)
    // Idempotente: se a collection já existir, apenas garante o registro inicial.

    let col = null
    try {
      col = app.findCollectionByNameOrId('ia_config')
    } catch (_) {
      col = null
    }

    if (!col) {
      col = new Collection({
        name: 'ia_config',
        type: 'base',
        // Superusers-only: o interruptor é operado pelo painel do PocketBase
        // (Superuser) e consultado server-side pelos hooks — nenhum app user.
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'ia_ativa', type: 'bool' }, // NUNCA required: bool required=true só aceita true
          { name: 'motivo', type: 'text', max: 500 }, // opcional: por que foi desligada
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(col)
    } else {
      // Idempotência: garante o campo ia_ativa caso a collection exista sem ele
      if (!col.fields.getByName('ia_ativa')) {
        col.fields.add(new BoolField({ name: 'ia_ativa' }))
        app.save(col)
      }
    }

    // Registro inicial único (idempotente): ia_ativa = true
    let jaTem = 0
    try {
      jaTem = app.countRecords('ia_config')
    } catch (_) {
      jaTem = 0
    }
    if (jaTem === 0) {
      const rec = new Record(col)
      rec.set('ia_ativa', true)
      rec.set('motivo', 'Estado inicial GUARD-1b — IA ligada')
      app.save(rec)
    }
  },
  (app) => {
    // down: remove somente a collection criada nesta migration
    try {
      const col = app.findCollectionByNameOrId('ia_config')
      app.delete(col)
    } catch (_) {}
  },
)
