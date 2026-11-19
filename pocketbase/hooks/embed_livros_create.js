onRecordAfterCreateSuccess((e) => {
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
      var lgGateLvC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      lgGateLvC.set('user', null)
      lgGateLvC.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateLvC.set('resource', 'embed_livros_create')
      lgGateLvC.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateLvC)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntLvC = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraLvC = new Date().toISOString()
      recCntLvC.set('dia', agoraLvC.substring(0, 10))
      recCntLvC.set('criado_em', agoraLvC)
      recCntLvC.set('tipo', 'embedding')
      recCntLvC.set('peso', 0.00003)
      recCntLvC.set('funcao', 'embed_livros_create')
      recCntLvC.set('lead_id', e.record.id)
      $app.save(recCntLvC)
    } catch (errCntLvC) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntLvC && errCntLvC.message) || errCntLvC),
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
