///
// E3-A - INSTRUMENTACAO DE CUSTO POR EXECUCAO - CS-70 (rev.1)
// Etapa 0: migration aditiva e idempotente - apenas campos ausentes.
// Leitura previa (db_describe_object 'diagnosticos'): NENHUM dos dez campos
// existia. Unico campo parecido pre-existente: 'custo_gateway' (json) - nome
// distinto, NAO tocado. Criar campo duplicado e defeito novo.
///

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('diagnosticos')

    if (!col.fields.getByName('execucao_id')) {
      col.fields.add(new TextField({ name: 'execucao_id' }))
    }
    if (!col.fields.getByName('dossie_id')) {
      col.fields.add(new TextField({ name: 'dossie_id' }))
    }
    if (!col.fields.getByName('custo_gateway_usd')) {
      col.fields.add(new NumberField({ name: 'custo_gateway_usd' }))
    }
    if (!col.fields.getByName('tokens_entrada')) {
      col.fields.add(new NumberField({ name: 'tokens_entrada' }))
    }
    if (!col.fields.getByName('tokens_saida')) {
      col.fields.add(new NumberField({ name: 'tokens_saida' }))
    }
    if (!col.fields.getByName('medicao_status')) {
      col.fields.add(new TextField({ name: 'medicao_status' }))
    }
    if (!col.fields.getByName('chamadas_ia')) {
      col.fields.add(new NumberField({ name: 'chamadas_ia', onlyInt: true }))
    }
    if (!col.fields.getByName('chamadas_medidas')) {
      col.fields.add(new NumberField({ name: 'chamadas_medidas', onlyInt: true }))
    }
    if (!col.fields.getByName('instrumentacao_versao')) {
      col.fields.add(new TextField({ name: 'instrumentacao_versao' }))
    }
    if (!col.fields.getByName('medido_em')) {
      col.fields.add(new TextField({ name: 'medido_em' }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('diagnosticos')
    const nomes = [
      'execucao_id',
      'dossie_id',
      'custo_gateway_usd',
      'tokens_entrada',
      'tokens_saida',
      'medicao_status',
      'chamadas_ia',
      'chamadas_medidas',
      'instrumentacao_versao',
      'medido_em',
    ]
    for (const nome of nomes) {
      const f = col.fields.getByName(nome)
      if (f) {
        col.fields.removeByName(nome)
      }
    }
    app.save(col)
  },
)
