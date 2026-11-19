onRecordAfterUpdateSuccess((e) => {
  var dorChanged =
    e.record.getString('descricao_dor') !== e.record.original().getString('descricao_dor')
  if (!dorChanged) return e.next()
  var text = e.record.getString('descricao_dor').trim()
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
      var lgGateDorU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      lgGateDorU.set('user', null)
      lgGateDorU.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateDorU.set('resource', 'embed_dores_update')
      lgGateDorU.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateDorU)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntDorU = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraDorU = new Date().toISOString()
      recCntDorU.set('dia', agoraDorU.substring(0, 10))
      recCntDorU.set('criado_em', agoraDorU)
      recCntDorU.set('tipo', 'embedding')
      recCntDorU.set('peso', 0.00003)
      recCntDorU.set('funcao', 'embed_dores_update')
      recCntDorU.set('lead_id', e.record.id)
      $app.save(recCntDorU)
    } catch (errCntDorU) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntDorU && errCntDorU.message) || errCntDorU),
      )
    }
    var record = $app.findRecordById('mapeamento_dores', e.record.id)
    record.set('vector', res.data[0].embedding)
    $app.save(record)
  } catch (err) {
    console.log('embedding failed for record ' + e.record.id, err.message)
  }
  return e.next()
}, 'mapeamento_dores')
