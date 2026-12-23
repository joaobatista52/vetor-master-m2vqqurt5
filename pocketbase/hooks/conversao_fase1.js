/// <reference path="../pb_data/types.d.ts" />

/**
 * FASE 1 — CONVERSÃO + PAGAMENTO MANUAL + DEVOLUTIVA HUMANA + PROPOSTA EXECUTIVA
 * (App Vetor Master — coleções conversoes / pagamentos; leads.nivel_assinatura)
 *
 * Decisões permanentes do titular implementadas aqui:
 *  - Pagamento MANUAL (PIX/boleto/link emitidos FORA do App — zero gateway). O
 *    App REGISTRA o pagamento e LIBERA O NÍVEL AUTOMATICAMENTE por EVENTO
 *    backend (onRecordAfterCreateSuccess de pagamentos) — nunca clique manual.
 *  - Idempotência: o pagamento marca liberou_nivel ANTES de liberar; um
 *    pagamento já liberado não libera de novo; a conversão só é atualizada 1×.
 *  - Devolutiva é EVENTO HUMANO (titular/consultor): registro em conversoes com
 *    data e responsável; EXIGE os 3 documentos financeiros (balanço, DRE, fluxo
 *    de caixa) e SÓ quando marcada realizada gera a proposta executiva
 *    (documento determinístico com os dados da conversão — sem IA, sem pacote).
 *  - Lista de Prioridade (fase_origem='lista_espera'): registro de conversão e
 *    pagamento é permitido, mas NÃO dispara montagem de pacote e NÃO libera SaaS
 *    executado — o nível só é gravado na lead; nada além disso.
 *  - ZERO IA em todo o arquivo: nenhuma chamada $ai.*, nenhum toque no núcleo
 *    inline do evento de montagem, no validador pacote_v2.js ou no ia_gate.js.
 *
 * JSVM (provas R-4/R-5/R-9/R-10): código literal DENTRO de cada callback;
 * sem require entre hooks; request methods camelCase (e.request.pathValue,
 * e.requestInfo()); leitura sem rows lança (try/catch sempre).
 *
 * Rotas (somente leitura / ping — prova por execução do agente, GET):
 *   GET /backend/v1/fase1/ping           — prova de vida do hook
 *   GET /backend/v1/fase1/exec/{leadId}  — estado do funil da lead (leitura)
 * A liberação em si é EVENTO: POST/registro de pagamentos pela API do
 * PocketBase (auth admin/consultor) — não há rota de escrita aqui.
 */

routerAdd('GET', '/backend/v1/fase1/ping', (e) => {
  return e.json(200, {
    ok: true,
    fase: '1',
    marca: 'FASE1_CONVERSAO_PAGAMENTO_MANUAL',
    zero_ia: true,
    versao: 'v1',
    agora: new Date().toISOString(),
  })
})

routerAdd('GET', '/backend/v1/fase1/exec/{leadId}', (e) => {
  const leadId = e.request.pathValue('leadId')
  if (!leadId) {
    return e.json(400, { ok: false, codigo_erro: 'LEAD_ID_AUSENTE' })
  }
  let lead = null
  try {
    lead = $app.findRecordById('leads', leadId)
  } catch (_) {
    lead = null
  }
  if (!lead) {
    return e.json(404, { ok: false, codigo_erro: 'LEAD_NAO_ENCONTRADO' })
  }
  const out = {
    ok: true,
    lead_id: leadId,
    status: String(lead.get('status') || ''),
    nivel_assinatura: String(lead.get('nivel_assinatura') || ''),
    valor_contratado: Number(lead.get('valor_contratado')) || 0,
    data_conversao: String(lead.get('data_conversao') || ''),
    conversoes: [],
    pagamentos: [],
    proposta: null,
    zero_ia: true,
  }
  try {
    const convs = $app.findRecordsByFilter(
      'conversoes',
      "lead = '" + leadId + "'",
      '-created',
      20,
      0,
    )
    for (let i = 0; i < convs.length; i++) {
      const c = convs[i]
      const conv = {
        id: c.id,
        nivel: String(c.get('nivel') || ''),
        valor: Number(c.get('valor')) || 0,
        fase_origem: String(c.get('fase_origem') || ''),
        nivel_liberado: !!c.get('nivel_liberado'),
        devolutiva_realizada: !!c.get('devolutiva_realizada'),
        proposta_gerada: !!c.get('proposta_gerada'),
        created: String(c.get('created') || ''),
      }
      out.conversoes.push(conv)
      if (conv.proposta_gerada) {
        out.proposta = { conversao_id: c.id, gerada_em: String(c.get('proposta_gerada_em') || '') }
      }
    }
  } catch (_) {}
  try {
    const pags = $app.findRecordsByFilter('pagamentos', "conversao != ''", '-created', 100, 0)
    const convIds = {}
    for (let j = 0; j < out.conversoes.length; j++) convIds[out.conversoes[j].id] = true
    for (let k = 0; k < pags.length; k++) {
      const p = pags[k]
      const convId = String(p.get('conversao') || '')
      if (!convIds[convId]) continue
      out.pagamentos.push({
        id: p.id,
        conversao: convId,
        valor: Number(p.get('valor')) || 0,
        meio: String(p.get('meio') || ''),
        liberou_nivel: !!p.get('liberou_nivel'),
        created: String(p.get('created') || ''),
      })
    }
  } catch (_) {}
  return e.json(200, out)
})

