migrate(
  (app) => {
    // FASE 1 — Conversão + Pagamento manual (zero IA, zero gateway)
    // Coleções mínimas: conversoes (lead, nivel, valor, devolutiva, proposta) e
    // pagamentos (conversao, valor, meio, comprovante, data). Liberação do nível
    // é feita por HOOK (conversao_fase1.js) ao gravar o pagamento — nunca por
    // clique manual. Idempotente: re-execução só acrescenta o que falta.
    const ROLE_RULE = "@request.auth.role = 'admin' || @request.auth.role = 'consultor'"

    // ---------------- conversoes ----------------
    let convCol = null
    try {
      convCol = app.findCollectionByNameOrId('conversoes')
    } catch (_) {
      convCol = null
    }
    if (!convCol) {
      convCol = new Collection({
        name: 'conversoes',
        type: 'base',
        listRule: ROLE_RULE,
        viewRule: ROLE_RULE,
        createRule: ROLE_RULE,
        updateRule: ROLE_RULE,
        deleteRule: "@request.auth.role = 'admin'",
        fields: [
          { name: 'lead', type: 'text', required: true },
          {
            name: 'nivel',
            type: 'select',
            values: ['SaaS Puro', 'MaaS Híbrido', 'Bespoke CaaS'],
            maxSelect: 1,
            required: true,
          },
          { name: 'valor', type: 'number', required: true },
          {
            name: 'fase_origem',
            type: 'select',
            values: ['lista_espera', 'pos_devolutiva'],
            maxSelect: 1,
          },
          { name: 'registrado_por', type: 'text' },
          { name: 'observacao', type: 'text' },
          { name: 'nivel_liberado', type: 'bool' },
          { name: 'nivel_liberado_em', type: 'date' },
          { name: 'pagamento_id', type: 'text' },
          { name: 'devolutiva_realizada', type: 'bool' },
          { name: 'devolutiva_em', type: 'date' },
          { name: 'devolutiva_registrada_por', type: 'text' },
          { name: 'doc_balanco', type: 'text' },
          { name: 'doc_dre', type: 'text' },
          { name: 'doc_fluxo_caixa', type: 'text' },
          { name: 'proposta_gerada', type: 'bool' },
          { name: 'proposta_gerada_em', type: 'date' },
          { name: 'proposta_documento', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_conversoes_lead ON conversoes (lead)',
          'CREATE INDEX idx_conversoes_nivel_liberado ON conversoes (nivel_liberado)',
        ],
      })
      app.save(convCol)
    } else {
      const nomes = [
        'lead',
        'nivel',
        'valor',
        'fase_origem',
        'registrado_por',
        'observacao',
        'nivel_liberado',
        'nivel_liberado_em',
        'pagamento_id',
        'devolutiva_realizada',
        'devolutiva_em',
        'devolutiva_registrada_por',
        'doc_balanco',
        'doc_dre',
        'doc_fluxo_caixa',
        'proposta_gerada',
        'proposta_gerada_em',
        'proposta_documento',
      ]
      let mudou = false
      for (let i = 0; i < nomes.length; i++) {
        if (!convCol.fields.getByName(nomes[i])) {
          convCol.fields.add(new TextField({ name: nomes[i] }))
          mudou = true
        }
      }
      if (mudou) app.save(convCol)
    }

    // ---------------- pagamentos ----------------
    let pagCol = null
    try {
      pagCol = app.findCollectionByNameOrId('pagamentos')
    } catch (_) {
      pagCol = null
    }
    if (!pagCol) {
      pagCol = new Collection({
        name: 'pagamentos',
        type: 'base',
        listRule: ROLE_RULE,
        viewRule: ROLE_RULE,
        createRule: ROLE_RULE,
        updateRule: ROLE_RULE,
        deleteRule: "@request.auth.role = 'admin'",
        fields: [
          { name: 'conversao', type: 'text', required: true },
          { name: 'valor', type: 'number', required: true },
          {
            name: 'meio',
            type: 'select',
            values: ['pix', 'boleto', 'link', 'transferencia'],
            maxSelect: 1,
          },
          { name: 'comprovante', type: 'text' },
          { name: 'data_pagamento', type: 'date' },
          { name: 'registrado_por', type: 'text' },
          { name: 'liberou_nivel', type: 'bool' },
          { name: 'liberado_em', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_pagamentos_conversao ON pagamentos (conversao)'],
      })
      app.save(pagCol)
    }

    // ---------------- leads: valor_contratado + data_conversao ----------------
    const leadsCol = app.findCollectionByNameOrId('leads')
    let mudouLeads = false
    if (!leadsCol.fields.getByName('valor_contratado')) {
      leadsCol.fields.add(new NumberField({ name: 'valor_contratado' }))
      mudouLeads = true
    }
    if (!leadsCol.fields.getByName('data_conversao')) {
      leadsCol.fields.add(new DateField({ name: 'data_conversao' }))
      mudouLeads = true
    }
    if (mudouLeads) app.save(leadsCol)
  },
  (app) => {
    try {
      const leadsCol = app.findCollectionByNameOrId('leads')
      if (leadsCol.fields.getByName('valor_contratado')) {
        leadsCol.fields.removeByName('valor_contratado')
      }
      if (leadsCol.fields.getByName('data_conversao')) {
        leadsCol.fields.removeByName('data_conversao')
      }
      app.save(leadsCol)
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('pagamentos'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('conversoes'))
    } catch (_) {}
  },
)
