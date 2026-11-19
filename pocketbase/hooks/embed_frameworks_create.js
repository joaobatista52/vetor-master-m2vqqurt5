onRecordAfterCreateSuccess((e) => {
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
    var totalGFwC = 0
    try {
      var regsGFwC = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGFwC = 0; iGFwC < regsGFwC.length; iGFwC++) {
        totalGFwC += Number(regsGFwC[iGFwC].getFloat('peso')) || 0
      }
    } catch (errTotGFwC) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGFwC && errTotGFwC.message) || errTotGFwC || ''),
      )
    }
    if (totalGFwC >= 300) {
      try {
        var lgFGFwC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGFwC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGFwC) {
          try {
            lgFGFwC.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGFwC) {
            lgFGFwC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGFwC.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGFwC.set('resource', 'embed_frameworks_create')
        lgFGFwC.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGFwC)
        $app.save(lgFGFwC)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_frameworks_create total=' + totalGFwC,
      )
      return e.next()
    }
    if (totalGFwC > 100) {
      try {
        var lgAGFwC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGFwC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGFwC) {
          try {
            lgAGFwC.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGFwC) {
            lgAGFwC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGFwC.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGFwC.set('resource', 'embed_frameworks_create')
        lgAGFwC.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGFwC)
        $app.save(lgAGFwC)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_frameworks_create total=' + totalGFwC,
      )
    }
  } catch (errGuardGFwC) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGFwC && errGuardGFwC.message) || errGuardGFwC || ''),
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
      var lgGateFwC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateFwC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGFwC2) {
        try {
          lgGateFwC.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GFwC2) {
          lgGateFwC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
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
