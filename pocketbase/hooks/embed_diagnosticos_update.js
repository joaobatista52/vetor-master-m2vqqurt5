onRecordAfterUpdateSuccess((e) => {
  var dadosChanged =
    JSON.stringify(e.record.get('dados_entrada')) !==
    JSON.stringify(e.record.original().get('dados_entrada'))
  var relatorioChanged =
    e.record.getString('relatorio_gerado') !== e.record.original().getString('relatorio_gerado')
  if (!dadosChanged && !relatorioChanged) return e.next()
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
    var totalGEmbU2 = 0
    try {
      var regsGEmbU2 = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGEmbU2 = 0; iGEmbU2 < regsGEmbU2.length; iGEmbU2++) {
        totalGEmbU2 += Number(regsGEmbU2[iGEmbU2].getFloat('peso')) || 0
      }
    } catch (errTotGEmbU2) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGEmbU2 && errTotGEmbU2.message) || errTotGEmbU2 || ''),
      )
    }
    if (totalGEmbU2 >= 300) {
      try {
        var lgFGEmbU2 = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGEmbU2.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGEmbU2) {
          try {
            lgFGEmbU2.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGEmbU2) {
            lgFGEmbU2.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGEmbU2.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGEmbU2.set('resource', 'embed_diagnosticos_update')
        lgFGEmbU2.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbU2)
        $app.save(lgFGEmbU2)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_diagnosticos_update total=' + totalGEmbU2,
      )
      return e.next()
    }
    if (totalGEmbU2 > 100) {
      try {
        var lgAGEmbU2 = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGEmbU2.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGEmbU2) {
          try {
            lgAGEmbU2.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGEmbU2) {
            lgAGEmbU2.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGEmbU2.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGEmbU2.set('resource', 'embed_diagnosticos_update')
        lgAGEmbU2.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGEmbU2)
        $app.save(lgAGEmbU2)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_diagnosticos_update total=' +
          totalGEmbU2,
      )
    }
  } catch (errGuardGEmbU2) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGEmbU2 && errGuardGEmbU2.message) || errGuardGEmbU2 || ''),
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
      var lgGateEmbU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateEmbU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGEmbU2) {
        try {
          lgGateEmbU.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GEmbU2) {
          lgGateEmbU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
      lgGateEmbU.set('action', 'IA_GATE_E3A2_GUARD1CR')
      lgGateEmbU.set('resource', 'embed_diagnosticos_update')
      lgGateEmbU.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gEmb.motivo)
      $app.save(lgGateEmbU)
    } catch (_) {}
    return e.next()
  }
  try {
    var res = $ai.embed({ input: text })
    // E3-A-2-GUARD-1c-R: contador INLINE (tipo embedding, peso 0.00003);
    // falha do contador nunca bloqueia.
    try {
      var recCntEmbU = new Record($app.findCollectionByNameOrId('ia_consumo'))
      var agoraEmbU = new Date().toISOString()
      recCntEmbU.set('dia', agoraEmbU.substring(0, 10))
      recCntEmbU.set('criado_em', agoraEmbU)
      recCntEmbU.set('tipo', 'embedding')
      recCntEmbU.set('peso', 0.00003)
      recCntEmbU.set('funcao', 'embed_diagnosticos_update')
      recCntEmbU.set('lead_id', e.record.id)
      $app.save(recCntEmbU)
    } catch (errCntEmbU) {
      console.log(
        'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntEmbU && errCntEmbU.message) || errCntEmbU),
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
