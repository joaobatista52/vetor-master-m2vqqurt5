/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A ITEM (iv) — PONTE SITE → FORMATO 1 POR HOOK DE REGISTRO (CS-65 / CS-62)
 * Data: 24/11/2026 · Estado de referência: v0.0.241 (c18fa58)
 * CORREÇÃO E3-A (24/11/2026, ref. v0.0.245): replicação INLINE VERDADEIRA —
 * callbacks de hook rodam em VM re-vinculada na JSVM e NÃO herdam referências
 * do carregamento do módulo (prova: 24/11 20:28:33.865 e 20:38:11.526, log
 * "[E3A2_PONTE_F1] helpers globalThis ausentes"). Os utilitários de conversão
 * foram movidos para DENTRO do corpo do callback (escopo local, ZERO leitura de
 * globalThis) e a guarda passou de FAIL-OPEN para FAIL-CLOSED: promoção para
 * 'novo' sem conversão ou sem as 4 chaves é ABORTADA com erro 400 (id da lead +
 * motivo) e registro em logs_auditoria (ação E3A2_PONTE_F1).
 *
 * POR QUÊ: a promoção de uma lead do site para status 'novo' é escrita direta de
 * SDK em quatro handlers de frontend (auditoria CLOSE-8F-12) e NÃO existe um
 * ponto único de promoção. O único ponto único que a arquitetura oferece é o
 * hook de REGISTRO onRecordUpdateRequest (PocketBase v0.23+; o antigo
 * onRecordBeforeUpdateRequest foi renomeado) — dispara para qualquer escrita
 * que passe pela API, venha de qual handler vier.
 *
 * O QUE FAZ (regras do comando, Etapa 1):
 *   (b) Disparo: escrita em leads cujo status é 'novo' E dados_completos não
 *       está em FORMATO 1 válido (4 chaves: dossie, cliente, secoes, anexos).
 *   (c) Idempotência: se dados_completos já tem as 4 chaves, NADA em
 *       dados_completos/respostas é alterado — a escrita segue intacta; grava
 *       apenas origem='ja_formato1' (rastreabilidade, regra (f)).
 *   (d) Preservação: antes de gravar o convertido, o payload bruto anterior é
 *       preservado em respostas.payload_original_site — SE respostas já tem
 *       conteúdo (questionário), o bruto é ADICIONADO como chave nova dentro de
 *       respostas, sem destruir o questionário (lição 8F-9: a migration 0123 só
 *       preservava com respostas vazio e a preservação nunca disparou).
 *   (e) Aborto: conversão falha ou não produz as 4 chaves → BadRequestError
 *       (a escrita da promoção é abortada com erro de API 400), console.log com
 *       id da lead e motivo, registro em logs_auditoria (action E3A2_PONTE_F1).
 *       Vedado gravar Formato 1 incompleto — a validação do core continua
 *       acusando FORMATO1_AUSENTE. A lead NÃO recebe escrita extra no caminho
 *       de falha (vedação: não alterar dado de lead alguma; evita reentrância
 *       do mesmo hook com status ainda 'novo').
 *   (f) Rastreabilidade: campo origem da lead recebe 'convertido' ou
 *       'ja_formato1' (caminho de sucesso/idempotência apenas).
 *
 * Etapa 0(d) — DECISÃO DECLARADA: a migration 0123 já possui a lógica de
 * conversão correta e reutilizável (converterSiteParaFormato1E3A2, provada no
 * backfill de 20/11 22:59). O escopo desta rodada foi REDUZIDO a reaplicá-la:
 * a função abaixo é réplica inline da migration 0123 (require() entre hooks
 * falha na JSVM; o canal global do boot não é herdado como referência — Lições 1 e
 * 13; padrão validado no CS-70-FIX v0.0.241). Nada é herdado de formato1_conv.js.
 *
 * BLOCO DE ATRIBUIÇÃO INICIAL MANTIDO (Etapa 1c — declaratório): nenhum outro
 * arquivo lê $ponteFormato1E3A2 ou PONTE_FORMATO1_E3A2_VERSAO (grep em
 * pocketbase/ retorna apenas este arquivo), portanto o bloco NÃO tem
 * dependências externas — mantido apenas como espelho documental da rotina
 * replicada, e NÃO é mais usado pelo callback (que agora resolve por escopo
 * local). Nenhuma alteração de comportamento decorre dele.
 *
 * VEDAÇÕES: não chama IA, não executa montagem, não altera
 * dossie_montar_pacote_core.js nem qualquer lógica de montagem.
 *
 * NOTA: já existe outro hook na collection leads (dossie_montar_pacote_evento.js,
 * onRecordAfterUpdateSuccess — gatilho de montagem por evento). Este arquivo NÃO
 * o substitui: evento AFTER de modelo ≠ hook de requisição BEFORE — papéis
 * distintos, sem sobreposição.
 */

