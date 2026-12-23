///
/// Fase 2-A — BLOCO 2, PARTE 1: coleção de sessões de devolutiva.
///
/// Registra a sessão de devolutiva de cada lead (a parte 2 — conversão na
/// devolutiva — e a parte 3 — pacote completo pós-conversão — apoiam-se nisto):
///   - lead: id do lead dono da sessão (um registro por lead — get-or-create);
///   - setor: setor do dossiê do lead;
///   - origem_acesso: como o acesso foi liberado (pagamento_confirmado | isento);
///   - iniciada_em: data de início da sessão;
///   - status: em_andamento | concluida.
///
/// Coleção nova, zero dado existente tocado. Beatek e Aurora (avô honrado)
/// ficam intocadas: nunca terão registro aqui (pagamento delas segue vazio, e
/// pendente NÃO gera sessão).
///
/// Criação/leitura pelo lead passa pela rota autenticada
/// POST /backend/v1/devolutiva/sessao (hook devolutiva_sessao.js) — por isso
/// createRule/updateRule ficam fechados; admin/consultor leem pelo painel
/// (mesma regra de papel das coleções conversoes/pagamentos, migration 0132).
///
/// Lição do projeto: campos com objetos tipados {name, type} (construtor
/// genérico new Field() é descartado pelo JSVM); índice só DEPOIS do
/// app.save, sobre a collection recarregada do banco.
///
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('devolutiva_sessoes')
    } catch (_) {
      col = null
    }
    if (col) return

    const ROLE_RULE = "@request.auth.role = 'admin' || @request.auth.role = 'consultor'"

    col = new Collection({
      type: 'base',
      name: 'devolutiva_sessoes',
      listRule: ROLE_RULE,
      viewRule: ROLE_RULE,
      createRule: null,
      updateRule: null,
      deleteRule: "@request.auth.role = 'admin'",
      fields: [
        { name: 'lead', type: 'text', required: true },
        { name: 'setor', type: 'text' },
        {
          name: 'origem_acesso',
          type: 'select',
          values: ['pagamento_confirmado', 'isento'],
          maxSelect: 1,
        },
        { name: 'iniciada_em', type: 'date' },
        {
          name: 'status',
          type: 'select',
          values: ['em_andamento', 'concluida'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_devolutiva_sessoes_lead ON devolutiva_sessoes (lead)'],
    })
    app.save(col)

    // Índice em etapa separada, sobre a collection já persistida (lição 0214).
    const col2 = app.findCollectionByNameOrId('devolutiva_sessoes')
    if (col2.fields.getByName('lead')) {
      col2.addIndex('idx_devolutiva_sessoes_lead', true, 'lead', '')
      app.save(col2)
    }
  },
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('devolutiva_sessoes')
    } catch (_) {
      return
    }
    try {
      col.removeIndex('idx_devolutiva_sessoes_lead')
    } catch (_) {}
    app.delete(col)
  },
)
