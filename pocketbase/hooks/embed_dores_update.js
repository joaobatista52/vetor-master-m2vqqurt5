onRecordAfterUpdateSuccess((e) => {
  var dorChanged =
    e.record.getString('descricao_dor') !== e.record.original().getString('descricao_dor')
  if (!dorChanged) return e.next()
  var text = e.record.getString('descricao_dor').trim()
  if (!text) return e.next()
  // E3-A-2-GUARD-1b: gate geral de IA ANTES de qualquer chamada $ai.embed
  var gateHelperE3A2 = globalThis.$iaGateE3A2GUARD1B
  if (gateHelperE3A2) {
    var gEmb = gateHelperE3A2.iaGate('embed_dores_update', 'embed', e.record.id)
    if (gEmb.bloqueado) return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    var record = $app.findRecordById('mapeamento_dores', e.record.id)
    record.set('vector', res.data[0].embedding)
    $app.save(record)
  } catch (err) {
    console.log('embedding failed for record ' + e.record.id, err.message)
  }
  return e.next()
}, 'mapeamento_dores')
