onRecordAfterCreateSuccess((e) => {
  var dados = e.record.get('dados_entrada')
  var dadosStr = dados ? JSON.stringify(dados) : ''
  var relatorio = e.record.getString('relatorio_gerado')
  var text = (dadosStr + '\n' + relatorio).trim()
  if (!text) return e.next()
  if (text.length > 12000) {
    text = text.substring(0, 12000)
  }
  // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (cadeia:
  // iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA consome
  // crédito; acima de 300 BLOQUEIA antes da chamada (fail-safe).
  try {
    var totalGEmbC = 0
    try {
      var regsGEmbC = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGEmbC = 0; iGEmbC < regsGEmbC.length; iGEmbC++) {
        totalGEmbC += Number(regsGEmbC[iGEmbC].getFloat('peso')) || 0
      }
    } catch (errTotGEmbC) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGEmbC && errTotGEmbC.message) || errTotGEmbC || ''),
      )
    }
    if (totalGEmbC >= 300) {
      try {
        var lgFGEmbC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGEmbC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGEmbC) {
          try {
            lgFGEmbC.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGEmbC) {
            lgFGEmbC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGEmbC.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGEmbC.set('resource', 'embed_diagnosticos_create')
        lgFGEmbC.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbC)
        $app.save(lgFGEmbC)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_diagnosticos_create total=' + totalGEmbC,
      )
      return e.next()
    }
    if (totalGEmbC > 100) {
      try {
        var lgAGEmbC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGEmbC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGEmbC) {
          try {
            lgAGEmbC.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGEmbC) {
            lgAGEmbC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGEmbC.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGEmbC.set('resource', 'embed_diagnosticos_create')
        lgAGEmbC.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbC)
        $app.save(lgAGEmbC)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_diagnosticos_create total=' + totalGEmbC,
      )
    }
  } catch (errGuardGEmbC) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGEmbC && errGuardGEmbC.message) || errGuardGEmbC || ''),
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
      var lgGateEmbC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateEmbC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGEmbC) {
        try {
          lgGateEmbC.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GEmbC) {
          lgGateEmbC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
      lgGateEmbC.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateEmbC.set('resource', 'embed_diagnosticos_create')
      lgGateEmbC.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateEmbC)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntEmbC = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraEmbC = new Date().toISOString()
      recCntEmbC.set('dia', agoraEmbC.substring(0, 10))
      recCntEmbC.set('criado_em', agoraEmbC)
      recCntEmbC.set('tipo', 'embedding')
      recCntEmbC.set('peso', 0.00003)
      recCntEmbC.set('funcao', 'embed_diagnosticos_create')
      recCntEmbC.set('lead_id', e.record.id)
      $app.save(recCntEmbC)
    } catch (errCntEmbC) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntEmbC && errCntEmbC.message) || errCntEmbC),
      )
    }
    var record = $app.findRecordById('diagnosticos', e.record.id)
    record.set('vector', res.data[0].embedding)
    $app.save(record)
  } catch (err) {
    console.log('embedding failed for record ' + e.record.id, err.message)
  }
  return e.next()
}, 'diagnosticos')
