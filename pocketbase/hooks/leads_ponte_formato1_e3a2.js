/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A ITEM (iv) — PONTE SITE → FORMATO 1 POR HOOK DE REGISTRO (CS-65 / CS-62)
 * Data: 24/11/2026 · Estado de referência: v0.0.241 (c18fa58)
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
 *       id da lead e motivo, registro em logs_auditoria (action E3A2_PONTE_F1)
 *       e best-effort origem='falha_conversao' na lead. Vedado gravar Formato 1
 *       incompleto — a validação do core continua acusando FORMATO1_AUSENTE.
 *   (f) Rastreabilidade: campo origem da lead recebe 'convertido',
 *       'ja_formato1' ou 'falha_conversao'.
 *
 * Etapa 0(d) — DECISÃO DECLARADA: a migration 0123 já possui a lógica de
 * conversão correta e reutilizável (converterSiteParaFormato1E3A2, provada no
 * backfill de 20/11 22:59). O escopo desta rodada foi REDUZIDO a reaplicá-la:
 * a função abaixo é réplica inline da migration 0123 (require() entre hooks
 * falha na JSVM; globalThis do boot não é herdado como referência — Lições 1 e
 * 13; padrão validado no CS-70-FIX v0.0.241). Nada é herdado de formato1_conv.js.
 *
 * VEDAÇÕES: não chama IA, não executa montagem, não altera
 * dossie_montar_pacote_core.js nem qualquer lógica de montagem.
 *
 * NOTA: já existe outro hook na collection leads (dossie_montar_pacote_evento.js,
 * onRecordAfterUpdateSuccess — gatilho de montagem por evento). Este arquivo NÃO
 * o substitui: evento AFTER de modelo ≠ hook de requisição BEFORE — papéis
 * distintos, sem sobreposição.
 */

// ---------- Registro em globalThis (padrão CS-70-FIX: funções atribuídas em
// globalThis no boot, acessadas por globalThis DENTRO do callback — top-level
// declarations não são visíveis no callback da JSVM) ----------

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
  const P = typeof globalThis !== 'undefined' ? globalThis.$ponteFormato1E3A2 : null
  if (!P || !P.chavesFormato1Presentes || !P.converterSiteParaFormato1 || !P.lerJsonCampo) {
    console.log(
      '[E3A2_PONTE_F1] helpers globalThis ausentes — escrita segue SEM conversão, lead=' +
        (e.record && e.record.id),
    )
    return e.next()
  }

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
      lg.set('user', globalThis.INSTRUMENTACAO_USER_ID || '4ttxs3b1k4kmu8l')
      lg.set('action', 'E3A2_PONTE_F1')
      lg.set('resource', 'falha_conversao')
      lg.set('details', JSON.stringify({ lead_id: leadId, codigo_erro: codigo, motivo: motivo }))
      $app.save(lg)
    } catch (errLogF) {
      console.log('[E3A2_PONTE_F1] falha ao gravar logs_auditoria: ' + (errLogF && errLogF.message))
    }
    try {
      const leadFalha = $app.findRecordById('leads', leadId)
      leadFalha.set('origem', 'falha_conversao')
      $app.save(leadFalha)
    } catch (errOrig) {
      console.log(
        '[E3A2_PONTE_F1] falha ao gravar origem=falha_conversao: ' + (errOrig && errOrig.message),
      )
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
    const dc = P.lerJsonCampo(rec, 'dados_completos')

    // (c) IDEMPOTÊNCIA — Formato 1 válido não é reconversível.
    if (dc && P.chavesFormato1Presentes(dc)) {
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

    const res = P.converterSiteParaFormato1(bruto, contexto)
    if (!res.ok) {
      abortarConversao(leadId, res.codigo_erro || 'CONVERSAO_FALHOU', res.motivo || 'sem motivo')
    }
    if (!res.formato1 || !P.chavesFormato1Presentes(res.formato1)) {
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
    let respostasObj = P.lerJsonCampo(rec, 'respostas')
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
    // (e) qualquer falha não capturada também aborta a escrita (vedado seguir
    // com promoção não convertida). BadRequestError do aborto passa íntegro.
    if (!errPonte || typeof errPonte.status !== 'number') {
      console.log(
        '[E3A2_PONTE_F1] exceção no hook: ' + ((errPonte && errPonte.message) || String(errPonte)),
      )
    }
    throw errPonte
  }
  return e.next()
}, 'leads')
