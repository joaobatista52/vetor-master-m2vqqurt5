onRecordAfterUpdateSuccess((e) => {
  var tituloChanged = e.record.getString('titulo') !== e.record.original().getString('titulo')
  var conteudoChanged = e.record.getString('conteudo') !== e.record.original().getString('conteudo')
  var regrasChanged =
    e.record.getString('regras_ouro') !== e.record.original().getString('regras_ouro')
  if (!tituloChanged && !conteudoChanged && !regrasChanged) return e.next()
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
      var lgGateFwU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      lgGateFwU.set('user', null)
      lgGateFwU.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateFwU.set('resource', 'embed_frameworks_update')
      lgGateFwU.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateFwU)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntFwU = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraFwU = new Date().toISOString()
      recCntFwU.set('dia', agoraFwU.substring(0, 10))
      recCntFwU.set('criado_em', agoraFwU)
      recCntFwU.set('tipo', 'embedding')
      recCntFwU.set('peso', 0.00003)
      recCntFwU.set('funcao', 'embed_frameworks_update')
      recCntFwU.set('lead_id', e.record.id)
      $app.save(recCntFwU)
    } catch (errCntFwU) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntFwU && errCntFwU.message) || errCntFwU),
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
