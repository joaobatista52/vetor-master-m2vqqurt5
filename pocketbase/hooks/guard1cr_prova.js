/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-GUARD-1c-R — Rota de PROVA do gate + contador de consumo de IA
 * executados INLINE dentro de um callback de rota (padrão GUARD-1c-R).
 *
 * Prova da rodada 1c: callbacks de ROTA rodam em VM re-vinculada — nada do
 * boot (closure ou globalThis de outro arquivo) é visível dentro do callback.
 * Esta rota replica o gate e o contador INLINE no próprio corpo do callback
 * e prova os dois comportamentos no MESMO ponto:
 *   1) com ia_ativa=false  → gate BLOQUEIA (erro controlado + log auditoria);
 *   2) com ia_ativa=true   → gate AUTORIZA e o contador grava linha em ia_consumo.
 *
 * NÃO faz NENHUMA chamada de IA real. Restaura o estado de ia_config e apaga
 * os registros de prova ao final (try/finally).
 *
 * TOKEN LITERAL TEMPORÁRIO (E3-A-2-GUARD-1d): 9 tentativas anteriores com
 * token via env GUARD1CR_PROVA_TOKEN falharam com 403 — dentro do callback de
 * rota a JSVM não resolve $os.getenv de forma confiável nesta instância.
 * A prova exige token FIXO no código, declarado DENTRO do callback (a JSVM
 * re-vinculada não resolve declaração top-level). REMOVIDO ao final da rodada 1d.
 */

