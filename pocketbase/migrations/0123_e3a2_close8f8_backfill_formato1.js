/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F-8 — BACKFILL: conversão site → FORMATO 1 nas leads órfãs.
 *
 * Idempotente: seleciona leads cujo dados_completos NÃO tem as 4 chaves
 * dossie/cliente/secoes/anexos e cujo status NÃO é lista_espera/teste.
 * Aplica a conversão pura (mesma lógica de formato1_conv.js — replicada aqui
 * porque require() entre hooks falha na JSVM do Skip Cloud e globalThis do
 * boot não é visível em todos os contextos), grava o resultado em
 * dados_completos e PRESERVA o payload original em respostas.
 *
 * Se a conversão falhar em uma lead (ex.: seções vazias), a lead é IGNORADA
 * (registrada em retorno.conversao_falhas) e NÃO ganha Formato 1 inventado.
 *
 * Em banco vazio é no-op (não cria nada).
 */

migrate(
  (app) => {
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

    function decodificarJsonBytes0123(v) {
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
          if (typeof v.length === 'number') return decodificarJsonBytes0123(v)
          return v
        }
      } catch (_) {}
      return null
    }

    const leads = app.findRecordsByFilter('leads', 'status != ""', '-created', 500, 0)
    const retorno = { convertidas: [], ja_formato1: [], puladas_status: [], conversao_falhas: [] }

    for (let i = 0; i < leads.length; i++) {
      const lead = leads[i]
      const status = String(lead.getString('status') || '')
      if (status === 'lista_espera' || status === 'teste') {
        retorno.puladas_status.push(lead.getString('id'))
        continue
      }

      const dc = lerJsonCampo(lead, 'dados_completos')
      const temFormato1 =
        dc && typeof dc === 'object' && !Array.isArray(dc)
          ? CHAVES.every((c) => dc[c] !== undefined && dc[c] !== null)
          : false
      if (temFormato1) {
        retorno.ja_formato1.push(lead.getString('id'))
        continue
      }

      const contexto = {
        site_lead_id: lead.getString('site_lead_id'),
        protocolo: lead.getString('protocolo'),
        site_created: lead.getString('site_created'),
        formato_interesse: lead.getString('formato_interesse'),
        razao_social: lead.getString('razao_social'),
        cnpj: lead.getString('cnpj'),
        nome_completo: lead.getString('nome_completo'),
        cargo: lead.getString('cargo'),
        email: lead.getString('email'),
        whatsapp: lead.getString('whatsapp'),
        setor: lead.getString('setor'),
        segmento: lead.getString('segmento'),
        autorizacao_devolutiva: lead.getString('autorizacao_devolutiva'),
        documentacao_adicional: lead.get('documentacao_adicional'),
        certificacoes: lead.get('certificacoes'),
        contrato_social: lead.get('contrato_social'),
      }

      const res = converterSiteParaFormato1E3A2(dc || {}, contexto)
      if (!res.ok) {
        retorno.conversao_falhas.push({
          lead_id: lead.getString('id'),
          codigo_erro: res.codigo_erro,
          motivo: res.motivo,
        })
        continue
      }

      try {
        lead.set('dados_completos', JSON.stringify(res.formato1))
        // Preserva o payload original bruto em respostas (nada é perdido).
        if (!lerJsonCampo(lead, 'respostas')) {
          lead.set('respostas', JSON.stringify({ payload_original_site: dc || {} }))
        }
        app.save(lead)
        retorno.convertidas.push({
          lead_id: lead.getString('id'),
          razao_social: contexto.razao_social,
          chaves_antes: dc ? Object.keys(dc) : [],
          chaves_depois: CHAVES,
        })
      } catch (errSave) {
        retorno.conversao_falhas.push({
          lead_id: lead.getString('id'),
          codigo_erro: 'GRAVACAO_FALHOU',
          motivo: errSave && errSave.message ? errSave.message : String(errSave),
        })
      }
    }

    console.log('[E3-A-2-CLOSE-8F-8] backfill 0123:', JSON.stringify(retorno))
  },
  (app) => {
    // Down: no-op deliberado — a conversão não é destrutiva (original preservado).
  },
)
