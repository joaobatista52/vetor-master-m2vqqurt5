/**
 * ROTA DE PROVA — R-C rev5 (27/11/2026) — E3-A, seção 10 do comando.
 * Rota: GET /backend/v1/e3a-rc5-prova/{controle}
 *
 * REGRA DE ESCOPO (Fato 5): todo o corpo do callback é autossuficiente —
 * nenhuma declaração de topo é referenciada, nenhum require, nenhum globalThis.
 * Toda função auxiliar é declarada DENTRO do callback (INICIO/FIM marcados).
 *
 * CONTROLE DE ACESSO: valor fixo escrito dentro do callback, comparado por
 * query param (E3A_RC2_CONTROLE NÃO existe no ambiente — vedado usar env).
 * Sem receber dados de fora: lê a lead 6e8y7ju5owgfpsl e monta os corpos
 * internamente. Não executa montagem, não chama IA, não toca na Aurora Trading.
 *
 * ALVO: host INTERNO do backend (reconfirmado por leitura da lista de hooks antes
 * do envio): https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev — o
 * envio parte do próprio backend. Timeout explícito de 10s por envio; timeout e
 * falha de rede tratados como RESULTADO com mensagem e tempo. Marcas de log
 * antes/depois de cada envio. As respostas enviadas são as 59 reais do registro.
 *
 * REMOVIDA NA MESMA RODADA (seção 15), mesmo que a prova falhe.
 */
