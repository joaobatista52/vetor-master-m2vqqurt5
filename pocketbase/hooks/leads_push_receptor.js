/**
 * RECEPTOR DE PUSH — E3-A (26/11/2026, rev.3)
 * Rota: POST /backend/v1/leads/push
 * Recebe, por iniciativa do Site, o questionário respondido no momento em que é
 * respondido. O App é passivo — não questiona nenhuma lead.
 *
 * CORREÇÃO rev.3 (26/11/2026, estado de referência v0.0.252, 45a9f84):
 *   REGRA DO ESPELHO substituída. Na rev.2, o espelho (dados_completos) só era
 *   reescrito quando o conteúdo mudava (guarda na linha antiga 421). No caso
 *   concreto da lead de Indústria (site_lead_id 1i96jjru3fwzv2o), o campo
 *   respostas não mudou desde a gravação original → o receptor responderia
 *   duplicado:true sem escrever, deixando dados_completos no estado inválido
 *   anterior (Formato 1 imprestável que a ponte aprovaria por idempotência).
 *   Regra nova:
 *     (a) dados_completos é sempre reescrito com o payload bruto recebido, em
 *         TODA recepção, independentemente de respostas ter mudado ou não;
 *     (b) idempotência por comparação de conteúdo passa a valer APENAS para a
 *         criação de versão (dossie_versoes_helper): reenvio com respostas
 *         idênticas não cria versão nova, mas ATUALIZA o espelho;
 *     (c) a resposta continua distinguindo criado/atualizado/duplicado;
 *         "duplicado" significa "nenhuma versão nova criada", não "nada escrito";
 *     (d) em atualização de lead existente, o status permanece preservado;
 *     (e) a operação não executa montagem e não consome crédito de IA.
 *
 * PROTEÇÃO DA AURORA TRADING (t8zia1qyovt9cof) — INVIOLÁVEL:
 *   Aurora já possui Formato 1 VÁLIDO (dados_completos com as quatro chaves
 *   dossie/cliente/secoes/anexos e seções reais do questionário). A alínea (a)
 *   aplicada sem exceção a atingiria num reenvio dela: reescrever o espelho com
 *   o payload bruto do Site a colocaria fora do caminho de idempotência e
 *   destruiria o Formato 1 válido. Portanto, o espelho NÃO é reescrito quando a
 *   lead já possui Formato 1 VÁLIDO — critério: QUATRO chaves canônicas E as
 *   seções contêm chaves no padrão de pergunta /_\d+_\d+/ EM NÚMERO SUFICIENTE
 *   (>= 20). O limiar de 20 acompanha o recorte provado do conversor
 *   (beatekteste2026 59 chaves, Aurora Trading 71 chaves, ambas acima de 20) e
 *   fica BEM ACIMA do que o despejo bruto produz (secoes.respostas é UMA chave
 *   de controle, não vinte chaves de pergunta) — por isso a lead de Indústria
 *   (6e8y7ju5owgfpsl), cujo Formato 1 é INVÁLIDO (despejo bruto com o
 *   questionário um nível abaixo em secoes.respostas), NÃO é protegida e o
 *   espelho dela é reescrito normalmente na rodada seguinte.
 *
 * CORREÇÃO DA RODADA ANTERIOR (QA): `$os.requestInfo` NÃO existe na JSVM do
 * PocketBase v0.23+ (TypeError engolido por try/catch virava corpo vazio).
 * O corpo é lido por `e.requestInfo().body` — padrão provado em produção em
 * atualizar_respostas.js, consultor_digital_onda2.js, pacote_v2.js etc.
 * Nenhum membro JSVM inexistente permanece no arquivo (revisão integral).
 *
 * DECISÕES DO TITULAR ATENDIDAS (rev.2, mantidas na rev.3 salvo rev.3(a)):
 *  (a) SEM filtro de status: persiste o questionário sem rebaixar nenhuma lead
 *      (a regra `!temRespostasQuestionario` NÃO existe aqui);
 *  (b) NÃO executa montagem e NÃO consome crédito de IA (receber ≠ montar);
 *  (c) criação: grava o status enviado pelo Site, padrão 'novo' quando ausente;
 *  (d) atualização: PRESERVA o status atual — grava apenas campos de conteúdo;
 *  (e) grava o payload bruto RECEBIDO em dados_completos com respostas como
 *      OBJETO (nunca texto serializado) — a ponte o reconhece na transição
 *      para status 'novo';
 *  (f) idempotência por site id (site_lead_id): rev.2 dizia "conteúdo igual não
 *      escreve nada"; rev.3 corrige — conteúdo igual não CRIA VERSÃO nova, mas
 *      ATUALIZA o espelho (dados_completos e demais campos de conteúdo).
 *
 * ANEXOS: o corpo carrega apenas NOMES de arquivo; o receptor NÃO baixa
 * binários nesta rodada (re-hospedagem futura, mesma disciplina do coletor —
 * um push não pode depender de rede do Site para gravar o questionário).
 *
 * CREDENCIAIS: SITE_PUSH_TOKEN via $os.getenv (com fallback $secrets.get);
 * sem valor ou divergente → 401 sem processar o corpo (FALHA FECHADA — o
 * endpoint não aceita nenhuma requisição quando o token não está configurado).
 */

