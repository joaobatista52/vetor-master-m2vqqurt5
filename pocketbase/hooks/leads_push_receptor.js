/**
 * RECEPTOR DE PUSH — E3-A (27/11/2026, rev.4)
 * Rota: POST /backend/v1/leads/push
 * Recebe, por iniciativa do Site, o questionário respondido. O App é passivo.
 *
 * CORREÇÕES rev.5 (27/11/2026):
 *   C1b — 'protocolo' entra na regra C1 (gravarSePresente): ausente no corpo não
 *        sobrescreve o protocolo existente na lead (antes: set incondicional l.527).
 *   C4 — rota temporária de prova e3a_prova_r257_temp REMOVIDA do projeto (resquício
 *        único declarado na ETAPA 1d; nenhum routerAdd de prova resta).
 *   C1 — gravação condicional COMPLETA: campo ausente no corpo não altera o valor
 *        existente (gravarSePresente aplicado também a faturamento_mensal,
 *        plano_interesse, responsavel_envio, site_created, site_updated).
 *   C2 — versionamento INLINE em dossies_versoes (sem require entre hooks). Falha
 *        de versionamento ABORTA a gravação (falha fechada: nada se sobrescreve sem
 *        cópia da versão anterior).
 *   C3 — PONTE INLINE: após montar o estado do push, quando status == 'novo' e a
 *        lead NÃO tem Formato 1 válido, a conversão site→Formato 1 roda no próprio
 *        receptor e é gravada no MESMO save do espelho (um único $app.save, sem save
 *        extra e sem chamada a qualquer montagem). Falha da ponte: espelho bruto é
 *        gravado mesmo assim, com código de erro na resposta (nunca reverte o espelho).
 *        Lead com Formato 1 válido (≥20 seções _n_n) = espelho PROTEGIDO: dados_completos
 *        e respostas NÃO são reescritos e a ponte NÃO é chamada (proteção da Aurora).
 *   Callbacks de rota rodam em VM re-vinculada: require e globalThis não são herdados,
 *   por isso a conversão é réplica inline (a lógica da ponte da migration 0123 /
 *   leads_ponte_formato1_e3a2.js NÃO foi alterada).
 *
 * PROTEÇÃO DA AURORA TRADING (t8zia1qyovt9cof) — INVIOLÁVEL: Formato 1 válido
 *   (4 chaves + ≥20 seções _n_n) → espelho protegido (ver acima).
 *
 * CREDENCIAIS: SITE_PUSH_TOKEN via $os.getenv (fallback $secrets.get); sem valor ou
 * divergente → 401 antes de ler o corpo (falha fechada).
 */

