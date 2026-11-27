/**
 * ROTA TEMPORÁRIA DE PROVA — E3-A rev.4 (27/11/2026). DÍVIDA NOMINAL: remover na rodada seguinte.
 * GET /backend/v1/prova-e3a-r257?exec=N&t=<token de prova>   (N = 1..4)
 * Sem payload de fora: o corpo é montado internamente a partir da própria lead 1i96jjru3fwzv2o;
 * o envio passa pelo receptor real (POST /backend/v1/leads/push) via HTTP no mesmo host,
 * autenticado com SITE_PUSH_TOKEN lido do ambiente.
 *   exec=1 → PROVA 1: reenvio PARCIAL {id, protocolo, respostas}.
 *   exec=2 → PROVA 2: reenvio COMPLETO (dados_completos espelho + cadastro restaurado).
 *   exec=3 → PROVA 3: segunda execução imediata do mesmo corpo completo.
 *   exec=4 → leitura de estado: status, Formato 1, sete critérios, gatilho, contadores.
 */

routerAdd('GET', '/backend/v1/prova-e3a-r257', (e) => {
  const ID_SITE = '1i96jjru3fwzv2o'
  const TOKEN_PROVA = 'e3a-r257-prova-7c1f9a'
  const PADRAO_PERGUNTA = /_\d+_\d+/
  const q = e.requestInfo().query || {}
  if (q.t !== TOKEN_PROVA) {
    return e.json(403, { success: false, message: 'proibido' })
  }
  const exec = parseInt(q.exec || '0', 10)
  if ([1, 2, 3, 4].indexOf(exec) === -1) {
    return e.json(400, { success: false, message: 'exec_invalido', esperado: '1..4' })
  }

  const lerJson = (rec, nome) => {
    const v = rec.get(nome)
    if (v === null || v === undefined || v === '') return null
    if (typeof v === 'string') return JSON.parse(v)
    if (typeof v === 'object' && typeof v.length === 'number') {
      let hex = ''
      for (let i = 0; i < v.length; i++) {
        const h = Number(v[i]).toString(16)
        hex += h.length < 2 ? '0' + h : h
      }
      return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
    }
    return v
  }
  const lerStr = (rec, nome) => String(rec.get(nome) || '')
  const contarVersoes = (leadId) => {
    try {
      return $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '', 1000, 0, {
        lead: leadId,
      }).length
    } catch (_) {
      return 0
    }
  }

  const lead = $app.findFirstRecordByData('leads', 'site_lead_id', ID_SITE)
  const leadId = lead.id

  if (exec === 4) {
    const dc = lerJson(lead, 'dados_completos') || {}
    const sec = dc.secoes || {}
    const cli = dc.cliente || {}
    const dos = dc.dossie || {}
    const anx = dc.anexos || {}
    const chavesSec = Object.keys(sec)
    const pergunta = chavesSec.filter((k) => /^industria_\d+_\d+$/.test(k))
    const numericas = chavesSec.filter((k) => /^\d+$/.test(k))
    const exclusao = [
      'cadastro',
      'autorizacao_devolutiva',
      'certificacoes',
      'contrato_social',
      'documentacao_adicional',
      'respostas',
      'metadados',
      'consentimento_lgpd',
    ]
    const naExclusao = chavesSec.filter((k) => exclusao.indexOf(k) !== -1)
    const c4 = ['dossie', 'cliente', 'secoes', 'anexos'].every((k) => k in dc)
    return e.json(200, {
      exec: 4,
      lead: {
        id: leadId,
        status: lerStr(lead, 'status'),
        origem: lerStr(lead, 'origem'),
        setor: lerStr(lead, 'setor'),
        razao_social: lerStr(lead, 'razao_social'),
        cnpj: lerStr(lead, 'cnpj'),
        email: lerStr(lead, 'email') || 'NÃO DETERMINADO',
      },
      formato1_presente: c4,
      criterios: {
        c1_quatro_chaves: c4 ? 'SIM' : 'NAO',
        c2_secoes_industria_n_n: pergunta.length,
        c2_exemplos: pergunta.slice(0, 5),
        c2_veredito: pergunta.length >= 20 ? 'SIM' : 'NAO',
        c3_numericas: numericas.length,
        c3_veredito: numericas.length === 0 ? 'SIM' : 'NAO',
        c4_exclusao_encontradas: naExclusao,
        c4_veredito: naExclusao.length === 0 ? 'SIM' : 'NAO',
        c5_dossie_id: dos.id || null,
        c5_veredito: dos.id ? 'SIM' : 'NAO',
        c6_razao_social: cli.razao_social || null,
        c6_cnpj: cli.cnpj || null,
        c6_setor: cli.setor || null,
        c6_email: cli.email || 'NÃO DETERMINADO (ressalva)',
        c6_veredito: cli.razao_social && cli.cnpj && cli.setor ? 'SIM' : 'NAO',
        c7_anexos_chaves: Object.keys(anx),
        c7_anexos_preenchidos: Object.keys(anx).filter((k) => anx[k] !== null),
      },
      gatilho_montagem: {
        origem_tipo: lerStr(lead, 'origem_tipo'),
        site_lead_id: lerStr(lead, 'site_lead_id'),
        processado_em: lerStr(lead, 'processado_em') || '(vazio)',
      },
      versoes_lead: contarVersoes(leadId),
      ia_consumo_registros: $app.countRecords('ia_consumo'),
      diagnosticos_registros: $app.countRecords('diagnosticos'),
    })
  }

  // ----- exec 1..3: corpo montado internamente a partir da lead -----
  const respRaw = lerJson(lead, 'respostas') || {}
  const respostas = {}
  Object.keys(respRaw).forEach((k) => {
    if (k !== 'payload_original_site') respostas[k] = respRaw[k]
  })
  const cadastroAntes = {
    setor: lerStr(lead, 'setor'),
    razao_social: lerStr(lead, 'razao_social'),
    cnpj: lerStr(lead, 'cnpj'),
  }
  const protocolo = '#VM-' + ID_SITE

  let corpo
  if (exec === 1) {
    corpo = { id: ID_SITE, protocolo: protocolo, respostas: respostas }
  } else {
    corpo = {
      id: ID_SITE,
      protocolo: protocolo,
      respostas: respostas,
      dados_completos: { protocolo: protocolo, respostas: respostas, via: 'push_site' },
      razao_social: cadastroAntes.razao_social,
      cnpj: cadastroAntes.cnpj,
      setor: cadastroAntes.setor,
    }
  }

  const tok = $os.getenv('SITE_PUSH_TOKEN') || ''
  if (!tok) return e.json(500, { success: false, message: 'token_ausente_no_ambiente' })

  const versoesAntes = contarVersoes(leadId)
  const t0 = new Date().getTime()
  let resp
  try {
    resp = $http.send({
      url: 'https://' + e.request.host + '/backend/v1/leads/push',
      method: 'POST',
      body: JSON.stringify(corpo),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
      timeout: 25,
    })
  } catch (errSend) {
    return e.json(500, {
      exec: exec,
      erro_envio: (errSend && errSend.message) || String(errSend),
    })
  }
  const duracaoEnvioMs = new Date().getTime() - t0
  const versoesDepois = contarVersoes(leadId)

  const leadDepois = $app.findRecordById('leads', leadId)
  const apagados = []
  Object.keys(cadastroAntes).forEach((c) => {
    if (cadastroAntes[c] !== '' && lerStr(leadDepois, c) === '') apagados.push(c)
  })
  const dcDepois = lerJson(leadDepois, 'dados_completos') || {}

  return e.json(200, {
    exec: exec,
    http_status_receptor: resp.statusCode,
    resposta_receptor: resp.json || null,
    duracao_envio_ms: duracaoEnvioMs,
    versoes_antes: versoesAntes,
    versoes_depois: versoesDepois,
    campos_antes: cadastroAntes,
    campos_depois: {
      setor: lerStr(leadDepois, 'setor'),
      razao_social: lerStr(leadDepois, 'razao_social'),
      cnpj: lerStr(leadDepois, 'cnpj'),
      email: lerStr(leadDepois, 'email') || 'NÃO DETERMINADO',
    },
    campos_apagados: apagados,
    status_depois: lerStr(leadDepois, 'status'),
    dados_completos_chaves: Object.keys(dcDepois),
    secoes_industria_n_n: Object.keys(dcDepois.secoes || {}).filter((k) => PADRAO_PERGUNTA.test(k))
      .length,
  })
})
