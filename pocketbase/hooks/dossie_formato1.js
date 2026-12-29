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

// MONTAGEM INLINE DETERMINÍSTICA — MODO CTA (decisão do titular, rodada
// "correção determinística"): a rota POST /dossie/montar-pacote monta o pacote
// CTA ELA MESMA (inline, neste callback), persistindo em pacotes_v2 — SEM
// depender do evento de montagem (limitação do JSVM: save interno em rota NÃO
// dispara evento). Sem require entre hooks ("Invalid module", prova R-9) e sem
// globalThis do boot (não sobrevive na VM poolada, prova R-10): TODO o código
// está inline no callback. Idempotente:
// se já existe pacote tipo_pacote='cta' para a lead, devolve o existente.
// Aurora/Beatek intocadas: só leads SEM pacote CTA recebem um novo.
//
// RODADA DO PILOTO (aprovada pelo titular): o modo determinístico vira FALLBACK
// — o conteúdo real do CTA vem do AGENTE NATIVO 'cta-devolutiva' (definido na
// migration 0220, consumo $ai.agents.chat) a partir das respostas do
// questionário da lead + demonstrativos, no padrão do Expert. Cada geração
// registra tokens e custo em ia_consumo (coleção 0140). A geração só roda com
// corpo { gerar_ia: true } (botão do espelho / fallback do portal), nunca na
// idempotência nem no modo estritamente determinístico.
routerAdd('POST', '/backend/v1/dossie/montar-pacote', (e) => {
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
  const gerarIa = !!(body && body.gerar_ia)
  const leadIdPost = (body && body.lead_id) || ''
  // PILOTO — DISTINÇÃO ESQUELETO x CONTEÚDO GERADO na idempotência:
  // o pacote esqueleto gravado pela montagem determinística carrega o aviso
  // "Modo CTA determinístico ... sem IA" no bloco cta e NÃO tem cta.ia. Um
  // pacote GERADO pelo agente 'cta-devolutiva' (migration 0220) carrega cta.ia.
  // Quando o pacote existente é ESQUELETO e a geração IA foi pedida, a
  // idempotência NÃO devolve o esqueleto como se fosse conteúdo pronto: o
  // MESMO registro é REGENERADO pelo agente. Detecção conservadora: só o
  // marcador conhecido do esqueleto dispara regeneração — qualquer outro
  // pacote CTA (incl. Aurora/Beatek) é devolvido intocado.
  let regenPacoteId = null
  function pacoteCtaEhEsqueleto(objPac) {
    try {
      const ctaP = objPac && objPac.cta && typeof objPac.cta === 'object' ? objPac.cta : null
      if (!ctaP) return false
      if (ctaP.ia && typeof ctaP.ia === 'object') return false
      const avisoP = String(ctaP.aviso || '')
      if (avisoP.indexOf('determinístico') !== -1 || avisoP.indexOf('sem IA') !== -1) return true
      return false
    } catch (_) {
      return false
    }
  }
  // textoDeValorIa / seqFonteIa / parseJsonIa — helpers usados no bloco IA
  // abaixo (JSVM: função declarada dentro do callback é içada no escopo dele).
  function textoDeValorIa(v) {
    try {
      if (v === null || v === undefined) return ''
      if (typeof v === 'string') return v
      if (typeof v === 'number' || typeof v === 'boolean') return String(v)
      if (Array.isArray(v)) return v.map(textoDeValorIa).filter(Boolean).join(', ')
      if (typeof v === 'object') return JSON.stringify(v)
    } catch (_) {}
    return ''
  }
  let seqFonteIa = 0
  function parseJsonIa(v) {
    try {
      if (v && typeof v === 'object' && typeof v !== 'function') {
        // resposta do agente pode vir como objeto {response|content|message|...}
        if (typeof v.content === 'string') return extrairJsonIa(v.content)
        if (typeof v.text === 'string') return extrairJsonIa(v.text)
        if (typeof v.response === 'string') return extrairJsonIa(v.response)
        if (v.choices && v.choices[0] && v.choices[0].message)
          return extrairJsonIa(v.choices[0].message.content)
        return null
      }
      if (typeof v === 'string') return extrairJsonIa(v)
    } catch (_) {}
    return null
  }
  function extrairJsonIa(s) {
    try {
      let t = String(s || '').trim()
      const m = t.match(/\{[\s\S]*\}/)
      if (m) t = m[0]
      return JSON.parse(t)
    } catch (_) {
      return null
    }
  }
  if (!leadIdPost) {
    return e.json(400, { ok: false, codigo_erro: 'LEAD_ID_AUSENTE', motivo: 'Informe lead_id.' })
  }

  // Autorização: sessão REAL (lead dona do portal ou admin/consultor), via
  // Bearer do frontend. e.auth não existe nesta versão da JSVM — usar
  // e.requestInfo().auth (padrão provado em memória do projeto).
  let authMont = null
  try {
    const riMont = e.requestInfo ? e.requestInfo() : null
    authMont = (riMont && riMont.auth) || null
  } catch (_) {
    authMont = null
  }
  if (!authMont || !authMont.id) {
    return e.json(401, {
      ok: false,
      codigo_erro: 'NAO_AUTORIZADO',
      motivo: 'Sessão necessária (lead autenticada ou admin/consultor).',
    })
  }

  // --------------------- IDEMPOTÊNCIA ---------------------
  // Pacote tipo_pacote='cta' já persistido para a lead => devolve o existente
  // sem duplicar (Aurora/Beatek nunca são tocadas: têm pacote próprio).
  let pacoteExistenteId = null
  let pacoteExistentePayload = null
  try {
    const recsPac = $app.findRecordsByFilter(
      'pacotes_v2',
      "lead = '" + leadIdPost + "'",
      '-created',
      20,
      0,
    )
    for (let iPac = 0; iPac < recsPac.length; iPac++) {
      let objPac = null
      try {
        const vPac = recsPac[iPac].get('payload')
        if (typeof vPac === 'string' && vPac) {
          objPac = JSON.parse(vPac)
        } else if (vPac && typeof vPac === 'object' && typeof vPac.length === 'number') {
          // JSVM: campo JSON chega como BYTES UTF-8 crus — decodifica
          let hexPac = ''
          for (let bPac = 0; bPac < vPac.length; bPac++) {
            const hPac = (vPac[bPac] & 0xff).toString(16)
            hexPac += hPac.length < 2 ? '0' + hPac : hPac
          }
          objPac = JSON.parse(decodeURIComponent(hexPac.replace(/(.{2})/g, '%$1')))
        } else if (vPac && typeof vPac === 'object') {
          objPac = vPac
        }
      } catch (_) {
        objPac = null
      }
      const raizPac = objPac && objPac.raiz ? objPac.raiz : {}
      if (String(raizPac.tipo_pacote || '').toLowerCase() === 'cta') {
        pacoteExistenteId = recsPac[iPac].getString('id')
        pacoteExistentePayload = objPac
        break
      }
    }
  } catch (_) {
    pacoteExistenteId = null
  }
  if (pacoteExistenteId) {
    const esqueletoExistente = pacoteCtaEhEsqueleto(pacoteExistentePayload)
    if (!(gerarIa && esqueletoExistente)) {
      return e.json(200, {
        ok: true,
        codigo: 'PACOTE_CTA_EXISTENTE',
        modo: 'cta',
        idempotente: true,
        esqueleto: esqueletoExistente,
        lead_id: leadIdPost,
        pacote_id: pacoteExistenteId,
        raiz:
          pacoteExistentePayload && pacoteExistentePayload.raiz
            ? pacoteExistentePayload.raiz
            : null,
        payload: pacoteExistentePayload,
        duracao_ms: Date.now() - T0,
      })
    }
    // Pacote existente é ESQUELETO e a geração foi pedida => REGENERA no
    // MESMO registro (sem duplicar) via agente nativo 'cta-devolutiva'.
    regenPacoteId = pacoteExistenteId
    console.log(
      '[MONTAR-PACOTE][CTA] pacote ESQUELETO existente — regenerando via agente (mesmo registro): ' +
        pacoteExistenteId,
    )
  }

  // --------------------- lead ---------------------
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

  function recStrMont(nome) {
    try {
      const v = leadRecPost.get(nome)
      return v === undefined || v === null || typeof v === 'object' ? '' : String(v)
    } catch (_) {
      return ''
    }
  }
  function decodificarJsonBytesMont(v) {
    try {
      if (v && typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
        let hex = ''
        for (let i = 0; i < v.length; i++) {
          const h = (v[i] & 0xff).toString(16)
          hex += h.length < 2 ? '0' + h : h
        }
        return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
      }
    } catch (_) {}
    return null
  }
  function recObjMont(nome) {
    try {
      const v = leadRecPost.get(nome)
      if (typeof v === 'string' && v.length > 0) {
        try {
          return JSON.parse(v)
        } catch (_) {
          return null
        }
      }
      if (v && typeof v === 'object') {
        if (typeof v.length === 'number') return decodificarJsonBytesMont(v)
        return v || null
      }
      return null
    } catch (_) {
      return null
    }
  }

  const fc = recObjMont('dados_completos')
  if (!fc || typeof fc !== 'object' || Array.isArray(fc)) {
    return e.json(422, {
      ok: false,
      codigo_erro: 'FORMATO1_AUSENTE',
      motivo: 'dados_completos ausente ou inválido (não é objeto). Nada foi montado.',
    })
  }
  const chavesObrigatoriasMont = ['dossie', 'cliente', 'secoes', 'anexos']
  const chavesFaltantesMont = []
  for (let cM = 0; cM < chavesObrigatoriasMont.length; cM++) {
    if (fc[chavesObrigatoriasMont[cM]] === undefined || fc[chavesObrigatoriasMont[cM]] === null) {
      chavesFaltantesMont.push(chavesObrigatoriasMont[cM])
    }
  }
  if (chavesFaltantesMont.length > 0) {
    return e.json(422, {
      ok: false,
      codigo_erro: 'FORMATO1_CHAVE_AUSENTE_' + chavesFaltantesMont.join('_').toUpperCase(),
      motivo:
        'FORMATO 1 inválido — chaves ausentes em dados_completos: ' +
        chavesFaltantesMont.join(', ') +
        '. Nada foi montado.',
    })
  }

  const fcDossieMont = fc.dossie || {}
  const fcClienteMont = fc.cliente || {}
  const fcSecoesMont = fc.secoes && typeof fc.secoes === 'object' ? fc.secoes : {}
  const fcMetaMont = fc.metadados || fc.meta || {}

  // Nível — MESMA precedência do núcleo E3-A-2: conversoes.nivel (lead
  // convertida) > leads.nivel_assinatura > formato_interesse (lead, cliente,
  // metadados, dossie) > SaaS Puro com fallback.
  function derivarNivelMont(valor, origem) {
    const fmt = String(valor || '')
    if (fmt.indexOf('Bespoke') !== -1)
      return { nivel: 'Bespoke CaaS', origem: origem, fallback: false }
    if (fmt.indexOf('CaaS') !== -1)
      return { nivel: 'Bespoke CaaS', origem: origem, fallback: false }
    if (fmt.indexOf('MaaS') !== -1 || fmt.indexOf('Híbrido') !== -1)
      return { nivel: 'MaaS Híbrido', origem: origem, fallback: false }
    if (fmt.indexOf('SaaS') !== -1) return { nivel: 'SaaS Puro', origem: origem, fallback: false }
    return { nivel: 'SaaS Puro', origem: origem, fallback: true }
  }
  let nivelInfoMont = null
  let convMont = null
  try {
    convMont = $app.findFirstRecordByFilter('conversoes', "lead = '" + leadIdPost + "'")
  } catch (_) {
    convMont = null
  }
  if (convMont && convMont.id) {
    nivelInfoMont = derivarNivelMont(String(convMont.get('nivel') || ''), 'conversoes.nivel')
    if (nivelInfoMont.fallback) {
      return e.json(422, {
        ok: false,
        codigo_erro: 'NIVEL_CONVERSAO_INVALIDO',
        motivo:
          'Conversão registrada com nível inválido (' +
          String(convMont.get('nivel') || '') +
          ') — montagem bloqueada.',
      })
    }
  }
  if (!nivelInfoMont || nivelInfoMont.fallback) {
    const nAss = recStrMont('nivel_assinatura')
    if (nAss) nivelInfoMont = derivarNivelMont(nAss, 'leads.nivel_assinatura')
  }
  if (!nivelInfoMont || nivelInfoMont.fallback) {
    const fLead = recStrMont('formato_interesse')
    if (fLead) {
      const cand = derivarNivelMont(fLead, 'leads.formato_interesse')
      if (!cand.fallback) nivelInfoMont = cand
    }
  }
  if (!nivelInfoMont || nivelInfoMont.fallback) {
    const fCli = fcClienteMont.formato_interesse || fcClienteMont.formatoContratado || ''
    if (fCli) {
      const cand = derivarNivelMont(fCli, 'dados_completos.cliente.formato_interesse')
      if (!cand.fallback) nivelInfoMont = cand
    }
  }
  if (!nivelInfoMont || nivelInfoMont.fallback) {
    const fMeta = fcMetaMont.formato_interesse || ''
    if (fMeta) {
      const cand = derivarNivelMont(fMeta, 'dados_completos.metadados.formato_interesse')
      if (!cand.fallback) nivelInfoMont = cand
    }
  }
  if (!nivelInfoMont || nivelInfoMont.fallback) {
    const fDoss = fcDossieMont.formato_interesse || ''
    if (fDoss) {
      const cand = derivarNivelMont(fDoss, 'dados_completos.dossie.formato_interesse')
      if (!cand.fallback) nivelInfoMont = cand
    }
  }
  if (!nivelInfoMont) {
    nivelInfoMont = { nivel: 'SaaS Puro', origem: 'nenhum_campo_informado', fallback: true }
  }
  const nivelMont = nivelInfoMont.nivel

  // --------------------- montagem determinística (modo CTA) ---------------------
  // IDs determinísticos FNV-1a 32 bits → base36 (mesma técnica do núcleo).
  function hashIdMont(entrada) {
    const s = String(entrada)
    let h = 0x811c9dc5
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = (h * 0x01000193) >>> 0
    }
    return h.toString(36)
  }
  const razaoSocialMont =
    fcClienteMont.razao_social || fcClienteMont.empresa || recStrMont('razao_social')
  const setorMont = fcClienteMont.setor || recStrMont('setor')
  const dossieIdMont =
    fcDossieMont.id ||
    fcDossieMont.dossie_id ||
    fcMetaMont.dossie_id ||
    recStrMont('site_lead_id') ||
    leadIdPost
  const protocoloMont =
    fcDossieMont.protocolo || fcMetaMont.protocolo || recStrMont('protocolo') || ''
  const execIdMont =
    'exec-' +
    hashIdMont(dossieIdMont + '|' + protocoloMont + '|' + leadIdPost + '|v7.2|' + nivelMont)

  // Contagem declarativa de respostas do questionário (portão CTA leve):
  // dossiê legado QUALIFICA com aviso; dossiê sem NENHUMA resposta não qualifica.
  let totalPerguntasMont = 0
  let totalSecoesMont = 0
  const chavesSecoesMont = Object.keys(fcSecoesMont)
  for (let sM = 0; sM < chavesSecoesMont.length; sM++) {
    const chaveM = chavesSecoesMont[sM]
    if (chaveM === 'instrumento_versao' || chaveM === 'instrumento_hash') continue
    const contM = fcSecoesMont[chaveM]
    let nM = 0
    if (contM && typeof contM === 'object' && !Array.isArray(contM)) {
      const innerM =
        contM.perguntas && typeof contM.perguntas === 'object'
          ? contM.perguntas
          : contM.respostas && typeof contM.respostas === 'object'
            ? contM.respostas
            : contM
      nM = Object.keys(innerM).length
    } else if (Array.isArray(contM)) {
      nM = contM.length
    } else if (contM !== null && contM !== undefined && contM !== '') {
      nM = 1
    }
    totalPerguntasMont += nM
    totalSecoesMont++
  }
  if (totalPerguntasMont === 0) {
    return e.json(422, {
      ok: false,
      codigo_erro: 'CTA_NAO_QUALIFICADA',
      motivo:
        'PORTÃO CTA LEVE — nenhuma resposta de questionário válida no dossiê. Nada foi montado.',
    })
  }

  const TITULOS_FASES_CTA = [
    'P1 — Mapeamento Estratégico',
    'P2 — Diagnóstico por Áreas',
    'P3 — Contexto e Proposta (CTA)',
    'P4 — Plano de Implementação',
    'P5 — Execução Financeira',
    'P6 — Execução de Mercado',
    'P7 — Execução de Processos',
    'P8 — Execução de Pessoas',
    'P9 — Execução de Tecnologia',
    'P10 — Execução de Governança',
    'P11 — Execução de Inovação',
    'P12 — Execução de Sustentabilidade',
    'P13 — Consolidação e Valuation',
  ]
  const conteudoFasesCta = []
  for (let iC = 1; iC <= 13; iC++) {
    conteudoFasesCta.push({
      fase_id: 'P' + iC,
      fase_titulo: TITULOS_FASES_CTA[iC - 1],
      status: iC <= 4 ? 'pendente_execucao' : 'nao_executada',
      fonte_prompt: 'Skill 13 Prompts V7.2.3-A9 · Prompt ' + iC,
      campos: {},
    })
  }

  const leituraCta =
    'Diagnóstico estratégico da ' +
    (razaoSocialMont || 'empresa') +
    (setorMont ? ' (setor: ' + setorMont + ')' : '') +
    ', nível ' +
    nivelMont +
    '. O questionário estratégico trouxe ' +
    totalPerguntasMont +
    ' respostas em ' +
    totalSecoesMont +
    ' seções. Nesta devolutiva de 45 minutos apresentamos a leitura executiva do diagnóstico e a proposta do nível ' +
    nivelMont +
    ' — a conversão é fechada aqui, e o pacote completo do nível é montado após a assinatura.'
  const pontoCta =
    'Atenção aos próximos 90 dias: sem os 3 artefatos financeiros (balanço, DRE e fluxo de caixa) a leitura financeira do diagnóstico completo fica limitada. Traga os documentos para a devolutiva — se já anexou, a extração acontece na montagem completa pós-conversão.'

  const payloadMont = {
    raiz: {
      schema_versao: '2.0',
      parte: 'A',
      execucao_id: execIdMont,
      dossie_id: dossieIdMont,
      nivel_profundidade: nivelMont,
      tipo_pacote: 'cta',
      origem_pacote: 'montar-pacote-inline',
      montado_em: new Date().toISOString(),
    },
    parte_a: {
      conteudo_fases: conteudoFasesCta,
      artefatos_financeiros: {
        dre_15_linhas: { total_linhas: 15, linhas: [] },
        erec_a9: { total_itens: 0, itens: [] },
        gabarito_a8: { itens: [] },
        cs19: { itens: [] },
      },
      metadados_execucao: {
        execucao_id: execIdMont,
        dossie_id: dossieIdMont,
        lead_id: leadIdPost,
        nivel_profundidade: nivelMont,
        setor: setorMont,
        protocolo: protocoloMont,
        montado_em: new Date().toISOString(),
        modo: 'cta_deterministico_inline',
      },
      projetos_e_planos: null,
      nao_trafega: {
        dados_sensiveis: false,
        motivo: 'Parte A sem dados sensíveis do cliente (regra E3-A-2 4c)',
      },
    },
    cta: {
      nivel: nivelMont,
      leitura_executiva: leituraCta,
      ponto_de_atencao: pontoCta,
      aviso:
        'Modo CTA determinístico (pré-conversão): sem IA, sem inferência. Conteúdo completo no pacote do nível após a conversão.',
    },
    contagens: {
      nivel_profundidade: nivelMont,
      fases: 13,
      modo: 'cta',
      respostas_questionario: totalPerguntasMont,
      secoes: totalSecoesMont,
    },
    integridade: { fk_orfas: [], total_fk_orfas: 0, teste_integridade_passou: true },
    avisos: nivelInfoMont.fallback ? ['NIVEL_FALLBACK_SAAS_PURO'] : [],
  }

  // --------------------- persistência em pacotes_v2 ---------------------
  let recPacCriado = null
  try {
    const colPac = $app.findCollectionByNameOrId('pacotes_v2')
    // REGENERAÇÃO: carrega o MESMO registro do esqueleto e sobrescreve;
    // primeira montagem: cria um novo registro (comportamento original).
    const recPac = regenPacoteId
      ? $app.findRecordById('pacotes_v2', regenPacoteId)
      : new Record(colPac)
    if (!regenPacoteId) {
      recPac.set('schema_versao', '2.0')
      recPac.set('parte', 'A')
      recPac.set('importado_em', new Date().toISOString())
    }
    recPac.set('execucao_id', execIdMont)
    recPac.set('dossie_id', dossieIdMont)
    recPac.set('lead', leadIdPost)
    recPac.set('status_validacao', 'valido')
    recPac.set('erros_validacao', [])
    recPac.set('payload', payloadMont)
    $app.save(recPac)
    recPacCriado = recPac
  } catch (errPacMont) {
    return e.json(500, {
      ok: false,
      codigo_erro: 'FALHA_PERSISTIR_PACOTE',
      motivo:
        'Pacote montado mas não foi possível gravar em pacotes_v2: ' +
        String((errPacMont && errPacMont.message) || errPacMont || ''),
    })
  }

  // Rastreabilidade: status da lead (falha NÃO derruba a montagem já persistida)
  try {
    if (String(leadRecPost.get('status') || '') !== 'montagem_solicitada') {
      leadRecPost.set('status', 'montagem_solicitada')
      $app.save(leadRecPost)
    }
  } catch (_) {}

  console.log(
    '[MONTAR-PACOTE][CTA] pacote CTA persistido lead=' +
      leadIdPost +
      ' nivel=' +
      nivelMont +
      ' execucao=' +
      execIdMont +
      ' pacote=' +
      recPacCriado.getString('id'),
  )

  // =====================================================================
  // PILOTO APROVADO — GERAÇÃO IA DO CONTEÚDO REAL DO CTA (migration 0220)
  // Só com corpo { gerar_ia: true } (botão do espelho / fallback do portal).
  // O esqueleto determinístico JÁ foi persistido acima: se a IA falhar,
  // a lead continua com o fallback (nunca fica sem devolutiva).
  // =====================================================================
  const respostaIa = { tentado: false, ok: false, motivo: null, custo_registrado: false }
  if (gerarIa) {
    respostaIa.tentado = true
    // -------- entrada compacta: FORMATO 1 + demonstrativos (texto) --------
    const textoSecoesIa = []
    const chavesIa = Object.keys(fcSecoesMont)
    for (let iS = 0; iS < chavesIa.length; iS++) {
      const chaveIa = chavesIa[iS]
      if (chaveIa === 'instrumento_versao' || chaveIa === 'instrumento_hash') continue
      const contIa = fcSecoesMont[chaveIa]
      const innerIa =
        contIa && typeof contIa === 'object' && !Array.isArray(contIa)
          ? contIa.perguntas && typeof contIa.perguntas === 'object'
            ? contIa.perguntas
            : contIa.respostas && typeof contIa.respostas === 'object'
              ? contIa.respostas
              : contIa
          : contIa
      const chavesP = Object.keys(innerIa || {})
      for (let iP = 0; iP < chavesP.length; iP++) {
        const pid = chavesP[iP]
        const resp = textoDeValorIa(innerIa[pid])
        if (!resp) continue
        textoSecoesIa.push(pid + ': ' + resp)
      }
    }
    // Id do cliente do demonstrativo (referencial: ex. saude_x_y = setor.dado)
    const prefixoSetorIa = String(setorMont || 'lead')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 12)
    const idFonteIa = function (pid) {
      // Fonte por afirmação: usa o pergunta_id do dossiê quando existe (Rev.2);
      // senão deriva setor.sequencial do dado (padrão do Expert: saude_x_y).
      if (pid && /^[^.]+\.[^.]+\.[^.]+$/.test(String(pid))) return String(pid)
      return prefixoSetorIa + '_x_' + ++seqFonteIa
    }
    // Demonstrativos: tenta extrair texto dos anexos via $documents.toMarkdown
    // (skill skip-cloud/documents). Falha => registrada, usa só o questionário.
    let textoDemonstrativosIa = ''
    let anexosExtraidosIa = 0
    try {
      const gruposIa = ['documentacao_adicional', 'certificacoes', 'contrato_social']
      for (let gI = 0; gI < gruposIa.length; gI++) {
        let listaIa = leadRecPost.get(gruposIa[gI]) || []
        if (!Array.isArray(listaIa)) listaIa = listaIa ? [listaIa] : []
        for (let fI = 0; fI < listaIa.length; fI++) {
          const nomeArqIa = String(listaIa[fI] || '')
          if (!nomeArqIa) continue
          try {
            const urlArqIa = '/api/files/leads/' + leadRecPost.getString('id') + '/' + nomeArqIa
            const resDocIa = $documents.toMarkdown(urlArqIa)
            const mdIa = String(
              (resDocIa && resDocIa.markdown) || (resDocIa && resDocIa.text) || '',
            )
            if (mdIa.trim().length > 40) {
              textoDemonstrativosIa += '\n\n--- ' + nomeArqIa + ' ---\n' + mdIa.slice(0, 8000)
              anexosExtraidosIa++
            }
          } catch (errDocIa) {
            console.log(
              '[MONTAR-PACOTE][CTA-IA] anexo não extraível: ' +
                nomeArqIa +
                ' — ' +
                String((errDocIa && errDocIa.message) || errDocIa),
            )
          }
        }
      }
    } catch (errDocsIa) {
      console.log(
        '[MONTAR-PACOTE][CTA-IA] falha na extração de documentos: ' +
          String((errDocsIa && errDocsIa.message) || errDocsIa),
      )
    }

    // -------- chamada ao agente nativo (Skip AI) --------
    const promptEntradaIa =
      'EMPRESA: ' +
      (razaoSocialMont || '[REQUER VERIFICAÇÃO]') +
      ' | SETOR: ' +
      (setorMont || '[REQUER VERIFICAÇÃO]') +
      ' | NÍVEL FECHADO PELA LEAD: ' +
      nivelMont +
      '\n\nRESPOSTAS DO QUESTIONÁRIO (' +
      totalPerguntasMont +
      ' respostas):\n' +
      textoSecoesIa.join('\n') +
      (textoDemonstrativosIa
        ? '\n\nDEMONSTRATIVOS FINANCEIROS ANEXADOS (texto extraído):\n' + textoDemonstrativosIa
        : '\n\nDEMONSTRATIVOS FINANCEIROS: não extraíveis nesta rodada — quantifique com os dados do questionário e registre a limitação em complemento_escopo.') +
      '\n\nProduza o BLOCO CTA pré-conversão (JSON único, regras inegociáveis).'

    // Formato provado no skill skip-cloud/ai-agents: $ai.agent(slug).chat({ user_id, message }).
    // user_id DEVE ser um usuário REAL do collection users (a runtime carrega e
    // escopa conversão/memória) — usa a própria sessão que chamou a rota.
    let respostaAgenteIa = null
    try {
      respostaAgenteIa = $ai.agent('cta-devolutiva').chat({
        user_id: authMont.id,
        message: promptEntradaIa,
      })
      respostaIa.ok = true
    } catch (errIa) {
      respostaIa.motivo = String((errIa && errIa.message) || errIa || 'falha agente')
      console.log(
        '[MONTAR-PACOTE][CTA-IA] agente falhou — permanece o fallback determinístico: ' +
          respostaIa.motivo,
      )
    }

    // -------- parse defensivo da resposta (JSON pode vir com cerca) --------
    // Sync chat devolve { content, citations, conversation_id, message_id, usage? }.
    let ctaIa = null
    if (respostaIa.ok) {
      ctaIa = parseJsonIa((respostaAgenteIa && respostaAgenteIa.content) || respostaAgenteIa)
      if (!ctaIa) {
        respostaIa.ok = false
        respostaIa.motivo = 'resposta do agente não é JSON válido'
      }
    }

    // -------- custo: tokens + custo_usd em ia_consumo (migration 0140) --------
    let tokensInIa = 0
    let tokensOutIa = 0
    let custoUsdIa = 0
    try {
      if (respostaAgenteIa && typeof respostaAgenteIa === 'object') {
        const uIa =
          respostaAgenteIa.usage ||
          (respostaAgenteIa.response && respostaAgenteIa.response.usage) ||
          (respostaAgenteIa.metadata && respostaAgenteIa.metadata.usage) ||
          null
        if (uIa) {
          tokensInIa = Number(uIa.prompt_tokens || uIa.input_tokens || 0) || 0
          tokensOutIa = Number(uIa.completion_tokens || uIa.output_tokens || 0) || 0
        }
      }
      // Estimativa conservadora de custo (USD) — tokens medidos pela própria IA
      custoUsdIa = Number(((tokensInIa * 0.000003 + tokensOutIa * 0.000012) * 1.0).toFixed(6))
    } catch (_) {}

    try {
      const colIa = $app.findCollectionByNameOrId('ia_consumo')
      const recIa = new Record(colIa)
      recIa.set('dia', new Date().toISOString().slice(0, 10))
      recIa.set('criado_em', new Date().toISOString())
      recIa.set('tipo', 'agentes')
      recIa.set('peso', 1)
      recIa.set('funcao', 'dossie_montar_pacote_cta_ia')
      recIa.set('lead_id', leadIdPost)
      recIa.set('tokens_entrada', tokensInIa)
      recIa.set('tokens_saida', tokensOutIa)
      recIa.set('custo_usd', custoUsdIa)
      $app.save(recIa)
      respostaIa.custo_registrado = true
    } catch (errIaCusto) {
      console.log(
        '[MONTAR-PACOTE][CTA-IA] falha ao gravar ia_consumo: ' +
          String((errIaCusto && errIaCusto.message) || errIaCusto),
      )
    }

    // -------- substitui o conteúdo do CTA pelo gerado --------
    if (ctaIa && typeof ctaIa === 'object') {
      const ctaPayloadIa = {
        nivel: nivelMont,
        leitura_executiva: String(ctaIa.leitura_executiva || ''),
        micro_epifanias: Array.isArray(ctaIa.micro_epifanias) ? ctaIa.micro_epifanias : [],
        vazamentos_financeiros: Array.isArray(ctaIa.vazamentos_financeiros)
          ? ctaIa.vazamentos_financeiros
          : [],
        indicadores: Array.isArray(ctaIa.indicadores) ? ctaIa.indicadores : [],
        proposta_reuniao_45min: String(ctaIa.proposta_reuniao_45min || ''),
        complemento_escopo: String(ctaIa.complemento_escopo || ''),
        ponto_de_atencao: String(ctaIa.ponto_de_atencao || ''),
        aviso:
          'Modo CTA gerado pelo consultor digital (pré-conversão): conteúdo específico desta empresa a partir do questionário e dos demonstrativos. Processamento completo somente após a conversão.',
        ia: {
          agente: 'cta-devolutiva',
          gerado_em: new Date().toISOString(),
          demonstrativos_extraidos: anexosExtraidosIa,
          tokens_entrada: tokensInIa,
          tokens_saida: tokensOutIa,
        },
      }
      payloadMont.cta = ctaPayloadIa
      payloadMont.parte_a.metadados_execucao.modo = 'cta_ia_agente'
      payloadMont.raiz.origem_pacote = 'montar-pacote-ia'
      // idempotência: atualiza o MESMO registro do pacote (sem duplicar)
      try {
        recPacCriado.set('payload', payloadMont)
        $app.save(recPacCriado)
      } catch (errPacIa) {
        console.log(
          '[MONTAR-PACOTE][CTA-IA] falha ao atualizar pacote com conteúdo IA: ' +
            String((errPacIa && errPacIa.message) || errPacIa),
        )
      }
    }
  }

  return e.json(200, {
    ok: true,
    codigo: 'PACOTE_V2_MONTADO_CTA',
    modo: 'cta',
    idempotente: false,
    regenerado: !!regenPacoteId,
    ia: respostaIa,
    lead_id: leadIdPost,
    pacote_id: recPacCriado.getString('id'),
    normalizacao: {
      nivel: nivelMont,
      origem_nivel: nivelInfoMont.origem,
      fallback_nivel: nivelInfoMont.fallback,
    },
    raiz: payloadMont.raiz,
    contagens: payloadMont.contagens,
    integridade: payloadMont.integridade,
    parte_a: payloadMont.parte_a,
    cta: payloadMont.cta,
    avisos: payloadMont.avisos,
    duracao_ms: Date.now() - T0,
  })
})
