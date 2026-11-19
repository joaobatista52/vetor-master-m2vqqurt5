/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-GUARD-1d — Guard de ORÇAMENTO de IA (limites diários).
 *
 * Cadeia de proteção, NESTA ordem, em todos os pontos de IA:
 *   iaGuard → iaGate → registrarConsumo → chamada de IA
 *   - iaGuard NUNCA consome crédito (não grava em ia_consumo).
 *   - Consumo só é gravado pelo contador (registrarConsumo / contador inline
 *     GUARD-1c-R) DEPOIS que o gate autoriza a chamada.
 *
 * Faixas (soma do peso acumulado do dia em ia_consumo):
 *   total <= LIMITE_ALERTA (100)  → executa normalmente;
 *   total >  LIMITE_ALERTA (100)  → EXECUTA e grava ALERTA_E3A2_GUARD1D
 *                                   em logs_auditoria (auditoria);
 *   total >= LIMITE_FREIO  (300)  → BLOQUEIA ANTES da chamada, grava
 *                                   FREIO_E3A2_GUARD1D e retorna erro
 *                                   controlado — zero consumo de crédito.
 * Os limites vivem APENAS nas constantes abaixo (alteráveis sem reescrever
 * lógica). Falha do guard (ex.: leitura de ia_consumo) NÃO derruba a operação,
 * exceto no bloqueio — comportamento FAIL-SAFE declarado.
 *
 * JSVM: callbacks de rota/evento rodam em VM re-vinculada — nem closure nem
 * globalThis do boot são visíveis dentro do callback (provado na 1b/1c-R/1d).
 * Os pontos de IA já corrigidos na 1c-R replicam o gate/contador INLINE; o
 * guard segue o MESMO padrão: a lógica inline em cada ponto é idêntica a este
 * arquivo canônico, que também se expõe em globalThis.$iaGuardE3A2GUARD1D
 * para uso no boot (crons e chamadores top-level).
 */

void 0

;(function () {
  // ===== LIMITES — único lugar onde mudam =====
  const LIMITE_ALERTA = 100 // créditos/dia: acima disso EXECUTA + ALERTA
  const LIMITE_FREIO = 300 // créditos/dia: a partir disso BLOQUEIA + FREIO

  const MARCA_ALERTA = 'ALERTA_E3A2_GUARD1D'
  const MARCA_FREIO = 'FREIO_E3A2_GUARD1D'

  function totalDoDiaInline() {
    let total = 0
    try {
      const dia = new Date().toISOString().slice(0, 10)
      const registros = $app.findRecordsByFilter('ia_consumo', "dia = '" + dia + "'", '', 10000, 0)
      for (let i = 0; i < registros.length; i++) {
        total += Number(registros[i].getFloat('peso')) || 0
      }
    } catch (errTot) {
      // falha da leitura NÃO derruba a operação (fail-safe, exceto no bloqueio)
      console.log(
        '[E3A2-GUARD1D] falha ao somar ia_consumo do dia: ' +
          String((errTot && errTot.message) || errTot || ''),
      )
    }
    return total
  }

  function gravarLogGuard(marca, funcao, tipo, leadId, total) {
    try {
      const col = $app.findCollectionByNameOrId('logs_auditoria')
      const lg = new Record(col)
      try {
        // user é REQUIRED: fallback pelo admin do sistema
        lg.set('user', $app.findFirstRecordByData('users', 'role', 'admin').id)
      } catch (_) {}
      lg.set('action', marca)
      lg.set('resource', String(funcao || 'desconhecida').substring(0, 200))
      lg.set('details', 'tipo=' + tipo + ' lead=' + (leadId || '-') + ' total_dia=' + total)
      $app.save(lg)
    } catch (errLg) {
      console.log(
        '[E3A2-GUARD1D] falha ao gravar ' +
          marca +
          ' em logs_auditoria: ' +
          String((errLg && errLg.message) || errLg || ''),
      )
    }
  }

  /**
   * Guard de orçamento. Sempre chama ANTES do iaGate — ele nunca consome
   * crédito. Retorna { bloqueado, motivo, total_dia }.
   */
  function iaGuard(funcao, tipo, leadId) {
    try {
      const total = totalDoDiaInline()
      if (total >= LIMITE_FREIO) {
        gravarLogGuard(MARCA_FREIO, funcao, tipo, leadId, total)
        console.log('[E3A2-GUARD1D] ' + MARCA_FREIO + ' — funcao=' + funcao + ' total=' + total)
        return {
          bloqueado: true,
          motivo: MARCA_FREIO + ': total_dia=' + total + ' >= ' + LIMITE_FREIO,
          total_dia: total,
        }
      }
      if (total > LIMITE_ALERTA) {
        gravarLogGuard(MARCA_ALERTA, funcao, tipo, leadId, total)
        console.log('[E3A2-GUARD1D] ' + MARCA_ALERTA + ' — funcao=' + funcao + ' total=' + total)
      }
      return { bloqueado: false, motivo: '', total_dia: total }
    } catch (errGuard) {
      // fail-safe: erro inesperado NÃO derruba a operação (exceto se bloqueio)
      console.log(
        '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
          String((errGuard && errGuard.message) || errGuard || ''),
      )
      return { bloqueado: false, motivo: '', total_dia: -1 }
    }
  }

  const host = typeof globalThis !== 'undefined' ? globalThis : this
  host.$iaGuardE3A2GUARD1D = {
    LIMITE_ALERTA: LIMITE_ALERTA,
    LIMITE_FREIO: LIMITE_FREIO,
    iaGuard: iaGuard,
    totalDoDia: totalDoDiaInline,
  }
  console.log(
    '[E3A2-GUARD1D] guard de orçamento registrado em globalThis.$iaGuardE3A2GUARD1D ' +
      '(LIMITE_ALERTA=' +
      LIMITE_ALERTA +
      ', LIMITE_FREIO=' +
      LIMITE_FREIO +
      ')',
  )
})()