// ---------- Bloco de atribuição inicial MANTIDO (ver cabeçalho, Etapa 1c): ----------
// sem leitores externos, mantido como espelho documental; o callback abaixo não o usa.

globalThis.PONTE_FORMATO1_E3A2_VERSAO = 'E3A2-PONTE-1.0'

globalThis.$ponteFormato1E3A2 = (function () {
  const CHAVES = ['dossie', 'cliente', 'secoes', 'anexos']
  const CHAVES_NAO_SECAO = [
    'autorizacao_devolutiva',
    'cadastro',
    'dossie',
    'cliente',
    'secoes',
    'anexos',
    'metadados',
    'meta',
    'consentimento_lgpd',
    'membro_fundador',
  ]

  // Na JSVM, campos JSON lidos do banco chegam às vezes como BYTES UTF-8 crus.
  function decodificarJsonBytes(v) {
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

  function lerJsonCampo(rec, nome) {
    try {
      const v = rec.get(nome)
      if (v && typeof v === 'string') {
        try {
          return JSON.parse(v)
        } catch (_) {
          return null
        }
      }
      if (v && typeof v === 'object') {
        if (typeof v.length === 'number') return decodificarJsonBytes(v)
        return v
      }
    } catch (_) {}
    return null
  }

  function chavesFormato1Presentes(dc) {
    return dc && typeof dc === 'object' && !Array.isArray(dc)
      ? CHAVES.every((c) => dc[c] !== undefined && dc[c] !== null)
      : false
  }

  // RÉPLICA INLINE da converterSiteParaFormato1E3A2 da migration 0123
  // (Etapa 0(d) — decisão declarada: reaplicação da lógica provada).
  function converterSiteParaFormato1(payload, contexto) {
    const ctx = contexto || {}
    const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}

    function str(v) {
      return v === undefined || v === null || typeof v === 'object' ? '' : String(v)
    }
    function obj(v) {
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
    }

    const cadastro = obj(p.cadastro)
    const meta = obj(p.metadados || p.meta)

    const dossie = {
      id: str(p.id_dossie || meta.dossie_id || p.site_lead_id || ctx.site_lead_id),
      protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
      criado_em: str(p.site_created || p.criado_em || ctx.site_created),
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
    }

    const cliente = {
      razao_social: str(cadastro.empresa || p.razao_social || ctx.razao_social),
      cnpj: str(cadastro.cnpj || p.cnpj || ctx.cnpj),
      respondente: str(
        cadastro.nome || p.nome_completo || p.responsavel_envio || ctx.nome_completo,
      ),
      cargo: str(cadastro.cargo || p.cargo || ctx.cargo),
      email: str(cadastro.email || p.email || ctx.email),
      whatsapp: str(cadastro.whatsapp || p.whatsapp || ctx.whatsapp),
      setor: str(p.setor || ctx.setor),
      segmento: str(p.segmento || ctx.segmento),
      autorizacao_devolutiva: str(p.autorizacao_devolutiva || ctx.autorizacao_devolutiva),
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
      versao_questionario: str(p.versao_questionario || meta.versao_questionario || 'V7.2'),
    }

    const secoes = {}
    const chavesPayload = Object.keys(p)
    for (let i = 0; i < chavesPayload.length; i++) {
      const chave = chavesPayload[i]
      if (CHAVES_NAO_SECAO.indexOf(chave) !== -1) continue
      const conteudo = p[chave]
      if (conteudo === undefined || conteudo === null) continue
      if (
        typeof conteudo === 'object' &&
        !Array.isArray(conteudo) &&
        Object.keys(conteudo).length === 0
      )
        continue
      secoes[chave] = conteudo
    }
    if (p.secoes && typeof p.secoes === 'object' && !Array.isArray(p.secoes)) {
      const chavesS = Object.keys(p.secoes)
      for (let j = 0; j < chavesS.length; j++) {
        secoes[chavesS[j]] = p.secoes[chavesS[j]]
      }
    }
    if (Object.keys(secoes).length === 0) {
      return {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_VAZIAS',
        motivo: 'Payload do site sem nenhuma seção de questionário reconhecível.',
      }
    }

    const anexos = {
      demonstrativos_financeiros: Array.isArray(p.demonstrativos)
        ? p.demonstrativos
        : Array.isArray(ctx.documentacao_adicional)
          ? ctx.documentacao_adicional
          : [],
      relatorios_gerenciais: Array.isArray(p.relatorios)
        ? p.relatorios
        : Array.isArray(ctx.certificacoes)
          ? ctx.certificacoes
          : [],
      sociedade_complementares: Array.isArray(p.complementares)
        ? p.complementares
        : Array.isArray(ctx.contrato_social)
          ? ctx.contrato_social
          : [],
    }

    return {
      ok: true,
      formato1: { dossie: dossie, cliente: cliente, secoes: secoes, anexos: anexos },
    }
  }

  return {
    CHAVES: CHAVES,
    lerJsonCampo: lerJsonCampo,
    chavesFormato1Presentes: chavesFormato1Presentes,
    converterSiteParaFormato1: converterSiteParaFormato1,
  }
})()

