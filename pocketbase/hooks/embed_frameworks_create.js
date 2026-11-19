onRecordAfterCreateSuccess((e) => {
  var text = (
    e.record.getString('titulo') +
    '\n' +
    e.record.getString('conteudo') +
    '\n' +
    e.record.getString('regras_ouro')
  ).trim()
  if (!text) return e.next()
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
      var lgGateFwC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      lgGateFwC.set('user', null)
      lgGateFwC.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateFwC.set('resource', 'embed_frameworks_create')
      lgGateFwC.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateFwC)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntFwC = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraFwC = new Date().toISOString()
      recCntFwC.set('dia', agoraFwC.substring(0, 10))
      recCntFwC.set('criado_em', agoraFwC)
      recCntFwC.set('tipo', 'embedding')
      recCntFwC.set('peso', 0.00003)
      recCntFwC.set('funcao', 'embed_frameworks_create')
      recCntFwC.set('lead_id', e.record.id)
      $app.save(recCntFwC)
    } catch (errCntFwC) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntFwC && errCntFwC.message) || errCntFwC),
      )
    }
    var record = $app.findRecordById('frameworks', e.record.id)
    record.set('vector', res.data[0].embedding)
    $app.save(record)
  } catch (err) {
    console.log('embedding failed for record ' + e.record.id, err.message)
  }
  return e.next()
}, 'frameworks')