// ============================================================================
// EVENTO — LIBERAÇÃO AUTOMÁTICA DO NÍVEL ao gravar pagamento manual
// onRecordAfterCreateSuccess de pagamentos: marca liberou_nivel no PRÓPRIO
// pagamento ANTES de atualizar a conversão e a lead (idempotência por gravação
// prévia). Falha de id/gravação NUNCA derruba a criação do pagamento.
// ============================================================================
onRecordAfterCreateSuccess((e) => {
  try {
    const pag = e.record
    // Trava em memória do próprio registro: liberar UMA vez.
    if (!!pag.get('liberou_nivel')) return e.next()

    const convId = String(pag.get('conversao') || '')
    if (!convId) return e.next()

    let conv = null
    try {
      conv = $app.findRecordById('conversoes', convId)
    } catch (_) {
      conv = null
    }
    if (!conv) return e.next()

    const leadId = String(conv.get('lead') || '')
    if (!leadId) return e.next()

    // 1) trava no pagamento (idempotência — gravada ANTES da liberação)
    pag.set('liberou_nivel', true)
    pag.set('liberado_em', new Date().toISOString())
    $app.save(pag)

    // 2) conversão: nível liberado + pagamento vinculado
    if (!conv.get('nivel_liberado')) {
      conv.set('nivel_liberado', true)
      conv.set('nivel_liberado_em', new Date().toISOString())
      conv.set('pagamento_id', pag.id)
      $app.save(conv)
    }

    // 3) LEAD: status='convertido' + nivel_assinatura + valor_contratado +
    //    data_conversao. Lista de Prioridade (fase_origem='lista_espera'):
    //    registra o nível, mas NÃO dispara montagem de pacote e NÃO libera SaaS
    //    executado — nenhuma ação além desta gravação existe neste arquivo.
    let leadRec = null
    try {
      leadRec = $app.findRecordById('leads', leadId)
    } catch (_) {
      leadRec = null
    }
    if (leadRec) {
      leadRec.set('status', 'convertido')
      leadRec.set('nivel_assinatura', String(conv.get('nivel') || ''))
      leadRec.set('valor_contratado', Number(pag.get('valor')) || 0)
      if (!leadRec.get('data_conversao')) {
        leadRec.set('data_conversao', new Date().toISOString())
      }
      $app.save(leadRec)
    }

    // 4) evidência em logs_auditoria (sem IA)
    try {
      const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
      let adminUser = null
      try {
        adminUser = $app.findFirstRecordByData('users', 'role', 'admin')
      } catch (_) {}
      if (adminUser) {
        const logRec = new Record(logsCol)
        logRec.set('user', adminUser.id)
        logRec.set('action', 'FASE1_NIVEL_LIBERADO')
        logRec.set('resource', leadId)
        logRec.set(
          'details',
          'pagamento=' +
            pag.id +
            ' conversao=' +
            convId +
            ' nivel=' +
            String(conv.get('nivel') || '') +
            ' valor=' +
            (Number(pag.get('valor')) || 0),
        )
        $app.save(logRec)
      }
    } catch (_) {}
  } catch (errHook) {
    console.log('[FASE1] erro na liberação por pagamento: ' + (errHook && errHook.message))
  }
  return e.next()
}, 'pagamentos')