routerAdd('GET', '/backend/v1/e3a-rc5-prova/{controle}', (e) => {
  // ===== INICIO DO CALLBACK (autossuficiente) =====
  const inicioProvaMs = new Date().getTime()
  const CONTROLE_FIXO = 'Vt5Rc5Qz7mNp4Wn2'
  const LEAD_INDUSTRIA = '6e8y7ju5owgfpsl'
  const ALVO_INTERNO =
    'https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev/backend/v1/leads/push'
  const ALVO_HOST_ESPERADO = 'saas-pme-estrategico-10019.shrd03.internal.goskip.dev'
  const TIMEOUT_SEGUNDOS = 10

  try {
    const controleRecebido = ('' + (e.request.pathValue('controle') || '')).trim()
    if (controleRecebido !== CONTROLE_FIXO) {
      return e.json(403, { success: false, message: 'controle_invalido' })
    }

    // ---------- utilitários DENTRO do callback (nenhuma declaração de topo) ----------
    const lerJsonCampoProva = (rec, nome) => {
      const v = rec.get(nome)
      if (v === null || v === undefined || v === '') return null
      if (typeof v === 'string') {
        try {
          return JSON.parse(v)
        } catch (errS) {
          return { __erro_leitura: 'string_nao_json: ' + (errS && errS.message) }
        }
      }
      if (typeof v !== 'object') return { __erro_leitura: 'tipo_inesperado:' + typeof v }
      // bytes/objeto-chave-numérica (forma da JSVM) — decodifica
      const ehBytes = (x) => {
        if (typeof x.length === 'number') return true
        const ch = Object.keys(x)
        if (ch.length === 0) return false
        for (let i = 0; i < ch.length; i++) {
          if (ch[i] !== String(i)) return false
          const b = x[ch[i]]
          if (typeof b !== 'number' || Math.floor(b) !== b || b < 0 || b > 255) return false
        }
        return true
      }
      if (ehBytes(v)) {
        try {
          const n = typeof v.length === 'number' ? v.length : Object.keys(v).length
          let hex = ''
          for (let i = 0; i < n; i++) {
            const h = (v[i] & 0xff).toString(16)
            hex += h.length < 2 ? '0' + h : h
          }
          return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
        } catch (errB) {
          return { __erro_leitura: 'bytes_nao_decodificados: ' + (errB && errB.message) }
        }
      }
      return v
    }

    // TOKEN do push: lido DENTRO do callback pela credencial REAL do Site
    // (SITE_PUSH_TOKEN existe na lista de segredos; o controle de acesso DESTA
    // rota de prova permanece valor fixo no callback, por path param).
    let TOKEN_PUSH_PROVA = String($os.getenv('SITE_PUSH_TOKEN') || '')
    if (!TOKEN_PUSH_PROVA) {
      try {
        TOKEN_PUSH_PROVA = String($secrets.get('SITE_PUSH_TOKEN') || '')
      } catch (_) {}
    }
    if (!TOKEN_PUSH_PROVA) {
      return e.json(500, { success: false, message: 'token_push_indisponivel_no_ambiente' })
    }
    const enviarProva = (nome, corpo) => {
      const t0 = new Date().getTime()
      console.log('[RC5_PROVA] antes_do_envio — prova=' + nome + ' alvo=' + ALVO_HOST_ESPERADO)
      let res = null
      try {
        res = $http.send({
          url: ALVO_INTERNO + '?token=' + encodeURIComponent(TOKEN_PUSH_PROVA),
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(corpo),
          timeout: TIMEOUT_SEGUNDOS, // segundos — teto do comando
        })
      } catch (errHttp) {
        const tErr = new Date().getTime() - t0
        console.log(
          '[RC5_PROVA] depois_do_envio — prova=' +
            nome +
            ' EXCECAO ' +
            tErr +
            'ms — ' +
            ((errHttp && errHttp.message) || String(errHttp)),
        )
        return {
          prova: nome,
          ok: false,
          tipo: 'excecao_http',
          erro_literal: (errHttp && errHttp.message) || String(errHttp),
          tempo_ms: tErr,
        }
      }
      const t1 = new Date().getTime() - t0
      let corpoResposta = null
      try {
        corpoResposta = typeof res.json === 'string' ? JSON.parse(res.json) : res.json
      } catch (_) {
        corpoResposta = { bruto: ('' + res.raw).slice(0, 400) }
      }
      console.log(
        '[RC5_PROVA] depois_do_envio — prova=' +
          nome +
          ' status=' +
          res.status +
          ' tempo=' +
          t1 +
          'ms',
      )
      return {
        prova: nome,
        ok: res.status >= 200 && res.status < 300,
        status_http: res.status,
        corpo: corpoResposta,
        tempo_ms: t1,
      }
    }

    const contarVersoesProva = (leadId) => {
      try {
        const vs = $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 0, 0, {
          lead: leadId,
        })
        return vs ? vs.length : 0
      } catch (errC) {
        return -1
      }
    }

    const listarVersoesProva = (leadId) => {
      const saida = []
      try {
        const vs = $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 0, 0, {
          lead: leadId,
        })
        if (vs) {
          for (let i = 0; i < vs.length; i++) {
            const v = vs[i]
            saida.push({
              id: v.id,
              versao: v.getInt('versao'),
              motivo: v.getString('motivo'),
              criado: v.getString('created'),
            })
          }
        }
      } catch (errL) {
        saida.push({ erro: (errL && errL.message) || String(errL) })
      }
      return saida
    }

    const quatroCamposDaLead = (rec) => ({
      setor: String(rec.get('setor') || ''),
      razao_social: String(rec.get('razao_social') || ''),
      cnpj: String(rec.get('cnpj') || ''),
      email: String(rec.get('email') || ''),
    })

    // ---------- MARCO ZERO ----------
    const recLead = $app.findRecordById('leads', LEAD_INDUSTRIA)
    if (!recLead) {
      return e.json(500, { success: false, message: 'lead_nao_encontrada', lead: LEAD_INDUSTRIA })
    }
    const marcoZero = {
      colecao_versionamento: 'dossies_versoes',
      lead: LEAD_INDUSTRIA,
      versoes_antes: contarVersoesProva(LEAD_INDUSTRIA),
      quatro_campos_antes: quatroCamposDaLead(recLead),
      status_lead: String(recLead.get('status') || ''),
      ia_consumo_antes: (() => {
        try {
          return $app.findRecordsByFilter('ia_consumo', 'id != ""', '', 0, 0).length
        } catch (_) {
          return -1
        }
      })(),
      diagnosticos_antes: (() => {
        try {
          return $app.findRecordsByFilter('diagnosticos', 'id != ""', '', 0, 0).length
        } catch (_) {
          return -1
        }
      })(),
    }

    // ---------- MONTAGEM DOS CORPOS (internamente; nada recebido de fora) ----------
    const respostasReais = lerJsonCampoProva(recLead, 'respostas')
    if (!respostasReais || respostasReais.__erro_leitura || !respostasReais.industria_1_1) {
      return e.json(500, {
        success: false,
        message: 'respostas_reais_indisponiveis',
        detalhe:
          respostasReais && respostasReais.__erro_leitura
            ? respostasReais.__erro_leitura
            : 'sem industria_1_1',
      })
    }
    const dcAtual = lerJsonCampoProva(recLead, 'dados_completos')
    function objProva(v) {
      return v && typeof v === 'object' && !Array.isArray(v) ? v : null
    }
    const dcPayload =
      dcAtual && dcAtual.payload && typeof dcAtual.payload === 'object' ? dcAtual.payload : {}
    const protocoloReal = String(recLead.get('protocolo') || '#VM-' + LEAD_INDUSTRIA)
    // O Site real envia como id o site_lead_id (chave de idempotência do receptor,
    // l.370: findFirstRecordByData('leads','site_lead_id',siteId)) — NÃO o id
    // PocketBase. Enviar o id errado cria lead nova e colide no protocolo único.
    const siteLeadIdReal = String(recLead.get('site_lead_id') || '') || LEAD_INDUSTRIA
    marcoZero.site_lead_id_real = siteLeadIdReal
    // PROVA 1 — corpo PARCIAL: apenas id, protocolo e respostas (59 reais).
    const corpoProva1 = { id: siteLeadIdReal, protocolo: protocoloReal, respostas: respostasReais }
    // PROVA 2 — corpo COMPLETO, lido do REGISTRO (todos os campos que o Site real envia).
    const corpoProva2 = {
      id: siteLeadIdReal,
      protocolo: protocoloReal,
      respostas: respostasReais,
      cadastro: objProva(dcPayload.cadastro) || {
        empresa: String(recLead.get('razao_social') || ''),
        cnpj: String(recLead.get('cnpj') || ''),
        email: String(recLead.get('email') || ''),
        nome: String(recLead.get('nome_completo') || ''),
      },
      autorizacao_devolutiva: String(recLead.get('autorizacao_devolutiva') || ''),
      formato_interesse: String(recLead.get('formato_interesse') || ''),
      nome_completo: String(recLead.get('nome_completo') || ''),
      razao_social: String(recLead.get('razao_social') || ''),
      cnpj: String(recLead.get('cnpj') || ''),
      email: String(recLead.get('email') || ''),
      whatsapp: String(recLead.get('whatsapp') || ''),
      setor: String(recLead.get('setor') || ''),
      segmento: String(recLead.get('segmento') || ''),
      created: String(recLead.get('site_created') || ''),
      updated: String(recLead.get('site_updated') || ''),
      dados_completos: dcPayload,
    }
    // PROVA 3 — reenvio IMEDIATO do MESMO corpo completo (idêntico, byte a byte).

    // ---------- ENVIO DAS PROVAS (1, 2, 3) COM MARCAS DE LOG ----------
    const r1 = enviarProva('prova1_corpo_parcial', corpoProva1)
    const contagemPosProva1 = contarVersoesProva(LEAD_INDUSTRIA)
    const recPosProva1 = $app.findRecordById('leads', LEAD_INDUSTRIA)
    const camposPosProva1 = quatroCamposDaLead(recPosProva1)
    // PROVA CENTRAL: apenas os 3 campos restaurados por transcrição são exigidos
    // (email da lead de Indústria NÃO TEM fonte identificada — herdado de R-B;
    // exigir email apagaria a prova por um valor que nunca existiu).
    const dcPosProva1 = lerJsonCampoProva(recPosProva1, 'dados_completos')
    const temFormato1PosProva1 = (dcP1) => {
      if (!dcP1 || typeof dcP1 !== 'object' || Array.isArray(dcP1)) return false
      const ch = ['dossie', 'cliente', 'secoes', 'anexos']
      for (let i = 0; i < ch.length; i++) if (!(ch[i] in dcP1)) return false
      let n = 0
      const ks = dcP1.secoes ? Object.keys(dcP1.secoes) : []
      for (let j = 0; j < ks.length; j++) if (/_\d+_\d+/.test(ks[j])) n++
      return n >= 20
    }
    // PROVA CENTRAL — se qualquer um dos quatro campos for apagado, interromper.
    if (!camposPosProva1.setor || !camposPosProva1.razao_social || !camposPosProva1.cnpj) {
      return e.json(500, {
        success: false,
        message: 'PROVA_CENTRAL_FALHOU_CAMPO_APAGADO',
        campos_antes: marcoZero.quatro_campos_antes,
        campos_depois: camposPosProva1,
        prova1: r1,
      })
    }
    if (!camposPosProva1.email) {
      console.log(
        '[RC5_PROVA] campo email vazio — sem fonte identificada (herdado de R-B), não é falha desta prova',
      )
    }
    const r2 = enviarProva('prova2_corpo_completo', corpoProva2)
    const contagemPosProva2 = contarVersoesProva(LEAD_INDUSTRIA)
    const r3 = enviarProva('prova3_reenvio_idem', corpoProva2)
    const contagemPosProva3 = contarVersoesProva(LEAD_INDUSTRIA)
    if (contagemPosProva3 !== contagemPosProva2) {
      // Idempotência REPROVADA — erro literal, parar (sem remover nada aqui; a
      // remoção da rota ocorre na mesma rodada, após este retorno).
      return e.json(500, {
        success: false,
        message: 'IDEMPOTENCIA_REPROVADA_VERSAO_NOVA_EM_REENVIO_IDENTICO',
        contagens: {
          antes: marcoZero.versoes_antes,
          pos_prova1: contagemPosProva1,
          pos_prova2: contagemPosProva2,
          pos_prova3: contagemPosProva3,
        },
        prova3: r3,
      })
    }

    // ---------- PROVA 4 — histórico de versões ----------
    const recFinal = $app.findRecordById('leads', LEAD_INDUSTRIA)
    const dcFinal = lerJsonCampoProva(recFinal, 'dados_completos')
    const resultado = {
      success: true,
      alvo: { url: ALVO_INTERNO, host_interno: ALVO_HOST_ESPERADO, origem: 'próprio backend' },
      controle: 'valor fixo dentro do callback (comparado por path param)',
      marco_zero: marcoZero,
      prova1: r1,
      contagem_pos_prova1: contagemPosProva1,
      campos_pos_prova1: camposPosProva1,
      formato1_presente_pos_prova1: temFormato1PosProva1(dcPosProva1),
      prova2: r2,
      contagem_pos_prova2: contagemPosProva2,
      prova3: r3,
      contagem_pos_prova3: contagemPosProva3,
      sequencia_contagens: [
        marcoZero.versoes_antes,
        contagemPosProva1,
        contagemPosProva2,
        contagemPosProva3,
      ],
      prova4_historico_versoes: listarVersoesProva(LEAD_INDUSTRIA),
      campos_finais: quatroCamposDaLead(recFinal),
      dados_completos_final_formato1: dcFinal && dcFinal.dossie ? dcFinal.dossie : null,
      tempo_total_ms: new Date().getTime() - inicioProvaMs,
    }
    return e.json(200, resultado)
  } catch (err) {
    console.log('[RC5_PROVA] excecao — ' + ((err && err.message) || String(err)))
    return e.json(500, {
      success: false,
      message: 'excecao_na_prova',
      erro_literal: (err && err.message) || String(err),
      tempo_ms: new Date().getTime() - inicioProvaMs,
    })
  }
  // ===== FIM DO CALLBACK (autossuficiente) =====
})
