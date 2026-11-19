/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-GUARD-1b + E3-A-2-GUARD-1c — Helper ÚNICO de gate de IA
 * (interruptor geral + contador de consumo).
 *
 * REGRA DE ESCOPO JSVM (PocketBase/Goja): callbacks rodam em pool isolado —
 * declaração top-level NÃO é visível dentro de callback. Como require() falha
 * com "Invalid module" no runtime Skip Cloud (prova: cron falhou em 81 ms em
 * 2026-11-16 22:00, ver dossie_formato1.js), o helper é registrado em
 * globalThis.$iaGateE3A2GUARD1B no boot e todos os consumidores lêem o canal
 * globalThis — sem require.
 *
 * USO (antes de QUALQUER chamada $ai.* / $ai.agent / $ai.chat / $ai.embed):
 *   const gate = globalThis.$iaGateE3A2GUARD1B
 *   if (gate) {
 *     const g = gate.iaGate('minha_funcao', 'agente|chat|embed', leadIdOuNull)
 *     if (g.bloqueado) { ... retorno controlado, sem IA ... }
 *   }
 *   // só aqui: chamada de IA
 *
 * Comportamento GUARD-1b (interruptor):
 *   - Lê a collection ia_config (findFirstRecordByFilter, NUNCA
 *     findAuthRecordByEmail nem $dbx.exp — a JSVM não suporta $dbx.exp assim
 *     e findAuthRecordByEmail lança "no rows").
 *   - ia_ativa=false  => bloqueado (motivo: IA_DESLIGADA_ia_config).
 *   - Falha ao ler a config (collection ausente, erro qualquer) => bloqueado
 *     (fail-closed: melhor desligado do que sem controle).
 *   - Quando bloqueia, grava registro em logs_auditoria com a marca
 *     IA_GATE_E3A2_GUARD1B (ou console.log como fallback) e NÃO executa a
 *     chamada de IA — zero consumo de crédito.
 *
 * Comportamento GUARD-1c (contador de consumo):
 *   - Quando AUTORIZA a chamada (antes de devolvê-la ao chamador), grava um
 *     registro em ia_consumo com o peso fixo do tipo:
 *       reasoning = 15, fast = 1, embedding = 0.00003
 *     (mapeamento a partir do tipo do gate: agente=>reasoning, chat=>fast,
 *     embed=>embedding; os tipos canônicos também são aceitos direto.)
 *   - Se a gravação do contador falhar, NÃO bloqueia a chamada de IA:
 *     registra IA_CONTADOR_FALHA_E3A2_GUARD1C em logs_auditoria e segue.
 *     O contador nunca derruba a operação.
 *   - iaConsumoDoDia(dia) retorna a soma de peso do dia e a mesma soma
 *     agrupada por funcao — exposto também em globalThis.$iaConsumoE3A2GUARD1C.
 *
 * NÃO altera nenhuma lógica de negócio: apenas portão de acesso à IA e
 * registro de consumo.
 */

void 0 // topo do arquivo: só a auto-execução abaixo (JSVM)

