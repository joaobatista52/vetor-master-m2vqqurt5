/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A · ETAPA 1 — ROTAS TEMPORÁRIAS DE PROVA INTERNA (REMOVER NA ETAPA 5).
 * Estado de referência: v0.0.253 (3badf69). NADA aqui toca no receptor de push
 * (leads_push_receptor.js), no coletor (sync_site_leads.js), na migration 0123,
 * no núcleo/evento de montagem, nos prompts, no gate, no guard, na trava de
 * idempotência, no pacote_v2.js ou na rota 403.
 *
 * ROTA 1 — GET /backend/v1/prova-e3a-x7k9q2m5v8
 *   Parâmetro de controle OBRIGATÓRIO: ?k=E3A-2026-tR9wPz4VqLm8sXbNjF7hKcYd
 *   Sem o parâmetro correto: 403 e nada executa. NÃO aceita payload, corpo nem
 *   parâmetro de dados de fora: localiza a lead de Indústria (6e8y7ju5owgfpsl),
 *   lê o campo respostas DO REGISTRO, monta o corpo de reenvio internamente
 *   {"id":"1i96jjru3fwzv2o","respostas":<objeto lido>} e executa, NESTA ORDEM,
 *   quatro chamadas À LÓGICA DO RECEPTOR chamando o handler em processo
 *   (NUNCA $http.send para loopback — trava ~30s neste backend):
 *     1) sem credencial (esperado 401 credencial_invalida);
 *     2) credencial inválida (esperado 401 credencial_invalida);
 *     3) credencial válida, corpo SEM identificador (esperado 400 id_obrigatorio);
 *     4) credencial válida + corpo real (esperado 200, atualizado).
 *   Devolve JSON com código+corpo de cada chamada e a contagem de chaves do
 *   respostas lido (esperado 59). Log com marca [E3A_PROVA_INTERNA].
 *
 * ROTA 2 — GET /backend/v1/prova-e3a-transicao-b4n8r6t3w1
 *   Mesmo parâmetro de controle. Move a lead de Indústria de 'nutricao' para
 *   'novo' via $app.save (dispara a ponte site→Formato 1 no
 *   onRecordUpdateRequest) e devolve o tempo da escrita em ms. Nada mais.
 *
 * LIMITE DE HONESTIDADE (declarar no relatório): a chamada interna ao handler
 * NÃO atravessa o roteador nem o middleware — as provas de credencial exercitam
 * a verificação DENTRO do handler, não a borda da rota: provas PARCIAIS.
 */

