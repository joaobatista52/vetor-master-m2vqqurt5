///
/// Fase 2-A — BLOCO 1 (corretiva): campos de cobrança manual do Diagnóstico Estratégico (R$ 290)
///
/// A migration 0213 original foi gravada com construtores genéricos (new Field(...)),
/// que este runtime PocketBase (JSVM) descartou silenciosamente: a collection foi
/// salva SEM os campos de pagamento, mas com o índice idx_leads_pagamento_status
/// referenciando a coluna inexistente (fonte do erro "no such column: pagamento_status").
///
/// Esta migration é ADDITIVA e IDEMPOTENTE:
///   1. adiciona cada campo de pagamento com o construtor TIPADO correto, apenas se não existir;
///   2. salva a collection (os campos passam a existir de fato no SQLite);
///   3. somente DEPOIS, cria o índice idx_leads_pagamento_status — em etapa separada,
///      sobre a collection já recarregada do banco — garantindo que a coluna exista.
///
/// Nenhum dado existente é alterado (sem backfill). Beatek e Aurora (avô honrado)
/// ficam intocadas: os campos novos nascem vazios para todos os leads.
///
migrate(
  (app) => {
    // ── Etapa 1: campos (construtores tipados, sempre com app.save imediato) ──
    const col1 = app.findCollectionByNameOrId('leads')

    if (!col1.fields.getByName('pagamento_status')) {
      col1.fields.add(
        new SelectField({
          name: 'pagamento_status',
          values: [
            'aguardando_comprovante',
            'aguardando_confirmacao',
            'confirmado',
            'recusado',
            'isento',
          ],
          maxSelect: 1,
          required: false,
        }),
      )
    }
    if (!col1.fields.getByName('valor_pago_diagnostico')) {
      col1.fields.add(new NumberField({ name: 'valor_pago_diagnostico', onlyInt: false }))
    }
    if (!col1.fields.getByName('data_pagamento')) {
      col1.fields.add(new DateField({ name: 'data_pagamento' }))
    }
    if (!col1.fields.getByName('pagamento_origem_credito')) {
      col1.fields.add(new TextField({ name: 'pagamento_origem_credito' }))
    }
    if (!col1.fields.getByName('pagamento_motivo_recusa')) {
      col1.fields.add(new TextField({ name: 'pagamento_motivo_recusa' }))
    }
    if (!col1.fields.getByName('pagamento_estado_anterior')) {
      col1.fields.add(new TextField({ name: 'pagamento_estado_anterior' }))
    }
    if (!col1.fields.getByName('pagamento_anexado_em')) {
      col1.fields.add(new DateField({ name: 'pagamento_anexado_em' }))
    }
    if (!col1.fields.getByName('pagamento_confirmado_em')) {
      col1.fields.add(new DateField({ name: 'pagamento_confirmado_em' }))
    }
    if (!col1.fields.getByName('pagamento_comprovante')) {
      col1.fields.add(
        new FileField({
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
        }),
      )
    }
    app.save(col1)

    // ── Etapa 2: índice, SOMENTE DEPOIS de os campos existirem no banco ──
    // Recarrega a collection já persistida (agora com pagamento_status como coluna real)
    // e usa col.addIndex, que é idempotente por si só.
    const col2 = app.findCollectionByNameOrId('leads')
    if (col2.fields.getByName('pagamento_status')) {
      col2.addIndex('idx_leads_pagamento_status', false, 'pagamento_status', '')
      app.save(col2)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('leads')
    let alterado = false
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
        col.fields.removeByName(nome)
        alterado = true
      } catch (_) {}
    })
    try {
      col.removeIndex('idx_leads_pagamento_status')
      alterado = true
    } catch (_) {}
    if (alterado) {
      app.save(col)
    }
  },
)