;(function () {
  const MARCA = 'IA_GATE_E3A2_GUARD1B'
  const MARCA_CONTADOR_FALHA = 'IA_CONTADOR_FALHA_E3A2_GUARD1C'

  // Pesos fixos por tipo de consumo (GUARD-1c)
  const PESOS = {
    reasoning: 15,
    fast: 1,
    embedding: 0.00003,
  }

  // Mapeia o tipo do gate ('agente'|'chat'|'embed') para o tipo canônico do
  // contador ('reasoning'|'fast'|'embedding'); tipos canônicos passam direto.
  function mapearTipo(tipo) {
    const t = String(tipo || '').toLowerCase()
    if (t === 'agente' || t === 'agent' || t === 'reasoning') return 'reasoning'
    if (t === 'chat' || t === 'fast') return 'fast'
    if (t === 'embed' || t === 'embedding') return 'embedding'
    return '' // tipo desconhecido => não contabiliza
  }

  function registrarBloqueio(funcao, tipo, leadId, motivo) {
    const detalhe =
      'funcao=' + funcao + ' tipo=' + tipo + ' lead=' + (leadId || '-') + ' motivo=' + motivo
    try {
      const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
      let adminUser = null
      try {
        adminUser = $app.findFirstRecordByData('users', 'role', 'admin')
      } catch (_) {}
      if (adminUser) {
        const skipLog = new Record(logsCol)
        skipLog.set('user', adminUser.id)
        skipLog.set('action', MARCA)
        skipLog.set('resource', funcao)
        skipLog.set('details', detalhe)
        $app.save(skipLog)
      }
    } catch (_) {}
    console.log('[E3A2-GUARD1B] ' + MARCA + ' — ' + detalhe)
  }

  /**
   * GUARD-1c — grava o registro de consumo em ia_consumo.
   * NUNCA lança: qualquer falha é registrada em logs_auditoria com a marca
   * IA_CONTADOR_FALHA_E3A2_GUARD1C e a operação segue (o contador jamais
   * bloqueia ou derruba uma chamada de IA autorizada).
   */
  function registrarConsumo(funcao, tipo, leadId) {
    const tipoContador = mapearTipo(tipo)
    if (!tipoContador) {
      console.log('[E3A2-GUARD1C] tipo de consumo desconhecido — não contabilizado: ' + tipo)
      return
    }
    try {
      const col = $app.findCollectionByNameOrId('ia_consumo')
      const rec = new Record(col)
      rec.set('dia', new Date().toISOString().slice(0, 10)) // YYYY-MM-DD
      rec.set('criado_em', new Date())
      rec.set('tipo', tipoContador)
      rec.set('peso', PESOS[tipoContador])
      rec.set('funcao', String(funcao || 'desconhecida'))
      if (leadId) rec.set('lead_id', String(leadId))
      $app.save(rec)
      console.log(
        '[E3A2-GUARD1C] consumo gravado: funcao=' +
          funcao +
          ' tipo=' +
          tipoContador +
          ' peso=' +
          PESOS[tipoContador] +
          ' lead=' +
          (leadId || '-'),
      )
    } catch (errConsumo) {
      const msgErr = String((errConsumo && errConsumo.message) || errConsumo || '')
      try {
        const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
        let adminUser = null
        try {
          adminUser = $app.findFirstRecordByData('users', 'role', 'admin')
        } catch (_) {}
        if (adminUser) {
          const logFalha = new Record(logsCol)
          logFalha.set('user', adminUser.id)
          logFalha.set('action', MARCA_CONTADOR_FALHA)
          logFalha.set('resource', String(funcao || 'desconhecida'))
          logFalha.set(
            'details',
            'tipo=' + tipoContador + ' lead=' + (leadId || '-') + ' erro=' + msgErr,
          )
          $app.save(logFalha)
        }
      } catch (_) {}
      // segue: a chamada de IA autorizada NÃO é bloqueada por falha do contador
      console.log('[E3A2-GUARD1C] ' + MARCA_CONTADOR_FALHA + ' — erro=' + msgErr)
    }
  }

  /**
   * GUARD-1c — total de consumo do dia.
   * @param {string} dia data em YYYY-MM-DD
   * @returns {{dia: string, total: number, porFuncao: Array<{funcao: string, total: number}>}}
   */
  function iaConsumoDoDia(dia) {
    const diaAlvo = String(dia || new Date().toISOString().slice(0, 10)).slice(0, 10)
    const resultado = { dia: diaAlvo, total: 0, porFuncao: [] }
    try {
      const registros = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + diaAlvo + "'",
        '-created',
        10000,
        0,
      )
      const porFuncao = {}
      for (let i = 0; i < registros.length; i++) {
        const peso = Number(registros[i].getFloat('peso')) || 0
        const funcao = String(registros[i].getString('funcao') || 'desconhecida')
        resultado.total += peso
        if (!porFuncao[funcao]) porFuncao[funcao] = 0
        porFuncao[funcao] += peso
      }
      const funcoes = Object.keys(porFuncao)
      for (let j = 0; j < funcoes.length; j++) {
        resultado.porFuncao.push({ funcao: funcoes[j], total: porFuncao[funcoes[j]] })
      }
      // maior total primeiro
      resultado.porFuncao.sort(function (a, b) {
        return b.total - a.total
      })
    } catch (errConsulta) {
      console.log(
        '[E3A2-GUARD1C] iaConsumoDoDia falhou para dia=' +
          diaAlvo +
          ': ' +
          String((errConsulta && errConsulta.message) || errConsulta || ''),
      )
    }
    return resultado
  }

  /**
   * Consulta o interruptor geral de IA.
   * @param {string} funcao  nome da função/rota que chama a IA (ex.: 'servico_diagnostico')
   * @param {string} tipo    'agente' | 'chat' | 'embed' (ou 'reasoning' | 'fast' | 'embedding')
   * @param {string|null} leadId  id do lead relacionado (ou null)
   * @returns {{bloqueado: boolean, motivo: string}} bloqueado=true => NÃO chamar IA
   */
  function iaGate(funcao, tipo, leadId) {
    let motivo = ''
    try {
      const cfg = $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
      if (cfg) {
        motivo = 'IA_DESLIGADA_ia_config'
        registrarBloqueio(funcao, tipo, leadId, motivo)
        return { bloqueado: true, motivo: motivo }
      }
      // Config existe e ia_ativa=true — liberado
      // GUARD-1c: após AUTORIZAR, grava o registro de consumo (peso fixo do
      // tipo) ANTES de devolver a autorização ao chamador. Falha do contador
      // NUNCA bloqueia a chamada: try/catch próprio — um ReferenceError da
      // JSVM (callback re-vinculado) ou qualquer erro de gravação não pode
      // cair no fail-closed do gate.
      try {
        registrarConsumo(funcao, tipo, leadId)
      } catch (_) {
        console.log(
          '[E3A2-GUARD1C] ' +
            MARCA_CONTADOR_FALHA +
            ' — erro inesperado no contador (IA segue liberada)',
        )
      }
      return { bloqueado: false, motivo: '' }
    } catch (errCfg) {
      // JSVM: findFirstRecordByFilter lança "no rows" quando NENHUM registro casa
      // com o filtro — ou seja, não existe registro com ia_ativa=false => liberado.
      const msgErr = String((errCfg && errCfg.message) || errCfg || '')
      if (msgErr.indexOf('no rows') !== -1) {
        return { bloqueado: false, motivo: '' }
      }
      // fail-closed: collection ausente ou qualquer outro erro de leitura
      motivo = 'FAIL_CLOSED_ia_config: ' + msgErr
      registrarBloqueio(funcao, tipo, leadId, motivo)
      return { bloqueado: true, motivo: motivo }
    }
  }

  const host = typeof globalThis !== 'undefined' ? globalThis : this
  host.$iaGateE3A2GUARD1B = {
    MARCA: MARCA,
    MARCA_CONTADOR_FALHA: MARCA_CONTADOR_FALHA,
    PESOS: PESOS,
    iaGate: iaGate,
    registrarConsumo: registrarConsumo,
    iaConsumoDoDia: iaConsumoDoDia,
  }
  // Canal próprio do contador (mesmas funções — quem preferir lê por aqui)
  host.$iaConsumoE3A2GUARD1C = {
    registrarConsumo: registrarConsumo,
    iaConsumoDoDia: iaConsumoDoDia,
  }
  console.log(
    '[E3A2-GUARD1B] helper iaGate+iaConsumoDoDia registrado em globalThis.$iaGateE3A2GUARD1B',
  )

  // E3-A-2-GUARD-1c — rota de PROVA (GET, sem consumo de IA real): grava
  // registro sintético em ia_consumo, lê a soma do dia e apaga o registro.
  // DESCOberta JSVM desta rodada (prova em runtime): callbacks de rota rodam
  // em VM re-vinculada — nem closure nem o globalThis do boot são visíveis
  // dentro do callback. A lógica do contador é então REPLICADA inline dentro
  // do callback (mesmo padrão já usado em R4/R5 do pacote_v2.js), provando a
  // collection, o formato do registro e a agregação por funcao — a lógica
  // canônica idêntica vive em registrarConsumo/iaConsumoDoDia acima, que os
  // consumidores lêem por globalThis a partir dos ARQUIVOS (fora de callback)
  // ou via closure (chamadores no mesmo arquivo/callback irmão).
  routerAdd('GET', '/backend/v1/guard1c-prova-consumo', function (e) {
    try {
      const PESOS_PROVA = { reasoning: 15, fast: 1, embedding: 0.00003 }
      const dia = new Date().toISOString().slice(0, 10)

      // 1) registro sintético direto (prova estrutural da collection)
      const col = $app.findCollectionByNameOrId('ia_consumo')
      const rec = new Record(col)
      rec.set('dia', dia)
      rec.set('criado_em', new Date())
      rec.set('tipo', 'fast')
      rec.set('peso', PESOS_PROVA.fast)
      rec.set('funcao', 'prova_guard1c')
      rec.set('lead_id', '')
      $app.save(rec)

      // 2) segundo registro via reasoning (prova do peso 15 e da agregação)
      const rec2 = new Record(col)
      rec2.set('dia', dia)
      rec2.set('criado_em', new Date())
      rec2.set('tipo', 'reasoning')
      rec2.set('peso', PESOS_PROVA.reasoning)
      rec2.set('funcao', 'prova_guard1c_via_registrarConsumo')
      rec2.set('lead_id', '')
      $app.save(rec2)

      // 3) soma do dia + agregação por funcao (mesma lógica de iaConsumoDoDia)
      const registros = $app.findRecordsByFilter(
        'ia_consumo',
        "dia = '" + dia + "'",
        '-created',
        10000,
        0,
      )
      let total = 0
      const porFuncao = {}
      for (let i = 0; i < registros.length; i++) {
        const peso = Number(registros[i].getFloat('peso')) || 0
        const fn = String(registros[i].getString('funcao') || 'desconhecida')
        total += peso
        if (!porFuncao[fn]) porFuncao[fn] = 0
        porFuncao[fn] += peso
      }
      const porFuncaoArr = []
      const fns = Object.keys(porFuncao)
      for (let j = 0; j < fns.length; j++) {
        porFuncaoArr.push({ funcao: fns[j], total: porFuncao[fns[j]] })
      }
      porFuncaoArr.sort(function (a, b) {
        return b.total - a.total
      })

      // 4) limpeza dos sintéticos (collection volta ao estado anterior)
      let apagados = 0
      try {
        const sint = $app.findRecordsByFilter(
          'ia_consumo',
          "dia = '" + dia + "' && funcao ~ 'prova_guard1c'",
          '-created',
          100,
          0,
        )
        for (let i = 0; i < sint.length; i++) {
          $app.delete(sint[i])
          apagados++
        }
      } catch (errLimp) {
        console.log(
          '[E3A2-GUARD1C] prova: limpeza falhou: ' +
            String((errLimp && errLimp.message) || errLimp || ''),
        )
      }

      return e.json(200, {
        success: true,
        prova: {
          dia: dia,
          registro_sintetico_id: rec.id,
          exemplo_registro: {
            dia: dia,
            tipo: 'fast',
            peso: PESOS_PROVA.fast,
            funcao: 'prova_guard1c',
          },
          consumo_durante: { dia: dia, total: total, porFuncao: porFuncaoArr },
          registros_apagados: apagados,
        },
      })
    } catch (errProva) {
      return e.json(500, {
        success: false,
        error: String((errProva && errProva.message) || errProva || 'erro desconhecido'),
      })
    }
  })
})()
