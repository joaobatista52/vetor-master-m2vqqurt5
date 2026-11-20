/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F-4 — ROTA TEMPORÁRIA DE PREPARO (REMOVER APÓS A PROVA).
 *
 *   GET /backend/v1/close8f2-prep — escrita REAL na lead beatekteste2026:
 *     status='teste', processado_em='' (limpa trava), site_lead_id='' —
 *     devolve os valores LIDOS após a escrita (Prova de aceite 1).
 *
 * A rota de PROVA (close8f2-prova) vive em e3a2_close8f4_prova_inline.js,
 * com o core inlinado no próprio callback (canal inline_cron_e3a2_close5 —
 * único canal vivo nesta instância; require() e globalThis estão mortos em
 * callback, provados pela sonda dossie_core_prova_carga.js v3–v5).
 *
 * SEM TOKEN, SEM CRON, SEM RETRY.
 */

routerAdd('GET', '/backend/v1/close8f2-prep', (e) => {
  const T0 = Date.now()
  const out = { rota: 'close8f2-prep', etapa: 'preparo', erro: null, duracao_ms: null }
  try {
    let lead = null
    try {
      lead = $app.findRecordById('leads', 'beatekteste2026')
    } catch (_) {
      lead = null
    }
    if (!lead) {
      out.erro = 'lead beatekteste2026 não encontrada'
      return e.json(200, out)
    }
    out.status_antes = String(lead.get('status') || '')
    out.processado_em_antes = String(lead.get('processado_em') || '')
    out.site_lead_id_antes = String(lead.get('site_lead_id') || '')

    // Escrita REAL na lead + leitura pós-escrita (Prova de aceite 1).
    lead.set('status', 'teste')
    lead.set('processado_em', '')
    lead.set('site_lead_id', '')
    $app.save(lead)

    let leadPos = null
    try {
      leadPos = $app.findRecordById('leads', lead.id)
    } catch (_) {}
    out.status_pos = leadPos ? String(leadPos.get('status') || '') : null
    out.processado_em_pos = leadPos ? String(leadPos.get('processado_em') || '') : null
    out.site_lead_id_pos = leadPos ? String(leadPos.get('site_lead_id') || '') : null
    out.trava_livre = out.processado_em_pos === ''
    out.duracao_ms = Date.now() - T0
    return e.json(200, out)
  } catch (errPrep) {
    out.erro = String((errPrep && errPrep.message) || errPrep)
    out.duracao_ms = Date.now() - T0
    return e.json(200, out)
  }
})