routerAdd('GET', '/backend/v1/guard1cr-prova/{token}', (e) => {
  const GUARD1D_TOKEN_PROVA = 'VM-G1D-PROVA-7QK2X9' // LITERAL — removido após provas (1d)
  const resultado = {
    sucesso: false,
    token_ok: false,
    config_encontrada: null,
    prova_bloqueio: null,
    prova_liberado: null,
    contador_gravado: null,
    limpeza: null,
    config_restaurada: null,
    erro: null,
  }

  // Estado do interruptor — restaurado em finally
  let cfgRec = null
  let estadoOriginal = null
  let cfgCriadaPelaProva = false

  try {
    const token = e.request.pathValue('token') || ''
    const esperado = GUARD1D_TOKEN_PROVA // token LITERAL (E3-A-2-GUARD-1d) — removido após provas
    if (!esperado || token !== esperado) {
      return e.json(403, { sucesso: false, erro: 'token invalido' })
    }
    resultado.token_ok = true

    // ---------------- GATE INLINE (duplicado DENTRO do callback) ----------------
    function gateInline1cr(funcao, usuarioId) {
      let bloqueado = false
      let motivo = ''
      let logErro = ''
      try {
        $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
        bloqueado = true
        motivo = 'ia_ativa=false (interruptor ia_config)'
      } catch (gErr) {
        // "no rows" = nenhum interruptor desligado → IA liberada;
        // qualquer outra falha = fail-closed (bloqueia).
        if (String((gErr && gErr.message) || '').indexOf('no rows') === -1) {
          bloqueado = true
          motivo = 'falha ao consultar ia_config (fail-closed): ' + ((gErr && gErr.message) || gErr)
        }
      }
      if (bloqueado) {
        try {
          const lg = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          if (usuarioId) {
            lg.set('user', usuarioId)
          } else {
            // logs_auditoria.user é required — resolve fallback (mesmo padrão
            // do ia_gate.js canônico: admin por role).
            try {
              lg.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
            } catch (_) {
              lg.set('user', '4ttxs3b1k4kmu8l') // usuário de serviço IA (FIX-C)
            }
          }
          lg.set('action', 'IA_GATE_E3A2_GUARD1CR')
          lg.set('resource', String(funcao || '').substring(0, 200))
          lg.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + motivo)
          $app.save(lg)
        } catch (errLog) {
          logErro = (errLog && errLog.message) || String(errLog)
          console.log('IA_GATE_LOG_FALHA_E3A2_GUARD1CR: ' + logErro)
        }
      }
      return { bloqueado: bloqueado, motivo: motivo, log_erro: logErro }
    }

    // ------------- CONTADOR INLINE (duplicado DENTRO do callback) -------------
    // Pesos fixos: reasoning=15, fast=1, embedding=0.00003. Falha nunca bloqueia.
    function contadorInline1cr(tipo, peso, funcao, leadId) {
      try {
        const rec = new Record($app.findCollectionByNameOrId('ia_consumo'))
        const agora = new Date().toISOString()
        rec.set('dia', agora.substring(0, 10))
        rec.set('criado_em', agora)
        rec.set('tipo', tipo)
        rec.set('peso', peso)
        rec.set('funcao', funcao)
        rec.set('lead_id', leadId || '')
        $app.save(rec)
        return rec.id
      } catch (cErr) {
        console.log('IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((cErr && cErr.message) || cErr))
        return null
      }
    }

    // ---------------- estado atual do interruptor (para restaurar) ----------------
    try {
      cfgRec = $app.findFirstRecordByFilter('ia_config', '')
      estadoOriginal = cfgRec.getBool('ia_ativa')
      resultado.config_encontrada = 'existente (ia_ativa=' + estadoOriginal + ')'
    } catch (_) {
      const colCfg = $app.findCollectionByNameOrId('ia_config')
      cfgRec = new Record(colCfg)
      cfgRec.set('ia_ativa', true)
      cfgRec.set('motivo', 'registro criado pela prova GUARD-1c-R')
      $app.save(cfgRec)
      estadoOriginal = true
      cfgCriadaPelaProva = true
      resultado.config_encontrada = 'inexistente — criada pela prova'
    }

    // ============ PROVA 1a: com ia_ativa=false o gate BLOQUEIA ============
    cfgRec.set('ia_ativa', false)
    $app.save(cfgRec)
    const gBloq = gateInline1cr('guard1cr_prova.bloqueio', null)
    let logBloqueio = null
    try {
      logBloqueio = $app.findFirstRecordByFilter(
        'logs_auditoria',
        "action = 'IA_GATE_E3A2_GUARD1CR' && resource = 'guard1cr_prova.bloqueio'",
      ).id
    } catch (_) {}
    resultado.prova_bloqueio = {
      gate_bloqueou: gBloq.bloqueado === true,
      motivo: gBloq.motivo,
      log_erro_bruto: gBloq.log_erro,
      log_auditoria_gravado: !!logBloqueio,
      log_id: logBloqueio,
    }
    // ====== PROVA 1b: com ia_ativa=true o gate AUTORIZA e o CONTA ======
    cfgRec.set('ia_ativa', true)
    $app.save(cfgRec)
    const gLivre = gateInline1cr('guard1cr_prova.liberado', null)
    const consumoId = gLivre.bloqueado ? null : contadorInline1cr('fast', 1, 'guard1cr_prova', '')
    let consumoOk = null
    if (consumoId) {
      try {
        const cRec = $app.findRecordById('ia_consumo', consumoId)
        consumoOk = {
          id: cRec.id,
          dia: cRec.getString('dia'),
          tipo: cRec.getString('tipo'),
          peso: cRec.getFloat('peso'),
          funcao: cRec.getString('funcao'),
        }
      } catch (_) {}
    }
    resultado.prova_liberado = {
      gate_bloqueou: gLivre.bloqueado,
      motivo: gLivre.motivo || 'ia_ativa=true (autorizado)',
    }
    resultado.contador_gravado = consumoOk

    // O log de bloqueio em logs_auditoria agora grava com fallback de user
    // (correção "user: cannot be blank" desta rodada).
    resultado.sucesso =
      resultado.prova_bloqueio.gate_bloqueou === true &&
      resultado.prova_bloqueio.log_auditoria_gravado === true &&
      resultado.prova_liberado.gate_bloqueou === false &&
      !!consumoOk

    return e.json(200, resultado)
  } catch (errProva) {
    resultado.erro = (errProva && errProva.message) || String(errProva)
    return e.json(500, resultado)
  } finally {
    // -------- limpeza: registros de prova + restauração do interruptor --------
    let apagados = 0
    try {
      const consumoProva = $app.findRecordsByFilter(
        'ia_consumo',
        "funcao = 'guard1cr_prova'",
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
        "action = 'IA_GATE_E3A2_GUARD1CR'",
        '',
        0,
        0,
      )
      for (let j = 0; j < logsProva.length; j++) {
        $app.delete(logsProva[j])
        apagados++
      }
    } catch (_) {}
    resultado.limpeza = { registros_apagados: apagados }
    try {
      if (cfgRec) {
        if (cfgCriadaPelaProva) {
          $app.delete(cfgRec)
          resultado.config_restaurada = 'registro criado pela prova — apagado'
        } else {
          cfgRec.set('ia_ativa', estadoOriginal)
          $app.save(cfgRec)
          resultado.config_restaurada = 'ia_ativa restaurada para ' + estadoOriginal
        }
      }
    } catch (errFin) {
      resultado.config_restaurada = 'FALHA ao restaurar: ' + ((errFin && errFin.message) || errFin)
    }
  }
})
