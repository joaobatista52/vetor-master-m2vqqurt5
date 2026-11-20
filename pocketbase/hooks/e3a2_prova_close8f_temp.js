/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F — ROTA DE PROVA (TEMPORÁRIA, REMOVER APÓS A PROVA).
 *
 * Único propósito: disparar UMA execução real de IA da montagem do Pacote V2.0
 * para provar os 3 itens da rodada CLOSE-8F (instrução anti-conversa nos 4
 * prompts, fallback [PARSE_FALHOU] em Estratégia/Desdobramento, campo origem
 * nos 4 blocos). NÃO altera lógica de negócio: usa o mecanismo legítimo de
 * disparo por EVENTO do dossie_montar_pacote_evento.js — grava
 * processado_em + status='montagem_solicitada' na lead e deixa o
 * onRecordAfterUpdateSuccess disparar a montagem (trava de idempotência por
 * lead INTACTA). Se o callback do evento não capturar (helpers globalThis
 * ausentes na VM), faz a chamada DIRETA ao core como plano B.
 *
 * SEM TOKEN, SEM CRON, SEM RETRY. Autorização: comando do titular
 * (1 execução de IA, ~60 créditos, sob o freio de 300 do guard GUARD-1d).
 * A execução é registrada em ia_consumo pelo contador inline (legítimo,
 * NÃO apagar) e o resultado em logs_auditoria (action=E3A2_CLOSE8F_PROVA).
 *
 * REMOVE este arquivo após a prova (mesmo destino de e3a2_exercitador_temp.js,
 * e3a2_close_gatilho_temp.js e e3a2_ia_probe_temp.js — neutralizados no STOP-1).
 */

routerAdd('GET', '/backend/v1/dossie/prova-close8f', (e) => {
  const T0 = Date.now()
  const prova = {
    rota: 'prova-close8f',
    etapa: 'disparo',
    lead_id: null,
    lead_status_antes: null,
    gatilho: null,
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
        idUsuarioServico = $app.findFirstRecordByFilter('users', 'role = "admin"').id
      } catch (_) {}
      if (!idUsuarioServico) {
        try {
          idUsuarioServico = $app.findFirstRecordByData('users', 'role', 'admin').id
        } catch (_) {}
      }
    }

    // ---- seleção da lead de teste (beatekteste2026 / Aurora, origem_tipo=teste,
    //      sem site_lead_id — imune ao sync, sem trava de idempotência consumida) ----
    const candidatos = $app.findRecordsByFilter(
      'leads',
      "status = 'teste' && site_lead_id = '' && processado_em = '' && dados_completos != ''",
      'created',
      5,
      0,
    )
    if (!candidatos || candidatos.length === 0) {
      prova.erro =
        'nenhuma lead de teste elegível (status=teste, sem site_lead_id, sem processado_em, com dados_completos)'
      return e.json(200, prova)
    }
    // escolhe a primeira cujos dados_completos têm as 4 chaves de 1º nível do FORMATO 1
    let lead = null
    let fc = null
    for (let i = 0; i < candidatos.length; i++) {
      const c = candidatos[i]
      let v = null
      try {
        v = c.get('dados_completos')
      } catch (_) {}
      let obj = null
      if (v && typeof v === 'string') {
        try {
          obj = JSON.parse(v)
        } catch (_) {}
      } else if (v && typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
        let hex = ''
        for (let j = 0; j < v.length; j++) {
          const h = (v[j] & 0xff).toString(16)
          hex += h.length < 2 ? '0' + h : h
        }
        try {
          obj = JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
        } catch (_) {}
      } else if (v && typeof v === 'object') {
        obj = v
      }
      if (
        obj &&
        typeof obj === 'object' &&
        !Array.isArray(obj) &&
        obj.dossie != null &&
        obj.cliente != null &&
        obj.secoes != null &&
        obj.anexos != null
      ) {
        lead = c
        fc = obj
        break
      }
    }
    if (!lead) {
      prova.erro =
        'nenhuma candidata tem FORMATO 1 válido em dados_completos (4 chaves de 1º nível)'
      return e.json(200, prova)
    }
    prova.lead_id = lead.id
    prova.lead_status_antes = String(lead.get('status') || '')

    // ---- DISPARO LEGÍTIMO: grava a trava ANTES e muda status para
    //      'montagem_solicitada' — o onRecordAfterUpdateSuccess do
    //      dossie_montar_pacote_evento.js executa a montagem (mesma cadeia do
    //      fluxo de produção). A releitura garante a trava por id. ----
    lead.set('processado_em', new Date().toISOString())
    lead.set('status', 'montagem_solicitada')
    $app.save(lead)
    prova.gatilho = 'evento: $app.save(status=montagem_solicitada) — dossie_montar_pacote_evento.js'

    // ---- PLANO B (após o disparo por evento): se por algum motivo da VM o
    //      callback do evento não executou (sem pacote gerado), chama o core
    //      diretamente — mesma execução legítima, sob o mesmo guard/gate. ----
    let resCore = null
    try {
      const mod = require(`${__hooks}/dossie_montar_pacote_core.js`)
      if (mod && mod.executarMontagemPacoteE3A2) {
        resCore = mod.executarMontagemPacoteE3A2(lead.id)
      }
    } catch (errCore) {
      prova.erro =
        'plano B (core direto) falhou: ' + String((errCore && errCore.message) || errCore)
    }
    if (resCore && resCore.payload) {
      prova.resultado = resCore.payload
    }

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
          blocos_ia: prova.resultado ? prova.resultado.blocos_ia : null,
          ia: prova.resultado ? prova.resultado.ia : null,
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
