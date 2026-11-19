onRecordAfterUpdateSuccess((e) => {
  var dorChanged =
    e.record.getString('descricao_dor') !== e.record.original().getString('descricao_dor')
  if (!dorChanged) return e.next()
  var text = e.record.getString('descricao_dor').trim()
  if (!text) return e.next()
  // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (cadeia:
  // iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA consome
  // crédito; acima de 300 BLOQUEIA antes da chamada (fail-safe).
  try {
    var totalGEmbU = 0
    try {
      var regsGEmbU = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGEmbU = 0; iGEmbU < regsGEmbU.length; iGEmbU++) {
        totalGEmbU += Number(regsGEmbU[iGEmbU].getFloat('peso')) || 0
      }
    } catch (errTotGEmbU) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGEmbU && errTotGEmbU.message) || errTotGEmbU || ''),
      )
    }
    if (totalGEmbU >= 300) {
      try {
        var lgFGEmbU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGEmbU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGEmbU) {
          try {
            lgFGEmbU.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGEmbU) {
            lgFGEmbU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGEmbU.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGEmbU.set('resource', 'embed_dores_update')
        lgFGEmbU.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbU)
        $app.save(lgFGEmbU)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_dores_update total=' + totalGEmbU,
      )
      return e.next()
    }
    if (totalGEmbU > 100) {
      try {
        var lgAGEmbU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGEmbU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGEmbU) {
          try {
            lgAGEmbU.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGEmbU) {
            lgAGEmbU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGEmbU.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGEmbU.set('resource', 'embed_dores_update')
        lgAGEmbU.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbU)
        $app.save(lgAGEmbU)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_dores_update total=' + totalGEmbU,
      )
    }
  } catch (errGuardGEmbU) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGEmbU && errGuardGEmbU.message) || errGuardGEmbU || ''),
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
      var lgGateDorU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateDorU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGDorU) {
        try {
          lgGateDorU.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GDorU) {
          lgGateDorU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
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
