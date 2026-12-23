/// <reference path="../pb_data/types.d.ts" />

/**
 * Fase 2-A — BLOCO 2, PARTE 2: GATE de conversão na devolutiva (fail-closed).
 *
 * Regra central do titular (17/12/26): a conversão só ocorre NA devolutiva,
 * para TODO lead. Este evento roda ANTES da gravação de qualquer registro em
 * `conversoes` (onRecordCreate) e RECUSA a criação quando a lead não tem
 * sessão de devolutiva entregue:
 *   - existe registro em devolutiva_sessoes para a lead, com
 *     origem_acesso = 'pagamento_confirmado' | 'isento' (acesso entregue).
 *   - caso contrário → BadRequestError (o registro de conversão NÃO é gravado)
 *     e evidência em logs_auditoria (FASE2A_CONVERSAO_RECUSADA_SEM_DEVOLUTIVA).
 * Quando a sessão existe, o vínculo é gravado na conversão que está sendo
 * criada (campo devolutiva_sessao, migration 0216).
 *
 * Beatek e Aurora (avô honrado): checagem SOMENTE de leitura — nenhum registro
 * delas é alterado aqui. Conversões já existentes não são tocadas (o gate vale
 * para CRIAÇÃO nova).
 *
 * JSVM (provas R-9/R-10/R-11 + falha de QA da rodada anterior): TODO o código
 * vai INLINE dentro do callback — declaração top-level (function gateSessaoDaLead/
 * gateLog/gateResposta fora do callback) causa ReferenceError ("top-level não
 * entra no callback"). Métodos camelCase; findFirstRecordByFilter (nunca
 * $dbx.exp); require não é usado.
 */

onRecordCreate((e) => {
  try {
    const conv = e.record
    const leadId = String(conv.get('lead') || '')
    if (!leadId) {
      throw new BadRequestError(
        'Conversão recusada: sem lead vinculada — a conversão só ocorre na devolutiva.',
      )
    }

    // ── Sessão de devolutiva da lead (um registro por lead — migration 0215) ──
    let sessao = null
    try {
      sessao = $app.findFirstRecordByFilter('devolutiva_sessoes', "lead = '" + leadId + "'")
    } catch (_) {
      sessao = null
    }

    const origemAcesso = sessao ? String(sessao.getString('origem_acesso') || '') : ''
    const sessaoEntregue =
      !!sessao && (origemAcesso === 'pagamento_confirmado' || origemAcesso === 'isento')

    if (!sessaoEntregue) {
      // FAIL-CLOSED: sem devolutiva entregue, o registro de conversão é RECUSADO.
      try {
        const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
        let adminUser = null
        try {
          adminUser = $app.findFirstRecordByData('users', 'role', 'admin')
        } catch (_) {}
        if (adminUser) {
          const logRec = new Record(logsCol)
          logRec.set('user', adminUser.id)
          logRec.set('action', 'FASE2A_CONVERSAO_RECUSADA_SEM_DEVOLUTIVA')
          logRec.set('resource', leadId)
          logRec.set(
            'details',
            'motivo=' +
              (sessao ? 'origem_acesso_invalida:' + origemAcesso : 'sem_sessao_devolutiva'),
          )
          $app.save(logRec)
        }
      } catch (_) {}

      throw new BadRequestError(
        sessao
          ? 'Conversão recusada: a sessão de devolutiva desta lead não tem acesso entregue (origem ' +
              origemAcesso +
              '). A conversão só ocorre na devolutiva liberada por pagamento confirmado ou isenção.'
          : 'Conversão recusada: esta lead não tem sessão de devolutiva gravada. A conversão só ocorre na devolutiva liberada por pagamento confirmado ou isenção.',
      )
    }

    // ── Vínculo da sessão gravado na conversão criada (migration 0216) ──
    conv.set('devolutiva_sessao', sessao.id)
  } catch (errGate) {
    // Recusa nossa (BadRequestError) e erro inesperado PROPAGAM: fail-closed —
    // nenhuma conversão é gravada sem devolutiva entregue.
    throw errGate
  }
  return e.next()
}, 'conversoes')
