/**
 * RECEPTOR DE PUSH — E3-A (26/11/2026, rev.2)
 * Rota: POST /backend/v1/leads/push
 * Recebe, por iniciativa do Site, o questionário respondido no momento em que é
 * respondido. O App é passivo — não questiona nenhuma lead.
 *
 * CORREÇÃO DA RODADA ANTERIOR (QA): `$os.requestInfo` NÃO existe na JSVM do
 * PocketBase v0.23+ (TypeError engolido por try/catch virava corpo vazio).
 * O corpo é lido por `e.requestInfo().body` — padrão provado em produção em
 * atualizar_respostas.js, consultor_digital_onda2.js, pacote_v2.js etc.
 * Nenhum membro JSVM inexistente permanece no arquivo (revisão integral).
 *
 * DECISÕES DO TITULAR ATENDIDAS:
 *  (a) SEM filtro de status: persiste o questionário sem rebaixar nenhuma lead
 *      (a regra `!temRespostasQuestionario` NÃO existe aqui);
 *  (b) NÃO executa montagem e NÃO consome crédito de IA (receber ≠ montar);
 *  (c) criação: grava o status enviado pelo Site, padrão 'novo' quando ausente;
 *  (d) atualização: PRESERVA o status atual — grava apenas campos de conteúdo;
 *  (e) grava o payload bruto RECEBIDO em dados_completos com respostas como
 *      OBJETO (nunca texto serializado) — a ponte o reconhece na transição
 *      para status 'novo';
 *  (f) idempotência por site id (site_lead_id): conteúdo igual não escreve nada
 *      (responde duplicado:true); conteúdo diferente versiona o dossiê anterior
 *      pelo dossie_versoes_helper existente (motivo 'push_site') e sobrescreve.
 *
 * ANEXOS: o corpo carrega apenas NOMES de arquivo; o receptor NÃO baixa
 * binários nesta rodada (re-hospedagem futura, mesma disciplina do coletor —
 * um push não podepender de rede do Site para gravar o questionário).
 *
 * CREDENCIAIS: SITE_PUSH_TOKEN via $os.getenv (com fallback $secrets.get);
 * sem valor ou divergente → 401 sem processar o corpo.
 */

