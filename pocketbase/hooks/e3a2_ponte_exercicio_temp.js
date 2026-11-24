/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A ITEM (iv) — ROTA TEMPORÁRIA DE EXERCÍCIO (REMOVER APÓS A PROVA).
 *
 * GET /backend/v1/ponte-f1-exercicio?lead_id=... — exercita o hook de registro
 * leads_ponte_formato1_e3a2.js com uma escrita REAL pela API de records
 * (PATCH /api/collections/leads/records/{id}): hooks de REQUISIÇÃO não disparam
 * via $app.save — só via API (prova CLOSE-8F). O token é gerado em runtime
 * (record.newStaticAuthToken) para um usuário admin — nenhum segredo no código.
 *
 * Esperado para a lead Import Hub Trading (já em FORMATO 1 pelo backfill 0123):
 * caminho de IDEMPOTÊNCIA — hook grava origem='ja_formato1', NÃO altera
 * dados_completos nem respostas, escrita segue intacta.
 *
 * SEM CRON, SEM RETRY, SEM IA, ZERO CRÉDITO. REMOVE este arquivo após a prova.
 */

routerAdd('GET', '/backend/v1/ponte-f1-exercicio', (e) => {
  const T0 = Date.now()
  const out = {
    rota: 'ponte-f1-exercicio',
    etapa: 'exercicio_hook_registro',
    lead_id: null,
    antes: null,
    patch_http_status: null,
    patch_resposta: null,
    depois: null,
    erro: null,
    duracao_ms: null,
  }

  function chavesDe(rec) {
    let dc = null
    try {
      const v = rec.get('dados_completos')
      if (typeof v === 'string') dc = JSON.parse(v)
      else if (v && typeof v === 'object' && typeof v.length === 'number') {
        let hex = ''
        for (let i = 0; i < v.length; i++) {
          const h = (v[i] & 0xff).toString(16)
          hex += h.length < 2 ? '0' + h : h
        }
        dc = JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
      } else if (v && typeof v === 'object') dc = v
    } catch (_) {
      dc = null
    }
    const r = {
      status: String(rec.get('status') || ''),
      origem: String(rec.get('origem') || ''),
      chaves: {},
    }
    const quatro = ['dossie', 'cliente', 'secoes', 'anexos']
    for (let i = 0; i < quatro.length; i++) {
      r.chaves[quatro[i]] = !!(dc && dc[quatro[i]] !== undefined && dc[quatro[i]] !== null)
    }
    if (dc) {
      r.dc_prefixo = JSON.stringify(dc).substring(0, 60)
    }
    try {
      const rp = rec.get('respostas')
      let resp = null
      if (typeof rp === 'string') resp = JSON.parse(rp)
      else if (rp && typeof rp === 'object' && typeof rp.length === 'number') resp = null
      else if (rp && typeof rp === 'object') resp = rp
      r.respostas_tem_payload_original_site = !!(resp && resp.payload_original_site !== undefined)
    } catch (_) {
      r.respostas_tem_payload_original_site = null
    }
    return r
  }

  try {
    const leadId = e.requestInfo().query['lead_id'] || ''
    if (!leadId) {
      out.erro = 'informe ?lead_id='
      return e.json(200, out)
    }
    out.lead_id = leadId

    let lead = null
    try {
      lead = $app.findRecordById('leads', leadId)
    } catch (_) {
      lead = null
    }
    if (!lead) {
      out.erro = 'lead não encontrada: ' + leadId
      return e.json(200, out)
    }
    out.antes = chavesDe(lead)

    // ---- token de um usuário admin, gerado em runtime ----
    let admin = null
    try {
      admin = $app.findFirstRecordByFilter(
        'users',
        "email = 'joao.batista@qgassist.com.br'",
        '-created',
      )
    } catch (_) {
      admin = null
    }
    if (!admin) {
      out.erro = 'nenhum usuário admin para token de exercício'
      return e.json(200, out)
    }

    let token = ''
    try {
      token = admin.newStaticAuthToken(120)
    } catch (errTok1) {
      try {
        token = admin.newAuthToken()
      } catch (errTok2) {
        out.erro =
          'falha ao gerar token: ' +
          ((errTok1 && errTok1.message) || '') +
          ' / ' +
          ((errTok2 && errTok2.message) || '')
        return e.json(200, out)
      }
    }

    // ---- PATCH REAL pela API de records (aciona onRecordBeforeUpdateRequest) ----
    const candidatos = ['http://127.0.0.1:8090', 'http://localhost:8090', 'http://127.0.0.1:8080']
    let ultima = null
    for (let c = 0; c < candidatos.length; c++) {
      const res = $http.send({
        url: candidatos[c] + '/api/collections/leads/records/' + leadId,
        method: 'PATCH',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'novo' }),
      })
      out.patch_http_status = res.status
      out.patch_resposta =
        typeof res.body === 'string'
          ? res.body.substring(0, 400)
          : JSON.stringify(res.body).substring(0, 400)
      ultima = res
      // 2xx ou erro de API (40x) significa que o servidor respondeu — não tentar
      // o próximo candidato. Falha de conexão vem como exceção/0.
      if (res.status && res.status >= 200 && res.status < 500) break
    }
    if (!ultima || !ultima.status || ultima.status < 200 || ultima.status >= 300) {
      out.erro =
        'PATCH pela API não obteve 2xx (último status=' +
        (ultima ? ultima.status : 'sem resposta') +
        ') — hook de registro NÃO exercitado por HTTP nesta rodada.'
    }

    // ---- leitura pós-PATCH ----
    let leadPos = null
    try {
      leadPos = $app.findRecordById('leads', leadId)
    } catch (_) {}
    out.depois = leadPos ? chavesDe(leadPos) : null
    out.duracao_ms = Date.now() - T0
    return e.json(200, out)
  } catch (errEx) {
    out.erro = String((errEx && errEx.message) || errEx)
    out.duracao_ms = Date.now() - T0
    return e.json(200, out)
  }
})
