/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-GUARD-1c-R — PROVA 2: callback de EVENTO com gate + contador INLINE.
 *
 * Prova da rodada 1c: callbacks de ROTA rodam em VM re-vinculada (globalThis
 * do boot não visível). A pendência da 1b era se o mesmo vale para callbacks
 * de EVENTO. Esta prova responde DENTRO do próprio callback de evento, sem
 * depender de nada do boot:
 *   1) com ia_ativa=false  → gate INLINE BLOQUEIA (grava marca em logs_auditoria);
 *   2) com ia_ativa=true   → gate INLINE AUTORIZA e contador INLINE grava ia_consumo.
 *
 * GATILHO: transição de status da lead para 'guard1cr_prova' (evento real de
 * update em leads — nenhum outro hook reage a esse status; a trava de
 * idempotência processado_em NÃO é tocada). Estado de ia_config restaurado e
 * registros de prova apagados no finally. NÃO faz chamada de IA real.
 */

onRecordAfterUpdateSuccess((e) => {
  const rec = e.record
  let statusNovo = ''
  let statusAntes = ''
  try {
    statusNovo = String(rec.get('status') || '')
    statusAntes = String(rec.original().get('status') || '')
  } catch (_) {
    return e.next()
  }
  if (statusNovo !== 'guard1cr_prova' || statusAntes === 'guard1cr_prova') {
    return e.next()
  }

  const res = {
    gate_bloqueou_com_ia_off: null,
    log_bloqueio_gravado: null,
    gate_bloqueou_com_ia_on: null,
    contador_gravado: null,
    limpeza: null,
    erro: null,
  }

  let cfgRec = null
  let estadoOriginal = null
  let cfgCriadaPelaProva = false

  try {
    // ---------------- GATE INLINE (duplicado DENTRO do callback) ----------------
    function gateInlineEvento1cr(funcao, leadId) {
      let bloqueado = false
      let motivo = ''
      try {
        $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
        bloqueado = true
        motivo = 'ia_ativa=false (interruptor ia_config)'
      } catch (gErr) {
        if (String((gErr && gErr.message) || '').indexOf('no rows') === -1) {
          bloqueado = true
          motivo = 'falha ia_config (fail-closed): ' + ((gErr && gErr.message) || gErr)
        }
      }
      if (bloqueado) {
        try {
          const lg = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          lg.set('action', 'IA_GATE_EVT_E3A2_GUARD1CR')
          lg.set('resource', String(funcao || '').substring(0, 200))
          lg.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + motivo)
          $app.save(lg)
        } catch (_) {}
      }
      return { bloqueado: bloqueado, motivo: motivo }
    }

    // ------------- CONTADOR INLINE (duplicado DENTRO do callback) -------------
    function contadorInlineEvento1cr(tipo, peso, funcao, leadId) {
      try {
        const recC = new Record($app.findCollectionByNameOrId('ia_consumo'))
        const agora = new Date().toISOString()
        recC.set('dia', agora.substring(0, 10))
        recC.set('criado_em', agora)
        recC.set('tipo', tipo)
        recC.set('peso', peso)
        recC.set('funcao', funcao)
        recC.set('lead_id', leadId || '')
        $app.save(recC)
        return recC.id
      } catch (cErr) {
        console.log('IA_CONTADOR_FALHA_E3A2_GUARD1CR_EVT: ' + ((cErr && cErr.message) || cErr))
        return null
      }
    }

    // ---------------- estado atual do interruptor (para restaurar) ----------------
    try {
      cfgRec = $app.findFirstRecordByFilter('ia_config', '')
      estadoOriginal = cfgRec.getBool('ia_ativa')
    } catch (_) {
      const colCfg = $app.findCollectionByNameOrId('ia_config')
      cfgRec = new Record(colCfg)
      cfgRec.set('ia_ativa', true)
      cfgRec.set('motivo', 'registro criado pela prova GUARD-1c-R (evento)')
      $app.save(cfgRec)
      estadoOriginal = true
      cfgCriadaPelaProva = true
    }

    // ============ PROVA 2a: com ia_ativa=false o gate INLINE BLOQUEIA ============
    cfgRec.set('ia_ativa', false)
    $app.save(cfgRec)
    const gBloq = gateInlineEvento1cr('guard1cr_evt.bloqueio', rec.id)
    let logBloqueio = null
    try {
      logBloqueio = $app.findFirstRecordByFilter(
        'logs_auditoria',
        "action = 'IA_GATE_EVT_E3A2_GUARD1CR' && resource = 'guard1cr_evt.bloqueio'",
      ).id
    } catch (_) {}
    res.gate_bloqueou_com_ia_off = gBloq.bloqueado === true
    res.log_bloqueio_gravado = !!logBloqueio

    // ====== PROVA 2b: com ia_ativa=true o gate INLINE AUTORIZA e o CONTA ======
    cfgRec.set('ia_ativa', true)
    $app.save(cfgRec)
    const gLivre = gateInlineEvento1cr('guard1cr_evt.liberado', rec.id)
    const consumoId = gLivre.bloqueado
      ? null
      : contadorInlineEvento1cr('fast', 1, 'guard1cr_evt', rec.id)
    res.gate_bloqueou_com_ia_on = gLivre.bloqueado
    if (consumoId) {
      try {
        res.contador_gravado = {
          id: consumoId,
          tipo: $app.findRecordById('ia_consumo', consumoId).getString('tipo'),
        }
      } catch (_) {}
    }

    console.log(
      '[E3A2-GUARD1CR][EVT] bloqueio=' +
        res.gate_bloqueou_com_ia_off +
        ' log=' +
        res.log_bloqueio_gravado +
        ' liberado_sem_bloqueio=' +
        (res.gate_bloqueou_com_ia_on === false) +
        ' contador=' +
        (res.contador_gravado ? res.contador_gravado.id : 'AUSENTE'),
    )
  } catch (errEvt) {
    res.erro = (errEvt && errEvt.message) || String(errEvt)
  } finally {
    // -------- limpeza: registros de prova + restauração do interruptor --------
    let apagados = 0
    try {
      const consumoProva = $app.findRecordsByFilter(
        'ia_consumo',
        "funcao = 'guard1cr_evt'",
        '',
        0,
        0,
      )
      for (let i = 0; i < consumoProva.length; i++) {
        $app.delete(consumoProva[i])
        apagados++
      }
    } catch (_) {}
    try {
      const logsProva = $app.findRecordsByFilter(
        'logs_auditoria',
        "action = 'IA_GATE_EVT_E3A2_GUARD1CR'",
        '',
        0,
        0,
      )
      for (let j = 0; j < logsProva.length; j++) {
        $app.delete(logsProva[j])
        apagados++
      }
    } catch (_) {}
    res.limpeza = { registros_apagados: apagados }
    try {
      if (cfgRec) {
        if (cfgCriadaPelaProva) {
          $app.delete(cfgRec)
        } else {
          cfgRec.set('ia_ativa', estadoOriginal)
          $app.save(cfgRec)
        }
      }
    } catch (_) {}
    try {
      // E3-A-2-GUARD-1c-R-FIM: gravarLogAuditoria é top-level de OUTRO arquivo
      // (dossie_montar_pacote_evento.js) — dentro do callback de evento a JSVM
      // re-vinculada não a resolve (ReferenceError), como já provado para
      // helpers na 1b. Replicada INLINE aqui, com action = 'guard1cr_prova_evento'.
      const colLg = $app.findCollectionByNameOrId('logs_auditoria')
      const lg = new Record(colLg)
      try {
        lg.set(
          'user',
          $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id,
        )
      } catch (_) {}
      lg.set('action', 'guard1cr_prova_evento')
      lg.set('resource', 'guard1cr_prova_evento')
      lg.set('details', JSON.stringify(res).substring(0, 5000))
      $app.save(lg)
    } catch (_) {}
  }

  return e.next()
}, 'leads')
