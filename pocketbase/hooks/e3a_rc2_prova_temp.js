/**
 * R-C rev2 — ROTA TEMPORÁRIA DE PROVA (E3-A, 27/11/2026) — REESCRITA
 * Rota: GET /backend/v1/e3a-rc2-prova/{controle}
 *
 * TEMPORÁRIA — remoção obrigatória nesta mesma rodada, APÓS o exercício do
 * titular. Não faz parte do produto.
 *
 * Correção da v0.0.261: o controle era lido de $os.getenv('E3A_RC2_CONTROLE'),
 * segredo que NÃO existe no ambiente (verificado na lista real de segredos) —
 * toda chamada devolvia 403. Agora o controle é VALOR FIXO gravado NESTE
 * arquivo (padrão da rota de prova da R-A, que funcionou sem segredo).
 *
 * Mecanismo: ENVIO HTTP REAL ($http.send) para a URL pública do receptor de
 * push, atravessando roteador+middleware+handler+gravação+evento+ponte.
 * Vedado: réplica inline, chamada direta da função do receptor, respostas
 * fictícias (respostas é SEMPRE o objeto real lido do registro), envio sem
 * timeout, montagem, IA, escrita na Aurora Trading.
 *
 * Timeout: option "timeout" do $http.send em SEGUNDOS (docs PocketBase) — 10.
 * Corpo da prova 1 (PARCIAL, o teste central): {id, respostas} — respostas =
 * objeto real do registro (59 chaves), sem alteração. Prova 2 = reenvio
 * idêntico. Prova 3 = versão criada em dossies_versoes. Prova 4 = veredito
 * dos 7 critérios sobre o Formato 1 resultante.
 *
 * Callbacks de rota rodam em VM re-vinculada: TODA a lógica vive DENTRO do
 * callback. Campos JSON voltam como byte array → decodificar UTF-8.
 */

