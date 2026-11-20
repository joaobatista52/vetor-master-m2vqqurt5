/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F-8 — CONVERSÃO SITE → FORMATO 1 (função pura, sem I/O).
 *
 * GATE DE PUREZA (Etapa 0, comprovado na rodada): o handler POST
 * /backend/v1/dossie/normalizar em dossie_formato1.js usa $app
 * (ex.: "$app.findRecordById('leads', leadId)", linha ~79; "leadRec.get(...)"
 * nas linhas ~329/409-417) e NÃO contém conversão site→Formato 1 — ele apenas
 * valida/desmembra um Formato 1 já existente. Logo, não havia código a
 * "extrair": esta função foi ESCRITA a partir do contrato do Formato 1
 * documentado no cabeçalho de dossie_formato1.js (linhas 36-40) e na
 * validação do core (dossie_montar_pacote_core.js, linhas ~680-712).
 *
 * Contrato de entrada: payload bruto de lead do Site (chaves
 * "autorizacao_devolutiva", "cadastro", seções do questionário, anexos...).
 * Contrato de saída: FORMATO 1 = { dossie, cliente, secoes, anexos } —
 * exatamente as 4 chaves que o core exige, senão 422 FORMATO1_AUSENTE.
 *
 * VEDAÇÕES RESPEITADAS: sem $app, $ai, $http, $os, $security, sem banco,
 * sem IA, sem fetch. Transformação pura de JSON.
 */

function converterSiteParaFormato1E3A2(payload, contexto) {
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

  // ---- dossie ----
  const dossie = {
    id: str(p.id_dossie || meta.dossie_id || p.site_lead_id || ctx.site_lead_id),
    protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
    criado_em: str(p.site_created || p.criado_em || ctx.site_created),
    formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
  }

  // ---- cliente ----
  const cliente = {
    razao_social: str(cadastro.empresa || p.razao_social || ctx.razao_social),
    cnpj: str(cadastro.cnpj || p.cnpj || ctx.cnpj),
    respondente: str(cadastro.nome || p.nome_completo || p.responsavel_envio || ctx.nome_completo),
    cargo: str(cadastro.cargo || p.cargo || ctx.cargo),
    email: str(cadastro.email || p.email || ctx.email),
    whatsapp: str(cadastro.whatsapp || p.whatsapp || ctx.whatsapp),
    setor: str(p.setor || ctx.setor),
    segmento: str(p.segmento || ctx.segmento),
    autorizacao_devolutiva: str(p.autorizacao_devolutiva || ctx.autorizacao_devolutiva),
    formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
    versao_questionario: str(p.versao_questionario || meta.versao_questionario || 'V7.2'),
  }

  // ---- secoes ----
  // Copia toda seção de questionário presente no payload bruto (objeto
  // pergunta->resposta). Chaves de infraestrutura do site são excluídas.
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
  // Se o payload já trouxer "secoes" explícito, prevalece ele.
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

  // ---- anexos ----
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
    formato1: {
      dossie: dossie,
      cliente: cliente,
      secoes: secoes,
      anexos: anexos,
    },
  }
}

// Canal provado neste projeto: módulo empacotado num único pb.js pelo runtime
// Skip Cloud — registro em globalThis no BOOT (não visível dentro de callback,
// que roda em VM re-vinculada; callbacks devem replicar a lógica inline).
globalThis.FORMATO1_CONV = {
  converterSiteParaFormato1E3A2: converterSiteParaFormato1E3A2,
}