// ============================================================================
// EVENTO — DEVOLUTIVA HUMANA + PROPOSTA EXECUTIVA ao gravar conversão
// Tratado em CRIAÇÃO (onRecordAfterCreateSuccess) e em ATUALIZAÇÃO
// (onRecordAfterUpdateSuccess) — o caminho principal é a atualização: a UI marca
// a devolutiva DEPOIS da conversão existir (marcarDevolutivaRealizada).
// Exige os 3 documentos financeiros; só gera proposta executiva quando marcada
// realizada. Núcleo da regra duplicado literalmente em cada callback (JSVM).
// ============================================================================
onRecordAfterCreateSuccess((e) => {
  try {
    const conv = e.record
    if (!conv.get('devolutiva_realizada')) return e.next()

    const balanco = String(conv.get('doc_balanco') || '').trim()
    const dre = String(conv.get('doc_dre') || '').trim()
    const fluxo = String(conv.get('doc_fluxo_caixa') || '').trim()
    // Fase 2-A — BLOCO 2, PARTE 2 (regra do titular): a devolutiva da conversão
    // nasce da SESSÃO gravada (devolutiva_sessoes). Sem sessão, a marcação é
    // rejeitada (devolutiva_realizada volta a false) — fail-closed.
    let sessaoId = ''
    try {
      const s = $app.findFirstRecordByFilter(
        'devolutiva_sessoes',
        "lead = '" + String(conv.get('lead') || '') + "'",
      )
      sessaoId = s.id
      conv.set('devolutiva_sessao', sessaoId)
    } catch (_) {
      sessaoId = ''
    }
    if (!sessaoId) {
      conv.set('devolutiva_realizada', false)
      conv.set(
        'observacao',
        '[FASE2A] devolutiva marcada sem sessão de devolutiva gravada — marcação NÃO registrada',
      )
      $app.save(conv)
      return e.next()
    }

    if (!balanco || !dre || !fluxo) {
      // devolutiva marcada sem os 3 documentos: registra e NÃO gera proposta
      conv.set('devolutiva_realizada', false)
      conv.set(
        'observacao',
        '[FASE1] devolutiva registrada sem os 3 documentos financeiros — proposta NÃO gerada',
      )
      $app.save(conv)
      return e.next()
    }

    conv.set('devolutiva_em', new Date().toISOString())
    conv.set('devolutiva_registrada_por', String(conv.get('registrado_por') || ''))
    const doc = {
      tipo: 'proposta_executiva',
      fase: '1',
      gerada_em: new Date().toISOString(),
      lead: String(conv.get('lead') || ''),
      nivel: String(conv.get('nivel') || ''),
      valor: Number(conv.get('valor')) || 0,
      fase_origem: String(conv.get('fase_origem') || ''),
      documentos_financeiros: { balanco: balanco, dre: dre, fluxo_caixa: fluxo },
      pagamento_id: String(conv.get('pagamento_id') || ''),
      observacao: 'Gerada deterministicamente ao marcar a devolutiva como realizada — sem IA.',
    }
    conv.set('proposta_gerada', true)
    conv.set('proposta_gerada_em', doc.gerada_em)
    conv.set('proposta_documento', JSON.stringify(doc))
    $app.save(conv)
  } catch (errProp) {
    console.log('[FASE1] erro na devolutiva/proposta: ' + (errProp && errProp.message))
  }
  return e.next()
}, 'conversoes')

// Mesma regra em ATUALIZAÇÃO (caminho principal da UI — devolutiva marcada
// depois da conversão existir). JSVM: código literal duplicado no callback.
onRecordAfterUpdateSuccess((e) => {
  try {
    const conv = e.record
    if (!conv.get('devolutiva_realizada') || !!conv.get('proposta_gerada')) return e.next()

    const balancoU = String(conv.get('doc_balanco') || '').trim()
    const dreU = String(conv.get('doc_dre') || '').trim()
    const fluxoU = String(conv.get('doc_fluxo_caixa') || '').trim()
    if (!balancoU || !dreU || !fluxoU) {
      conv.set('devolutiva_realizada', false)
      conv.set(
        'observacao',
        '[FASE1] devolutiva marcada sem os 3 documentos financeiros — proposta NÃO gerada',
      )
      $app.save(conv)
      return e.next()
    }
    const docU = {
      tipo: 'proposta_executiva',
      fase: '1',
      gerada_em: new Date().toISOString(),
      lead: String(conv.get('lead') || ''),
      nivel: String(conv.get('nivel') || ''),
      valor: Number(conv.get('valor')) || 0,
      fase_origem: String(conv.get('fase_origem') || ''),
      documentos_financeiros: { balanco: balancoU, dre: dreU, fluxo_caixa: fluxoU },
      pagamento_id: String(conv.get('pagamento_id') || ''),
      observacao: 'Gerada deterministicamente ao marcar a devolutiva como realizada — sem IA.',
    }
    conv.set('devolutiva_em', docU.gerada_em)
    conv.set('devolutiva_registrada_por', String(conv.get('registrado_por') || ''))
    conv.set('proposta_gerada', true)
    conv.set('proposta_gerada_em', docU.gerada_em)
    conv.set('proposta_documento', JSON.stringify(docU))
    $app.save(conv)
  } catch (errPropU) {
    console.log('[FASE1] erro na devolutiva/proposta (update): ' + (errPropU && errPropU.message))
  }
  return e.next()
}, 'conversoes')
