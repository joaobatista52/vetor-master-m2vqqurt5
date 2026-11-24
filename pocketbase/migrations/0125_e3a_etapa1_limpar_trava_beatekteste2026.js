/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A — PREPARAÇÃO DA PROVA — ETAPA 1: LIMPEZA DA TRAVA DE PROCESSAMENTO
 * Lead elegível: beatekteste2026 (origem_tipo 'teste', site_lead_id vazio).
 * Ação: esvaziar processado_em ('2026-11-20T22:04:20.808Z' → vazio).
 * NÃO altera nenhum outro campo. NÃO altera dados_completos, respostas ou status.
 * $app.save em migration NÃO atravessa a fase de requisição — a ponte
 * (leads_ponte_formato1_e3a2.js, onRecordUpdateRequest) NÃO é acionada aqui.
 * Idempotente: se processado_em já estiver vazio, não escreve nada.
 */

migrate(
  (app) => {
    let lead = null
    try {
      lead = app.findFirstRecordByFilter('leads', "id = 'beatekteste2026'")
    } catch (err) {
      console.log('[E3A-ETAPA1] lead beatekteste2026 não encontrada: ' + String(err))
      return
    }

    const anterior = lead.getString('processado_em')
    if (anterior === '') {
      console.log('[E3A-ETAPA1] processado_em já vazio — nenhuma escrita executada.')
      return
    }

    lead.set('processado_em', '')
    app.save(lead)
    console.log('[E3A-ETAPA1] processado_em esvaziado. Valor anterior: ' + anterior + ' → vazio.')
  },
  (app) => {
    // Revert: restaura o valor anterior da trava, se estiver vazio.
    let lead = null
    try {
      lead = app.findFirstRecordByFilter('leads', "id = 'beatekteste2026'")
    } catch (err) {
      return
    }
    if (lead.getString('processado_em') === '') {
      lead.set('processado_em', '2026-11-20T22:04:20.808Z')
      app.save(lead)
    }
  },
)
