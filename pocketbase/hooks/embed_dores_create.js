onRecordAfterCreateSuccess((e) => {
  var text = e.record.getString('descricao_dor').trim()
  if (!text) return e.next()
  // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (cadeia:
  // iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA consome
  // crédito; acima de 300 BLOQUEIA antes da chamada (fail-safe).
  try {
    var totalGEmbC2 = 0
    try {
      var regsGEmbC2 = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGEmbC2 = 0; iGEmbC2 < regsGEmbC2.length; iGEmbC2++) {
        totalGEmbC2 += Number(regsGEmbC2[iGEmbC2].getFloat('peso')) || 0
      }
    } catch (errTotGEmbC2) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGEmbC2 && errTotGEmbC2.message) || errTotGEmbC2 || ''),
      )
    }
    if (totalGEmbC2 >= 300) {
      try {
        var lgFGEmbC2 = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGEmbC2.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGEmbC2) {
          try {
            lgFGEmbC2.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGEmbC2) {
            lgFGEmbC2.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGEmbC2.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGEmbC2.set('resource', 'embed_dores_create')
        lgFGEmbC2.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbC2)
        $app.save(lgFGEmbC2)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_dores_create total=' + totalGEmbC2,
      )
      return e.next()
    }
    if (totalGEmbC2 > 100) {
      try {
        var lgAGEmbC2 = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGEmbC2.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGEmbC2) {
          try {
            lgAGEmbC2.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGEmbC2) {
            lgAGEmbC2.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGEmbC2.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGEmbC2.set('resource', 'embed_dores_create')
        lgAGEmbC2.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbC2)
        $app.save(lgAGEmbC2)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_dores_create total=' + totalGEmbC2,
      )
    }
  } catch (errGuardGEmbC2) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGEmbC2 && errGuardGEmbC2.message) || errGuardGEmbC2 || ''),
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
      var lgGateDorC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateDorC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGDorC) {
        try {
          lgGateDorC.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GDorC) {
          lgGateDorC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
      lgGateDorC.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateDorC.set('resource', 'embed_dores_create')
      lgGateDorC.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateDorC)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntDorC = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraDorC = new Date().toISOString()
      recCntDorC.set('dia', agoraDorC.substring(0, 10))
      recCntDorC.set('criado_em', agoraDorC)
      recCntDorC.set('tipo', 'embedding')
      recCntDorC.set('peso', 0.00003)
      recCntDorC.set('funcao', 'embed_dores_create')
      recCntDorC.set('lead_id', e.record.id)
      $app.save(recCntDorC)
    } catch (errCntDorC) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntDorC && errCntDorC.message) || errCntDorC),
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
