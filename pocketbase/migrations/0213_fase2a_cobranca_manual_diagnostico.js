///
/// Fase 2-A — BLOCO 1: Fluxo de cobrança manual do Diagnóstico Estratégico (R$ 290)
///
/// Migration ÚNICA e idempotente: adiciona os campos de pagamento no lead.
/// Nenhum dado existente é alterado (sem backfill). Beatek e Aurora (avô honrado)
/// ficam intocadas: os campos novos nascem vazios para todos os leads.
///
migrate(
  (app) => {
    const campos = [
      {
        type: 'select',
        name: 'pagamento_status',
        maxSelect: 1,
        values: [
          'aguardando_comprovante',
          'aguardando_confirmacao',
          'confirmado',
          'recusado',
          'isento',
        ],
      },
      { type: 'number', name: 'valor_pago_diagnostico', onlyInt: false },
      { type: 'date', name: 'data_pagamento' },
      { type: 'text', name: 'pagamento_origem_credito' },
      { type: 'text', name: 'pagamento_motivo_recusa' },
      { type: 'text', name: 'pagamento_estado_anterior' },
      { type: 'date', name: 'pagamento_anexado_em' },
      { type: 'date', name: 'pagamento_confirmado_em' },
      {
        type: 'file',
        name: 'pagamento_comprovante',
        maxSelect: 1,
        maxSize: 26214400, // 25 MB — mesmo limite dos demais anexos do lead
        mimeTypes: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
      },
    ]

    const c = app.findCollectionByNameOrId('leads')
    let alterado = false
    campos.forEach((f) => {
      let existe = false
      try {
        c.fields.getByName(f.name)
        existe = true
      } catch (_) {
        existe = false
      }
      if (!existe) {
        c.fields.add(new Field(f))
        alterado = true
      }
    })

    // Índice para a fila de pagamentos a confirmar
    const idx = 'CREATE INDEX idx_leads_pagamento_status ON leads (pagamento_status)'
    const existentes = c.indexes || []
    if (existentes.indexOf(idx) === -1) {
      c.indexes = existentes.concat([idx])
      alterado = true
    }

    if (alterado) {
      app.save(c)
    }
  },
  (app) => {
    const c = app.findCollectionByNameOrId('leads')
    const nomes = [
      'pagamento_status',
      'valor_pago_diagnostico',
      'data_pagamento',
      'pagamento_origem_credito',
      'pagamento_motivo_recusa',
      'pagamento_estado_anterior',
      'pagamento_anexado_em',
      'pagamento_confirmado_em',
      'pagamento_comprovante',
    ]
    nomes.forEach((nome) => {
      try {
        c.fields.removeByName(nome)
      } catch (_) {}
    })
    c.indexes = (c.indexes || []).filter((i) => i.indexOf('idx_leads_pagamento_status') === -1)
    app.save(c)
  },
)
