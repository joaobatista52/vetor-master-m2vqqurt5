/// <reference path="../pb_data/types.d.ts" />

/**
 * Fase 2-A — BLOCO 2, PARTE 2: GATE FAIL-CLOSED da conversão na devolutiva.
 *
 * Regra central do titular: a conversão só ocorre NA devolutiva, para TODO
 * lead. Cruzamento devolutiva_sessoes ⇄ conversoes (campo devolutiva_sessao na
 * própria conversão):
 *   - CRIAÇÃO de conversão SEM sessão de devolutiva gravada para a lead →
 *     bloqueada (403), nada é gravado;
 *   - ATUALIZAÇÃO que marca devolutiva_realizada (false → true) sem sessão →
 *     bloqueada (403);
 *   - quando o chamador não informa devolutiva_sessao mas existe sessão da
 *     lead, o gate preenche o vínculo (idempotente);
 *   - sessão informada que não corresponde à sessão da lead → bloqueada;
 *   - qualquer falha inesperada na checagem → bloqueia (fail-closed).
 *
 * Nenhuma migration, nenhum dado existente tocado: Beatek e Aurora (avô
 * honrado) não têm conversões novas — e atualizações que NÃO marcam
 * devolutiva_realizada passam sem alteração. Zero IA. Zero alteração no
 * /admin/ingestao, no núcleo de montagem e no Consultor Digital.
 */

function gateSessaoDaLead(leadId) {
  try {
    return $app.findFirstRecordByFilter(
      'devolutiva_sessoes',
      "lead = '" + String(leadId || '') + "'",
      '-created',
    )
  } catch (_) {
    return null
  }
}

function gateLog(action, details) {
  try {
    console.log('[CONV_DEVOLUTIVA_GATE] ' + action + ': ' + details)
  } catch (_) {}
}

function gateResposta() {
  return {
    success: false,
    codigo_erro: 'CONVERSAO_EXIGE_DEVOLUTIVA',
    error:
      'A conversão só pode ser registrada na devolutiva: não existe sessão de devolutiva gravada para esta lead. Realize a devolutiva (acesso liberado por pagamento confirmado ou isenção) antes de registrar a conversão.',
  }
}

// ── CRIAÇÃO: toda conversão nova exige sessão de devolutiva da lead ──
onRecordCreateRequest((e) => {
  try {
    const conv = e.record
    const leadId = String(conv.get('lead') || '')
    if (!leadId) {
      gateLog('BLOQUEIO_CRIACAO', 'conversão sem lead informada — nada gravado')
      return e.json(403, gateResposta())
    }
    const sessao = gateSessaoDaLead(leadId)
    if (!sessao) {
      gateLog('BLOQUEIO_CRIACAO', 'lead=' + leadId + ' sem sessão de devolutiva — nada gravado')
      return e.json(403, gateResposta())
    }
    const informada = String(conv.get('devolutiva_sessao') || '').trim()
    if (informada && informada !== sessao.id) {
      gateLog(
        'BLOQUEIO_CRIACAO',
        'lead=' + leadId + ' sessão informada (' + informada + ') não corresponde à sessão da lead',
      )
      return e.json(403, gateResposta())
    }
    conv.set('devolutiva_sessao', sessao.id)
  } catch (errGate) {
    gateLog(
      'FALHA_FAIL_CLOSED_CRIACAO',
      String((errGate && errGate.message) || errGate || '') + ' — conversão bloqueada',
    )
    return e.json(403, gateResposta())
  }
  return e.next()
}, 'conversoes')

// ── ATUALIZAÇÃO: marcar devolutiva_realizada exige sessão gravada ──
onRecordUpdateRequest((e) => {
  try {
    const conv = e.record
    const antes = conv.original()
    const virouRealizada = !!conv.get('devolutiva_realizada') && !antes.get('devolutiva_realizada')
    if (!virouRealizada) return e.next()
    const leadId = String(conv.get('lead') || '')
    const sessao = gateSessaoDaLead(leadId)
    if (!sessao) {
      gateLog(
        'BLOQUEIO_MARCACAO',
        'lead=' + leadId + ' marcou devolutiva sem sessão gravada — bloqueado',
      )
      return e.json(403, gateResposta())
    }
    if (!String(conv.get('devolutiva_sessao') || '').trim()) {
      conv.set('devolutiva_sessao', sessao.id)
      gateLog('VINCULO_PREENCHIDO', 'lead=' + leadId + ' sessão=' + sessao.id)
    }
  } catch (errGateU) {
    gateLog(
      'FALHA_FAIL_CLOSED_MARCACAO',
      String((errGateU && errGateU.message) || errGateU || '') + ' — bloqueado',
    )
    return e.json(403, gateResposta())
  }
  return e.next()
}, 'conversoes')
