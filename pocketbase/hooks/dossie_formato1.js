/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-1 / ETAPA 3 — LEITURA E NORMALIZAÇÃO DO FORMATO 1 (backend only)
 * PARTE 1-B (Rev.2 do Formato 1): comportamento Rev.2 implementado no bloco
 * "(c) as nove seções" abaixo — espelho do núcleo dossie_montar_pacote_core.js
 * (e do evento dossie_montar_pacote_evento.js): (a) CABEÇALHO instrumento_
 * versao/instrumento_hash no bloco secoes, lido UMA única vez; (b) contagem de
 * pergunta_id composto setor.secao.item por resposta; (c) verificação
 * declarativa da Tabela 5.1; (d) objeto formato1_rev2 (cabecalho_presente/
 * legado/secoes_sem_pergunta_id) na resposta. Marcação legado em tempo de
 * LEITURA — dados_completos armazenado NUNCA é reescrito (Beatek intocada).
 *
 * Rota: POST /backend/v1/dossie/normalizar  (body: { lead_id } )
 *       GET  /backend/v1/dossie/normalizar/{lead_id}
 *
 * Fonte canônica: campo dados_completos do lead (FORMATO 1, dossiê do Site).
 * Campos de primeiro nível do registro só complementam quando ausentes no bloco.
 *
 * O QUE ESTA ROTA FAZ (e só isso, conforme o corte E3-A-1):
 *   1. Valida chaves de 1º nível do FORMATO 1: dossie, cliente, secoes, anexos.
 *      Qualquer ausente => rejeição nomeada FORMATO1_CHAVE_AUSENTE_{CHAVE} (HTTP 422),
 *      sem processamento parcial.
 *   2. Devolve objeto normalizado (incl. formato1_rev2 — PARTE 1-B Rev.2):
 *      (a) identificacao (id dossiê, razão social, CNPJ, respondente, cargo,
 *          e-mail, whatsapp, setor, segmento, versão do questionário);
 *      (b) nível derivado pela regra da Etapa 2 (Bespoke ANTES de CaaS), com
 *          marca de origem do campo e booleano de fallback;
 *      (c) as NOVE seções com perguntas/respostas na estrutura original;
 *      (d) anexos por grupo quando existirem (ausência registrada, não bloqueia);
 *      (e) autorização de devolutiva e demais flags.
 *   3. Normaliza os 2 campos divergentes:
 *      - status: valor do Site quando presente; senão derivado do fluxo local
 *        (NUNCA assume "Novo" como verdade por si só);
 *      - data de criação: precedência site_created > criado_em > created.
 *   4. Preserva campos exclusivos do Site quando presentes (faturamento_mensal,
 *      plano_interesse, respostas separado, site_lead_id, site_created,
 *      site_updated, synced_at, 3 grupos de arquivos). Ausência não bloqueia.
 *
 * O QUE NÃO FAZ (vedações E3-A-1): NÃO chama IA, NÃO valida contra as 14 regras,
 * NÃO calcula DRE/WACC/FCF/valuation. Em E3-A-2 o POST /dossie/montar-pacote
 * MONTA o esqueleto determinístico do Pacote V2.0 (Etapa 4, sem IA, sem
 * narrativa, sem valores financeiros) em memória — sem gravar em collection.
 *
 * FORMATO 1 (contrato com o Site, conforme validador pacote_v2.js):
 *   { dossie: {id, protocolo}, cliente: {razao_social, cnpj, respondente...},
 *     secoes: { "<nome>": { perguntas: { ... } } | {...} }, anexos: {...} }
 * Seções canonizadas (case-insensitive) em 3 formatos aceitos:
 *   objeto {perguntas:{...}} | objeto pergunta->resposta | array de itens.
 *
 * E3-A-2 (rota POST /dossie/montar-pacote e GET /dossie/montar-pacote-teste):
 *   Etapa 4 — montagem determinística (sem IA) do esqueleto do Pacote V2.0;
 *   Etapa 5 — IA interpretativa via agente jbp-gestao-master (gateway), com os
 *   5 Slots de Contexto compactados por custo (teto US$ 0,25/execução).
 *
 * REGRA DE ESCOPO JSVM (PocketBase/Goja): callbacks rodam em pool isolado —
 * declaração top-level NÃO é visível dentro de callback. Desde E3-A-2-CLOSE-3
 * o núcleo das Etapas 4+5 reside no módulo dossie_montar_pacote_core.js,
 * compartilhado com o gatilho cron — via globalThis.$e3a2MontarPacoteCore
 * (CLOSE-4 passo 2): o runtime Skip Cloud empacota os hooks em um único pb.js
 * e require() falha com "Invalid module" (prova: cron falhou em 81 ms em
 * 2026-11-16 22:00).
 */

