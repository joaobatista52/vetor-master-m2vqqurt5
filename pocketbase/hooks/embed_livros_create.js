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
  // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (cadeia:
  // iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA consome
  // crédito; acima de 300 BLOQUEIA antes da chamada (fail-safe).
  try {
    var totalGLvC = 0
    try {
      var regsGLvC = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + new Date().toISOString().slice(0, 10) + "'",
        '',
        10000,
        0,
      )
      for (var iGLvC = 0; iGLvC < regsGLvC.length; iGLvC++) {
        totalGLvC += Number(regsGLvC[iGLvC].getFloat('peso')) || 0
      }
    } catch (errTotGLvC) {
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
          String((errTotGLvC && errTotGLvC.message) || errTotGLvC || ''),
      )
    }
    if (totalGLvC >= 300) {
      try {
        var lgFGLvC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgFGLvC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uFGLvC) {
          try {
            lgFGLvC.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2FGLvC) {
            lgFGLvC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgFGLvC.set('action', 'FREIO_E3A2_GUARD1D')
        lgFGLvC.set('resource', 'embed_livros_create')
        lgFGLvC.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGLvC)
        $app.save(lgFGLvC)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] FREIO_E3A2_GUARD1D — funcao=embed_livros_create total=' + totalGLvC,
      )
      return e.next()
    }
    if (totalGLvC > 100) {
      try {
        var lgAGLvC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        try {
          lgAGLvC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
        } catch (uAGLvC) {
          try {
            lgAGLvC.set(
              'user',
              $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
            )
          } catch (u2AGLvC) {
            lgAGLvC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
          }
        }
        lgAGLvC.set('action', 'ALERTA_E3A2_GUARD1D')
        lgAGLvC.set('resource', 'embed_livros_create')
        lgAGLvC.set('details', 'tipo=embedding lead=' + e.record.id + ' total_dia=' + totalGLvC)
        $app.save(lgAGLvC)
      } catch (_) {}
      console.log(
        '[E3A2-GUARD1D] ALERTA_E3A2_GUARD1D — funcao=embed_livros_create total=' + totalGLvC,
      )
    }
  } catch (errGuardGLvC) {
    console.log(
      '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
        String((errGuardGLvC && errGuardGLvC.message) || errGuardGLvC || ''),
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
      var lgGateLvC = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      try {
        lgGateLvC.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (uGLvC2) {
        try {
          lgGateLvC.set(
            'user',
            $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
          )
        } catch (u2GLvC2) {
          lgGateLvC.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
        }
      }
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
