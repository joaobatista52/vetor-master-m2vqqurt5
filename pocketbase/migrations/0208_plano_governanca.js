// Migration 0208 — Plano de Desenvolvimento 100% dinâmico: coleção `plano_governanca`.
//
// Decisão do titular: /admin/plano não pode ter texto fixo em código ("cockpit de
// avião no chão com o avião voando"). As Seções 4–5 (fases/etapas e dívidas) passam
// a ler esta coleção ao vivo, ordenada por `ordem`.
//
// Campos: titulo, descricao, status (pendente/em_andamento/concluida/bloqueada),
// data_evento, ordem, detalhes (JSON).
//
// Idempotente: up não recria registros que já existem (chave por titulo).
// down: remove apenas os registros criados nesta migration.

const REGISTROS = [
  {
    titulo: 'Etapa A FECHADA em 21/12/26 com prova em banco',
    descricao:
      "Montagem CTA da Aurora Trading provada: dossiê reconstruído (Rev.2), portão corrigido e pacote tipo_pacote='cta' gravado.",
    status: 'concluida',
    data_evento: '2026-12-21 00:00:00.000Z',
    ordem: 100,
    detalhes: {
      tipo: 'etapa',
      provas: [
        'Dossiê da Aurora Trading reconstruído com selo V7.5 (dossies_versoes versão 8).',
        'Portão CTA corrigido: o porteiro lia a própria trava — corrigido na v0.0.365 (critério (b) lê somente original(), pré-trava).',
        "Pacote tipo_pacote='cta' gravado em pacotes_v2; custo 0 em ia_consumo — montagem determinística, IA só roda na devolutiva pós-conversão.",
      ],
    },
  },
  {
    titulo: 'Dívida: falha sem motivo da montagem',
    descricao:
      'Montagem CTA gravava falha sem codigo_erro/motivo preenchido. RESOLVIDA: o porteiro lia a própria trava — corrigido na v0.0.365.',
    status: 'concluida',
    data_evento: '2026-12-21 00:00:00.000Z',
    ordem: 200,
    detalhes: {
      tipo: 'divida',
      resolucao: 'Porteiro lendo a própria trava — corrigido v0.0.365.',
    },
  },
  {
    titulo: 'Dívida: casamento de setor que cai no método alternativo do selo',
    descricao:
      'Lead cujo setor cai no método alternativo do selo do instrumento V7.5 ainda sem casamento garantido na esteira.',
    status: 'pendente',
    data_evento: '',
    ordem: 210,
    detalhes: { tipo: 'divida' },
  },
  {
    titulo: 'Dívida: FORMATO1_LEGADO no dossiê da Aurora (falta pergunta_id por seção)',
    descricao:
      'Dossiê reconstruído da Aurora ainda sem pergunta_id por seção — tratado como legado pelo leitor do Formato 1.',
    status: 'pendente',
    data_evento: '',
    ordem: 220,
    detalhes: { tipo: 'divida' },
  },
  {
    titulo: 'Dívida: anomalia de persistência de schema 0200–0207',
    descricao:
      'Migrations 0200–0207 constam applied mas campos formato1_rev2/versao_formato/legado de dossies_versoes não materializaram no schema vivo. Aguardando suporte Skip Cloud.',
    status: 'bloqueada',
    data_evento: '',
    ordem: 230,
    detalhes: { tipo: 'divida', bloqueio: 'Aguardando suporte Skip Cloud.' },
  },
]

migrate(
  (app) => {
    // --- 1) Coleção (idempotente)
    let col = null
    try {
      col = app.findCollectionByNameOrId('plano_governanca')
    } catch (_) {
      col = null
    }
    if (!col) {
      col = new Collection({
        name: 'plano_governanca',
        type: 'base',
        // Leitura para qualquer usuário autenticado do App; escrita apenas superuser
        // (governança é mantida no painel Skip Cloud — nunca pelo App).
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'titulo', type: 'text', required: true, min: 1, max: 300 },
          { name: 'descricao', type: 'text', max: 2000 },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['pendente', 'em_andamento', 'concluida', 'bloqueada'],
            maxSelect: 1,
          },
          { name: 'data_evento', type: 'date' },
          { name: 'ordem', type: 'number', onlyInt: true },
          { name: 'detalhes', type: 'json', maxSize: 2000000 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_plano_governanca_ordem ON plano_governanca (ordem)'],
      })
      app.save(col)
    } else {
      // Garante campos caso a coleção já exista com menos campos
      const campos = ['titulo', 'descricao', 'status', 'data_evento', 'ordem', 'detalhes']
      for (let i = 0; i < campos.length; i++) {
        if (!col.fields.getByName(campos[i])) {
          if (campos[i] === 'status')
            col.fields.add(
              new SelectField({
                name: 'status',
                required: true,
                values: ['pendente', 'em_andamento', 'concluida', 'bloqueada'],
                maxSelect: 1,
              }),
            )
          else if (campos[i] === 'data_evento')
            col.fields.add(new DateField({ name: 'data_evento' }))
          else if (campos[i] === 'ordem')
            col.fields.add(new NumberField({ name: 'ordem', onlyInt: true }))
          else if (campos[i] === 'detalhes')
            col.fields.add(new JSONField({ name: 'detalhes', maxSize: 2000000 }))
          else
            col.fields.add(
              new TextField({ name: campos[i], max: campos[i] === 'titulo' ? 300 : 2000 }),
            )
        }
      }
      app.save(col)
    }

    // --- 2) Seed inicial (idempotente, por titulo)
    for (let i = 0; i < REGISTROS.length; i++) {
      const r = REGISTROS[i]
      let existentes = []
      try {
        existentes = app.findRecordsByFilter(
          'plano_governanca',
          "titulo = '" + r.titulo.replace(/'/g, "\\'") + "'",
          '',
          1,
          0,
        )
      } catch (_) {}
      if (existentes && existentes.length > 0) continue
      const rec = new Record(app.findCollectionByNameOrId('plano_governanca'))
      rec.set('titulo', r.titulo)
      rec.set('descricao', r.descricao)
      rec.set('status', r.status)
      if (r.data_evento) rec.set('data_evento', r.data_evento)
      rec.set('ordem', r.ordem)
      rec.set('detalhes', JSON.stringify(r.detalhes))
      app.save(rec)
      console.log('plano_governanca: seed gravado — ' + r.titulo)
    }
  },
  (app) => {
    // down: remove apenas os registros desta migration e a coleção
    try {
      for (let i = 0; i < REGISTROS.length; i++) {
        const titulo = REGISTROS[i].titulo.replace(/'/g, "\\'")
        let recs = []
        try {
          recs = app.findRecordsByFilter('plano_governanca', "titulo = '" + titulo + "'", '', 1, 0)
        } catch (_) {}

        for (let j = 0; j < recs.length; j++) app.delete(recs[j])
      }
      const col = app.findCollectionByNameOrId('plano_governanca')
      app.delete(col)
    } catch (_) {}
  },
)