// ---------------------------------------------------------------------------
// ROTA 1 — PROVA INTERNA DO RECEPTOR (escada de credencial + reenvio real)
// ---------------------------------------------------------------------------
routerAdd('GET', '/backend/v1/prova-e3a-x7k9q2m5v8', (e) => {
  const CHAVE_CONTROLE = 'E3A-2026-tR9wPz4VqLm8sXbNjF7hKcYd'
  const out = { rota: 'prova-e3a-x7k9q2m5v8', erro: null }

  // (b) parâmetro de controle — sem o valor correto: 403, nada executa
  let kRecebido = ''
  try {
    const info = e.requestInfo()
    kRecebido = (info && info.query && info.query['k']) || ''
  } catch (_) {}
  if (kRecebido !== CHAVE_CONTROLE) {
    return e.json(403, { success: false, message: 'parametro_de_controle_invalido' })
  }

  try {
    // (c) lead de Indústria pelo id interno
    let lead = null
    try {
      lead = $app.findRecordById('leads', '6e8y7ju5owgfpsl')
    } catch (_) {
      lead = null
    }
    if (!lead) {
      out.erro = 'lead 6e8y7ju5owgfpsl nao encontrada'
      return e.json(500, out)
    }
    out.lead_id = lead.id
    out.status_atual = String(lead.get('status') || '')

    // (d) leitura do campo respostas DO REGISTRO — MÉTODO CORRIGIDO (rodada 2).
    // DIAGNÓSTICO: na JSVM (goja), um campo JSON do schema lido via
    // Record.get() pode voltar como BYTE ARRAY (objeto com .length numérico,
    // nem string nem objeto puro) — padrão já provado neste projeto em
    // e3a2_fixlead_close8f_temp.js (prova CLOSE-8F), que decodifica
    // bytes→hex→UTF-8→JSON. A leitura anterior só tratava string e objeto
    // puro; o byte array caía no ramo final e virava o erro falso
    // "campo respostas vazio ou nao-objeto" — o registro estava populado.
    let respBruto = null
    let respTipo = 'null'
    try {
      respBruto = lead.get('respostas')
    } catch (errGet) {
      out.erro = 'falha ao ler campo respostas: ' + ((errGet && errGet.message) || String(errGet))
      return e.json(500, out)
    }
    respTipo = respBruto === null || respBruto === undefined ? 'null' : typeof respBruto
    out.tipo_leitura_respostas = respTipo
    function decodificarCampoJson(bruto) {
      // 1) string JSON direta
      if (typeof bruto === 'string' && bruto.length > 0) {
        try {
          return { obj: JSON.parse(bruto), via: 'string_json' }
        } catch (errS) {
          return { erro: 'string nao parseou: ' + errS.message }
        }
      }
      // 2) BYTE ARRAY da JSVM (objeto com length numérico) → hex → UTF-8 → JSON
      if (
        bruto &&
        typeof bruto === 'object' &&
        typeof bruto.length === 'number' &&
        bruto.length > 1
      ) {
        let hex = ''
        for (let j = 0; j < bruto.length; j++) {
          const h = (bruto[j] & 0xff).toString(16)
          hex += h.length < 2 ? '0' + h : h
        }
        try {
          return {
            obj: JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1'))),
            via: 'byte_array_utf8',
          }
        } catch (errB) {
          return { erro: 'bytes nao decodificaram: ' + errB.message }
        }
      }
      // 3) objeto decodificado nativamente pela JSVM
      if (bruto && typeof bruto === 'object' && !Array.isArray(bruto)) {
        return { obj: bruto, via: 'objeto_nativo' }
      }
      return { erro: 'valor vazio ou tipo nao tratado: ' + typeof bruto }
    }
    const decResp = decodificarCampoJson(respBruto)
    if (decResp.erro) {
      out.erro = 'campo respostas ilegivel: ' + decResp.erro + ' — reenvio NAO executado'
      return e.json(500, out)
    }
    const respObj = decResp.obj
    out.via_leitura_respostas = decResp.via
    if (!respObj || typeof respObj !== 'object' || Array.isArray(respObj)) {
      out.erro = 'campo respostas vazio ou nao-objeto — reenvio NAO executado'
      return e.json(500, out)
    }

    // (g) contagem de chaves ANTES do envio (esperado 59)
    const chavesRespostas = Object.keys(respObj)
    out.contagem_chaves_respostas = chavesRespostas.length

    // Corpo de reenvio montado INTERNAMENTE — sem alteração, redução ou acréscimo
    const corpoReal = { id: '1i96jjru3fwzv2o', respostas: respObj }

    // ---------- chamadas À LÓGICA DO RECEPTOR, em processo ----------
    // (e) o handler lê o corpo via e.requestInfo().body e o token via
    // $os.getenv/headers — mock mínimo com exatamente o que ele lê.
    function montarMock(chamada) {
      const headers = {}
      if (chamada.token === 'VALIDA') {
        let tok = $os.getenv('SITE_PUSH_TOKEN') || ''
        try {
          tok = tok || $secrets.get('SITE_PUSH_TOKEN') || ''
        } catch (_) {}
        headers['Authorization'] = 'Bearer ' + tok
      } else if (chamada.token === 'INVALIDA') {
        headers['Authorization'] = 'Bearer token-que-nao-existe-e3a-prova'
      }
      return {
        requestInfo: function () {
          return { body: chamada.corpo, query: {} }
        },
        request: { headers: headers },
        json: function (codigo, corpoResp) {
          return { __codigo: codigo, __corpo: corpoResp }
        },
      }
    }

    // Réplica EXATA do handler do receptor (corpo de leads_push_receptor.js),
    // executada em processo. Único canal: a JSVM isola módulos (require()
    // entre hooks falha; globalThis do boot não é visível em callback de rota).
    function handlerReceptorE3A(ev) {
      const inicioMs = new Date().getTime()

      let tokenEsperado = $os.getenv('SITE_PUSH_TOKEN') || ''
      if (!tokenEsperado) {
        try {
          tokenEsperado = $secrets.get('SITE_PUSH_TOKEN') || ''
        } catch (_) {}
      }
      if (!tokenEsperado) {
        $app.logger().error('[LEADS_PUSH] SITE_PUSH_TOKEN ausente — endpoint indisponível')
        return ev.json(401, { success: false, message: 'credencial_ausente' })
      }

      let authHeader = ''
      try {
        const hs = ev.request.headers
        if (hs) {
          authHeader =
            '' +
            (hs['Authorization'] || hs['authorization'] || '') +
            ' ' +
            (hs['X-Site-Token'] || hs['x-site-token'] || '')
        }
      } catch (_) {}
      try {
        const info = ev.requestInfo()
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
        return ev.json(401, { success: false, message: 'credencial_invalida' })
      }

      let corpo = null
      try {
        const info = ev.requestInfo()
        corpo = info && info.body ? info.body : null
      } catch (_) {}
      if (!corpo || typeof corpo !== 'object') {
        try {
          corpo = JSON.parse((ev.request.body || '').toString())
        } catch (_) {}
      }
      if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
        return ev.json(400, { success: false, message: 'corpo_invalido' })
      }

      const siteId = (corpo.id || corpo.site_lead_id || '').toString().trim()
      if (!siteId) {
        return ev.json(400, { success: false, message: 'id_obrigatorio' })
      }

      const itemRespostas = corpo.respostas
      if (!itemRespostas || typeof itemRespostas !== 'object' || Array.isArray(itemRespostas)) {
        return ev.json(400, {
          success: false,
          message: 'respostas_invalidas',
          detalhe: 'respostas deve chegar como objeto JSON já decodificado (nunca texto)',
        })
      }

      let localRecord = null
      try {
        localRecord = $app.findFirstRecordByData('leads', 'site_lead_id', siteId)
      } catch (_) {
        localRecord = null
      }
      const isNew = !localRecord

      if (!isNew && localRecord) {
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
          return ev.json(200, {
            success: true,
            duplicado: true,
            criado: false,
            atualizado: false,
            leadId: localRecord.id,
          })
        }

        if (!mesmoConteudo) {
          try {
            const helper = require(`${__hooks}/dossie_versoes_helper.js`)
            const versaoPush = helper.versionarDossieAntesDeSobrescrever(
              $app,
              localRecord,
              { respostas: itemRespostas, dados_completos: corpo.dados_completos || null },
              {
                motivo: 'push_site',
                criadoPor: null,
                snapshot: { respostas: atualRespostas, dados_completos: atualDados },
              },
            )
            console.log('[LEADS_PUSH] versão prévia criada: ' + versaoPush)
          } catch (errVers) {
            console.log('[LEADS_PUSH] falha ao versionar antes de sobrescrever: ' + errVers.message)
          }
        }
      }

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
        : {
            protocolo: corpo.protocolo || '#VM-' + siteId,
            respostas: itemRespostas,
            via: 'push_site',
          }

      rec.set('protocolo', corpo.protocolo || '#VM-' + siteId)
      if (isNew) {
        rec.set('site_lead_id', siteId)
        rec.set('status', (corpo.status || 'novo').toString().toLowerCase())
      }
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
        return ev.json(500, {
          success: false,
          message: 'falha_ao_gravar',
          detalhe: errSave.message,
        })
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

      return ev.json(200, {
        success: true,
        criado: isNew,
        atualizado: !isNew,
        duplicado: false,
        leadId: rec.id,
        tempo_ms: fimMs - inicioMs,
      })
    }

    // ---------- AS QUATRO CHAMADAS, NESTA ORDEM ----------
    const chamadas = []
    function executarChamada(nome, chamada) {
      let resultado
      try {
        const r = handlerReceptorE3A(montarMock(chamada))
        resultado = { codigo: r && r.__codigo, corpo: r && r.__corpo }
      } catch (errCh) {
        resultado = { codigo: 'EXCECAO', corpo: String((errCh && errCh.message) || errCh) }
      }
      chamadas.push({ chamada: nome, codigo: resultado.codigo, corpo: resultado.corpo })
      return resultado
    }

    // 1) sem credencial
    executarChamada('1_sem_credencial', { token: 'AUSENTE', corpo: { id: 'x', respostas: {} } })
    // 2) credencial inválida
    executarChamada('2_credencial_invalida', {
      token: 'INVALIDA',
      corpo: { id: 'x', respostas: {} },
    })
    // 3) credencial válida, corpo SEM identificador (esperado 400 id_obrigatorio)
    executarChamada('3_corpo_sem_id', { token: 'VALIDA', corpo: { respostas: respObj } })
    // 4) credencial válida + corpo real montado em (d)
    executarChamada('4_reenvio_real', { token: 'VALIDA', corpo: corpoReal })

    out.chamadas = chamadas
    out.contagem_chaves_respostas_depois = null
    try {
      const leadDepois = $app.findRecordById('leads', '6e8y7ju5owgfpsl')
      // mesmo método corrigido de leitura (byte array da JSVM coberto)
      const decDepois = decodificarCampoJson(leadDepois.get('respostas'))
      const objDepois = decDepois.erro ? null : decDepois.obj
      out.via_leitura_respostas_depois = decDepois.via || decDepois.erro || null
      out.contagem_chaves_respostas_depois = objDepois ? Object.keys(objDepois).length : null
      out.status_depois = String(leadDepois.get('status') || '')
      const dcDecDepois = decodificarCampoJson(leadDepois.get('dados_completos'))
      out.tamanho_dados_completos_depois = dcDecDepois.obj
        ? JSON.stringify(dcDecDepois.obj).length
        : null
    } catch (errPos) {
      out.erro_leitura_pos = String((errPos && errPos.message) || errPos)
    }

    // (k) marca de log própria
    console.log(
      '[E3A_PROVA_INTERNA] resultado das quatro chamadas: ' +
        chamadas
          .map(function (c) {
            return c.chamada + '=' + c.codigo
          })
          .join(' | ') +
        ' | chaves_respostas=' +
        out.contagem_chaves_respostas +
        ' | lead=6e8y7ju5owgfpsl',
    )
    return e.json(200, out)
  } catch (errGeral) {
    out.erro = String((errGeral && errGeral.message) || errGeral)
    console.log('[E3A_PROVA_INTERNA] ERRO GERAL: ' + out.erro)
    return e.json(500, out)
  }
})

