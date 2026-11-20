/// <reference path="../pb_data/types.d.ts" />
// E3-A-2-CLOSE-8F — TEMPORÁRIO (REMOVER APÓS A PROVA).
// Diagnóstico da lead beatekteste2026: decodifica dados_completos (bytes→UTF-8→JSON)
// e reporta as chaves de 1º nível + flags de elegibilidade. SOMENTE LEITURA.
routerAdd('GET', '/backend/v1/prova-close8f/preparar-lead', (e) => {
  const out = {}
  try {
    const lead = $app.findRecordById('leads', 'beatekteste2026')
    out.id = lead.id
    out.status = String(lead.get('status') || '')
    out.processado_em = String(lead.get('processado_em') || '')
    out.site_lead_id = String(lead.get('site_lead_id') || '')
    let v = null
    try {
      v = lead.get('dados_completos')
    } catch (_) {}
    out.tipo_dados = typeof v
    out.tem_length = !!(v && typeof v === 'object' && typeof v.length === 'number')
    let obj = null
    if (v && typeof v === 'string') {
      try {
        obj = JSON.parse(v)
      } catch (errS) {
        out.erro_decode = 'string nao parseou: ' + errS.message
      }
    } else if (v && typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
      let hex = ''
      for (let j = 0; j < v.length; j++) {
        const h = (v[j] & 0xff).toString(16)
        hex += h.length < 2 ? '0' + h : h
      }
      try {
        obj = JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
      } catch (errB) {
        out.erro_decode = 'bytes nao decodificaram: ' + errB.message
      }
    } else if (v && typeof v === 'object') {
      obj = v
    }
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      out.chaves_1nivel = Object.keys(obj)
      out.tem_4_chaves =
        obj.dossie != null && obj.cliente != null && obj.secoes != null && obj.anexos != null
    } else {
      out.obj_nulo = true
    }
  } catch (err) {
    out.erro = String((err && err.message) || err)
  }
  return e.json(200, out)
})
