/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-GUARD-1c-R-FIM — rota de PROVA 2 (EVENTO) executável por HTTP.
 *
 * Motivação: o callback de evento (onRecordAfterUpdateSuccess em leads) roda
 * DENTRO do backend — a rodada anterior (1c-R) não conseguiu observá-lo de fora.
 * Esta rota resolve isso: recebe o id de uma LEAD DE TESTE (NUNCA uma lead
 * real), atualiza a lead para o status 'guard1cr_prova' — o MESMO gatilho que
 * dispara o callback de evento real em guard1cr_prova_evento.js — e devolve
 * em JSON o resultado que o PRÓPRIO callback gravou em logs_auditoria no
 * finally (action='guard1cr_prova_evento': gate_bloqueou_com_ia_off,
 * gate_bloqueou_com_ia_on, contador_gravado, limpeza, erro). NÃO chama IA real.
 *
 * TOKEN LITERAL TEMPORÁRIO (E3-A-2-GUARD-1d): provas anteriores por env
 * GUARD1CR_PROVA_TOKEN falharam com 403 dentro do callback de rota (JSVM não
 * resolve $os.getenv de forma confiável aqui). REMOVIDO ao final da rodada 1d.
 */
const GUARD1D_TOKEN_PROVA = 'VM-G1D-PROVA-7QK2X9'

routerAdd('GET', '/backend/v1/guard1cr-prova-evento/{token}/{leadId}', (e) => {
  const resultado = {
    sucesso: false,
    token_ok: false,
    lead_encontrada: null,
    lead_era_real: null,
    callback_executado: null,
    resultado_evento: null,
    ia_ativa_apos_prova: null,
    status_restaurado: null,
    erro: null,
  }

  try {
    const token = e.request.pathValue('token') || ''
    // TOKEN LITERAL (E3-A-2-GUARD-1d), declarado INLINE no callback (a JSVM
    // re-vinculada não resolve top-level nem env). Removido após as provas.
    const esperado = 'VM-G1D-PROVA-7QK2X9'
    if (!esperado || token !== esperado) {
      return e.json(403, { sucesso: false, erro: 'token invalido' })
    }
    resultado.token_ok = true

    const leadId = e.request.pathValue('leadId') || ''
    let lead = null
    try {
      lead = $app.findRecordById('leads', leadId)
    } catch (_) {
      return e.json(404, { sucesso: false, erro: 'lead nao encontrada', lead_id: leadId })
    }

    // SEGURANÇA: nunca tocar uma lead real. Só prossegue se a lead já estiver
    // marcada como lead de TESTE (protocolo contém 'TESTE' ou é a cópia Beatek).
    const protocolo = String(lead.getString('protocolo') || '')
    const ehTeste = protocolo.indexOf('TESTE') !== -1 || protocolo.indexOf('guard1cr') !== -1
    resultado.lead_encontrada = leadId
    resultado.lead_era_real = !ehTeste
    if (!ehTeste) {
      return e.json(403, {
        sucesso: false,
        erro: 'lead nao marcada como TESTE — prova abortada (nunca tocar lead real)',
        protocolo: protocolo,
      })
    }

    // ---- dispara o callback de evento real (guard1cr_prova_evento.js) ----
    const statusOriginal = lead.getString('status')
    lead.set('status', 'guard1cr_prova')
    $app.save(lead) // ← evento onRecordAfterUpdateSuccess dispara AQUI
    resultado.callback_executado = true

    // ---- resultado literal gravado pelo callback no finally ----
    try {
      const resFinal = $app.findFirstRecordByFilter(
        'logs_auditoria',
        "action = 'guard1cr_prova_evento'",
      )
      resultado.resultado_evento = resFinal.getString('details')
    } catch (_) {
      resultado.resultado_evento = null
    }
    // Estado do interruptor após a limpeza do callback (restaurado).
    try {
      const cfg2 = $app.findFirstRecordByFilter('ia_config', '')
      resultado.ia_ativa_apos_prova = cfg2.getBool('ia_ativa')
    } catch (_) {
      resultado.ia_ativa_apos_prova = 'não consultada'
    }

    // ---- restaura o status original da lead de teste ----
    try {
      const lead2 = $app.findRecordById('leads', leadId)
      lead2.set('status', statusOriginal)
      $app.save(lead2)
      resultado.status_restaurado = statusOriginal
    } catch (errRest) {
      resultado.status_restaurado = 'FALHA: ' + ((errRest && errRest.message) || errRest)
    }

    resultado.sucesso = resultado.callback_executado === true && !!resultado.resultado_evento

    return e.json(200, resultado)
  } catch (errProva) {
    resultado.erro = (errProva && errProva.message) || String(errProva)
    return e.json(500, resultado)
  }
})