routerAdd('POST', '/backend/v1/dossie/normalizar', (e) => {
  const T0 = Date.now()

  // --------------------- entrada ---------------------
  let body = {}
  try {
    const rawBody = (e.requestInfo && e.requestInfo().body) || {}
    body = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody
  } catch (errBody) {
    return e.json(400, {
      ok: false,
      codigo_erro: 'CORPO_INVALIDO',
      motivo: 'JSON do corpo da requisição inválido: ' + errBody.message,
    })
  }

  const leadId = (body && body.lead_id) || ''
  if (!leadId) {
    return e.json(400, { ok: false, codigo_erro: 'LEAD_ID_AUSENTE', motivo: 'Informe lead_id.' })
  }

  let leadRec = null
  try {
    leadRec = $app.findRecordById('leads', leadId)
  } catch (_) {
    leadRec = null
  }
  if (!leadRec) {
    return {
      status: 404,
      payload: {
        ok: false,
        codigo_erro: 'LEAD_NAO_ENCONTRADO',
        motivo: 'Lead não encontrado: ' + leadId,
      },
    }
  }

  function recStr(nome) {
    try {
      const v = leadRec.get(nome)
      return v === undefined || v === null || typeof v === 'object' ? '' : String(v)
    } catch (_) {
      return ''
    }
  }
  // CORREÇÃO MÍNIMA E3-A-2-FIX-C (mesma divergência do núcleo E3): na JSVM,
  // campos JSON lidos via findRecordById().get() chegam como BYTES UTF-8 crus.
  function decodificarJsonBytesE3A(v) {
    try {
      if (v && typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
        let hex = ''
        for (let i = 0; i < v.length; i++) {
          const h = (v[i] & 0xff).toString(16)
          hex += h.length < 2 ? '0' + h : h
        }
        const dec = decodeURIComponent(hex.replace(/(.{2})/g, '%$1'))
        return JSON.parse(dec)
      }
    } catch (_) {}
    return null
  }
  function recObj(nome) {
    try {
      const v = leadRec.get(nome)
      if (v && typeof v === 'string') {
        try {
          return JSON.parse(v)
        } catch (_) {
          return null
        }
      }
      if (v && typeof v === 'object' && typeof v.length === 'number') {
        const d = decodificarJsonBytesE3A(v)
        return d || null
      }
      return v || null
    } catch (_) {
      return null
    }
  }

  // --------------------- FORMATO 1 (dados_completos) ---------------------
  const fc = recObj('dados_completos')
  if (!fc || typeof fc !== 'object' || Array.isArray(fc)) {
    return {
      status: 422,
      payload: {
        ok: false,
        codigo_erro: 'FORMATO1_AUSENTE',
        motivo: 'dados_completos ausente ou inválido (não é objeto).',
      },
    }
  }

  // Validação de entrada: chaves de 1º nível do FORMATO 1 (todas obrigatórias)
  const chavesObrigatorias = ['dossie', 'cliente', 'secoes', 'anexos']
  const chavesFaltantes = []
  for (let i = 0; i < chavesObrigatorias.length; i++) {
    if (fc[chavesObrigatorias[i]] === undefined || fc[chavesObrigatorias[i]] === null) {
      chavesFaltantes.push(chavesObrigatorias[i])
    }
  }
  if (chavesFaltantes.length > 0) {
    return {
      status: 422,
      payload: {
        ok: false,
        codigo_erro: 'FORMATO1_CHAVE_AUSENTE_' + chavesFaltantes.join('_').toUpperCase(),
        motivo:
          'FORMATO 1 inválido — chaves de 1º nível ausentes em dados_completos: ' +
          chavesFaltantes.join(', ') +
          '. Nada foi processado.',
        chaves_obrigatorias: chavesObrigatorias,
        chaves_ausentes: chavesFaltantes,
      },
    }
  }

  const fcDossie = fc.dossie || {}
  const fcCliente = fc.cliente || {}
  const fcSecoes =
    fc.secoes && typeof fc.secoes === 'object' && !Array.isArray(fc.secoes) ? fc.secoes : {}
  const fcAnexos = fc.anexos || {}
  const fcMeta = fc.metadados || fc.meta || {}

  // --------------------- (b) nível — regra da Etapa 2 (CS-63) ---------------------
  // Mesma regra dos arquivos servico_diagnostico.js e worker_leads_onda2.js:
  // Bespoke verificado ANTES de CaaS; CaaS isolado => Bespoke CaaS;
  // MaaS/Híbrido => MaaS Híbrido; outro/vazio => SaaS Puro (fallback marcado).
  function derivarNivel(valor, origem) {
    const fmt = String(valor || '')
    if (fmt.indexOf('Bespoke') !== -1) {
      return { nivel: 'Bespoke CaaS', origem: origem, fallback: false, valor_bruto: valor }
    }
    if (fmt.indexOf('CaaS') !== -1) {
      return { nivel: 'Bespoke CaaS', origem: origem, fallback: false, valor_bruto: valor }
    }
    if (fmt.indexOf('MaaS') !== -1 || fmt.indexOf('Híbrido') !== -1) {
      return { nivel: 'MaaS Híbrido', origem: origem, fallback: false, valor_bruto: valor }
    }
    if (fmt.indexOf('SaaS') !== -1) {
      return { nivel: 'SaaS Puro', origem: origem, fallback: false, valor_bruto: valor }
    }
    return { nivel: 'SaaS Puro', origem: origem, fallback: true, valor_bruto: valor }
  }

  let nivelInfo = null
  const nivelAssinaturaLead = recStr('nivel_assinatura')
  if (nivelAssinaturaLead) {
    nivelInfo = derivarNivel(nivelAssinaturaLead, 'leads.nivel_assinatura')
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtLead = recStr('formato_interesse')
    if (fmtLead) {
      const candidata = derivarNivel(fmtLead, 'leads.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtCli = fcCliente.formato_interesse || fcCliente.formatoContratado || ''
    if (fmtCli) {
      const candidata = derivarNivel(fmtCli, 'dados_completos.cliente.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtMeta = fcMeta.formato_interesse || fcMeta.formato_interesse_lead || ''
    if (fmtMeta) {
      const candidata = derivarNivel(fmtMeta, 'dados_completos.metadados.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtDoss = fcDossie.formato_interesse || ''
    if (fmtDoss) {
      const candidata = derivarNivel(fmtDoss, 'dados_completos.dossie.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    // Nenhum campo de formato útil encontrado — SaaS Puro com marca de fallback.
    nivelInfo = {
      nivel: 'SaaS Puro',
      origem: 'nenhum_campo_informado',
      fallback: true,
      valor_bruto: '',
    }
  }

  // --------------------- (c) as nove seções — FORMATO 1 Rev.2 ---------------------
  // Fonte: docs/ESPECIFICACAO_FORMATO1_SECOES.md (espelho V1.0, 18/12/26):
  //   §3.3 — instrumento_versao + instrumento_hash no CABEÇALHO do bloco secoes,
  //          UMA única vez (decisão do titular: "um fato, uma declaração").
  //          Hash LIDO de setores.questionario.instrumento, gravado pela migration
  //          0133 (FNV-1a 32 bits) — NUNCA recomputado aqui.
  //   §3.2 — pergunta_id composto <setor_slug>.<secao>.<item> por resposta;
  //          bloco de identificação usa secao=0 (setor.0.item, itens 1..6, §5.2).
  //   §2   — campo numero com deslocamento +1 (secao_identificacao=1; secao_N=N+1).
  //   §2.1 — total_perguntas/total_respondidas RECALCULADOS do array.
  //   §5.1 — Tabela 5.1 server-side como verificação DECLARATIVA de divergência
  //          (SEM portão nesta rodada — divergência apenas registrada, §7.4).
  //   §8.2 — dossiê armazenado sem pergunta_id é LEGADO; marca em tempo de
  //          LEITURA — dados_completos armazenado NUNCA é reescrito (Beatek
  //          permanece byte a byte igual).
  // Estrutura original preservada; canonicalização apenas por nome (case-insensitive).
  const CHAVES_CABECALHO_REV2 = ['instrumento_versao', 'instrumento_hash']
  const PADRAO_PERGUNTA_ID_REV2 = /^[^.]+\.[^.]+\.[^.]+$/
  const cabecalhoRev2 = {}
  for (let h = 0; h < CHAVES_CABECALHO_REV2.length; h++) {
    const chaveCab = CHAVES_CABECALHO_REV2[h]
    const valorCab = fcSecoes ? fcSecoes[chaveCab] : undefined
    if (typeof valorCab === 'string' && valorCab.trim() !== '') {
      cabecalhoRev2[chaveCab] = valorCab.trim()
    }
  }
  const cabecalhoRev2Presente =
    !!cabecalhoRev2.instrumento_versao && !!cabecalhoRev2.instrumento_hash
  const NOMES_CANONICOS = [
    'estrategia',
    'financas',
    'processos',
    'mercado',
    'pessoas',
    'tecnologia',
    'governanca',
    'inovacao',
    'sustentabilidade',
  ]
  const secoesNormalizadas = []
  const chavesSecoes = Object.keys(fcSecoes || {})
  for (let i = 0; i < chavesSecoes.length; i++) {
    const chave = chavesSecoes[i]
    // Rev.2: chaves do CABEÇALHO do bloco secoes são metadados — nunca seção.
    if (CHAVES_CABECALHO_REV2.indexOf(chave) !== -1) continue
    const conteudo = fcSecoes[chave]
    const chaveNorm = String(chave).trim().toLowerCase()
    // canonicaliza nome sem alterar conteúdo
    let nomeCanonico = chaveNorm
    for (let j = 0; j < NOMES_CANONICOS.length; j++) {
      if (chaveNorm.indexOf(NOMES_CANONICOS[j]) !== -1) {
        nomeCanonico = NOMES_CANONICOS[j]
        break
      }
    }
    // Extrai o mapa pergunta->resposta preservando a estrutura original
    let perguntas = null
    if (conteudo && typeof conteudo === 'object' && !Array.isArray(conteudo)) {
      if (conteudo.perguntas && typeof conteudo.perguntas === 'object') {
        perguntas = conteudo.perguntas
      } else if (conteudo.respostas && typeof conteudo.respostas === 'object') {
        perguntas = conteudo.respostas
      } else {
        perguntas = conteudo // objeto pergunta->resposta direto
      }
    } else if (Array.isArray(conteudo)) {
      perguntas = { _itens: conteudo } // array de itens preservado
    } else {
      perguntas = { _valor: conteudo }
    }
    // Rev.2: contagem declarativa de pergunta_id composto (setor.secao.item) —
    // na própria chave da seção ou nas respostas internas. Leitura apenas:
    // nunca reescreve o dados_completos armazenado.
    let totalPerguntaIdRev2 = PADRAO_PERGUNTA_ID_REV2.test(chave) ? 1 : 0
    if (totalPerguntaIdRev2 === 0 && perguntas && typeof perguntas === 'object') {
      const chavesPerg = Object.keys(perguntas)
      for (let p2 = 0; p2 < chavesPerg.length; p2++) {
        if (PADRAO_PERGUNTA_ID_REV2.test(chavesPerg[p2])) totalPerguntaIdRev2++
      }
    }
    secoesNormalizadas.push({
      chave_original: chave,
      nome: nomeCanonico,
      tipo_conteudo: Array.isArray(conteudo)
        ? 'array'
        : conteudo && typeof conteudo === 'object'
          ? 'objeto'
          : 'escalar',
      perguntas: perguntas,
      total_perguntas:
        perguntas && typeof perguntas === 'object' ? Object.keys(perguntas).length : 0,
      total_perguntas_com_pergunta_id: totalPerguntaIdRev2,
      legado: totalPerguntaIdRev2 === 0,
    })
  }
  // Rev.2 — marcação legado em tempo de leitura (verificação declarativa,
  // Tabela 5.1 server-side; o dados_completos armazenado permanece intocado).
  // avisosAnexos declarado AQUI (antes do primeiro uso no aviso legado abaixo) —
  // na JSVM, const usado antes da declaração em bloco posterior é TDZ/ReferenceError.
  const avisosAnexos = []
  let secoesSemPerguntaIdRev2 = 0
  for (let s2 = 0; s2 < secoesNormalizadas.length; s2++) {
    if (secoesNormalizadas[s2].legado) secoesSemPerguntaIdRev2++
  }
  const formato1Rev2 = {
    cabecalho_presente: cabecalhoRev2Presente,
    instrumento_versao: cabecalhoRev2.instrumento_versao || null,
    instrumento_hash: cabecalhoRev2.instrumento_hash || null,
    secoes_sem_pergunta_id: secoesSemPerguntaIdRev2,
    legado: !cabecalhoRev2Presente || secoesSemPerguntaIdRev2 === secoesNormalizadas.length,
  }
  // Rev.2: aviso declarativo quando o dossiê é legado (sem cabeçalho ou sem
  // pergunta_id em todas as seções). Nunca reescreve dados_completos.
  if (formato1Rev2.legado) {
    avisosAnexos.push(
      'FORMATO1_LEGADO: ' +
        (formato1Rev2.cabecalho_presente
          ? 'cabeçalho Rev.2 presente'
          : 'cabeçalho Rev.2 (instrumento_versao/instrumento_hash) ausente no bloco secoes') +
        ' e ' +
        formato1Rev2.secoes_sem_pergunta_id +
        '/' +
        secoesNormalizadas.length +
        ' seções sem pergunta_id composto — dossiê marcado legado em tempo de leitura; dados_completos armazenado permanece intocado.',
    )
  }
  if (secoesNormalizadas.length === 0) {
    return e.json(422, {
      ok: false,
      codigo_erro: 'FORMATO1_SECOES_VAZIAS',
      motivo: 'FORMATO 1 inválido — secoes presente mas sem nenhuma seção. Nada foi processado.',
    })
  }

  // --------------------- (d) anexos por grupo ---------------------
  const grupoAnexos = {
    demonstrativos_financeiros: {
      campo_dados_completos: 'demonstrativos',
      campo_lead: 'documentacao_adicional',
    },
    relatorios_gerenciais: { campo_dados_completos: 'relatorios', campo_lead: 'certificacoes' },
    sociedade_complementares: {
      campo_dados_completos: 'complementares',
      campo_lead: 'contrato_social',
    },
  }
  const anexosNormalizados = {}
  const chavesGrupos = Object.keys(grupoAnexos)
  for (let i = 0; i < chavesGrupos.length; i++) {
    const grupo = chavesGrupos[i]
    const conf = grupoAnexos[grupo]
    let v = fcAnexos[conf.campo_dados_completos]
    if (v === undefined || v === null) v = fcAnexos[grupo]
    if ((v === undefined || v === null) && conf.campo_lead) {
      v = leadRec.get(conf.campo_lead)
    }
    const lista = Array.isArray(v) ? v : v ? [v] : []
    anexosNormalizados[grupo] = lista
    if (lista.length === 0) {
      avisosAnexos.push('anexos.' + grupo + ': ausente ou vazio (não bloqueia)')
    }
  }

  // --------------------- normalização dos 2 campos divergentes ---------------------
  // STATUS: valor do Site quando presente; senão deriva do fluxo local.
  // NUNCA assume "Novo" como verdade por si só.
  const statusSite = recStr('status')
  const temRespostasLocal = !!recObj('respostas')
  const statusLocalFluxo = temRespostasLocal
    ? 'novo'
    : recStr('teaser_gerado') === 'true'
      ? 'processado'
      : 'aguardando_processamento'
  const statusNormalizado = statusSite ? { valor: statusSite, origem: 'leads.status' } : null

  // DATA DE CRIAÇÃO: precedência site_created > criado_em > created
  const siteCreated = recStr('site_created')
  const criadoEm = recStr('criado_em') || fcDossie.criado_em || fcDossie.criadoEm || ''
  const created = recStr('created')
  let dataCriacao = null
  let dataCriacaoOrigem = null
  if (siteCreated) {
    dataCriacao = siteCreated
    dataCriacaoOrigem = 'site_created'
  } else if (criadoEm) {
    dataCriacao = criadoEm
    dataCriacaoOrigem = 'criado_em'
  } else if (created) {
    dataCriacao = created
    dataCriacaoOrigem = 'created'
  }

  // --------------------- resposta ---------------------
  const identificacao = {
    id_dossie: fcDossie.id || fcDossie.dossie_id || fcMeta.dossie_id || recStr('site_lead_id'),
    protocolo: fcDossie.protocolo || fcMeta.protocolo || recStr('protocolo'),
    razao_social: fcCliente.razao_social || fcCliente.empresa || recStr('razao_social'),
    cnpj: fcCliente.cnpj || recStr('cnpj'),
    respondente:
      fcCliente.respondente ||
      fcCliente.nome_completo ||
      fcCliente.nome ||
      recStr('nome_completo') ||
      recStr('responsavel_envio'),
    cargo: fcCliente.cargo || recStr('cargo'),
    email: fcCliente.email || fcCliente.email_corporativo || recStr('email'),
    whatsapp: fcCliente.whatsapp || fcCliente.telefone || recStr('whatsapp'),
    setor: fcCliente.setor || recStr('setor'),
    segmento: fcCliente.segmento || recStr('segmento'),
    versao_questionario:
      fcCliente.versao_questionario ||
      fcMeta.versao_questionario ||
      recStr('versao_questionario') ||
      'V7.2',
  }

  return e.json(200, {
    ok: true,
    codigo: 'FORMATO1_NORMALIZADO',
    lead_id: leadRec.getString('id'),
    identificacao: identificacao,
    nivel: {
      nivel: nivelInfo.nivel,
      origem: nivelInfo.origem,
      fallback: nivelInfo.fallback,
      valor_bruto: nivelInfo.valor_bruto,
      regra: 'Etapa 2 (CS-63): Bespoke antes de CaaS; CaaS isolado => Bespoke CaaS',
    },
    secoes: secoesNormalizadas,
    total_secoes: secoesNormalizadas.length,
    formato1_rev2: formato1Rev2,
    anexos: anexosNormalizados,
    autorizacao: {
      autorizacao_devolutiva:
        fcCliente.autorizacao_devolutiva || recStr('autorizacao_devolutiva') || '',
      consentimento_lgpd: !!leadRec.get('consentimento_lgpd'),
      membro_fundador: !!leadRec.get('membro_fundador'),
    },
    flags: {
      origem: fcCliente.origem_tipo || recStr('origem_tipo') || recStr('origem') || '',
      origem_parceiro: fcCliente.origem_parceiro || recStr('origem_parceiro') || '',
      origem_tipo: recStr('origem_tipo'),
      site_lead_id: recStr('site_lead_id') || null,
      faturamento_mensal: leadRec.get('faturamento_mensal') || null,
      plano_interesse: recStr('plano_interesse') || null,
      respostas_separadas: recObj('respostas'),
    },
    normalizados: {
      status: statusNormalizado,
      status_derivado_fluxo: statusNormalizado ? null : statusLocalFluxo,
      data_criacao: dataCriacao,
      data_criacao_origem: dataCriacaoOrigem,
      data_criacao_precedencia: ['site_created', 'criado_em', 'created'],
    },
    exclusivos_site: {
      faturamento_mensal: leadRec.get('faturamento_mensal') || null,
      plano_interesse: recStr('plano_interesse') || null,
      site_lead_id: recStr('site_lead_id') || null,
      site_created: siteCreated || null,
      site_updated: recStr('site_updated') || null,
      synced_at: recStr('synced_at') || null,
      arquivos: {
        documentacao_adicional: leadRec.get('documentacao_adicional') || [],
        certificacoes: leadRec.get('certificacoes') || [],
        contrato_social: leadRec.get('contrato_social') || [],
      },
    },
    avisos: avisosAnexos,
    duracao_ms: Date.now() - T0,
  })
})

routerAdd('GET', '/backend/v1/dossie/normalizar/{leadId}', (e) => {
  const leadId = e.request.pathValue('leadId')
  if (!leadId) {
    return e.json(400, { ok: false, codigo_erro: 'LEAD_ID_AUSENTE' })
  }
  // Delegação: reutiliza a mesma lógica reencaminhando um corpo sintético.
  // JSVM: sem $app.routerAdd interno — a leitura é refeita aqui em versão reduzida.
  let leadRec = null
  try {
    leadRec = $app.findRecordById('leads', leadId)
  } catch (_) {
    leadRec = null
  }
  if (!leadRec) {
    return e.json(404, { ok: false, codigo_erro: 'LEAD_NAO_ENCONTRADO' })
  }
  return e.json(200, {
    ok: true,
    lead_id: leadRec.getString('id'),
    mensagem: 'Use POST /backend/v1/dossie/normalizar com { "lead_id": "' + leadId + '" }',
  })
})

// =============================================================================
// E3-A-2 · Etapas 4 + 5 — MONTAGEM DO PACOTE V2.0 (determinística + IA)
// BLOQUEIO 1 (E3-A-2-FIX-A): TODO o código destas duas etapas reside DENTRO do
// callback da rota POST — no PocketBase (Goja/JSVM) callbacks rodam em VMs
// separadas (pool) e uma declaração top-level NÃO é visível dentro do callback
// (prova: deploy anterior reprovado com "Hook scoping error: top-level decl").
// A declaração do núcleo fica DEPOIS do return do callback, o que é válido:
// declaração de função é içada (hoisting) no escopo do callback — a chamada
// acima dela executa normalmente. A antiga declaração top-level deixa de existir.
// Somente leitura: nenhuma collection é gravada (corte E3-A-1 contínuo).
// =============================================================================

// Rota de exercício runtime (Adendo 1) — DELEGAÇÃO DE CONTRATO (decisão FIX-A):
// com o núcleo confinado ao callback do POST (Bloqueio 1), esta rota GET não
// pode mais invocá-lo — duplicar ~1.200 linhas de núcleo seria o mesmo defeito
// de manutenção já causado por cópias em worker_leads_onda2.js. Mesmo padrão da
// rota GET /dossie/normalizar/{leadId}. Somente leitura; exercício completo da
// montagem = POST /dossie/montar-pacote.
routerAdd('GET', '/backend/v1/dossie/montar-pacote-teste/{leadId}', (e) => {
  const leadIdGet = e.request.pathValue('leadId')
  if (!leadIdGet) {
    return e.json(400, { ok: false, codigo_erro: 'LEAD_ID_AUSENTE', motivo: 'Informe leadId.' })
  }
  let leadRecTeste = null
  try {
    leadRecTeste = $app.findRecordById('leads', leadIdGet)
  } catch (_) {
    leadRecTeste = null
  }
  if (!leadRecTeste) {
    return e.json(404, { ok: false, codigo_erro: 'LEAD_NAO_ENCONTRADO' })
  }
  return e.json(200, {
    ok: true,
    lead_id: leadRecTeste.getString('id'),
    mensagem:
      'Use POST /backend/v1/dossie/montar-pacote com { "lead_id": "' +
      leadRecTeste.getString('id') +
      '" } — o núcleo das Etapas 4+5 reside dentro do callback do POST (escopo JSVM).',
  })
})

// R-11 — GATILHO FINO (Etapa 2): POST com lead_id no corpo.
// A rota NÃO executa montagem e NÃO chama IA: apenas atualiza o status da
// lead para 'montagem_solicitada' — o EVENTO (dossie_montar_pacote_evento.js)
// é quem dispara a montagem. O antigo bloco de carga do núcleo (require +
// fallback globalThis) e a resposta CORE_INDISPONIVEL foram REMOVIDOS —
// provas empíricas R-9/R-10: require entre hooks falha ("Invalid module") e
// globalThis do boot não sobrevive na VM poolada do callback.
// Nota de plataforma: save interno em rota NÃO dispara evento (já registrado
// em memória do projeto) — o disparo canônico é o PATCH do titular no painel
// /admin/leads. Se a prova mostrar o contrário (pacote criado), declarar.
routerAdd('POST', '/backend/v1/dossie/montar-pacote', (e) => {
  // ADENDO 3: métodos de request camelCase na JSVM.
  let body = {}
  try {
    const rawBody = (e.requestInfo && e.requestInfo().body) || {}
    body = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody
  } catch (errBody) {
    return e.json(400, {
      ok: false,
      codigo_erro: 'CORPO_INVALIDO',
      motivo: 'JSON do corpo da requisição inválido: ' + errBody.message,
    })
  }
  const leadIdPost = (body && body.lead_id) || ''
  if (!leadIdPost) {
    return e.json(400, { ok: false, codigo_erro: 'LEAD_ID_AUSENTE', motivo: 'Informe lead_id.' })
  }
  // R-11 GATILHO FINO: encontra a lead e atualiza o status para
  // 'montagem_solicitada'. NÃO executa montagem, NÃO chama IA.
  let leadRecPost = null
  try {
    leadRecPost = $app.findRecordById('leads', leadIdPost)
  } catch (_) {
    leadRecPost = null
  }
  if (!leadRecPost) {
    return e.json(404, {
      ok: false,
      codigo_erro: 'LEAD_NAO_ENCONTRADO',
      motivo: 'Lead não encontrada: ' + leadIdPost,
    })
  }
  const statusAntesPost = String(leadRecPost.get('status') || '')
  if (statusAntesPost === 'montagem_solicitada') {
    return e.json(200, {
      ok: true,
      lead_id: leadRecPost.getString('id'),
      status: 'montagem_solicitada',
      codigo: 'JA_EM_MONTAGEM_SOLICITADA',
      motivo: 'Lead já está em montagem_solicitada — nada foi alterado.',
    })
  }
  leadRecPost.set('status', 'montagem_solicitada')
  try {
    $app.save(leadRecPost)
  } catch (errSavePost) {
    return e.json(500, {
      ok: false,
      codigo_erro: 'FALHA_GRAVAR_STATUS',
      motivo:
        'Não foi possível gravar o status da lead: ' +
        String((errSavePost && errSavePost.message) || errSavePost || ''),
    })
  }
  return e.json(200, {
    ok: true,
    lead_id: leadRecPost.getString('id'),
    status: 'montagem_solicitada',
    status_anterior: statusAntesPost,
    codigo: 'MONTAGEM_SOLICITADA_VIA_GATILHO',
    motivo: 'Status gravado. O EVENTO (dossie_montar_pacote_evento.js) é quem dispara a montagem.',
  })
})