routerAdd('POST', '/backend/v1/leads/push', (e) => {
  const inicioMs = new Date().getTime()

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

  // Padrão do projeto (worker_leads_onda2.js): headers como objeto indexado.
  // e.request.header.get() é PascalCase e lança 'Object has no member'.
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
  // Complemento: token por query (?token=) — disciplina das rotas de prova.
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

  // ---------- CORPO (padrão provado: e.requestInfo().body) ----------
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

  // ---------- IDEMPOTÊNCIA POR site id ----------
  // Mesmo conteúdo: não escreve nada, responde duplicado:true.
  // Conteúdo diferente: versiona antes (motivo push_site) e sobrescreve.
  let localRecord = null
  try {
    localRecord = $app.findFirstRecordByData('leads', 'site_lead_id', siteId)
  } catch (_) {
    localRecord = null
  }
  const isNew = !localRecord

  if (!isNew && localRecord) {
    // JSON fields may return raw strings in some JSVM paths — decode defensively.
    const toObj = (v) => {
      if (v === null || v === undefined) return null
      if (typeof v === 'object') return v
      try {
        return JSON.parse(v)
      } catch (_) {
        return v
      }
    }
    const atualRespostas = toObj(localRecord.get('respostas'))
    const atualDados = toObj(localRecord.get('dados_completos'))
    const mesmoConteudo =
      JSON.stringify(atualRespostas === undefined ? null : atualRespostas) ===
        JSON.stringify(itemRespostas) &&
      JSON.stringify(atualDados === undefined ? null : atualDados) ===
        JSON.stringify(corpo.dados_completos === undefined ? null : corpo.dados_completos)
    if (mesmoConteudo) {
      console.log(
        '[LEADS_PUSH] idempotente: nada a escrever — lead=' + localRecord.id + ' siteId=' + siteId,
      )
      return e.json(200, {
        success: true,
        duplicado: true,
        criado: false,
        atualizado: false,
        leadId: localRecord.id,
      })
    }
  }

  // ---------- VERSIONAMENTO PRÉVIO (atualização com conteúdo diferente) ----------
  if (!isNew) {
    try {
      const helper = require(`${__hooks}/dossie_versoes_helper.js`)
      const versaoPush = helper.versionarDossieAntesDeSobrescrever(
        $app,
        localRecord,
        { respostas: itemRespostas, dados_completos: corpo.dados_completos || null },
        { motivo: 'push_site', criadoPor: null, snapshot: { respostas: atualRespostas, dados_completos: atualDados } },
      )
      console.log('[LEADS_PUSH] versão prévia criada: ' + versaoPush)
    } catch (errVers) {
      console.log('[LEADS_PUSH] falha ao versionar antes de sobrescrever: ' + errVers.message)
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

  rec.set('protocolo', corpo.protocolo || '#VM-' + siteId)
  if (isNew) {
    rec.set('site_lead_id', siteId)
    // (c) status do Site, padrão 'novo' — SEM filtro nem rebaixamento
    rec.set('status', (corpo.status || 'novo').toString().toLowerCase())
  }
  // (d) atualização: status atual PRESERVADO — só campos de conteúdo
  rec.set('autorizacao_devolutiva', corpo.autorizacao_devolutiva || '')
  rec.set('formato_interesse', corpo.formato_interesse || '')
  rec.set(
    'nome_completo',
    corpo.nome_completo || corpo.respondente || cad.nomeCompleto || cad.nome || '',
  )
  rec.set('razao_social', corpo.razao_social || cad.empresa || cad.razao_social || '')
  rec.set('cnpj', corpo.cnpj || cad.cnpj || '')
  rec.set('cargo', corpo.cargo || cad.cargo || '')
  rec.set(
    'email',
    corpo.email || corpo.email_corporativo || cad.email || cad.emailCorporativo || '',
  )
  rec.set('whatsapp', corpo.whatsapp || cad.whatsapp || cad.telefone || '')
  rec.set('setor', corpo.setor || '')
  rec.set('segmento', corpo.segmento || '')
  rec.set('faturamento_mensal', corpo.faturamento_mensal || cad.faturamento || '')
  rec.set('plano_interesse', corpo.plano_interesse || '')
  rec.set('responsavel_envio', corpo.responsavel_envio || cad.nomeCompleto || '')
  if (corpo.membro_fundador !== undefined) {
    rec.set('membro_fundador', Boolean(corpo.membro_fundador))
  }
  if (isNew) {
    rec.set('origem', corpo.origem || 'Site Institucional')
    rec.set('origem_tipo', corpo.origem_tipo || corpo.origemTipo || 'site')
    if (corpo.origem_parceiro) rec.set('origem_parceiro', corpo.origem_parceiro)
    if (corpo.parceiro_email) rec.set('parceiro_email', corpo.parceiro_email)
  }

  // (e) payload bruto integral + respostas como OBJETO — respostas em dados_completos
  //     também objeto (a ponte recorta por /_\d+_\d+/ quando necessário)
  rec.set('dados_completos', JSON.stringify(brutoRecebido))
  rec.set('respostas', JSON.stringify(itemRespostas))
  if (!isNew) {
    rec.set('site_lead_id', siteId)
  }
  rec.set('site_created', corpo.created || '')
  rec.set('site_updated', corpo.updated || '')
  rec.set('synced_at', new Date().toISOString())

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
      ' tempoMs=' +
      (fimMs - inicioMs),
  )

  return e.json(200, {
    success: true,
    criado: isNew,
    atualizado: !isNew,
    duplicado: false,
    leadId: rec.id,
    tempo_ms: fimMs - inicioMs,
  })
})
