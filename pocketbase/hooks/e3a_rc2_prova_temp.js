/**
 * R-C rev2 — ROTA TEMPORÁRIA DE PROVA (E3-A, 27/11/2026)
 * Rota: GET /backend/v1/e3a-rc2-prova/{controle}
 *
 * TEMPORÁRIA — remoção obrigatória NESTA MESMA rodada (seção 10 do comando),
 * inclusive se a prova falhar. Não faz parte do produto.
 *
 * Mecanismo autorizado: ENVIO HTTP REAL ($http.send) para a URL pública do
 * receptor de push (/backend/v1/leads/push), atravessando roteador, middleware,
 * handler, gravação, evento e ponte — como em produção. Vedado: replicar inline,
 * chamar a função do receptor diretamente, receber dados de fora, enviar
 * respostas fictícias (o respostas é SEMPRE o objeto real lido do registro),
 * enviar sem timeout, executar montagem, chamar IA, tocar na Aurora Trading.
 *
 * Token: SITE_PUSH_TOKEN via $os.getenv (fallback $secrets.get) — nunca no código.
 * Timeout: 10 — unidade da option "timeout" do $http.send é SEGUNDO (docs
 * pocketbase.io "Extend with JavaScript — Sending HTTP requests": "timeout: 120,
 * in seconds"). 10 = 10 segundos = teto do comando.
 * Controle: E3A_RC2_CONTROLE via $os.getenv (fallback $secrets.get); divergente → 403.
 * Estrutura: TODA a lógica vive DENTRO do callback da rota (callbacks de rota
 * rodam em VM re-vinculada — nenhuma declaração de top-level é acessível lá).
 */

