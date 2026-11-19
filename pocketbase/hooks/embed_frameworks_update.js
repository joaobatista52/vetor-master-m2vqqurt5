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
  // E3-A-2-GUARD-1b: gate geral de IA ANTES de qualquer chamada $ai.embed
  var gateHelperE3A2 = globalThis.$iaGateE3A2GUARD1B
  if (gateHelperE3A2) {
    var gEmb = gateHelperE3A2.iaGate('embed_frameworks_update', 'embed', e.record.id)
    if (gEmb.bloqueado) return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    var record = $app.findRecordById('frameworks', e.record.id)
    record.set('vector', res.data[0].embedding)
    $app.save(record)
  } catch (err) {
    console.log('embedding failed for record ' + e.record.id, err.message)
  }
  return e.next()
}, 'frameworks')
