migrate(
  (app) => {
    // E3-A-2-GUARD-1c — collection ia_consumo (contador de consumo de IA por dia)
    // Preenchida pelo helper ia_gate.js após cada chamada AUTORIZADA de IA.
    // Idempotente: se a collection já existir, não recria.

    let col = null
    try {
      col = app.findCollectionByNameOrId('ia_consumo')
    } catch (_) {
      col = null
    }

    if (!col) {
      col = new Collection({
        name: 'ia_consumo',
        type: 'base',
        // Superusers-only: só os hooks (server-side) gravam aqui; nenhum app
        // user lê/escreve pela API REST.
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'dia', type: 'text', required: true, max: 10, min: 10 }, // YYYY-MM-DD
          { name: 'criado_em', type: 'date' },
          { name: 'tipo', type: 'text', required: true, max: 20 }, // reasoning|fast|embedding
          { name: 'peso', type: 'number' },
          { name: 'funcao', type: 'text', required: true, max: 200 },
          { name: 'lead_id', type: 'text', max: 100 }, // opcional
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_ia_consumo_dia ON ia_consumo (dia)',
          'CREATE INDEX idx_ia_consumo_dia_funcao ON ia_consumo (dia, funcao)',
        ],
      })
      app.save(col)
    }
  },
  (app) => {
    // down: remove somente a collection criada nesta migration
    try {
      const col = app.findCollectionByNameOrId('ia_consumo')
      app.delete(col)
    } catch (_) {}
  },
)