// ---------------------- HOOK DE REGISTRO (BEFORE update, leads) ----------------------
// PocketBase v0.23+: onRecordBeforeUpdateRequest foi renomeado para
// onRecordUpdateRequest — dispara APÓS o carregamento dos dados da requisição e
// ANTES da validação/persistência do registro (mesma semântica do BEFORE).
onRecordUpdateRequest((e) => {
  // ---------- UTILITÁRIOS INLINE (Etapa 1 — replicação verdadeira) ----------
  // Réplicas EXATAS das funções do bloco de atribuição do carregamento (acima),
  // movidas para DENTRO do corpo do callback: callbacks de hook rodam em VM
  // re-vinculada na JSVM e NÃO herdam referências do carregamento do módulo
  // (causa-raiz provada em 24/11/2026 — as duas passadas às 20:28:33.865 e
  // 20:38:11.526 registraram helpers ausentes e a escrita seguiu SEM conversão).
  // Cada chamada aqui resolve por escopo local; nenhuma leitura do canal do boot
  // acontece dentro do callback (contagem de nomes globais no callback = 0).
  const CHAVES = ['dossie', 'cliente', 'secoes', 'anexos']
  const CHAVES_NAO_SECAO = [
    'autorizacao_devolutiva',
    'cadastro',
    'dossie',
    'cliente',
    'secoes',
    'anexos',
    'metadados',
    'meta',
    'consentimento_lgpd',
    'membro_fundador',
  ]

  // Na JSVM, campos JSON lidos do banco chegam às vezes como BYTES UTF-8 crus.
  function decodificarJsonBytes(v) {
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

  function lerJsonCampo(rec, nome) {
    try {
      const v = rec.get(nome)
      if (v && typeof v === 'string') {
        try {
          return JSON.parse(v)
        } catch (_) {
          return null
        }
      }
      if (v && typeof v === 'object') {
        if (typeof v.length === 'number') return decodificarJsonBytes(v)
        return v
      }
    } catch (_) {}
    return null
  }

  function chavesFormato1Presentes(dc) {
    return dc && typeof dc === 'object' && !Array.isArray(dc)
      ? CHAVES.every((c) => dc[c] !== undefined && dc[c] !== null)
      : false
  }

  // RÉPLICA INLINE da converterSiteParaFormato1E3A2 da migration 0123
  // (mesma rotina do bloco de carregamento — regras de conversão INTACTAS).
  function converterSiteParaFormato1(payload, contexto) {
    const ctx = contexto || {}
    const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}

    function str(v) {
      return v === undefined || v === null || typeof v === 'object' ? '' : String(v)
    }
    function obj(v) {
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
    }

    const cadastro = obj(p.cadastro)
    const meta = obj(p.metadados || p.meta)

    const dossie = {
      id: str(p.id_dossie || meta.dossie_id || p.site_lead_id || ctx.site_lead_id),
      protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
      criado_em: str(p.site_created || p.criado_em || ctx.site_created),
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
    }

    const cliente = {
      razao_social: str(cadastro.empresa || p.razao_social || ctx.razao_social),
      cnpj: str(cadastro.cnpj || p.cnpj || ctx.cnpj),
      respondente: str(
        cadastro.nome || p.nome_completo || p.responsavel_envio || ctx.nome_completo,
      ),
      cargo: str(cadastro.cargo || p.cargo || ctx.cargo),
      email: str(cadastro.email || p.email || ctx.email),
      whatsapp: str(cadastro.whatsapp || p.whatsapp || ctx.whatsapp),
      setor: str(p.setor || ctx.setor),
      segmento: str(p.segmento || ctx.segmento),
      autorizacao_devolutiva: str(p.autorizacao_devolutiva || ctx.autorizacao_devolutiva),
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
      versao_questionario: str(p.versao_questionario || meta.versao_questionario || 'V7.2'),
    }

    const secoes = {}
    const chavesPayload = Object.keys(p)
    for (let i = 0; i < chavesPayload.length; i++) {
      const chave = chavesPayload[i]
      if (CHAVES_NAO_SECAO.indexOf(chave) !== -1) continue
      const conteudo = p[chave]
      if (conteudo === undefined || conteudo === null) continue
      if (
        typeof conteudo === 'object' &&
        !Array.isArray(conteudo) &&
        Object.keys(conteudo).length === 0
      )
        continue
      secoes[chave] = conteudo
    }
    if (p.secoes && typeof p.secoes === 'object' && !Array.isArray(p.secoes)) {
      const chavesS = Object.keys(p.secoes)
      for (let j = 0; j < chavesS.length; j++) {
        secoes[chavesS[j]] = p.secoes[chavesS[j]]
      }
    }
    if (Object.keys(secoes).length === 0) {
      return {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_VAZIAS',
        motivo: 'Payload do site sem nenhuma seção de questionário reconhecível.',
      }
    }

    const anexos = {
      demonstrativos_financeiros: Array.isArray(p.demonstrativos)
        ? p.demonstrativos
        : Array.isArray(ctx.documentacao_adicional)
          ? ctx.documentacao_adicional
          : [],
      relatorios_gerenciais: Array.isArray(p.relatorios)
        ? p.relatorios
        : Array.isArray(ctx.certificacoes)
          ? ctx.certificacoes
          : [],
      sociedade_complementares: Array.isArray(p.complementares)
        ? p.complementares
        : Array.isArray(ctx.contrato_social)
          ? ctx.contrato_social
          : [],
    }

    return {
      ok: true,
      formato1: { dossie: dossie, cliente: cliente, secoes: secoes, anexos: anexos },
    }
  }

  // ---------- FALHA FECHADA (Etapa 2): critérios de saída do callback ----------
  // ÚNICAS saídas silenciosas permitidas: (1) escrita que não promove para
  // 'novo' (verificada logo abaixo); (2) lead já com as 4 chaves (idempotência).
  // Se a rotina de conversão não estiver disponível, ou não produzir as 4
  // chaves, ou levantar exceção em qualquer ponto, a escrita de promoção é
  // ABORTADA com erro 400 contendo o id da lead e o motivo, com registro em
  // logs_auditoria (ação E3A2_PONTE_F1). VEDADO seguir sem conversão.

  function abortarConversao(leadId, codigo, motivo) {
    // (e) Aborto com rastreabilidade: log + logs_auditoria + origem + erro 400.
    console.log(
      '[E3A2_PONTE_F1] ABORTO DA ESCRITA: lead=' +
        leadId +
        ' codigo=' +
        codigo +
        ' motivo=' +
        motivo,
    )
    try {
      const col = $app.findCollectionByNameOrId('logs_auditoria')
      const lg = new Record(col)
      // Etapa 1: resolução por escopo local — id do usuário de serviço fixo do
      // projeto (mesmo valor do fallback anterior, sem leitura do canal do boot).
      lg.set('user', '4ttxs3b1k4kmu8l')
      lg.set('action', 'E3A2_PONTE_F1')
      lg.set('resource', 'falha_conversao')
      lg.set('details', JSON.stringify({ lead_id: leadId, codigo_erro: codigo, motivo: motivo }))
      $app.save(lg)
    } catch (errLogF) {
      console.log('[E3A2_PONTE_F1] falha ao gravar logs_auditoria: ' + (errLogF && errLogF.message))
    }
    throw new BadRequestError(
      'FORMATO1_CONVERSAO_FALHOU_E3A2 — lead=' + leadId + ' — ' + codigo + ': ' + motivo,
    )
  }

  try {
    const rec = e.record
    const statusNovo = String(rec.get('status') || '')
    if (statusNovo !== 'novo') return e.next()

    const leadId = rec.id

    // FALHA FECHADA — disponibilidade da rotina de conversão verificada DENTRO
    // do fluxo de promoção (só escritas para 'novo' chegam aqui): se qualquer
    // utilitário não estiver disponível, ABORTO com erro 400 e rastreabilidade
    // (nunca seguir sem conversão — guarda antiga era fail-open).
    if (
      typeof converterSiteParaFormato1 !== 'function' ||
      typeof lerJsonCampo !== 'function' ||
      typeof chavesFormato1Presentes !== 'function'
    ) {
      abortarConversao(
        leadId,
        'CONVERSAO_INDISPONIVEL',
        'Rotina de conversão site→Formato 1 indisponível dentro do hook — promoção para status novo abortada (falha fechada). Nenhuma lead atravessa sem Formato 1.',
      )
    }

    const dc = lerJsonCampo(rec, 'dados_completos')

    // (c) IDEMPOTÊNCIA — Formato 1 válido não é reconversível (saída silenciosa
    // permitida pela falha fechada: lead já com as 4 chaves).
    if (dc && chavesFormato1Presentes(dc)) {
      if (String(rec.get('origem') || '') !== 'ja_formato1') {
        rec.set('origem', 'ja_formato1')
      }
      return e.next()
    }

    // (b) Promoção para 'novo' com payload bruto → converter.
    const bruto = dc || {}
    const contexto = {
      site_lead_id: String(rec.get('site_lead_id') || ''),
      protocolo: String(rec.get('protocolo') || ''),
      site_created: String(rec.get('site_created') || ''),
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
      documentacao_adicional: rec.get('documentacao_adicional'),
      certificacoes: rec.get('certificacoes'),
      contrato_social: rec.get('contrato_social'),
    }

    // E3-A CORREÇÃO DA FONTE (25/11/2026, ref. v0.0.246) — campo 'respostas' como
    // FONTE ADICIONAL de seções, acionada SOMENTE quando a varredura de
    // dados_completos resultar em ZERO seções (dados_completos permanece fonte
    // primária; leads com questionário em dados_completos: comportamento INALTERADO).
    // Recorte EXPLÍCITO por PADRÃO DE NOME (prova Etapa 1: beatekteste2026 59 chaves
    // e Aurora Trading t8zia1qyovt9cof 71 chaves — mesma fronteira em ambas):
    // chave de questionário = contém DOIS grupos numéricos separados por underscore
    // (/_\d+_\d+/ → ex. industria_1_1); caso contrário é chave de controle
    // (industria_cargo, industria_cnpj, industria_data, industria_razaoSocial,
    // industria_respondente, industria_segmento, industria_segmentoOutro).
    // VEDADO exclusão negativa pura sobre respostas (defeito apontado na rodada
    // anterior: chaves de formulário virariam seções falsas sem erro).
    let res = converterSiteParaFormato1(bruto, contexto)
    if (!res.ok && res.codigo_erro === 'FORMATO1_SECOES_VAZIAS') {
      const respostasFonte = lerJsonCampo(rec, 'respostas')
      const respObj =
        respostasFonte &&
        typeof respostasFonte === 'object' &&
        !Array.isArray(respostasFonte) &&
        Object.keys(respostasFonte).length > 0
          ? respostasFonte
          : null
      if (respObj) {
        // Recorte: somente chaves de questionário (padrão _\d+_\d+) viram seções,
        // preservadas como vierem (valores do campo são strings).
        const secoesRecorte = {}
        const chavesResp = Object.keys(respObj)
        for (let r = 0; r < chavesResp.length; r++) {
          const chaveR = chavesResp[r]
          if (typeof chaveR !== 'string' || !/_\d+_\d+/.test(chaveR)) continue
          if (respObj[chaveR] === undefined || respObj[chaveR] === null) continue
          secoesRecorte[chaveR] = respObj[chaveR]
        }
        if (Object.keys(secoesRecorte).length === 0) {
          // Fallback acionado, campo presente e preenchido, NENHUMA chave passou no
          // recorte → código próprio, pela mesma rotina de falha fechada.
          abortarConversao(
            leadId,
            'FORMATO1_RESPOSTAS_SEM_SECOES',
            'Fallback ao campo respostas acionado (dados_completos sem seções): campo presente e preenchido, mas nenhuma chave passou no recorte de questionário (padrão _n_n) — promoção abortada (falha fechada).',
          )
        }
        // ≥1 seção do recorte → refazer a conversão com as seções substituídas
        // pelas do recorte, a partir do bruto (dc || {}), mantendo dossie/cliente/
        // anexos exatamente como a função já produz. CÓPIA do bruto: sem mutação
        // do objeto preservado em respostas.payload_original_site.
        const brutoComSecoes = Object.assign({}, bruto)
        brutoComSecoes.secoes = secoesRecorte
        const res2 = converterSiteParaFormato1(brutoComSecoes, contexto)
        if (res2.ok) {
          res = res2
        }
        // res2 falhou (não esperado com seções não vazias) → cai no aborto abaixo,
        // que mantém a falha fechada intacta.
      }
      // respostas vazio/ausente → mantém o aborto atual FORMATO1_SECOES_VAZIAS.
    }
    if (!res.ok) {
      abortarConversao(leadId, res.codigo_erro || 'CONVERSAO_FALHOU', res.motivo || 'sem motivo')
    }
    if (!res.formato1 || !chavesFormato1Presentes(res.formato1)) {
      abortarConversao(
        leadId,
        'FORMATO1_INCOMPLETO_POS_CONVERSAO',
        'Conversão produziu objeto sem as quatro chaves obrigatórias — vedado gravar parcial.',
      )
    }

    // (d) PRESERVAÇÃO DO BRUTO: se respostas já tem conteúdo (questionário), o
    // bruto é adicionado como chave payload_original_site DENTRO de respostas,
    // sem destruir o questionário (lição 8F-9). Se respostas está vazio, recebe
    // { payload_original_site: bruto } — mesmo destino da migration 0123.
    let respostasObj = lerJsonCampo(rec, 'respostas')
    if (!respostasObj || typeof respostasObj !== 'object' || Array.isArray(respostasObj)) {
      respostasObj = {}
    }
    if (respostasObj.payload_original_site === undefined) {
      respostasObj.payload_original_site = bruto
    }

    rec.set('dados_completos', JSON.stringify(res.formato1))
    rec.set('respostas', JSON.stringify(respostasObj))
    rec.set('origem', 'convertido')
    console.log(
      '[E3A2_PONTE_F1] convertido para FORMATO 1: lead=' +
        leadId +
        ' bruto preservado em respostas.payload_original_site',
    )
  } catch (errPonte) {
    // (e) FALHA FECHADA: qualquer exceção capturada em qualquer ponto da rotina
    // de conversão ABORTA a escrita — nunca continuidade (vedado seguir com
    // promoção não convertida). BadRequestError do aborto passa íntegro (já
    // registrou logs_auditoria); exceção NÃO prevista também é registrada em
    // logs_auditoria antes do relançamento, com o id da lead e o motivo.
    if (!errPonte || typeof errPonte.status !== 'number') {
      const motivoExcecao = (errPonte && errPonte.message) || String(errPonte)
      const leadIdExcecao = (typeof e !== 'undefined' && e.record && e.record.id) || '(sem id)'
      console.log('[E3A2_PONTE_F1] exceção no hook: ' + motivoExcecao)
      try {
        const colX = $app.findCollectionByNameOrId('logs_auditoria')
        const lgX = new Record(colX)
        lgX.set('user', '4ttxs3b1k4kmu8l')
        lgX.set('action', 'E3A2_PONTE_F1')
        lgX.set('resource', 'falha_conversao')
        lgX.set(
          'details',
          JSON.stringify({
            lead_id: leadIdExcecao,
            codigo_erro: 'EXCECAO_CONVERSAO',
            motivo: motivoExcecao,
          }),
        )
        $app.save(lgX)
      } catch (_) {}
    }
    throw errPonte
  }
  return e.next()
}, 'leads')