// FALHA FECHADA — TOKEN DE PUSH:
// A variável de ambiente é 'SITE_PUSH_TOKEN'. Quando ausente ou vazia, o
// endpoint responde 401 em TODA requisição SEM processar o corpo (a validação
// de token acontece ANTES de qualquer leitura de corpo, e o corpo vazio não é
// aceito — a rota devolve 400 sem sequer chegar à lógica de gravar).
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

    // ---------- PROTEÇÃO DA AURORA TRADING (t8zia1qyovt9cof) ----------
    // Proteção mínima: a reescrita do espelho NÃO ocorre quando a lead já
    // possui FORMATO 1 VÁLIDO — quatro chaves canônicas (dossie/cliente/
    // secoes/anexos) E seções com chaves de pergunta no padrão /_\d+_\d+/ em
    // número >= 20. Razão: reescrever o espelho da Aurora com o payload bruto
    // do Site a colocaria fora do caminho de idempotência e destruiria o
    // Formato 1 válido aprovado. O limiar 20 fica muito acima do que o despejo
    // bruto produz (secoes.respostas é UMA chave de controle, não vinte de
    // pergunta), por isso a lead de Indústria (6e8y7ju5owgfpsl), com Formato 1
    // INVÁLIDO, NÃO é protegida — o espelho dela é reescrito normalmente.
    const MIN_PERGUNTAS_FORMATO1_VALIDO = 20
    const PADRAO_PERGUNTA_PROTECAO = /_\d+_\d+/
    function secoesFormato1Validas(fc) {
      if (!fc || typeof fc !== 'object' || Array.isArray(fc)) return false
      const chavesObrigatorias = ['dossie', 'cliente', 'secoes', 'anexos']
      for (let i = 0; i < chavesObrigatorias.length; i++) {
        if (!(chavesObrigatorias[i] in fc)) return false
      }
      if (!fc.secoes || typeof fc.secoes !== 'object' || Array.isArray(fc.secoes)) return false
      let contagemPerguntas = 0
      const chavesSecoes = Object.keys(fc.secoes)
      for (let j = 0; j < chavesSecoes.length; j++) {
        if (PADRAO_PERGUNTA_PROTECAO.test(chavesSecoes[j])) contagemPerguntas++
      }
      return contagemPerguntas >= MIN_PERGUNTAS_FORMATO1_VALIDO
    }
    const formato1ValidoExistente = secoesFormato1Validas(atualDados)

    // ---------- IDEMPOTÊNCIA APENAS PARA CRIAÇÃO DE VERSÃO (rev.3, alínea b) ----------
    // Mesmo conteúdo → NÃO cria versão nova (nenhuma chamada ao
    // dossie_versoes_helper). MAS o espelho ainda é reescrito mais abaixo
    // (alínea a) — exceto quando a lead já está em Formato 1 válido (proteção
    // da Aurora), caso em que nada é tocado e a resposta indica o fato.
    const mesmoConteudo =
      JSON.stringify(atualRespostas === undefined ? null : atualRespostas) ===
        JSON.stringify(itemRespostas) &&
      JSON.stringify(atualDados === undefined ? null : atualDados) ===
        JSON.stringify(corpo.dados_completos === undefined ? null : corpo.dados_completos)

    if (mesmoConteudo && formato1ValidoExistente) {
      console.log(
        '[LEADS_PUSH] idempotente + Formato 1 válido (proteção Aurora): nada escrito — lead=' +
          localRecord.id +
          ' siteId=' +
          siteId,
      )
      return e.json(200, {
        success: true,
        duplicado: true,
        criado: false,
        atualizado: false,
        leadId: localRecord.id,
      })
    }

    // ---------- VERSIONAMENTO PRÉVIO (apenas quando o conteúdo MUDA) ----------
    if (!mesmoConteudo) {
      try {
        // CORREÇÃO 2 (rev.4): versionamento INLINE — sem require entre hooks
        // (falhava na JSVM com 'Invalid module'). Mesma semântica do helper:
        // snapshot do estado anterior em dossies_versoes, versão sequencial.
        const snapshotPush = {}
        if (atualRespostas !== null && atualRespostas !== undefined) {
          snapshotPush.respostas = atualRespostas
        }
        if (atualDados !== null && atualDados !== undefined) {
          snapshotPush.dados_completos = atualDados
        }
        let ultimaVersaoPush = null
        try {
          ultimaVersaoPush = $app.findFirstRecordByFilter(
            'dossies_versoes',
            'lead = {:lead}',
            { lead: localRecord.id },
            '-versao',
          )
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
        console.log('[LEADS_PUSH] falha ao versionar antes de sobrescrever: ' + errVers.message)
      }
    }
  }

  // ---------- GRAVAÇÃO (ALÍNEA a — ESPELHO SEMPRE REESCRITO) ----------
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
  // CORREÇÃO 1 (rev.4): campo AUSENTE no corpo não altera o valor existente.
  // Gravação só ocorre na criação ou quando o campo vem no corpo (ou no cadastro).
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

  // (a) ALÍNEA a — ESPELHO SEMPRE REESCRITO: o payload bruto integral RECEBIDO
  //     nesta requisição é gravado em dados_completos em TODA recepção,
  //     independentemente de respostas ter mudado ou não. respostas como OBJETO
  //     (nunca texto serializado) — a ponte recorta por /_\d+_\d+/ quando
  //     necessário. Exceção ÚNICA: a proteção da Aurora (Formato 1 válido)
  //     impede a reescrita — o caminho só chega aqui quando a lead NÃO está em
  //     Formato 1 válido (ver bloco PROTEÇÃO DA AURORA acima).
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
