/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F — ROTA DE PROVA (TEMPORÁRIA, REMOVER APÓS A PROVA).
 *
 * Único propósito: disparar UMA execução real de IA da montagem do Pacote V2.0
 * para provar os 3 itens da rodada CLOSE-8F (instrução anti-conversa nos 4
 * prompts, fallback [PARSE_FALHOU] em Estratégia/Desdobramento, campo origem
 * nos 4 blocos). NÃO altera lógica de negócio: usa EXCLUSIVAMENTE o mecanismo
 * legítimo de disparo por EVENTO do dossie_montar_pacote_evento.js — grava a
 * trava (processado_em) + status='montagem_solicitada' na lead e o
 * onRecordAfterUpdateSuccess executa a montagem DENTRO do save (trava de
 * idempotência por lead INTACTA; SEM plano B, SEM segunda execução de IA).
 *
 * Sem chamada direta ao core aqui: o callback do evento roda dentro do
 * $app.save — se ele executar, a IA roda UMA vez; se não executar, os logs
 * E3A2_CLOSE7REV02 mostram o motivo. NUNCA chamar o core de novo (seria a
 * segunda execução — vedação do comando).
 *
 * SEM TOKEN, SEM CRON, SEM RETRY. Autorização: comando do titular
 * (1 execução de IA, ~60 créditos, sob o freio de 300 do guard GUARD-1d).
 * A execução é registrada em ia_consumo pelo contador inline (legítimo,
 * NÃO apagar) e o resultado em logs_auditoria (action=E3A2_CLOSE8F_PROVA).
 *
 * REMOVE este arquivo após a prova.
 */

routerAdd('GET', '/backend/v1/dossie/prova-close8f', (e) => {
  const T0 = Date.now()
  const prova = {
    rota: 'prova-close8f',
    etapa: 'disparo',
    lead_id: null,
    lead_status_antes: null,
    lead_status_depois: null,
    origem_tipo_antes: null,
    gatilho: null,
    evento_capturou: null,
    resultado: null,
    erro: null,
    duracao_ms: null,
  }
  try {
    // ---- user de serviço para logs_auditoria (exigido pela collection) ----
    let idUsuarioServico = null
    try {
      idUsuarioServico = $app.findFirstRecordByFilter(
        'users',
        "email = 'svc-pipeline@vetormaster.com.br'",
      ).id
    } catch (_) {}
    if (!idUsuarioServico) {
      try {
        idUsuarioServico = $app.findFirstRecordByData('users', 'role', 'admin').id
      } catch (_) {}
    }

    // ---- lead de teste FIXA: beatekteste2026 (cópia de homologação do
    //      protocolo 22out26, imune ao sync por site_lead_id vazio) ----
    let lead = null
    try {
      lead = $app.findRecordById('leads', 'beatekteste2026')
    } catch (_) {
      lead = null
    }
    if (!lead) {
      prova.erro = 'lead beatekteste2026 não encontrada'
      return e.json(200, prova)
    }
    prova.lead_id = lead.id
    prova.lead_status_antes = String(lead.get('status') || '')
    prova.origem_tipo_antes = String(lead.get('origem_tipo') || '')

    const travaAntes = String(lead.get('processado_em') || '')
    if (travaAntes !== '') {
      prova.erro =
        'trava de idempotência já gravada (processado_em=' +
        travaAntes +
        ') — montagem já executada para esta lead; NÃO disparar segunda execução.'
      return e.json(200, prova)
    }

    // ---- DISPARO LEGÍTIMO POR EVENTO: marca origem_tipo='teste' (critério de
    //      qualificação do evento), grava a trava ANTES e muda status para
    //      'montagem_solicitada' — o onRecordAfterUpdateSuccess do
    //      dossie_montar_pacote_evento.js executa a montagem DENTRO deste
    //      save (mesma cadeia do fluxo de produção). ----
    if (prova.origem_tipo_antes !== 'teste') {
      lead.set('origem_tipo', 'teste')
    }
    lead.set('processado_em', new Date().toISOString())
    lead.set('status', 'montagem_solicitada')
    $app.save(lead)
    prova.gatilho = 'evento: $app.save(status=montagem_solicitada) — dossie_montar_pacote_evento.js'

    // ---- leitura pós-save: o evento executa DENTRO do save, logo o status
    //      já reflete o desfecho (montagem_em_execucao = capturou) ----
    let leadPos = null
    try {
      leadPos = $app.findRecordById('leads', lead.id)
    } catch (_) {}
    prova.lead_status_depois = leadPos ? String(leadPos.get('status') || '') : null
    prova.evento_capturou = prova.lead_status_depois === 'montagem_em_execucao'

    // ---- registro da prova em logs_auditoria ----
    try {
      const col = $app.findCollectionByNameOrId('logs_auditoria')
      const lg = new Record(col)
      if (idUsuarioServico) lg.set('user', idUsuarioServico)
      lg.set('action', 'E3A2_CLOSE8F_PROVA')
      lg.set('resource', 'e3a2_prova_close8f_temp')
      let detalhe = ''
      try {
        detalhe = JSON.stringify({
          lead_id: prova.lead_id,
          gatilho: prova.gatilho,
          status_antes: prova.lead_status_antes,
          status_depois: prova.lead_status_depois,
          evento_capturou: prova.evento_capturou,
          erro: prova.erro,
        })
      } catch (errS) {
        detalhe = String(prova.erro || 'sem detalhe')
      }
      lg.set('details', detalhe.substring(0, 10000))
      $app.save(lg)
    } catch (errLg) {
      console.log(
        '[E3A2-CLOSE8F-PROVA] falha ao gravar logs_auditoria: ' +
          String((errLg && errLg.message) || errLg),
      )
    }

    prova.duracao_ms = Date.now() - T0
    return e.json(200, prova)
  } catch (errProva) {
    prova.erro = String((errProva && errProva.message) || errProva)
    prova.duracao_ms = Date.now() - T0
    return e.json(200, prova)
  }
})
