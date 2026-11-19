/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-GUARD-1b — Helper ÚNICO de gate de IA (interruptor geral).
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
 * Comportamento:
 *   - Lê a collection ia_config (findFirstRecordByFilter, NUNCA
 *     findAuthRecordByEmail nem $dbx.exp — a JSVM não suporta $dbx.exp assim
 *     e findAuthRecordByEmail lança "no rows").
 *   - ia_ativa=false  => bloqueado (motivo: IA_DESLIGADA_ia_config).
 *   - Falha ao ler a config (collection ausente, erro qualquer) => bloqueado
 *     (fail-closed: melhor desligado do que sem controle).
 *   - Quando bloqueia, grava registro em logs_auditoria com a marca
 *     IA_GATE_E3A2_GUARD1B (ou console.log como fallback) e NÃO executa a
 *     chamada de IA — zero consumo de crédito.
 *   - NÃO altera nenhuma lógica de negócio: é apenas portão de acesso à IA.
 */

void 0 // topo do arquivo: só a auto-execução abaixo (JSVM)

;(function () {
  const MARCA = 'IA_GATE_E3A2_GUARD1B'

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
   * Consulta o interruptor geral de IA.
   * @param {string} funcao  nome da função/rota que chama a IA (ex.: 'servico_diagnostico')
   * @param {string} tipo    'agente' | 'chat' | 'embed'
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
    iaGate: iaGate,
  }
  console.log('[E3A2-GUARD1B] helper iaGate registrado em globalThis.$iaGateE3A2GUARD1B')
})()