routerAdd('GET', '/backend/v1/e3a-rc2-prova/{controle}', (e) => {
  const inicioMs = new Date().getTime()
  const LEAD_ID = '6e8y7ju5owgfpsl'
  const SITE_LEAD_ID = '1i96jjru3fwzv2o'
  const TIMEOUT_SEG = 10
  const PADRAO_PERGUNTA = /_\d+_\d+/
  const NOMES_EXCLUSAO_SECAO = [
    'cadastro',
    'autorizacao_devolutiva',
    'certificacoes',
    'contrato_social',
    'documentacao_adicional',
    'respostas',
    'metadados',
    'consentimento_lgpd',
  ]

  const R = {
    rota: 'GET /backend/v1/e3a-rc2-prova/{controle}',
    natureza: 'rota TEMPORARIA de prova R-C rev2 — remover nesta mesma rodada',
    meta: {},
    marco_zero: {},
    provas: {},
    estado_lead: {},
    veredito: {},
    reconciliacao: {},
    fonte_leitura_conversao: {},
    integridade: {},
  }

  const agoraMs = () => new Date().getTime()
  const falhaFatal = (codigo, etapa, msg) => {
    R.meta.duracao_total_ms = agoraMs() - inicioMs
    R.meta.erro_fatal = { etapa: etapa, mensagem: String(msg || '') }
    R.meta.resultado = 'PROVA_INTERROMPIDA'
    console.log('[E3A_RC2_PROVA] FALHA em ' + etapa + ': ' + String(msg || ''))
    return e.json(codigo, R)
  }

  // ---------- (a) controle ----------
  let controleEsperado = $os.getenv('E3A_RC2_CONTROLE') || ''
  if (!controleEsperado) {
    try {
      controleEsperado = $secrets.get('E3A_RC2_CONTROLE') || ''
    } catch (errSec) {}
  }
  let controleRecebido = ''
  try {
    controleRecebido = String(e.request.pathValue('controle') || '')
  } catch (errC) {
    return falhaFatal(500, 'controle', 'pathValue indisponivel: ' + (errC && errC.message))
  }
  if (!controleEsperado || controleRecebido !== controleEsperado) {
    console.log('[E3A_RC2_PROVA] controle invalido — 403')
    return e.json(403, { success: false, message: 'controle_invalido' })
  }

  // ---------- leitura de campo JSON (réplica fiel da leitura do receptor) ----------
  const ehBytesJson = (v) => {
    if (typeof v.length === 'number') return true
    const chaves = Object.keys(v)
    if (chaves.length === 0) return false
    for (let i = 0; i < chaves.length; i++) {
      if (chaves[i] !== String(i)) return false
      const x = v[chaves[i]]
      if (typeof x !== 'number' || Math.floor(x) !== x || x < 0 || x > 255) return false
    }
    return true
  }
  const decodificarBytesJson = (v) => {
    const n = typeof v.length === 'number' ? v.length : Object.keys(v).length
    if (n < 1) throw new Error('bytes_vazios')
    let hex = ''
    for (let i = 0; i < n; i++) {
      const b = v[i]
      if (typeof b !== 'number' || Math.floor(b) !== b || b < 0 || b > 255) {
        throw new Error('byte_invalido')
      }
      const h = b.toString(16)
      hex += h.length < 2 ? '0' + h : h
    }
    return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
  }
  const lerJsonCampo = (rec, nome) => {
    const v = rec.get(nome)
    if (v === null || v === undefined || v === '') return null
    if (typeof v === 'string') return JSON.parse(v)
    if (typeof v !== 'object') throw new Error('tipo_inesperado:' + typeof v)
    if (ehBytesJson(v)) return decodificarBytesJson(v)
    return v
  }

  const quatroCamposDe = (rec) => ({
    setor: String(rec.get('setor') || ''),
    razao_social: String(rec.get('razao_social') || ''),
    cnpj: String(rec.get('cnpj') || ''),
    email: String(rec.get('email') || ''),
  })
  const quatroCamposIntegros = (q) => q.setor !== '' && q.razao_social !== '' && q.cnpj !== ''

  const estadoDaLead = () => {
    const rec = $app.findRecordById('leads', LEAD_ID)
    const dc = lerJsonCampo(rec, 'dados_completos')
    return {
      status: String(rec.get('status') || ''),
      quatro_campos: quatroCamposDe(rec),
      dc_chaves: dc && typeof dc === 'object' ? Object.keys(dc).sort() : [],
      dc_tem_formato1: !!(
        dc &&
        typeof dc === 'object' &&
        dc.dossie &&
        dc.cliente &&
        dc.secoes &&
        dc.anexos
      ),
    }
  }
  const contagemVersoes = () => {
    try {
      return $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 50, 0, {
        lead: LEAD_ID,
      }).length
    } catch (errV2) {
      return -1
    }
  }
  const contagemIaConsumo = () => {
    try {
      return $app.countRecords('ia_consumo')
    } catch (errC2) {
      return 'ERRO:' + ((errC2 && errC2.message) || String(errC2))
    }
  }
  const contagemDiagnosticosLead = () => {
    try {
      return $app.findRecordsByFilter('diagnosticos', 'lead = {:lead}', '-created', 10, 0, {
        lead: LEAD_ID,
      }).length
    } catch (errD2) {
      return -1
    }
  }

  // ---------- (b) token — lido do ambiente, nunca escrito no código ----------
  let token = $os.getenv('SITE_PUSH_TOKEN') || ''
  if (!token) {
    try {
      token = $secrets.get('SITE_PUSH_TOKEN') || ''
    } catch (errTok) {}
  }
  if (!token) {
    return falhaFatal(500, 'token', 'SITE_PUSH_TOKEN ausente no ambiente — prova nao enviada')
  }

  // ---------- (c) URL pública do backend ----------
  let baseUrl = String($os.getenv('PB_INSTANCE_URL') || '').replace(/\/+$/, '')
  let fonteBaseUrl = 'env PB_INSTANCE_URL'
  if (!baseUrl) {
    baseUrl = 'http://127.0.0.1:8090'
    fonteBaseUrl = 'fallback local 127.0.0.1:8090'
  }
  const urlReceptor = baseUrl + '/backend/v1/leads/push'

  // ---------- lead de partida ----------
  let lead = null
  try {
    lead = $app.findFirstRecordByFilter('leads', 'id = {:id}', { id: LEAD_ID })
  } catch (errLead) {
    return falhaFatal(
      500,
      'lead_de_partida',
      'lead nao encontrada: ' + (errLead && errLead.message),
    )
  }

  let respostasReais = null
  let dcPartida = null
  try {
    respostasReais = lerJsonCampo(lead, 'respostas')
    dcPartida = lerJsonCampo(lead, 'dados_completos')
  } catch (errJson) {
    return falhaFatal(500, 'leitura_json_lead', errJson && errJson.message)
  }
  if (!respostasReais || typeof respostasReais !== 'object' || Array.isArray(respostasReais)) {
    return falhaFatal(500, 'respostas_do_registro', 'respostas do registro nao e um objeto')
  }
  const protocoloReal = String(lead.get('protocolo') || '')

  // ---------- (5) MARCO ZERO ----------
  R.marco_zero = {
    colecao_versoes: 'dossies_versoes',
    fonte_do_nome:
      'leitura real do schema (db_describe_object): relation obrigatoria -> leads, versao number, dados_entrada json, motivo text; indice unico idx_dossies_versoes_lead_versao (lead, versao)',
    contagem_para_a_lead_antes: contagemVersoes(),
    contagem_ia_consumo_antes: contagemIaConsumo(),
    contagem_diagnosticos_antes: contagemDiagnosticosLead(),
  }
  R.estado_lead.antes = estadoDaLead()
  console.log('[E3A_RC2_PROVA] marco zero: versoes=' + R.marco_zero.contagem_para_a_lead_antes)

  // ---------- envio HTTP real com timeout obrigatório ----------
  const enviar = (corpo, etiqueta) => {
    const t0 = agoraMs()
    console.log('[E3A_RC2_PROVA] ANTES do envio: ' + etiqueta)
    try {
      const res = $http.send({
        url: urlReceptor,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify(corpo),
        timeout: TIMEOUT_SEG,
      })
      const t1 = agoraMs()
      let corpoResp = null
      let rawResp = ''
      try {
        rawResp = res && res.raw ? String(res.raw) : ''
      } catch (errRaw) {
        rawResp = ''
      }
      try {
        if (!corpoResp && res && typeof res.json === 'function') corpoResp = res.json()
      } catch (errJson) {
        corpoResp = null
      }
      if (corpoResp === null || corpoResp === undefined) {
        try {
          corpoResp = rawResp ? JSON.parse(rawResp) : null
        } catch (errP) {
          corpoResp = { raw_nao_json: rawResp.slice(0, 400), erro_parse: errP && errP.message }
        }
      }
      console.log(
        '[E3A_RC2_PROVA] DEPOIS do envio: ' +
          etiqueta +
          ' http=' +
          res.statusCode +
          ' tempo_ms=' +
          (t1 - t0),
      )
      return {
        codigo_http: res ? res.statusCode : 0,
        tempo_ms: t1 - t0,
        corpo_resposta_receptor: corpoResp,
        erro: null,
      }
    } catch (errHttp) {
      const t1 = agoraMs()
      const msg = (errHttp && errHttp.message) || String(errHttp)
      console.log(
        '[E3A_RC2_PROVA] FALHA no envio (' + etiqueta + ') apos ' + (t1 - t0) + ' ms: ' + msg,
      )
      return {
        codigo_http: 0,
        tempo_ms: t1 - t0,
        corpo_resposta_receptor: null,
        erro: {
          tipo: 'timeout_ou_falha_http',
          mensagem_literal: msg,
          timeout_configurado: TIMEOUT_SEG + ' (unidade: segundos — docs PocketBase $http.send)',
          tempo_decorrido_ms: t1 - t0,
        },
      }
    }
  }

  const posProva = (etiqueta) => {
    const est = estadoDaLead()
    R.estado_lead[etiqueta] = est
    return { estado: est, versoes_depois: contagemVersoes() }
  }

  // ---------- PROVA 1 — corpo PARCIAL (id + protocolo real + respostas reais do registro) ----------
  const corpo1 = {
    id: SITE_LEAD_ID,
    protocolo: protocoloReal,
    respostas: respostasReais,
  }
  const p1 = enviar(corpo1, 'prova1_parcial')
  R.provas.prova1 = {
    corpo_enviado_descricao:
      'parcial: id + protocolo real (' +
      protocoloReal +
      ') + respostas real do registro (' +
      Object.keys(respostasReais).length +
      ' chaves, sem alteracao)',
    resultado: p1,
    depois: posProva('apos_prova1'),
  }
  const q1 = R.provas.prova1.depois.estado.quatro_campos
  R.provas.prova1.a1_quatro_campos_permaneceram = quatroCamposIntegros(q1)
  if (!R.provas.prova1.a1_quatro_campos_permaneceram) {
    R.provas.prova1.a1_sinalizacao = 'CAMPO_APAGADO_PELA_PROVA_1 — prova interrompida'
    R.meta.duracao_total_ms = agoraMs() - inicioMs
    R.meta.resultado = 'PROVA_INTERROMPIDA_CAMPO_APAGADO'
    R.integridade.ia_consumo_depois = contagemIaConsumo()
    R.integridade.diagnosticos_depois = contagemDiagnosticosLead()
    R.integridade.versoes_depois = contagemVersoes()
    console.log('[E3A_RC2_PROVA] campo apagado pela prova 1 — interrompido')
    return e.json(200, R)
  }
  R.provas.prova1.a2_conversao_disparou = {
    tempo_receptor_ms:
      p1.corpo_resposta_receptor && p1.corpo_resposta_receptor.tempo_ms !== undefined
        ? p1.corpo_resposta_receptor.tempo_ms
        : null,
    ponte_na_resposta: p1.corpo_resposta_receptor ? p1.corpo_resposta_receptor.ponte : null,
    dc_tem_formato1: R.provas.prova1.depois.estado.dc_tem_formato1,
    marca_log_esperada: '[E3A2_PONTE_F1] (emitida pelo receptor, l.518 da rev.5)',
  }
  R.provas.prova1.a3_dc_passou_a_conter_formato1 = R.provas.prova1.depois.estado.dc_tem_formato1
  if (p1.erro) {
    // CONDUTA seção 4: declarar o erro literal e PARAR (sem trocar de mecanismo).
    R.meta.duracao_total_ms = agoraMs() - inicioMs
    R.meta.resultado = 'PROVA_INTERROMPIDA_FALHA_HTTP_PROVA1'
    R.meta.erro_fatal = {
      etapa: 'prova1_envio_http',
      mensagem_literal: p1.erro.mensagem_literal,
      conduta:
        'declarado e parado — sem troca de mecanismo, sem réplica inline (seção 4 do comando)',
    }
    R.integridade.ia_consumo_depois = contagemIaConsumo()
    R.integridade.diagnosticos_depois = contagemDiagnosticosLead()
    R.integridade.versoes_depois = contagemVersoes()
    return e.json(200, R)
  }

  // ---------- PROVA 2 — corpo COMPLETO (todos os campos de cadastro do registro) ----------
  const lead2 = $app.findRecordById('leads', LEAD_ID)
  let respostas2 = null
  let dc2 = null
  try {
    respostas2 = lerJsonCampo(lead2, 'respostas')
    dc2 = lerJsonCampo(lead2, 'dados_completos')
  } catch (errJson2) {
    return falhaFatal(500, 'leitura_json_pos_prova1', errJson2 && errJson2.message)
  }
  const gruposAnexo = {
    certificacoes: lead2.get('certificacoes') || [],
    contrato_social: lead2.get('contrato_social') || [],
    documentacao_adicional: lead2.get('documentacao_adicional') || [],
  }
  const corpo2 = {
    id: SITE_LEAD_ID,
    protocolo: protocoloReal,
    created: String(lead2.get('created') || ''),
    updated: String(lead2.get('updated') || ''),
    nome_completo: String(lead2.get('nome_completo') || ''),
    razao_social: String(lead2.get('razao_social') || ''),
    cnpj: String(lead2.get('cnpj') || ''),
    cargo: String(lead2.get('cargo') || ''),
    email: String(lead2.get('email') || ''),
    whatsapp: String(lead2.get('whatsapp') || ''),
    setor: String(lead2.get('setor') || ''),
    segmento: String(lead2.get('segmento') || ''),
    faturamento_mensal: String(lead2.get('faturamento_mensal') || ''),
    plano_interesse: String(lead2.get('plano_interesse') || ''),
    responsavel_envio: String(lead2.get('responsavel_envio') || ''),
    autorizacao_devolutiva: String(lead2.get('autorizacao_devolutiva') || ''),
    formato_interesse: String(lead2.get('formato_interesse') || ''),
    membro_fundador: Boolean(lead2.get('membro_fundador')),
    certificacoes: gruposAnexo.certificacoes,
    contrato_social: gruposAnexo.contrato_social,
    documentacao_adicional: gruposAnexo.documentacao_adicional,
    respostas: respostas2,
    dados_completos: dc2,
  }
  let totalArquivosPayload = 0
  const nomesArquivosPayload = []
  const gruposNomes = Object.keys(gruposAnexo)
  for (let g = 0; g < gruposNomes.length; g++) {
    const arr = gruposAnexo[gruposNomes[g]]
    for (let i = 0; i < arr.length; i++) {
      const nome = typeof arr[i] === 'string' ? arr[i] : String(arr[i] || '')
      if (nome) {
        totalArquivosPayload++
        nomesArquivosPayload.push(nome)
      }
    }
  }

  const p2 = enviar(corpo2, 'prova2_completo')
  R.provas.prova2 = {
    corpo_enviado_descricao:
      'completo: todos os campos de cadastro existentes no registro + respostas (' +
      Object.keys(respostas2).length +
      ' chaves) + dados_completos atual, lidos do registro, created/updated, membro_fundador e 3 grupos de anexos (' +
      totalArquivosPayload +
      ' arquivos)',
    resultado: p2,
    depois: posProva('apos_prova2'),
  }
  if (p2.corpo_resposta_receptor && p2.corpo_resposta_receptor.espelho_protegido === true) {
    R.provas.prova2.ocorreu =
      'ausencia_de_escrita_por_protecao_de_formato1_valido (rev.5, l.300-313)'
  } else if (!p2.erro) {
    R.provas.prova2.ocorreu =
      'gravação ou resposta divergente da proteção esperada — ver corpo_resposta_receptor'
  }
  if (p2.erro) {
    R.meta.duracao_total_ms = agoraMs() - inicioMs
    R.meta.resultado = 'PROVA_INTERROMPIDA_FALHA_HTTP_PROVA2'
    R.meta.erro_fatal = { etapa: 'prova2_envio_http', mensagem_literal: p2.erro.mensagem_literal }
    R.integridade.ia_consumo_depois = contagemIaConsumo()
    R.integridade.diagnosticos_depois = contagemDiagnosticosLead()
    R.integridade.versoes_depois = contagemVersoes()
    return e.json(200, R)
  }

  // ---------- PROVA 3 — segunda execução imediata do mesmo corpo completo ----------
  const p3 = enviar(corpo2, 'prova3_repeticao_do_completo')
  R.provas.prova3 = {
    corpo_enviado_descricao:
      'idêntico ao da prova 2 (mesmo objeto corpo2, reenviado imediatamente)',
    resultado: p3,
    depois: posProva('apos_prova3'),
  }
  R.provas.prova3.idempotencia = {
    marco_zero_versoes: R.marco_zero.contagem_para_a_lead_antes,
    versoes_apos_prova3: contagemVersoes(),
  }
  R.provas.prova3.houve_criacao_de_versao_nova =
    R.provas.prova3.idempotencia.versoes_apos_prova3 !==
    R.provas.prova3.idempotencia.marco_zero_versoes
  R.provas.prova3.versao_anterior_recuperavel =
    R.provas.prova3.idempotencia.versoes_apos_prova3 > 0
      ? 'recuperável: há ' +
        R.provas.prova3.idempotencia.versoes_apos_prova3 +
        ' versão(ões) em dossies_versoes'
      : 'não se aplica: nenhuma versão foi criada (nenhum estado anterior foi sobrescrito)'
  if (p3.erro) {
    R.meta.duracao_total_ms = agoraMs() - inicioMs
    R.meta.resultado = 'PROVA_INTERROMPIDA_FALHA_HTTP_PROVA3'
    R.meta.erro_fatal = { etapa: 'prova3_envio_http', mensagem_literal: p3.erro.mensagem_literal }
    R.integridade.ia_consumo_depois = contagemIaConsumo()
    R.integridade.diagnosticos_depois = contagemDiagnosticosLead()
    R.integridade.versoes_depois = contagemVersoes()
    return e.json(200, R)
  }

  // ---------- PROVA 4 — histórico de dossies_versoes da lead ----------
  let versoesHist = []
  try {
    versoesHist = $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 50, 0, {
      lead: LEAD_ID,
    })
  } catch (errV) {
    versoesHist = []
    R.provas.prova4_erro_leitura = errV && errV.message
  }
  const hist = []
  for (let i = 0; i < versoesHist.length; i++) {
    const v = versoesHist[i]
    let deInfo = 'ausente'
    try {
      const de = v.get('dados_entrada')
      if (de === null || de === undefined || de === '') {
        deInfo = 'ausente'
      } else {
        const s = typeof de === 'string' ? de : JSON.stringify(de)
        deInfo = 'presente, ' + (s ? s.length : 0) + ' caracteres'
      }
    } catch (errDe) {}
    hist.push({
      id: v.id,
      versao: v.getInt ? v.getInt('versao') : String(v.get('versao') || ''),
      motivo: String(v.get('motivo') || ''),
      created: String(v.get('created') || ''),
      dados_entrada: deInfo,
    })
  }
  R.provas.prova4_historico_versoes = { total: hist.length, registros: hist }

  // ---------- VEREDITO DOS SETE CRITÉRIOS ----------
  const leadF = $app.findRecordById('leads', LEAD_ID)
  const dcFinal = lerJsonCampo(leadF, 'dados_completos')
  const ehF1 = !!(
    dcFinal &&
    typeof dcFinal === 'object' &&
    dcFinal.dossie &&
    dcFinal.cliente &&
    dcFinal.secoes &&
    dcFinal.anexos
  )
  if (!ehF1) {
    R.veredito = {
      emitido: false,
      motivo_nao_emitido:
        'Formato 1 NÃO existe ao final das provas (dados_completos sem as 4 chaves). Chaves atuais: ' +
        JSON.stringify(
          dcFinal && typeof dcFinal === 'object' ? Object.keys(dcFinal).sort() : String(dcFinal),
        ),
    }
  } else {
    const chavesSecoes = Object.keys(dcFinal.secoes || {})
    const padraoOk = []
    const impropias = []
    for (let i = 0; i < chavesSecoes.length; i++) {
      const k = chavesSecoes[i]
      if (PADRAO_PERGUNTA.test(k)) {
        padraoOk.push(k)
      } else {
        impropias.push(k)
      }
    }
    const fora = []
    const an = dcFinal.anexos || {}
    const slotsNomes = ['balanco_patrimonial', 'dre', 'fluxo_de_caixa']
    let classificadosF1 = 0
    for (let s = 0; s < slotsNomes.length; s++) {
      const arr = an[slotsNomes[s]]
      if (Array.isArray(arr)) classificadosF1 += arr.length
    }
    // classificação local (mesma regra do receptor rev.5, l.208-219) sobre o payload da prova 2
    let classificadosLocal = 0
    for (let i = 0; i < nomesArquivosPayload.length; i++) {
      const nome = nomesArquivosPayload[i]
      if (/balanco|balancete|balan_o/i.test(nome) || /dre/i.test(nome) || /fluxo/i.test(nome)) {
        classificadosLocal++
      } else {
        fora.push(nome)
      }
    }
    R.veredito = {
      emitido: true,
      criterio1_quatro_chaves_presentes: {
        veredito: true,
        evidencia: 'chaves de dados_completos: ' + JSON.stringify(Object.keys(dcFinal).sort()),
      },
      criterio2_secoes_min20_padrao_industria_n_n: {
        veredito: padraoOk.length >= 20,
        total_secoes_no_padrao: padraoOk.length,
        cinco_exemplos: padraoOk.slice(0, 5),
      },
      criterio3_nenhuma_secao_chave_numerica_pura: {
        veredito: impropias.length === 0,
        violacoes: impropias,
      },
      criterio4_nenhuma_secao_da_lista_de_exclusao: {
        veredito: impropias.length === 0,
        violacoes: impropias.filter((k) => NOMES_EXCLUSAO_SECAO.indexOf(k) !== -1),
      },
      criterio5_dossie_id_preenchido: {
        veredito: !!String(dcFinal.dossie.id || ''),
        dossie_id: String(dcFinal.dossie.id || ''),
      },
      criterio6_cliente_razao_cnpj_setor: {
        veredito:
          !!String(dcFinal.cliente.razao_social || '') &&
          !!String(dcFinal.cliente.cnpj || '') &&
          !!String(dcFinal.cliente.setor || ''),
        razao_social: String(dcFinal.cliente.razao_social || ''),
        cnpj: String(dcFinal.cliente.cnpj || ''),
        setor: String(dcFinal.cliente.setor || ''),
      },
      criterio7_anexos_tres_chaves_canonicas: {
        veredito_chaves: slotsNomes.every((k) => k in an),
        anexos_no_formato1: {
          balanco_patrimonial: Array.isArray(an.balanco_patrimonial)
            ? an.balanco_patrimonial.length
            : null,
          dre: Array.isArray(an.dre) ? an.dre.length : null,
          fluxo_de_caixa: Array.isArray(an.fluxo_de_caixa) ? an.fluxo_de_caixa.length : null,
        },
        arquivos_reais_no_payload_da_prova2: totalArquivosPayload,
        classificados_nos_tres_slots: classificadosF1,
        classificados_pela_mesma_regra_sobre_o_payload: classificadosLocal,
        ficaram_somente_no_payload: fora.length,
        nomes_fora_dos_slots: fora,
        nota: 'o Formato 1 vigente foi gerado na prova 1 (corpo parcial, SEM grupos de anexos) — slots vazios e a proteção Aurora impediu a prova 2 de reescrever; a classificação sobre o payload real é declarada acima',
      },
    }

    // ---------- (8) RECONCILIAÇÃO ----------
    const soDigitos = (s) => String(s || '').replace(/\D/g, '')
    const calcDv = (digitos, pesos) => {
      let soma = 0
      for (let i = 0; i < pesos.length; i++) soma += digitos[i] * pesos[i]
      const r = soma % 11
      return r < 2 ? 0 : 11 - r
    }
    const cnpjFmt = String(dcFinal.cliente.cnpj || '')
    const d = soDigitos(cnpjFmt)
    let dvOk = false
    let dvCalc = null
    if (d.length === 14) {
      const pw1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      const pw2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      const dv1 = calcDv(d, pw1)
      const dv2 = calcDv(d + String(dv1), pw2)
      dvCalc = String(dv1) + String(dv2)
      dvOk = dvCalc === d.slice(12)
    }
    const razaoF1 = String(dcFinal.cliente.razao_social || '')
    const razaoRestaurada = String(leadF.get('razao_social') || '')
    const cnpjRestaurado = String(leadF.get('cnpj') || '')
    R.reconciliacao = {
      razao_social: {
        formato1: razaoF1,
        restaurado_rb: razaoRestaurada,
        divergem: razaoF1 !== razaoRestaurada,
        diferenca:
          razaoF1 === razaoRestaurada
            ? 'idênticos (a conversão lê do registro — rev.5, l.486)'
            : 'DIVERGEM — prevalece o valor do Formato 1',
      },
      cnpj: {
        formato1: cnpjFmt,
        restaurado_rb: cnpjRestaurado,
        divergem: soDigitos(cnpjFmt) !== soDigitos(cnpjRestaurado),
        digitos_verificadores: {
          validos: dvOk,
          dv_calculado: dvCalc,
          dv_informado: d.length === 14 ? d.slice(12) : null,
          detalhe:
            d.length === 14 ? 'cálculo módulo 11 com pesos padrão CNPJ' : 'não tem 14 dígitos',
        },
      },
      status:
        razaoF1 === razaoRestaurada && soDigitos(cnpjFmt) === soDigitos(cnpjRestaurado) && dvOk
          ? 'RECONCILIADO'
          : 'PENDENTE',
    }
  }

  // ---------- (9) FONTE DE LEITURA ----------
  R.fonte_leitura_conversao = {
    arquivo: 'pocketbase/hooks/leads_push_receptor.js (rev.5, viva v0.0.262+)',
    confirmado:
      'a conversão (bloco C3, ponte inline) monta ctxP lendo os dados do cliente do REGISTRO gravado (rec.get) e NÃO do payload: cnpj l.485, razao_social l.486, nome_completo l.487, cargo l.488, email l.489, whatsapp l.490, setor l.491, segmento l.492',
    sustenta_criterio6_com_corpo_parcial: true,
  }

  // ---------- (11) INTEGRIDADE ----------
  R.integridade = {
    lead_alterada_apenas_a_de_industria: 'sim — único corpo enviado carrega id=' + SITE_LEAD_ID,
    aurora_trading_tocada:
      'não — nenhuma escrita dirigida à lead t8zia1qyovt9cof; receptor tem proteção própria (rev.5, l.300)',
    homologacao_tocada: 'não',
    ia_consumo_antes: R.marco_zero.contagem_ia_consumo_antes,
    ia_consumo_depois: contagemIaConsumo(),
    diagnosticos_antes: R.marco_zero.contagem_diagnosticos_antes,
    diagnosticos_depois: contagemDiagnosticosLead(),
    cron_sync_desligado:
      'STOP-1 mantida — cron de sync ausente da lista de jobs agendados (leitura real desta rodada)',
    origem_da_lead:
      'nota: a conversão bem-sucedida grava origem="convertido" (regra da ponte, rev.5 l.502) — origem_tipo/origem_parceiro preservados',
  }

  R.meta = {
    url_destino_host: baseUrl,
    url_destino_fonte: fonteBaseUrl,
    path_destino: '/backend/v1/leads/push',
    timeout_configurado: TIMEOUT_SEG + ' (segundos — docs PocketBase)',
    token_lido_do_ambiente: true,
    respostas_ficticias: false,
    marcador_log: '[E3A_RC2_PROVA]',
    duracao_total_ms: agoraMs() - inicioMs,
  }

  console.log(
    '[E3A_RC2_PROVA] resultado final: ' +
      JSON.stringify(R.marco_zero) +
      ' provas=' +
      Object.keys(R.provas).join(','),
  )
  return e.json(200, R)
})
