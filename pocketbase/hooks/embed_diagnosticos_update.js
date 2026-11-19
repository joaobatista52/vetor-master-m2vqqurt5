onRecordAfterUpdateSuccess((e) => {
  var dadosChanged =
    JSON.stringify(e.record.get('dados_entrada')) !==
    JSON.stringify(e.record.original().get('dados_entrada'))
  var relatorioChanged =
    e.record.getString('relatorio_gerado') !== e.record.original().getString('relatorio_gerado')
  if (!dadosChanged && !relatorioChanged) return e.next()
  var dados = e.record.get('dados_entrada')
  var dadosStr = dados ? JSON.stringify(dados) : ''
  var relatorio = e.record.getString('relatorio_gerado')
  var text = (dadosStr + '\n' + relatorio).trim()
  if (!text) return e.next()
  if (text.length > 12000) {
    text = text.substring(0, 12000)
  }
  // E3-A-2-GUARD-1c-R: gate INLINE dentro do callback de evento (VM
  // re-vinculada — globalThis do boot NÃO é visível aqui). Fail-closed.
  var gEmb = { bloqueado: false, motivo: '' }
  try {
    $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
    gEmb = { bloqueado: true, motivo: 'ia_ativa=false (interruptor ia_config)' }
  } catch (gErrEmb) {
    var msgGE = String((gErrEmb && gErrEmb.message) || '')
    if (msgGE.indexOf('no rows') === -1) {
      gEmb = { bloqueado: true, motivo: 'falha ia_config (fail-closed): ' + msgGE }
    }
  }
  if (gEmb.bloqueado) {
    try {
      var lgGateEmbU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      lgGateEmbU.set('user', null)
      lgGateEmbU.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateEmbU.set('resource', 'embed_diagnosticos_update')
      lgGateEmbU.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateEmbU)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntEmbU = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraEmbU = new Date().toISOString()
      recCntEmbU.set('dia', agoraEmbU.substring(0, 10))
      recCntEmbU.set('criado_em', agoraEmbU)
      recCntEmbU.set('tipo', 'embedding')
      recCntEmbU.set('peso', 0.00003)
      recCntEmbU.set('funcao', 'embed_diagnosticos_update')
      recCntEmbU.set('lead_id', e.record.id)
      $app.save(recCntEmbU)
    } catch (errCntEmbU) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntEmbU && errCntEmbU.message) || errCntEmbU),
      )
    }
    var record = $app.findRecordById('diagnosticos', e.record.id)
    record.set('vector', res.data[0].embedding)
    $app.save(record)
  } catch (err) {
    console.log('embedding failed for record ' + e.record.id, err.message)
  }
  return e.next()
}, 'diagnosticos')
