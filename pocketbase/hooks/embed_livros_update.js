onRecordAfterUpdateSuccess((e) => {
  var tituloChanged = e.record.getString('titulo') !== e.record.original().getString('titulo')
  var autorChanged = e.record.getString('autor') !== e.record.original().getString('autor')
  var catChanged = e.record.getString('categoria') !== e.record.original().getString('categoria')
  var resumoChanged = e.record.getString('resumo') !== e.record.original().getString('resumo')
  if (!tituloChanged && !autorChanged && !catChanged && !resumoChanged) return e.next()
  var text = (
    e.record.getString('titulo') +
    '\n' +
    e.record.getString('autor') +
    '\n' +
    e.record.getString('categoria') +
    '\n' +
    e.record.getString('resumo')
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
      var lgGateLvU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      lgGateLvU.set('user', null)
      lgGateLvU.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateLvU.set('resource', 'embed_livros_update')
      lgGateLvU.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateLvU)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntLvU = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraLvU = new Date().toISOString()
      recCntLvU.set('dia', agoraLvU.substring(0, 10))
      recCntLvU.set('criado_em', agoraLvU)
      recCntLvU.set('tipo', 'embedding')
      recCntLvU.set('peso', 0.00003)
      recCntLvU.set('funcao', 'embed_livros_update')
      recCntLvU.set('lead_id', e.record.id)
      $app.save(recCntLvU)
    } catch (errCntLvU) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntLvU && errCntLvU.message) || errCntLvU),
      )
    }
    var record = $app.findRecordById('livros', e.record.id)
    record.set('vector', res.data[0].embedding)
    $app.save(record)
  } catch (err) {
    console.log('embedding failed for record ' + e.record.id, err.message)
  }
  return e.next()
}, 'livros')
