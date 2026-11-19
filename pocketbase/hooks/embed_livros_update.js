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
  // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (cadeia:
  // iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA consome
  // crédito; acima de 300 BLOQUEIA antes da chamada (fail-safe).
  try {
    var totalGLvU = 0
    try {
      var regsGLvU = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGLvU = 0; iGLvU < regsGLvU.length; iGLvU++) {
        totalGLvU += Number(regsGLvU[iGLvU].getFloat('peso')) || 0
      }
    } catch (errTotGLvU) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGLvU && errTotGLvU.message) || errTotGLvU || ''),
      )
    }
    if (totalGLvU >= 300) {
      try {
        var lgFGLvU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGLvU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGLvU) {
          try {
            lgFGLvU.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGLvU) {
            lgFGLvU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGLvU.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGLvU.set('resource', 'embed_livros_update')
        lgFGLvU.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGLvU)
        $app.save(lgFGLvU)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_livros_update total=' + totalGLvU,
      )
      return e.next()
    }
    if (totalGLvU > 100) {
      try {
        var lgAGLvU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGLvU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGLvU) {
          try {
            lgAGLvU.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGLvU) {
            lgAGLvU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGLvU.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGLvU.set('resource', 'embed_livros_update')
        lgAGLvU.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGLvU)
        $app.save(lgAGLvU)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_livros_update total=' + totalGLvU,
      )
    }
  } catch (errGuardGLvU) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGLvU && errGuardGLvU.message) || errGuardGLvU || ''),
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
      var lgGateLvU = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateLvU.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGLvU2) {
        try {
          lgGateLvU.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GLvU2) {
          lgGateLvU.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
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