function executarReceptorPush(e) {
  const inicioMs = new Date().getTime()
  const PADRAO_PERGUNTA = /_\d+_\d+/
  const MIN_PERGUNTAS_FORMATO1_VALIDO = 20
  const CHAVES_FORMATO1 = ['dossie', 'cliente', 'secoes', 'anexos']
  const GRUPOS_ANEXOS = [
    'certificacoes',
    'contrato_social',
    'documentacao_adicional',
    'demonstrativos',
    'relatorios',
    'complementares',
  ]

  // ---------- AUTENTICAÇÃO (401 antes de ler o corpo) ----------
  let tokenEsperado = $os.getenv('SITE_PUSH_TOKEN') || ''
  if (!tokenEsperado) {
    try {
      tokenEsperado = $secrets.get('SITE_PUSH_TOKEN') || ''
    } catch (_) {}
  }
  if (!tokenEsperado) {
    $app.logger().error('[LEADS_PUSH] SITE_PUSH_TOKEN ausente — endpoint indisponível')
    return e.json(401, { success: false, message: 'credencial_ausente' })
  }

  let authHeader = ''
  try {
    const hs = e.request.headers
    if (hs) {
      authHeader =
        '' +
        (hs['Authorization'] || hs['authorization'] || '') +
        ' ' +
        (hs['X-Site-Token'] || hs['x-site-token'] || '')
    }
  } catch (_) {}
  try {
    const info = e.requestInfo()
    if (info && info.query) {
      authHeader += ' ' + (info.query['token'] || '')
    }
  } catch (_) {}

  const limpo = (s) => (s || '').toString().trim()
  let tokenRecebido = ''
  const mBearer = authHeader.match(/(?:Bearer|Token|Key)\s+([^\s"']+)/i)
  if (mBearer && mBearer[1]) {
    tokenRecebido = mBearer[1]
  } else {
    const mRaw = authHeader.trim().match(/^([^\s]+)\s*$/)
    if (mRaw && mRaw[1]) tokenRecebido = mRaw[1]
  }
  if (!limpo(tokenRecebido) || limpo(tokenRecebido) !== limpo(tokenEsperado)) {
    $app.logger().warn('[LEADS_PUSH] token ausente ou inválido')
    return e.json(401, { success: false, message: 'credencial_invalida' })
  }

  // ---------- CORPO ----------
  let corpo = null
  try {
    const info = e.requestInfo()
    corpo = info && info.body ? info.body : null
  } catch (_) {}
  if (!corpo || typeof corpo !== 'object') {
    try {
      corpo = JSON.parse((e.request.body || '').toString())
    } catch (_) {}
  }
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
    return e.json(400, { success: false, message: 'corpo_invalido' })
  }

  // ---------- VALIDAÇÕES OBRIGATÓRIAS ----------
  const siteId = (corpo.id || corpo.site_lead_id || '').toString().trim()
  if (!siteId) {
    return e.json(400, { success: false, message: 'id_obrigatorio' })
  }

  const itemRespostas = corpo.respostas
  if (!itemRespostas || typeof itemRespostas !== 'object' || Array.isArray(itemRespostas)) {
    return e.json(400, {
      success: false,
      message: 'respostas_invalidas',
      detalhe: 'respostas deve chegar como objeto JSON já decodificado (nunca texto)',
    })
  }

  // ---------- LEITURA DE CAMPO JSON (string, bytes ou objeto) ----------
  // Falha lança exceção; o chamador decide (falha fechada).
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

  // Aurora: Formato 1 válido = 4 chaves + ≥20 seções no padrão _n_n.
  const secoesFormato1Validas = (fc) => {
    if (!fc || typeof fc !== 'object' || Array.isArray(fc)) return false
    for (let i = 0; i < CHAVES_FORMATO1.length; i++) {
      if (!(CHAVES_FORMATO1[i] in fc)) return false
    }
    if (!fc.secoes || typeof fc.secoes !== 'object' || Array.isArray(fc.secoes)) return false
    const chavesSecoes = Object.keys(fc.secoes)
    let perguntas = 0
    for (let j = 0; j < chavesSecoes.length; j++) {
      if (PADRAO_PERGUNTA.test(chavesSecoes[j])) perguntas++
    }
    return perguntas >= MIN_PERGUNTAS_FORMATO1_VALIDO
  }

  // ---------- CONVERSÃO site → Formato 1 (réplica inline da ponte; sem gravação) ----------
  const converterPushParaFormato1 = (p, ctx) => {
    const str = (v) => (v === undefined || v === null || typeof v === 'object' ? '' : String(v))
    const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
    const meta = obj(p.metadados || p.meta)
    const dossieId = str(p.id_dossie || meta.dossie_id || ctx.site_lead_id || ctx.lead_id)
    if (!dossieId) {
      return { ok: false, codigo_erro: 'DOSSIE_ID_AUSENTE', motivo: 'nenhuma fonte para dossie.id' }
    }
    // Seções = chaves de pergunta _n_n do questionário (respostas). Chaves de controle e
    // cadastro NÃO viram seção (lista de exclusão cumprida por construção).
    const secoes = {}
    const resp = obj(p.respostas)
    const chavesResp = Object.keys(resp)
    for (let r = 0; r < chavesResp.length; r++) {
      const k = chavesResp[r]
      if (!PADRAO_PERGUNTA.test(k)) continue
      if (resp[k] === undefined || resp[k] === null) continue
      secoes[k] = { resposta: resp[k] }
    }
    if (Object.keys(secoes).length === 0) {
      return {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_VAZIAS',
        motivo: 'Payload sem nenhuma seção de pergunta no padrão _n_n.',
      }
    }
    const anexos = { balanco_patrimonial: null, dre: null, fluxo_de_caixa: null }
    const fora = []
    for (let g = 0; g < GRUPOS_ANEXOS.length; g++) {
      const arr = Array.isArray(p[GRUPOS_ANEXOS[g]]) ? p[GRUPOS_ANEXOS[g]] : []
      for (let k = 0; k < arr.length; k++) {
        const nome = arr[k]
        if (typeof nome !== 'string' || !nome) continue
        if (/balanco|balancete|balan_o/i.test(nome)) {
          if (!anexos.balanco_patrimonial) anexos.balanco_patrimonial = []
          anexos.balanco_patrimonial.push(nome)
        } else if (/dre/i.test(nome)) {
          if (!anexos.dre) anexos.dre = []
          anexos.dre.push(nome)
        } else if (/fluxo/i.test(nome)) {
          if (!anexos.fluxo_de_caixa) anexos.fluxo_de_caixa = []
          anexos.fluxo_de_caixa.push(nome)
        } else {
          fora.push(nome)
        }
      }
    }
    return {
      ok: true,
      formato1: {
        dossie: {
          id: dossieId,
          protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
          criado_em:
            str(
              p.site_created ||
                p.criado_em ||
                p.created ||
                ctx.site_created ||
                ctx.created_registro,
            ) || null,
          formato_interesse: str(ctx.formato_interesse),
        },
        cliente: {
          razao_social: str(ctx.razao_social),
          cnpj: str(ctx.cnpj),
          respondente: str(ctx.nome_completo),
          cargo: str(ctx.cargo),
          email: str(ctx.email),
          whatsapp: str(ctx.whatsapp),
          setor: str(ctx.setor),
          segmento: str(ctx.segmento),
          autorizacao_devolutiva: str(ctx.autorizacao_devolutiva),
          formato_interesse: str(ctx.formato_interesse),
          versao_questionario: str(meta.versao_questionario || 'V7.2'),
        },
        secoes: secoes,
        anexos: anexos,
      },
      anexos_fora: fora,
    }
  }

  // ---------- IDEMPOTÊNCIA POR site id ----------
  let localRecord = null
  try {
    localRecord = $app.findFirstRecordByData('leads', 'site_lead_id', siteId)
  } catch (_) {
    localRecord = null
  }
  const isNew = !localRecord

  let atualRespostas = null
  let atualDados = null
  let protegido = false
  if (!isNew) {
    try {
      atualRespostas = lerJsonCampo(localRecord, 'respostas')
      atualDados = lerJsonCampo(localRecord, 'dados_completos')
      protegido = secoesFormato1Validas(atualDados)
    } catch (errLeitura) {
      // Falha fechada: se o estado atual não pode ser lido, o espelho NÃO é tocado.
      protegido = true
      console.log(
        '[LEADS_PUSH] leitura do estado atual falhou — espelho protegido (falha fechada): lead=' +
          localRecord.id +
          ' — ' +
          ((errLeitura && errLeitura.message) || String(errLeitura)),
      )
    }
  }
  // Comparável com o que o receptor grava: payload dentro do espelho e respostas.
  const dadosComparaveis =
    atualDados && typeof atualDados === 'object' && atualDados.payload !== undefined
      ? atualDados.payload
      : null
  const mesmoConteudo =
    !isNew &&
    JSON.stringify(atualRespostas === undefined ? null : atualRespostas) ===
      JSON.stringify(itemRespostas) &&
    JSON.stringify(dadosComparaveis) ===
      JSON.stringify(corpo.dados_completos === undefined ? null : corpo.dados_completos)

  // PROTEÇÃO DA AURORA (rev.4): lead com Formato 1 válido NÃO recebe nenhuma escrita
  // (nem espelho, nem campos de cadastro, nem versão, nem ponte).
  if (!isNew && protegido) {
    console.log(
      '[LEADS_PUSH] Formato 1 válido (proteção Aurora): nada escrito — lead=' + localRecord.id,
    )
    return e.json(200, {
      success: true,
      duplicado: mesmoConteudo,
      criado: false,
      atualizado: false,
      espelho_protegido: true,
      gravado: false,
      leadId: localRecord.id,
    })
  }

  // ---------- C2 — VERSIONAMENTO INLINE (conteúdo muda, espelho não protegido) ----------
  if (!isNew && !protegido && !mesmoConteudo) {
    const snapshotPush = {}
    if (atualRespostas !== null && atualRespostas !== undefined) {
      snapshotPush.respostas = atualRespostas
    }
    if (atualDados !== null && atualDados !== undefined) {
      snapshotPush.dados_completos = atualDados
    }
    try {
      // findFirstRecordByFilter NÃO aceita sort na JSVM — findRecordsByFilter
      // com '-versao', limit 1 (a chamada anterior podia quebrar o versionamento).
      let ultimaVersaoPush = null
      try {
        const versoesAnteriores = $app.findRecordsByFilter(
          'dossies_versoes',
          'lead = {:lead}',
          '-versao',
          1,
          0,
          { lead: localRecord.id },
        )
        ultimaVersaoPush =
          versoesAnteriores && versoesAnteriores.length > 0 ? versoesAnteriores[0] : null
      } catch (_) {}
      const proximaVersaoPush = ultimaVersaoPush
        ? Number(ultimaVersaoPush.getInt('versao') || 0) + 1
        : 1
      const colVersPush = $app.findCollectionByNameOrId('dossies_versoes')
      const regVersPush = new Record(colVersPush)
      regVersPush.set('lead', localRecord.id)
      regVersPush.set('versao', proximaVersaoPush)
      regVersPush.set('dados_entrada', snapshotPush)
      regVersPush.set('motivo', 'push_site')
      $app.save(regVersPush)
      console.log('[LEADS_PUSH] versão prévia criada: ' + proximaVersaoPush)
    } catch (errVers) {
      // C2 falha fechada: sem cópia da versão anterior, NÃO sobrescreve.
      console.log(
        '[LEADS_PUSH] falha ao versionar antes de sobrescrever (gravação abortada): ' +
          ((errVers && errVers.message) || String(errVers)),
      )
      return e.json(500, {
        success: false,
        message: 'falha_ao_versionar',
        detalhe: (errVers && errVers.message) || String(errVers),
      })
    }
  }

  // ---------- GRAVAÇÃO ----------
  const leadsCol = $app.findCollectionByNameOrId('leads')
  const rec = isNew ? new Record(leadsCol) : localRecord
  const cad = corpo.cadastro || {}
  const brutoRecebido = corpo.dados_completos
    ? {
        protocolo: corpo.protocolo || '#VM-' + siteId,
        recebido_em: new Date().toISOString(),
        via: 'push_site',
        payload: corpo.dados_completos,
        respostas: itemRespostas,
      }
    : { protocolo: corpo.protocolo || '#VM-' + siteId, respostas: itemRespostas, via: 'push_site' }

  rec.set('site_lead_id', siteId)
  if (isNew) {
    rec.set('status', (corpo.status || 'novo').toString().toLowerCase())
  }
  // C1 — campo AUSENTE no corpo não altera o valor existente (na criação grava o que veio).
  const gravarSePresente = (campo, valor, presenteNoCorpo) => {
    if (isNew || presenteNoCorpo) rec.set(campo, valor)
  }
  gravarSePresente(
    'autorizacao_devolutiva',
    corpo.autorizacao_devolutiva || '',
    corpo.autorizacao_devolutiva !== undefined,
  )
  gravarSePresente(
    'formato_interesse',
    corpo.formato_interesse || '',
    corpo.formato_interesse !== undefined,
  )
  gravarSePresente(
    'nome_completo',
    corpo.nome_completo || corpo.respondente || cad.nomeCompleto || cad.nome || '',
    corpo.nome_completo !== undefined ||
      corpo.respondente !== undefined ||
      cad.nomeCompleto !== undefined ||
      cad.nome !== undefined,
  )
  gravarSePresente(
    'razao_social',
    corpo.razao_social || cad.empresa || cad.razao_social || '',
    corpo.razao_social !== undefined || cad.empresa !== undefined || cad.razao_social !== undefined,
  )
  gravarSePresente(
    'cnpj',
    corpo.cnpj || cad.cnpj || '',
    corpo.cnpj !== undefined || cad.cnpj !== undefined,
  )
  gravarSePresente(
    'cargo',
    corpo.cargo || cad.cargo || '',
    corpo.cargo !== undefined || cad.cargo !== undefined,
  )
  gravarSePresente(
    'email',
    corpo.email || corpo.email_corporativo || cad.email || cad.emailCorporativo || '',
    corpo.email !== undefined ||
      corpo.email_corporativo !== undefined ||
      cad.email !== undefined ||
      cad.emailCorporativo !== undefined,
  )
  gravarSePresente(
    'whatsapp',
    corpo.whatsapp || cad.whatsapp || cad.telefone || '',
    corpo.whatsapp !== undefined || cad.whatsapp !== undefined || cad.telefone !== undefined,
  )
  gravarSePresente('setor', corpo.setor || '', corpo.setor !== undefined)
  gravarSePresente('segmento', corpo.segmento || '', corpo.segmento !== undefined)
  gravarSePresente(
    'faturamento_mensal',
    corpo.faturamento_mensal || cad.faturamento || '',
    corpo.faturamento_mensal !== undefined || cad.faturamento !== undefined,
  )
  gravarSePresente(
    'plano_interesse',
    corpo.plano_interesse || '',
    corpo.plano_interesse !== undefined,
  )
  gravarSePresente(
    'responsavel_envio',
    corpo.responsavel_envio || cad.nomeCompleto || '',
    corpo.responsavel_envio !== undefined || cad.nomeCompleto !== undefined,
  )
  if (corpo.membro_fundador !== undefined) {
    rec.set('membro_fundador', Boolean(corpo.membro_fundador))
  }
  if (isNew) {
    rec.set('origem', corpo.origem || 'Site Institucional')
    rec.set('origem_tipo', corpo.origem_tipo || corpo.origemTipo || 'site')
    if (corpo.origem_parceiro) rec.set('origem_parceiro', corpo.origem_parceiro)
    if (corpo.parceiro_email) rec.set('parceiro_email', corpo.parceiro_email)
  }

  // ---------- C3 — PONTE INLINE (status 'novo' + sem Formato 1 válido + espelho não protegido) ----------
  let dadosFinal = JSON.stringify(brutoRecebido)
  let respostasFinal = JSON.stringify(itemRespostas)
  let ponte = { executada: false }
  if (!protegido && String(rec.get('status') || '') === 'novo') {
    const tPonte = new Date().getTime()
    ponte = { executada: true, ok: false }
    try {
      const dcCorpo =
        corpo.dados_completos &&
        typeof corpo.dados_completos === 'object' &&
        !Array.isArray(corpo.dados_completos)
          ? corpo.dados_completos
          : {}
      const pBody = Object.assign({}, dcCorpo, {
        respostas: itemRespostas,
        protocolo: corpo.protocolo || '#VM-' + siteId,
      })
      const ctxP = {
        lead_id: rec.id,
        site_lead_id: siteId,
        protocolo: String(rec.get('protocolo') || ''),
        site_created: String(rec.get('site_created') || corpo.created || ''),
        created_registro: String(rec.get('created') || ''),
        formato_interesse: String(rec.get('formato_interesse') || ''),
        razao_social: String(rec.get('razao_social') || ''),
        cnpj: String(rec.get('cnpj') || ''),
        nome_completo: String(rec.get('nome_completo') || ''),
        cargo: String(rec.get('cargo') || ''),
        email: String(rec.get('email') || ''),
        whatsapp: String(rec.get('whatsapp') || ''),
        setor: String(rec.get('setor') || ''),
        segmento: String(rec.get('segmento') || ''),
        autorizacao_devolutiva: String(rec.get('autorizacao_devolutiva') || ''),
      }
      const conv = converterPushParaFormato1(pBody, ctxP)
      if (conv.ok && secoesFormato1Validas(conv.formato1)) {
        dadosFinal = JSON.stringify(conv.formato1)
        // Bruto preservado em respostas.payload_original_site (mesma regra da ponte).
        respostasFinal = JSON.stringify(
          Object.assign({}, itemRespostas, { payload_original_site: brutoRecebido }),
        )
        rec.set('origem', 'convertido')
        ponte.ok = true
        ponte.secoes = Object.keys(conv.formato1.secoes).length
        ponte.anexos_fora = conv.anexos_fora.length
      } else {
        ponte.codigo_erro = conv.codigo_erro || 'FORMATO1_INCOMPLETO'
        ponte.motivo =
          conv.motivo || 'Formato 1 não atingiu o critério de 4 chaves + ≥20 seções _n_n'
      }
    } catch (errPonte) {
      // Falha da ponte NÃO reverte o espelho: grava-se o bruto e o erro vai na resposta.
      ponte.codigo_erro = 'EXCECAO_PONTE'
      ponte.motivo = (errPonte && errPonte.message) || String(errPonte)
    }
    ponte.duracao_ms = new Date().getTime() - tPonte
    console.log(
      '[E3A2_PONTE_F1] ponte inline no receptor: lead=' +
        rec.id +
        ' ok=' +
        ponte.ok +
        ' codigo=' +
        (ponte.codigo_erro || '-') +
        ' duracao_ms=' +
        ponte.duracao_ms,
    )
  }

  // ---------- ESPELHO (não protegido) ----------
  if (!protegido) {
    // C1b — protocolo ausente no corpo NÃO sobrescreve o protocolo existente.
    gravarSePresente('protocolo', corpo.protocolo || '#VM-' + siteId, corpo.protocolo !== undefined)
    rec.set('dados_completos', dadosFinal)
    rec.set('respostas', respostasFinal)
    gravarSePresente('site_created', corpo.created || '', corpo.created !== undefined)
    gravarSePresente('site_updated', corpo.updated || '', corpo.updated !== undefined)
    rec.set('synced_at', new Date().toISOString())
  }

  try {
    $app.save(rec)
  } catch (errSave) {
    console.log('[LEADS_PUSH] falha ao gravar lead: ' + errSave.message)
    return e.json(500, { success: false, message: 'falha_ao_gravar', detalhe: errSave.message })
  }

  const fimMs = new Date().getTime()
  console.log(
    '[LEADS_PUSH] ' +
      (isNew ? 'criada' : 'atualizada') +
      ' lead=' +
      rec.id +
      ' siteId=' +
      siteId +
      ' protegido=' +
      protegido +
      ' tempoMs=' +
      (fimMs - inicioMs),
  )

  return e.json(200, {
    success: true,
    criado: isNew,
    atualizado: !isNew,
    duplicado: false,
    espelho_protegido: protegido,
    leadId: rec.id,
    tempo_ms: fimMs - inicioMs,
    ponte: ponte,
  })
}

// Registro em globalThis (padrão GUARD-1b): callbacks de rota rodam em VM
// re-vinculada — a rota oficial e a rota temporária de prova leem o canal.
;(function () {
  const host = typeof globalThis !== 'undefined' ? globalThis : this
  host.$leadsPushReceptorE3A = { executar: executarReceptorPush }
  console.log('[LEADS_PUSH] receptor registrado em globalThis.$leadsPushReceptorE3A')
})()

routerAdd('POST', '/backend/v1/leads/push', (e) => {
  const host = typeof globalThis !== 'undefined' ? globalThis : this
  if (host && host.$leadsPushReceptorE3A && host.$leadsPushReceptorE3A.executar) {
    return host.$leadsPushReceptorE3A.executar(e)
  }
  return e.json(500, { success: false, message: 'receptor_indisponivel' })
})
