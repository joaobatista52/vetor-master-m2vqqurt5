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
  // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (cadeia:
  // iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA consome
  // crédito; acima de 300 BLOQUEIA antes da chamada (fail-safe).
  try {
    var totalGFwU = 0
    try {
      var regsGFwU = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGFwU = 0; iGFwU < regsGFwU.length; iGFwU++) {
        totalGFwU += Number(regsGFwU[iGFwU].getFloat('peso')) || 0
      }
    } catch (errTotGFwU) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGFwU && errTotGFwU.message) || errTotGFwU || ''),
      )
    }
    if (totalGFwU >= 300) {
      try {
        var lgFGFwU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGFwU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGFwU) {
          try {
            lgFGFwU.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGFwU) {
            lgFGFwU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGFwU.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGFwU.set('resource', 'embed_frameworks_update')
        lgFGFwU.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGFwU)
        $app.save(lgFGFwU)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_frameworks_update total=' + totalGFwU,
      )
      return e.next()
    }
    if (totalGFwU > 100) {
      try {
        var lgAGFwU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGFwU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGFwU) {
          try {
            lgAGFwU.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGFwU) {
            lgAGFwU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGFwU.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGFwU.set('resource', 'embed_frameworks_update')
        lgAGFwU.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGFwU)
        $app.save(lgAGFwU)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_frameworks_update total=' + totalGFwU,
      )
    }
  } catch (errGuardGFwU) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGFwU && errGuardGFwU.message) || errGuardGFwU || ''),
    )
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
      var lgGateFwU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateFwU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGFwU2) {
        try {
          lgGateFwU.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GFwU2) {
          lgGateFwU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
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
