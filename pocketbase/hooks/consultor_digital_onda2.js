/// <reference path="../pb_data/types.d.ts" />

/**
 * Hook de Atendimento do Consultor Digital V7.2.3 — Onda 2
 *
 * Consome o agente nativo 'jbp-gestao-master' (System Prompt V7.2.3 + skill roteiro-execucao-13-prompts).
 * Suporta modo síncrono e streaming de eventos.
 * Rotas:
 * - POST /backend/v1/consultor/chat (síncrono)
 * - POST /backend/v1/consultor/chat-stream (streaming SSE)
 * - GET  /backend/v1/consultor/mensagens/{conversationId} (histórico)
 */

routerAdd(
  'POST',
  '/backend/v1/consultor/chat',
  (e) => {
    // Auth resolve em qualquer versão do PocketBase (e.authRecord não existe aqui).
    const authUser = e.auth || (e.requestInfo && e.requestInfo().auth) || null
    if (!authUser) {
      return e.json(401, {
        success: false,
        error: 'Acesso restrito. Faça login para conversar com o Consultor Digital.',
      })
    }

    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (_) {
      return e.json(400, { success: false, error: 'Corpo da requisição inválido.' })
    }

    const message = (body.message || '').trim()
    const conversationId = body.conversation_id || null
    const promptAtivo = body.prompt_ativo || null

    if (!message) {
      return e.json(400, { success: false, error: 'A mensagem do usuário é obrigatória.' })
    }

    // Contexto metodológico injetado caso haja prompt ativo (13 prompts)
    let mensagemComContexto = message
    if (promptAtivo) {
      mensagemComContexto = `[SITUAÇÃO / PORTÃO: ${promptAtivo}]\n${message}`
    }

    // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (ordem da
    // cadeia: iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA
    // consome crédito; acima de 300 bloqueia antes da chamada.
    let freioOrqCD = { bloqueado: false, total_dia: -1 }
    try {
      const LIM_ALERTA_1D = 100
      const LIM_FREIO_1D = 300
      let totalOrqCD = 0
      try {
        const diaOrqCD = new Date().toISOString().slice(0, 10)
        const regsOrqCD = $app.findRecordsByFilter(
          'ia_consumo',
          "dia = '" + diaOrqCD + "'",
          '',
          10000,
          0,
        )
        for (let i = 0; i < regsOrqCD.length; i++) {
          totalOrqCD += Number(regsOrqCD[i].getFloat('peso')) || 0
        }
      } catch (errTotOrqCD) {
        console.log(
          '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
            String((errTotOrqCD && errTotOrqCD.message) || errTotOrqCD || ''),
        )
      }
      if (totalOrqCD >= LIM_FREIO_1D) {
        try {
          const lgFCD = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          lgFCD.set('user', authUser.id)
          lgFCD.set('action', 'FREIO_E3A2_GUARD1D')
          lgFCD.set('resource', 'consultor_digital_onda2')
          lgFCD.set('details', 'tipo=agente lead=- total_dia=' + totalOrqCD)
          $app.save(lgFCD)
        } catch (_) {}
        return e.json(503, {
          success: false,
          error:
            'Guard de orçamento de IA (E3-A-2-GUARD-1d): total do dia (' +
            totalOrqCD +
            ') atingiu o limite de freio (300). Chamada bloqueada antes da execução, zero crédito consumido.',
        })
      }
      if (totalOrqCD > LIM_ALERTA_1D) {
        try {
          const lgACD = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          lgACD.set('user', authUser.id)
          lgACD.set('action', 'ALERTA_E3A2_GUARD1D')
          lgACD.set('resource', 'consultor_digital_onda2')
          lgACD.set('details', 'tipo=agente lead=- total_dia=' + totalOrqCD)
          $app.save(lgACD)
        } catch (_) {}
      }
      freioOrqCD = { bloqueado: false, total_dia: totalOrqCD }
    } catch (errOrqCD) {
      // fail-safe: erro inesperado do guard não derruba a operação
      console.log(
        '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
          String((errOrqCD && errOrqCD.message) || errOrqCD || ''),
      )
    }
    // E3-A-2-GUARD-1c-R: gate INLINE dentro do callback de rota (VM
    // re-vinculada — globalThis do boot NÃO é visível aqui). Fail-closed.
    let g = { bloqueado: false, motivo: '' }
    try {
      $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
      g = { bloqueado: true, motivo: 'ia_ativa=false (interruptor ia_config)' }
    } catch (gErrCD) {
      const msgGCD = String((gErrCD && gErrCD.message) || '')
      if (msgGCD.indexOf('no rows') === -1) {
        g = { bloqueado: true, motivo: 'falha ia_config (fail-closed): ' + msgGCD }
      }
    }
    if (g.bloqueado) {
      try {
        const lgGateCD = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        lgGateCD.set('user', authUser.id)
        lgGateCD.set('action', 'IA_GATE_E3A2_GUARD1CR')
        lgGateCD.set('resource', 'consultor_digital_onda2')
        lgGateCD.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + g.motivo)
        $app.save(lgGateCD)
      } catch (_) {}
      return e.json(503, {
        success: false,
        error:
          'Consumo de IA desligado pelo interruptor ia_config (E3-A-2-GUARD-1b). Nenhuma chamada executada, zero crédito consumido. ' +
          g.motivo,
      })
    }
    try {
      const result = $ai.agent('jbp-gestao-master').chat({
        user_id: authUser.id,
        conversation_id: conversationId,
        message: mensagemComContexto,
      })
      // E3-A-2-GUARD-1c-R: contador INLINE (peso 15 — agente reasoning);
      // falha do contador nunca bloqueia.
      try {
        const recCntCD = new Record($app.findCollectionByNameOrId('ia_consumo'))
        const agoraCD = new Date().toISOString()
        recCntCD.set('dia', agoraCD.substring(0, 10))
        recCntCD.set('criado_em', agoraCD)
        recCntCD.set('tipo', 'reasoning')
        recCntCD.set('peso', 15)
        recCntCD.set('funcao', 'consultor_digital_onda2')
        recCntCD.set('lead_id', '')
        $app.save(recCntCD)
      } catch (errCntCD) {
        console.log(
          'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntCD && errCntCD.message) || errCntCD),
        )
      }

      return e.json(200, {
        success: true,
        conversation_id: result.conversation_id,
        message_id: result.message_id,
        content: result.content,
        citations: result.citations || [],
      })
    } catch (err) {
      console.log('Erro no chat do Consultor Digital: ' + err.message)
      return e.json(500, {
        success: false,
        error: 'Falha ao processar mensagem com o Consultor Digital: ' + err.message,
      })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/consultor/chat-stream',
  (e) => {
    // Auth resolve em qualquer versão do PocketBase (e.authRecord não existe aqui).
    const authUser = e.auth || (e.requestInfo && e.requestInfo().auth) || null
    if (!authUser) {
      return e.json(401, {
        success: false,
        error: 'Acesso restrito. Faça login para conversar com o Consultor Digital.',
      })
    }

    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (_) {
      return e.json(400, { success: false, error: 'Corpo da requisição inválido.' })
    }

    const message = (body.message || '').trim()
    const promptAtivo = body.prompt_ativo || null

    if (!message) {
      return e.json(400, { success: false, error: 'A mensagem do usuário é obrigatória.' })
    }

    let mensagemComContexto = message
    if (promptAtivo) {
      mensagemComContexto = `[SITUAÇÃO / PORTÃO: ${promptAtivo}]\n${message}`
    }

    // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (stream).
    let freioOrqCDS = { bloqueado: false, total_dia: -1 }
    try {
      const LIM_ALERTA_1D_S = 100
      const LIM_FREIO_1D_S = 300
      let totalOrqCDS = 0
      try {
        const diaOrqCDS = new Date().toISOString().slice(0, 10)
        const regsOrqCDS = $app.findRecordsByFilter(
          'ia_consumo',
          "dia = '" + diaOrqCDS + "'",
          '',
          10000,
          0,
        )
        for (let i = 0; i < regsOrqCDS.length; i++) {
          totalOrqCDS += Number(regsOrqCDS[i].getFloat('peso')) || 0
        }
      } catch (errTotOrqCDS) {
        console.log(
          '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
            String((errTotOrqCDS && errTotOrqCDS.message) || errTotOrqCDS || ''),
        )
      }
      if (totalOrqCDS >= LIM_FREIO_1D_S) {
        try {
          const lgFCDS = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          lgFCDS.set('user', authUser.id)
          lgFCDS.set('action', 'FREIO_E3A2_GUARD1D')
          lgFCDS.set('resource', 'consultor_digital_onda2_stream')
          lgFCDS.set('details', 'tipo=agente lead=- total_dia=' + totalOrqCDS)
          $app.save(lgFCDS)
        } catch (_) {}
        return e.json(503, {
          success: false,
          error:
            'Guard de orçamento de IA (E3-A-2-GUARD-1d): total do dia (' +
            totalOrqCDS +
            ') atingiu o limite de freio (300). Chamada bloqueada antes da execução, zero crédito consumido.',
        })
      }
      if (totalOrqCDS > LIM_ALERTA_1D_S) {
        try {
          const lgACDS = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          lgACDS.set('user', authUser.id)
          lgACDS.set('action', 'ALERTA_E3A2_GUARD1D')
          lgACDS.set('resource', 'consultor_digital_onda2_stream')
          lgACDS.set('details', 'tipo=agente lead=- total_dia=' + totalOrqCDS)
          $app.save(lgACDS)
        } catch (_) {}
      }
      freioOrqCDS = { bloqueado: false, total_dia: totalOrqCDS }
    } catch (errOrqCDS) {
      console.log(
        '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
          String((errOrqCDS && errOrqCDS.message) || errOrqCDS || ''),
      )
    }
    // E3-A-2-GUARD-1c-R: gate INLINE (stream) — VM re-vinculada, fail-closed.
    let gStream = { bloqueado: false, motivo: '' }
    try {
      $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
      gStream = { bloqueado: true, motivo: 'ia_ativa=false (interruptor ia_config)' }
    } catch (gErrCDS) {
      const msgGCDS = String((gErrCDS && gErrCDS.message) || '')
      if (msgGCDS.indexOf('no rows') === -1) {
        gStream = { bloqueado: true, motivo: 'falha ia_config (fail-closed): ' + msgGCDS }
      }
    }
    if (gStream.bloqueado) {
      try {
        const lgGateCDS = new Record($app.findCollectionByNameOrId('logs_auditoria'))
        lgGateCDS.set('user', authUser.id)
        lgGateCDS.set('action', 'IA_GATE_E3A2_GUARD1CR')
        lgGateCDS.set('resource', 'consultor_digital_onda2_stream')
        lgGateCDS.set('details', 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gStream.motivo)
        $app.save(lgGateCDS)
      } catch (_) {}
      return e.json(503, {
        success: false,
        error:
          'Consumo de IA desligado pelo interruptor ia_config (E3-A-2-GUARD-1b). Nenhuma chamada executada, zero crédito consumido. ' +
          gStream.motivo,
      })
    }
    try {
      const conv = $ai.agent('jbp-gestao-master').getOrCreateConversation({
        user_id: authUser.id,
        id: body.conversation_id || null,
      })

      const iter = $ai.agent('jbp-gestao-master').chat({
        user_id: authUser.id,
        conversation_id: conv.id,
        message: mensagemComContexto,
        stream: true,
      })

      // E3-A-2-GUARD-1c-R: contador INLINE (peso 15 — agente reasoning).
      try {
        const recCntCDS = new Record($app.findCollectionByNameOrId('ia_consumo'))
        const agoraCDS = new Date().toISOString()
        recCntCDS.set('dia', agoraCDS.substring(0, 10))
        recCntCDS.set('criado_em', agoraCDS)
        recCntCDS.set('tipo', 'reasoning')
        recCntCDS.set('peso', 15)
        recCntCDS.set('funcao', 'consultor_digital_onda2_stream')
        recCntCDS.set('lead_id', '')
        $app.save(recCntCDS)
      } catch (errCntCDS) {
        console.log(
          'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntCDS && errCntCDS.message) || errCntCDS),
        )
      }

      e.response.header().set('Content-Type', 'text/event-stream')
      e.response.header().set('Cache-Control', 'no-cache')
      e.response.header().set('X-Conversation-Id', conv.id)
      $response.stream(e, iter)
    } catch (err) {
      console.log('Erro no streaming do Consultor Digital: ' + err.message)
      return e.json(500, {
        success: false,
        error: 'Falha ao iniciar streaming com o Consultor Digital: ' + err.message,
      })
    }
  },
  $apis.requireAuth(),
)

routerAdd(
  'GET',
  '/backend/v1/consultor/mensagens/{conversationId}',
  (e) => {
    // Auth resolve em qualquer versão do PocketBase (e.authRecord não existe aqui).
    const authUser = e.auth || (e.requestInfo && e.requestInfo().auth) || null
    if (!authUser) {
      return e.json(401, { success: false, error: 'Acesso restrito.' })
    }

    const conversationId = e.request.pathValue('conversationId')
    if (!conversationId) {
      return e.json(400, { success: false, error: 'ID da conversa obrigatório.' })
    }

    try {
      const msgs = $ai.agent('jbp-gestao-master').listMessages({
        conversation_id: conversationId,
        user_id: authUser.id,
        limit: 50,
      })

      return e.json(200, {
        success: true,
        messages: msgs,
      })
    } catch (err) {
      return e.json(404, {
        success: false,
        error: 'Conversa não encontrada ou sem permissão de visualização.',
      })
    }
  },
  $apis.requireAuth(),
)