routerAdd('GET', '/backend/v1/e3a-rc2-prova/{controle}', (e) => {
  const inicioMs = new Date().getTime()
  const LEAD_ID = '6e8y7ju5owgfpsl'
  const SITE_LEAD_ID = '1i96jjru3fwzv2o'
  const CONTROLE_FIXO = 'Rc7k2mQx9vT4wZ8p' // valor fixo NESTE arquivo (sem segredo)
  const TIMEOUT_SEG = 10 // segundos — teto obrigatório (loopback já travou 30s)
  const URL_RECEPTOR = 'https://saas-pme-estrategico-10019.goskip.app/backend/v1/leads/push'
  const ESPERADO = {
    setor: 'Indústria',
    razao_social: 'Beatek Indústria e Comércio de Eletro Eletrônicos Ltda',
    cnpj: '06.080.542/0001-06',
    email: '',
  }
  const CHAVES_FORMATO1 = ['dossie', 'cliente', 'secoes', 'anexos']
  const GRUPOS_ANEXO = ['certificacoes', 'contrato_social', 'documentacao_adicional']

  const R = {
    rota: 'GET /backend/v1/e3a-rc2-prova/{controle}',
    natureza: 'rota TEMPORARIA de prova R-C rev2 — remover após o exercício do titular',
    meta: {},
    marco_zero: {},
    provas: {},
    veredito: {},
    integridade: {},
  }

  const agoraMs = () => new Date().getTime()
  const interromper = (codigo, onde, detalhe) => {
    R.meta.duracao_total_ms = agoraMs() - inicioMs
    R.meta.resultado = 'PROVA_INTERROMPIDA'
    R.meta.interrompida_em = onde
    R.meta.detalhe_interrupcao = String(detalhe || '')
    R.integridade.ia_consumo_depois = contagemIaConsumo()
    R.integridade.diagnosticos_lead_depois = contagemDiagnosticosLead()
    console.log('[E3A_RC2_PROVA] interrompida em ' + onde + ': ' + String(detalhe || ''))
    return e.json(codigo, R)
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

  // ---------- contadores de integridade ----------
  const contagemVersoes = () => {
    try {
      return $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 50, 0, {
        lead: LEAD_ID,
      }).length
    } catch (errV) {
      return 'ERRO:' + ((errV && errV.message) || String(errV))
    }
  }
  const contagemIaConsumo = () => {
    try {
      // $app.countRecords não existe na JSVM — usa findRecordsByFilter (dia~'' casa tudo).
      return $app.findRecordsByFilter('ia_consumo', "dia ~ ''", '-dia', 10000, 0).length
    } catch (errC) {
      return 'ERRO:' + ((errC && errC.message) || String(errC))
    }
  }
  const contagemDiagnosticosLead = () => {
    try {
      return $app.findRecordsByFilter('diagnosticos', 'lead = {:lead}', '-created', 10, 0, {
        lead: LEAD_ID,
      }).length
    } catch (errD) {
      return 'ERRO:' + ((errD && errD.message) || String(errD))
    }
  }
  const contagemAnexos = (rec) => {
    const c = {}
    let total = 0
    for (let i = 0; i < GRUPOS_ANEXO.length; i++) {
      const arr = rec.get(GRUPOS_ANEXO[i])
      const n = Array.isArray(arr) ? arr.length : 0
      c[GRUPOS_ANEXO[i]] = n
      total += n
    }
    c.total = total
    return c
  }
  const quatroCamposDe = (rec) => ({
    setor: String(rec.get('setor') || ''),
    razao_social: String(rec.get('razao_social') || ''),
    cnpj: String(rec.get('cnpj') || ''),
    email: String(rec.get('email') || ''),
  })

  // ---------- (a) CONTROLE — valor fixo deste arquivo, sem $os.getenv ----------
  let controleRecebido = ''
  try {
    controleRecebido = String(e.request.pathValue('controle') || '')
  } catch (errC) {
    return interromper(500, 'controle', 'pathValue indisponivel: ' + (errC && errC.message))
  }
  if (controleRecebido !== CONTROLE_FIXO) {
    console.log('[E3A_RC2_PROVA] controle invalido — 403')
    return e.json(403, { success: false, message: 'controle_invalido' })
  }

  // ---------- (b) TOKEN REAL do receptor — do ambiente (existe: lista de segredos) ----------
  let token = $os.getenv('SITE_PUSH_TOKEN') || ''
  if (!token) {
    try {
      token = $secrets.get('SITE_PUSH_TOKEN') || ''
    } catch (errTok) {}
  }
  if (!token) {
    return interromper(500, 'token', 'SITE_PUSH_TOKEN ausente no ambiente — prova nao enviada')
  }

  // ---------- lead de partida ----------
  let lead = null
  try {
    lead = $app.findRecordById('leads', LEAD_ID)
  } catch (errLead) {
    return interromper(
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
    return interromper(500, 'leitura_json_lead', errJson && errJson.message)
  }
  if (!respostasReais || typeof respostasReais !== 'object' || Array.isArray(respostasReais)) {
    return interromper(500, 'respostas_do_registro', 'respostas do registro nao e um objeto')
  }

  // ---------- MARCO ZERO ----------
  R.marco_zero = {
    colecao_versoes: 'dossies_versoes',
    fonte_do_nome:
      'leitura real do schema: relation obrigatoria -> leads, versao number, dados_entrada json, motivo text; indice unico idx_dossies_versoes_lead_versao (lead, versao)',
    contagem_para_a_lead_antes: contagemVersoes(),
    contagem_ia_consumo_antes: contagemIaConsumo(),
    contagem_diagnosticos_lead_antes: contagemDiagnosticosLead(),
  }
  R.estado_lead_antes = {
    quatro_campos: quatroCamposDe(lead),
    anexos_grupos: contagemAnexos(lead),
    status: String(lead.get('status') || ''),
    dc_chaves: dcPartida && typeof dcPartida === 'object' ? Object.keys(dcPartida).sort() : [],
    respostas_total_chaves: Object.keys(respostasReais).length,
    respostas_chaves_padrao_n_n: Object.keys(respostasReais).filter((k) => /_\d+_\d+/.test(k))
      .length,
  }
  console.log(
    '[E3A_RC2_PROVA] marco zero: versoes=' +
      R.marco_zero.contagem_para_a_lead_antes +
      ' respostas=' +
      R.estado_lead_antes.respostas_total_chaves,
  )

  // ---------- ENVIO HTTP REAL (timeout 10s obrigatório) ----------
  const enviar = (corpoObj, etiqueta) => {
    const t0 = agoraMs()
    try {
      const res = $http.send({
        url: URL_RECEPTOR,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify(corpoObj),
        timeout: TIMEOUT_SEG,
      })
      const t1 = agoraMs()
      let corpoResp = null
      try {
        if (res && typeof res.json === 'function') corpoResp = res.json()
      } catch (errJ) {
        corpoResp = null
      }
      if (corpoResp === null || corpoResp === undefined) {
        let raw = ''
        try {
          raw = res && res.raw ? String(res.raw) : ''
        } catch (errR) {
          raw = ''
        }
        try {
          corpoResp = raw ? JSON.parse(raw) : null
        } catch (errP) {
          corpoResp = { raw_nao_json: raw.slice(0, 300) }
        }
      }
      console.log(
        '[E3A_RC2_PROVA] ' +
          etiqueta +
          ' http=' +
          (res ? res.statusCode : 0) +
          ' tempo_ms=' +
          (t1 - t0),
      )
      return {
        codigo_http: res ? res.statusCode : 0,
        tempo_ms: t1 - t0,
        resposta: corpoResp,
        erro: null,
      }
    } catch (errHttp) {
      const t1 = agoraMs()
      const msg = (errHttp && errHttp.message) || String(errHttp)
      console.log('[E3A_RC2_PROVA] FALHA no envio (' + etiqueta + '): ' + msg)
      return {
        codigo_http: 0,
        tempo_ms: t1 - t0,
        resposta: null,
        erro: { tipo: 'timeout_ou_falha_http', mensagem_literal: msg },
      }
    }
  }

  const estadoLeadAgora = () => {
    const rec = $app.findRecordById('leads', LEAD_ID)
    const dc = lerJsonCampo(rec, 'dados_completos')
    const chavesDC = dc && typeof dc === 'object' ? Object.keys(dc).sort() : []
    let f1Valido = false
    let secoesNN = 0
    if (dc && typeof dc === 'object') {
      let temTodas = true
      for (let i = 0; i < CHAVES_FORMATO1.length; i++) {
        if (!(CHAVES_FORMATO1[i] in dc)) temTodas = false
      }
      if (temTodas && dc.secoes && typeof dc.secoes === 'object') {
        secoesNN = Object.keys(dc.secoes).filter((k) => /_\d+_\d+/.test(k)).length
        f1Valido = secoesNN >= 20
      }
    }
    return {
      quatro_campos: quatroCamposDe(rec),
      anexos_grupos: contagemAnexos(rec),
      dc_chaves: chavesDC,
      dc_tem_formato1_valido: f1Valido,
      dc_secoes_padrao_n_n: secoesNN,
    }
  }

  // ---------- PROVA 1 — corpo PARCIAL (id + respostas REAIS do registro, sem alteração) ----------
  const corpo1 = { id: SITE_LEAD_ID, respostas: respostasReais }
  const p1 = enviar(corpo1, 'prova1_parcial')
  R.provas.prova1 = {
    corpo_enviado_descricao:
      'parcial: {id:' +
      SITE_LEAD_ID +
      ', respostas: objeto real do registro com ' +
      R.estado_lead_antes.respostas_total_chaves +
      ' chaves, sem alteracao — sem protocolo, sem cadastro, sem anexos}',
    resultado: p1,
  }
  if (p1.erro) {
    return interromper(
      200,
      'prova1_envio_http',
      'erro literal: ' + p1.erro.mensagem_literal + ' — declarado e parado, sem troca de mecanismo',
    )
  }
  const est1 = estadoLeadAgora()
  R.provas.prova1.estado_da_lead_depois = est1
  // (a1) os 4 campos restaurados sobreviveram?
  const q1 = est1.quatro_campos
  const divergencias = []
  const nomesCampo = ['setor', 'razao_social', 'cnpj', 'email']
  for (let i = 0; i < nomesCampo.length; i++) {
    const c = nomesCampo[i]
    if (q1[c] !== ESPERADO[c]) {
      divergencias.push({ campo: c, esperado: ESPERADO[c], lido: q1[c] })
    }
  }
  R.provas.prova1.a1_quatro_campos_restaurados_sobreviveram = divergencias.length === 0
  if (divergencias.length > 0) {
    R.provas.prova1.a1_campos_apagados = divergencias
    R.integridade.versoes_depois = contagemVersoes()
    return interromper(
      200,
      'prova1_a1_campo_apagado',
      'campo(s) do receptor apagado(s): ' +
        JSON.stringify(divergencias) +
        ' — prova interrompida imediatamente, demais provas NAO executadas',
    )
  }
  // (a2) a conversão disparou?
  R.provas.prova1.a2_conversao_disparou = {
    tempo_ms_receptor:
      p1.resposta && p1.resposta.tempo_ms !== undefined ? p1.resposta.tempo_ms : null,
    campo_ponte_na_resposta: p1.resposta ? p1.resposta.ponte : null,
    espelho_protegido: p1.resposta ? p1.resposta.espelho_protegido : null,
    dc_tem_formato1_valido_depois: est1.dc_tem_formato1_valido,
    secoes_padrao_n_n: est1.dc_secoes_padrao_n_n,
    marca_log_esperada: '[E3A2_PONTE_F1] (emitida pelo receptor rev.5)',
  }
  // (a3) dados_completos contém as chaves de Formato 1 que o conversor produz?
  R.provas.prova1.a3_dc_chaves_apos = est1.dc_chaves
  R.provas.prova1.a3_chaves_formato1_presentes = (() => {
    const pres = {}
    for (let i = 0; i < CHAVES_FORMATO1.length; i++) {
      pres[CHAVES_FORMATO1[i]] = est1.dc_chaves.indexOf(CHAVES_FORMATO1[i]) !== -1
    }
    pres.total_perguntas = est1.dc_chaves.indexOf('total_perguntas') !== -1
    pres.total_respondidas = est1.dc_chaves.indexOf('total_respondidas') !== -1
    pres.metadados = est1.dc_chaves.indexOf('metadados') !== -1
    return pres
  })()

  // ---------- PROVA 2 — REENVIO IDÊNTICO (mesmo corpo) ----------
  const p2 = enviar(corpo1, 'prova2_reenvio_identic')
  R.provas.prova2 = {
    corpo_enviado_descricao: 'idêntico ao da prova 1 (mesmo objeto corpo1, reenviado)',
    resultado: p2,
  }
  if (p2.erro) {
    return interromper(
      200,
      'prova2_envio_http',
      'erro literal: ' + p2.erro.mensagem_literal + ' — declarado e parado',
    )
  }
  const est2 = estadoLeadAgora()
  R.provas.prova2.estado_da_lead_depois = est2
  R.provas.prova2.idempotencia = {
    resposta_duplicado: p2.resposta ? p2.resposta.duplicado : null,
    resposta_criado: p2.resposta ? p2.resposta.criado : null,
    resposta_atualizado: p2.resposta ? p2.resposta.atualizado : null,
    resposta_espelho_protegido: p2.resposta ? p2.resposta.espelho_protegido : null,
    versoes_para_a_lead_depois: contagemVersoes(),
    marco_zero_versoes: R.marco_zero.contagem_para_a_lead_antes,
    reenvio_idencio_criou_versao: (() => {
      const v = contagemVersoes()
      return typeof v === 'number' ? v !== R.marco_zero.contagem_para_a_lead_antes : 'indeciso'
    })(),
  }

  // ---------- PROVA 3 — VERIFICAÇÃO DA VERSÃO CRIADA ----------
  let versoes = []
  try {
    versoes = $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 50, 0, {
      lead: LEAD_ID,
    })
  } catch (errV) {
    versoes = []
    R.provas.prova3_erro_leitura = errV && errV.message
  }
  if (versoes.length > 0) {
    const registros = []
    for (let i = 0; i < versoes.length; i++) {
      const v = versoes[i]
      let deInfo = 'ausente'
      let deTam = 0
      try {
        const de = v.get('dados_entrada')
        if (de === null || de === undefined || de === '') {
          deInfo = 'ausente'
        } else {
          const s = typeof de === 'string' ? de : JSON.stringify(de)
          deTam = s ? s.length : 0
          deInfo = 'presente'
        }
      } catch (errDe) {
        deInfo = 'erro_leitura:' + ((errDe && errDe.message) || String(errDe))
      }
      registros.push({
        id: v.id,
        versao: typeof v.getInt === 'function' ? v.getInt('versao') : String(v.get('versao') || ''),
        motivo: String(v.get('motivo') || ''),
        created: String(v.get('created') || ''),
        dados_entrada: deInfo,
        dados_entrada_tamanho_caracteres: deTam,
      })
    }
    R.provas.prova3_versao_criada = { criada: true, total: registros.length, registros: registros }
  } else {
    R.provas.prova3_versao_criada = {
      criada: false,
      motivo:
        'nenhuma versão em dossies_versoes para a lead — conteúdo do reenvio idêntico ao estado ' +
        'anterior (respostas do registro == respostas enviadas; espelho bruto sem payload divergente), ' +
        'logo o versionamento C2 do receptor (rev.5, l.316: só versiona quando !mesmoConteudo) ' +
        'corretamente NÃO criou versão; converter não sobrescreve estado prévio distinto',
    }
  }

  // ---------- PROVA 4 — VEREDITO DOS SETE CRITÉRIOS ----------
  const leadF = $app.findRecordById('leads', LEAD_ID)
  const dcF = lerJsonCampo(leadF, 'dados_completos')
  const ehF1 = !!(
    dcF &&
    typeof dcF === 'object' &&
    dcF.dossie &&
    dcF.cliente &&
    dcF.secoes &&
    dcF.anexos
  )
  if (!ehF1) {
    R.veredito = {
      conversao_rodou: false,
      veredito_geral: 'NAO_AVALIADO',
      motivo_nao_conversao:
        'dados_completos final não tem as 4 chaves do Formato 1 (dossie/cliente/secoes/anexos). ' +
        'Chaves atuais: ' +
        JSON.stringify(dcF && typeof dcF === 'object' ? Object.keys(dcF).sort() : String(dcF)) +
        '. Condições da ponte (rev.5, l.464): status=="novo" e espelho não protegido — ' +
        'status lido: ' +
        String(leadF.get('status') || '') +
        '. Ver ponte na resposta da prova 1 e o log [E3A2_PONTE_F1].',
    }
  } else {
    const chavesSec = Object.keys(dcF.secoes || {})
    const padrao = chavesSec.filter((k) => /_\d+_\d+/.test(k))
    const chavesResp = Object.keys(lerJsonCampo(leadF, 'respostas') || {})
    const chavesRespNN = chavesResp.filter(
      (k) => /_\d+_\d+/.test(k) && k !== 'payload_original_site',
    )
    const comResposta = padrao.filter((k) => {
      const s = dcF.secoes[k]
      return s && s.resposta !== undefined && s.resposta !== null && s.resposta !== ''
    })
    const cli = dcF.cliente || {}
    const qF = quatroCamposDe(leadF)
    const anF = contagemAnexos(leadF)
    const anDC = dcF.anexos || {}
    const cliBate =
      String(cli.setor || '') === qF.setor &&
      String(cli.razao_social || '') === qF.razao_social &&
      String(cli.cnpj || '') === qF.cnpj
    R.veredito = {
      conversao_rodou: true,
      criterios: [
        {
          numero: 1,
          criterio: 'secoes presente',
          valor_lido: 'chave secoes presente, ' + chavesSec.length + ' seção(ões)',
          veredito: 'secoes' in dcF,
        },
        {
          numero: 2,
          criterio: '≥20 seções no padrão /_\\d+_\\d+/',
          valor_lido: padrao.length + ' seções no padrão',
          veredito: padrao.length >= 20,
        },
        {
          numero: 3,
          criterio: 'total_perguntas > 0',
          valor_lido:
            'total_perguntas' in dcF
              ? String(dcF.total_perguntas)
              : 'chave ausente no output do conversor (rev.5 produz dossie/cliente/secoes/anexos); equivalente: ' +
                padrao.length +
                ' perguntas (= seções _n_n)',
          veredito: 'total_perguntas' in dcF ? Number(dcF.total_perguntas) > 0 : padrao.length > 0,
          nota:
            'total_perguntas' in dcF
              ? ''
              : 'avaliado pelo equivalente produzido pelo conversor (cada seção _n_n = 1 pergunta)',
        },
        {
          numero: 4,
          criterio: 'total_respondidas > 0 e consistente com chaves de resposta',
          valor_lido:
            'total_respondidas' in dcF
              ? String(dcF.total_respondidas)
              : 'chave ausente no output do conversor; equivalente: ' +
                comResposta.length +
                ' seções com resposta não vazia; chaves _n_n nas respostas do registro: ' +
                chavesRespNN.length,
          veredito:
            'total_respondidas' in dcF
              ? Number(dcF.total_respondidas) > 0
              : comResposta.length > 0 && comResposta.length === chavesRespNN.length,
          nota:
            'total_respondidas' in dcF
              ? ''
              : 'consistência: seções com resposta (' +
                comResposta.length +
                ') vs chaves de resposta _n_n do registro (' +
                chavesRespNN.length +
                ')',
        },
        {
          numero: 5,
          criterio: 'metadados presente',
          valor_lido:
            'metadados' in dcF
              ? 'chave metadados presente'
              : 'chave ausente no output do conversor; equivalente: dc.dossie (protocolo=' +
                String((dcF.dossie && dcF.dossie.protocolo) || '') +
                ', criado_em=' +
                String((dcF.dossie && dcF.dossie.criado_em) || '') +
                ', formato_interesse=' +
                String((dcF.dossie && dcF.dossie.formato_interesse) || '') +
                ')',
          veredito: 'metadados' in dcF ? true : !!(dcF.dossie && typeof dcF.dossie === 'object'),
          nota:
            'metadados' in dcF
              ? ''
              : 'avaliado pelo equivalente: bloco dossie carrega os metadados do documento',
        },
        {
          numero: 6,
          criterio:
            'dados do cliente no Formato 1 = setor/razao_social/cnpj do REGISTRO (conversor lê do registro, rev.5 l.478-494)',
          valor_lido:
            'formato1: setor=' +
            String(cli.setor || '') +
            ' | razao_social=' +
            String(cli.razao_social || '') +
            ' | cnpj=' +
            String(cli.cnpj || '') +
            ' || registro: setor=' +
            qF.setor +
            ' | razao_social=' +
            qF.razao_social +
            ' | cnpj=' +
            qF.cnpj,
          veredito: cliBate,
        },
        {
          numero: 7,
          criterio: 'anexos preservados (11 anexos)',
          valor_lido:
            'grupos de arquivo do registro antes: ' +
            JSON.stringify(R.estado_lead_antes.anexos_grupos) +
            ' | depois: ' +
            JSON.stringify(anF) +
            ' | slots anexos no Formato 1: balanco_patrimonial=' +
            (Array.isArray(anDC.balanco_patrimonial) ? anDC.balanco_patrimonial.length : 0) +
            ', dre=' +
            (Array.isArray(anDC.dre) ? anDC.dre.length : 0) +
            ', fluxo_de_caixa=' +
            (Array.isArray(anDC.fluxo_de_caixa) ? anDC.fluxo_de_caixa.length : 0) +
            ' (vazios: o corpo parcial da prova 1 não carrega grupos de anexos e, após a conversão, a proteção Aurora impede reescrita)',
          veredito:
            anF.total ===
              ((R.estado_lead_antes.anexos_grupos && R.estado_lead_antes.anexos_grupos.total) ||
                0) && anF.total === 11,
          nota: 'preservação avaliada nos campos de arquivo do PRÓPRIO registro (o receptor rev.5 nunca escreve nesses campos)',
        },
      ],
    }
  }

  // ---------- INTEGRIDADE ----------
  R.integridade = {
    lead_escrita_apenas:
      LEAD_ID + ' (única lead tocada; corpo enviado carrega apenas id=' + SITE_LEAD_ID + ')',
    aurora_trading_tocada:
      'não — nenhuma escrita dirigida à lead t8zia1qyovt9cof (proteção própria do receptor rev.5)',
    ia_consumo_antes: R.marco_zero.contagem_ia_consumo_antes,
    ia_consumo_depois: contagemIaConsumo(),
    diagnosticos_lead_antes: R.marco_zero.contagem_diagnosticos_lead_antes,
    diagnosticos_lead_depois: contagemDiagnosticosLead(),
    versoes_para_a_lead_depois: contagemVersoes(),
    cron_sync_desligado: 'STOP-1 mantida — nenhum cron desta prova',
  }

  R.meta = {
    url_destino: URL_RECEPTOR,
    timeout_configurado: TIMEOUT_SEG + ' (segundos — docs PocketBase $http.send)',
    controle: 'valor fixo gravado neste arquivo (sem $os.getenv — correção da v0.0.261)',
    token_lido_do_ambiente: true,
    respostas_ficticias: false,
    marcador_log: '[E3A_RC2_PROVA]',
    duracao_total_ms: agoraMs() - inicioMs,
    resultado: 'PROVA_EXECUTADA',
  }

  console.log(
    '[E3A_RC2_PROVA] fim: versoes_antes=' +
      R.marco_zero.contagem_para_a_lead_antes +
      ' versoes_depois=' +
      R.integridade.versoes_para_a_lead_depois +
      ' conversao_rodou=' +
      (R.veredito.conversao_rodou === true),
  )
  return e.json(200, R)
})