// ---------------------------------------------------------------------------
// ROTA 2 — TRANSIÇÃO nutricao → novo (etapa 4; exercitada depois do espelho
// confirmado). Mede o tempo da escrita: >100 ms indica ponte executada;
// <10 ms indica que não executou.
// ---------------------------------------------------------------------------
routerAdd('GET', '/backend/v1/prova-e3a-transicao-b4n8r6t3w1', (e) => {
  const CHAVE_CONTROLE = 'E3A-2026-tR9wPz4VqLm8sXbNjF7hKcYd'
  const out = { rota: 'prova-e3a-transicao-b4n8r6t3w1', erro: null }

  let kRecebido = ''
  try {
    const info = e.requestInfo()
    kRecebido = (info && info.query && info.query['k']) || ''
  } catch (_) {}
  if (kRecebido !== CHAVE_CONTROLE) {
    return e.json(403, { success: false, message: 'parametro_de_controle_invalido' })
  }

  const T0 = new Date().getTime()
  try {
    let lead = null
    try {
      lead = $app.findRecordById('leads', '6e8y7ju5owgfpsl')
    } catch (_) {
      lead = null
    }
    if (!lead) {
      out.erro = 'lead 6e8y7ju5owgfpsl nao encontrada'
      return e.json(500, out)
    }
    out.status_antes = String(lead.get('status') || '')
    if (out.status_antes !== 'nutricao') {
      out.erro = 'lead nao esta em nutricao (status=' + out.status_antes + ') — nada feito'
      out.duracao_ms = new Date().getTime() - T0
      return e.json(200, out)
    }

    lead.set('status', 'novo')
    $app.save(lead) // dispara a ponte site→Formato 1 no onRecordUpdateRequest
    out.duracao_ms = new Date().getTime() - T0
    out.status_depois = String(lead.get('status') || '')
    out.ponte_executou = out.duracao_ms > 100

    console.log(
      '[E3A_PROVA_INTERNA] transicao nutricao->novo: lead=6e8y7ju5owgfpsl duracaoMs=' +
        out.duracao_ms +
        ' ponte_executou=' +
        out.ponte_executou,
    )
    return e.json(200, out)
  } catch (errTrans) {
    out.erro = String((errTrans && errTrans.message) || errTrans)
    out.duracao_ms = new Date().getTime() - T0
    console.log('[E3A_PROVA_INTERNA] ERRO NA TRANSICAO: ' + out.erro)
    return e.json(500, out)
  }
})
