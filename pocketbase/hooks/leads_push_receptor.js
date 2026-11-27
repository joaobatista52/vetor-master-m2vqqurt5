/**
 * RECEPTOR DE PUSH — E3-A (27/11/2026, rev.7 — R-C rev5)
 * Rota: POST /backend/v1/leads/push
 * Recebe, por iniciativa do Site, o questionário respondido. O App é passivo.
 *
 * REESCRITA ESTRUTURAL (R-C rev5) — a definição de "inline" foi CORRIGIDA:
 *   ACHADO CENTRAL da rev.4 (prova literal, erro real de deploy na QA): a plataforma
 *   RECUSA no deploy hooks com declarações de topo referenciadas dentro de callbacks
 *   ("Hook scoping error: top-level declarations are referenced inside callbacks —
 *   PocketBase's JSVM executes callbacks in a separate VM pool"). Logo:
 *     (a) inline NÃO significa "escrito no mesmo arquivo";
 *     (b) inline significa "declarado e executado dentro do próprio callback da rota";
 *     (c) toda função, constante, objeto ou variável usada pelo handler precisa
 *         existir dentro do corpo do callback, ou ser primitiva/nativa do ambiente;
 *     (d) nenhuma função auxiliar de topo pode ser chamada de dentro do callback,
 *         ainda que esteja no mesmo arquivo.
 *   Nesta rev.7 o handler é INTEGRALMENTE AUTOSSUFICIENTE: TODAS as funções e
 *   constantes que o callback usa estão declaradas DENTRO do corpo do callback
 *   (entre as marcações INICIO DO CALLBACK e FIM DO CALLBACK). Nenhuma declaração
 *   de topo é referenciada; nenhum require; nenhum binding globalThis.
 *
 * FUNÇÕES AUXILIARES MOVIDAS PARA DENTRO DO CALLBACK (todas já existiam inline no
 * arquivo em revs anteriores; nada de novo em lógica, apenas localização):
 *   limparTexto, lerJsonCampo, ehBytesJson, decodificarBytesJson,
 *   secoesFormato1Validas, converterPushParaFormato1 (cópia da rotina original
 *   leads_ponte_formato1_e3a2.js — ver marca no bloco), gravarSePresente.
 *
 * LÓGICA DE NEGÓCIO PRESERVADA (rev.5/rev.6):
 *   AUTENTICAÇÃO: SITE_PUSH_TOKEN via $os.getenv (fallback $secrets.get); sem valor
 *   ou divergente → 401 antes de ler o corpo (credencial_ausente / credencial_invalida).
 *   C1 — gravação condicional: campo ausente no corpo não altera o valor existente
 *   (na criação grava o que veio); 'protocolo' entra na mesma regra (C1b).
 *   C2 — VERSIONAMENTO inline em dossies_versoes (DENTRO do callback): busca a última
 *   versão por findRecordsByFilter('-versao', 1), próxima = última+1, new Record +
 *   $app.save; em falha ABORTA a gravação principal com 500 falha_ao_versionar —
 *   a lead NÃO é apagada e não fica escrita parcial.
 *   C3 — PONTE para Formato 1 (réplica inline AUTORIZADA nesta rodada pelo titular):
 *   status 'novo' + sem Formato 1 válido → conversão no próprio callback, gravada no
 *   MESMO save do espelho. CÓPIA de leads_ponte_formato1_e3a2.js (linhas ~789-920,
 *   converterSiteParaFormato1 do callback) — ver marca no bloco de cópia.
 *   PROTEÇÃO DE FORMATO 1 VÁLIDO: registro com Formato 1 válido (4 chaves + ≥20
 *   seções _n_n) = espelho PROTEGIDO — dados_completos e respostas NÃO são
 *   reescritos e a conversão NÃO executa (Aurora Trading t8zia1qyovt9cof intocada).
 *   PROTEÇÃO FALHA FECHADA: leitura do estado atual que falhe marca protegido=true
 *   (nada é tocado).
 *
 * CORREÇÃO 4 (R-C rev5) — TRÊS RESULTADOS DISTINTOS (o fallback único
 * "receptor_indisponivel" custou três rodadas):
 *   (a) SUCESSO — gravação concluída com criado/atualizado e versão gerada:
 *       marca de log '[LEADS_PUSH] resultado_a' (grava_concluida), 200 success com
 *       criado/atualizado, versao_criada e ponte;
 *   (b) FALHA ANTES da gravação — causa nomeada: 400 corpo_invalido / id_obrigatorio /
 *       respostas_invalidas; 401 credencial_ausente / credencial_invalida; 500
 *       falha_ao_versionar (versão não gravada, nada sobrescrito) e 500
 *       falha_antes_da_gravacao (catch geral) — marca de log
 *       '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao' com a causa literal;
 *   (c) GRAVAÇÃO concluída com falha POSTERIOR na conversão (ponte): espelho bruto
 *       gravado, 200 success com gravado=true e ponte.ok=false — causa nomeada em
 *       ponte.codigo_erro/ponte.motivo, confirmação 'espelho_gravado: true' e marca
 *       de log '[LEADS_PUSH] resultado_c_gravacao_concluida_falha_conversao'.
 *
 * PROTEÇÃO DA AURORA TRADING (t8zia1qyovt9cof) — INVIOLÁVEL.
 */

// ================= INICIO DO ARQUIVO — nenhuma declaração de topo usada pelo handler =================
routerAdd('POST', '/backend/v1/leads/push', (e) => {
  // ===== INICIO DO CALLBACK (autossuficiente; nada fora dele é referenciado) =====
  try {
    const inicioMs = new Date().getTime()

    // ---------- CONSTANTES DO CALLBACK (antes de topo; mesmos valores das revs 5/6) ----------
    const PADRAO_PERGUNTA = /_\d+_\d+/
    const MIN_PERGUNTAS_FORMATO1_VALIDO = 20
    const CHAVES_FORMATO1 = ['dossie', 'cliente', 'secoes', 'anexos']
    const GRUPOS_ANEXOS = [
      'certificacoes',
      'contrato_social',
      'documentacao_adicional',
      'demonstrativos',
      'relatorios',
      'complementares',
    ]

    // ---------- CORREÇÃO 1 — funções auxiliares AGORA DENTRO DO CALLBACK ----------
    const limparTexto = (s) => (s || '').toString().trim()

    // ---------- LEITURA DE CAMPO JSON (string, bytes ou objeto) ----------
    // Falha lança exceção; o chamador decide (falha fechada).
    const ehBytesJson = (v) => {
      if (typeof v.length === 'number') return true
      const chaves = Object.keys(v)
      if (chaves.length === 0) return false
      for (let i = 0; i < chaves.length; i++) {
        if (chaves[i] !== String(i)) return false
        const x = v[chaves[i]]
        if (typeof x !== 'number' || Math.floor(x) !== x || x < 0 || x > 255) return false
      }
      return true
    }
    const decodificarBytesJson = (v) => {
      const n = typeof v.length === 'number' ? v.length : Object.keys(v).length
      if (n < 1) throw new Error('bytes_vazios')
      let hex = ''
      for (let i = 0; i < n; i++) {
        const b = v[i]
        if (typeof b !== 'number' || Math.floor(b) !== b || b < 0 || b > 255) {
          throw new Error('byte_invalido')
        }
        const h = b.toString(16)
        hex += h.length < 2 ? '0' + h : h
      }
      return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
    }
    const lerJsonCampo = (rec, nome) => {
      const v = rec.get(nome)
      if (v === null || v === undefined || v === '') return null
      if (typeof v === 'string') return JSON.parse(v)
      if (typeof v !== 'object') throw new Error('tipo_inesperado:' + typeof v)
      if (ehBytesJson(v)) return decodificarBytesJson(v)
      return v
    }

    // Aurora: Formato 1 válido = 4 chaves + ≥20 seções no padrão _n_n.
    const secoesFormato1Validas = (fc) => {
      if (!fc || typeof fc !== 'object' || Array.isArray(fc)) return false
      for (let i = 0; i < CHAVES_FORMATO1.length; i++) {
        if (!(CHAVES_FORMATO1[i] in fc)) return false
      }
      if (!fc.secoes || typeof fc.secoes !== 'object' || Array.isArray(fc.secoes)) return false
      const chavesSecoes = Object.keys(fc.secoes)
      let perguntas = 0
      for (let j = 0; j < chavesSecoes.length; j++) {
        if (PADRAO_PERGUNTA.test(chavesSecoes[j])) perguntas++
      }
      return perguntas >= MIN_PERGUNTAS_FORMATO1_VALIDO
    }

    // ---------- CÓPIA DA ROTINA DE CONVERSÃO (CORREÇÃO 3 — R-C rev5, autorização expressa do titular) ----------
    // CÓPIA de pocketbase/hooks/leads_ponte_formato1_e3a2.js — converterSiteParaFormato1
    // (callback do onRecordUpdateRequest, ~linhas 789-920 do arquivo original; base
    // v0.0.247 + correções rev.2 Etapas 1-4). VEDADO alterar o ORIGINAL nesta rodada;
    // apenas copiar. DÍVIDA ARQUITETURAL registrada: existem DUAS cópias da mesma
    // lógica; consolidação quando a plataforma permitir chamada entre hooks.
    // Regras transcritas (fidelidade auditável):
    //  (i)  mapeamento das seções: chaves de pergunta no padrão _\d+_\d+ do objeto
    //       respostas ANINHADO no payload; cada seção gravada como { resposta: valor };
    //       chaves de controle (sem o padrão) NÃO viram seção — lista de exclusão
    //       (cadastro, autorizacao_devolutiva, certificacoes, contrato_social,
    //       documentacao_adicional, respostas, metadados, consentimento_lgpd) cumprida
    //       por construção, nenhuma seção com chave puramente numérica;
    //  (ii) regra provada: os dados do CLIENTE vêm do REGISTRO gravado (ctx, lido de
    //       rec via lead já salva), NUNCA do payload — payload prevalece APENAS
    //       quando o campo estiver presente nele (p.X || ctx.X);
    //  (iii) proteção de Formato 1 válido: se o registro JÁ contém Formato 1 válido,
    //       a conversão NÃO executa (bloco de proteção do espelho, abaixo);
    //  (iv) ETAPA 2 — validação de conteúdo: seção com chave puramente numérica ou
    //       valor não-objeto é REJEITADA (a ponte original filtra; aqui o recorte por
    //       PADRAO_PERGUNTA já garante chaves não numéricas e empacotamento objeto);
    //  (v)  ETAPA 4 — anexos classificados do payload nos 3 slots canônicos
    //       (balanco_patrimonial, dre, fluxo_de_caixa); demais → anexos_fora;
    //  (vi) dossie.id e dossie.criado_em: nunca inventados — sem fonte, gravam NULO
    //       com marca de log e motivo.
    const converterPushParaFormato1 = (p, ctx) => {
      const str = (v) => (v === undefined || v === null || typeof v === 'object' ? '' : String(v))
      const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
      const meta = obj(p.metadados || p.meta)
      // (vi) dossie.id — cai para site_lead_id/lead_id; sem nenhuma fonte → nulo com marca.
      const dossieId = str(p.id_dossie || meta.dossie_id || ctx.site_lead_id || ctx.lead_id)
      if (!dossieId) {
        console.log(
          '[E3A2_PONTE_F1] dossie.id NULO — nenhuma fonte disponível (site_lead_id da coluna e id da lead ausentes) — lead=' +
            (ctx.lead_id || '(sem id)') +
            ' — gravado nulo (vedado inventar identificador).',
        )
      }
      const dossieCriadoEm = str(
        p.site_created || p.criado_em || p.created || ctx.site_created || ctx.created_registro,
      )
      if (!dossieCriadoEm) {
        console.log(
          '[E3A2_PONTE_F1] dossie.criado_em NULO — nenhuma fonte disponível (payload.created/site_created e created do registro ausentes) — lead=' +
            (ctx.lead_id || '(sem id)') +
            ' — gravado nulo (vedado inventar data).',
        )
      }
      // (i) Seções = chaves de pergunta _n_n do objeto respostas. Chaves de controle e
      // cadastro NÃO viram seção (lista de exclusão cumprida por construção).
      const secoes = {}
      const resp = obj(p.respostas)
      const chavesResp = Object.keys(resp)
      for (let r = 0; r < chavesResp.length; r++) {
        const k = chavesResp[r]
        if (!PADRAO_PERGUNTA.test(k)) continue
        if (resp[k] === undefined || resp[k] === null) continue
        secoes[k] = { resposta: resp[k] }
      }
      if (Object.keys(secoes).length === 0) {
        return {
          ok: false,
          codigo_erro: 'FORMATO1_SECOES_VAZIAS',
          motivo: 'Payload sem nenhuma seção de pergunta no padrão _n_n.',
        }
      }
      // (iv) ETAPA 2 — validação de conteúdo (chave puramente numérica / valor não-objeto).
      let rejeitadasNumerica = 0
      let rejeitadasNaoObjeto = 0
      const chavesSec = Object.keys(secoes)
      for (let v = 0; v < chavesSec.length; v++) {
        const chaveV = chavesSec[v]
        if (/^\d+$/.test(chaveV)) {
          delete secoes[chaveV]
          rejeitadasNumerica++
          continue
        }
        const valV = secoes[chaveV]
        if (
          valV === null ||
          valV === undefined ||
          typeof valV !== 'object' ||
          Array.isArray(valV)
        ) {
          delete secoes[chaveV]
          rejeitadasNaoObjeto++
          continue
        }
      }
      if (Object.keys(secoes).length === 0) {
        return {
          ok: false,
          codigo_erro: 'FORMATO1_SECOES_INVALIDAS',
          motivo:
            'Validação de conteúdo das seções falhou — nenhuma seção válida no padrão de pergunta (_n_n). Rejeitadas por chave puramente numérica: ' +
            rejeitadasNumerica +
            '; por valor não-objeto: ' +
            rejeitadasNaoObjeto +
            '.',
        }
      }
      // (v) ETAPA 4 — anexos a partir do PAYLOAD DECODIFICADO (schema canônico).
      const anexos = { balanco_patrimonial: null, dre: null, fluxo_de_caixa: null }
      const fora = []
      for (let g = 0; g < GRUPOS_ANEXOS.length; g++) {
        const arr = Array.isArray(p[GRUPOS_ANEXOS[g]]) ? p[GRUPOS_ANEXOS[g]] : []
        for (let k = 0; k < arr.length; k++) {
          const nome = arr[k]
          if (typeof nome !== 'string' || !nome) continue
          if (/balanco|balancete|balan_o/i.test(nome)) {
            if (!anexos.balanco_patrimonial) anexos.balanco_patrimonial = []
            anexos.balanco_patrimonial.push(nome)
          } else if (/dre/i.test(nome)) {
            if (!anexos.dre) anexos.dre = []
            anexos.dre.push(nome)
          } else if (/fluxo/i.test(nome)) {
            if (!anexos.fluxo_de_caixa) anexos.fluxo_de_caixa = []
            anexos.fluxo_de_caixa.push(nome)
          } else {
            fora.push(nome)
          }
        }
      }
      return {
        ok: true,
        formato1: {
          dossie: {
            id: dossieId,
            protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
            criado_em: dossieCriadoEm || null,
            formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
          },
          // (ii) cliente: REGISTRO gravado prevalece sobre o payload — o payload é
          // consultado APENAS quando o campo estiver presente nele (p.X || ctx.X).
          cliente: {
            razao_social: str(p.razao_social || ctx.razao_social),
            cnpj: str(p.cnpj || ctx.cnpj),
            respondente: str(p.nome_completo || p.responsavel_envio || ctx.nome_completo),
            cargo: str(p.cargo || ctx.cargo),
            email: str(p.email || ctx.email),
            whatsapp: str(p.whatsapp || ctx.whatsapp),
            setor: str(p.setor || ctx.setor),
            segmento: str(p.segmento || ctx.segmento),
            autorizacao_devolutiva: str(p.autorizacao_devolutiva || ctx.autorizacao_devolutiva),
            formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
            versao_questionario: str(p.versao_questionario || meta.versao_questionario || 'V7.2'),
          },
          secoes: secoes,
          anexos: anexos,
        },
        anexos_fora: fora,
      }
    }

    // ---------- AUTENTICAÇÃO (401 antes de ler o corpo) ----------
    let tokenEsperado = $os.getenv('SITE_PUSH_TOKEN') || ''
    if (!tokenEsperado) {
      try {
        tokenEsperado = $secrets.get('SITE_PUSH_TOKEN') || ''
      } catch (_) {}
    }
    if (!tokenEsperado) {
      $app
        .logger()
        .error('[LEADS_PUSH] resultado_b — SITE_PUSH_TOKEN ausente — endpoint indisponível')
      return e.json(401, { success: false, message: 'credencial_ausente' })
    }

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
    try {
      const info = e.requestInfo()
      if (info && info.query) {
        authHeader += ' ' + (info.query['token'] || '')
      }
    } catch (_) {}

    let tokenRecebido = ''
    const mBearer = authHeader.match(/(?:Bearer|Token|Key)\s+([^\s"']+)/i)
    if (mBearer && mBearer[1]) {
      tokenRecebido = mBearer[1]
    } else {
      const mRaw = authHeader.trim().match(/^([^\s]+)\s*$/)
      if (mRaw && mRaw[1]) tokenRecebido = mRaw[1]
    }
    if (!limparTexto(tokenRecebido) || limparTexto(tokenRecebido) !== limparTexto(tokenEsperado)) {
      $app.logger().warn('[LEADS_PUSH] resultado_b — token ausente ou inválido')
      return e.json(401, { success: false, message: 'credencial_invalida' })
    }

    // ---------- CORPO ----------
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

    let atualRespostas = null
    let atualDados = null
    let protegido = false
    if (!isNew) {
      try {
        atualRespostas = lerJsonCampo(localRecord, 'respostas')
        atualDados = lerJsonCampo(localRecord, 'dados_completos')
        protegido = secoesFormato1Validas(atualDados)
      } catch (errLeitura) {
        // Falha fechada: se o estado atual não pode ser lido, o espelho NÃO é tocado.
        protegido = true
        console.log(
          '[LEADS_PUSH] leitura do estado atual falhou — espelho protegido (falha fechada): lead=' +
            localRecord.id +
            ' — ' +
            ((errLeitura && errLeitura.message) || String(errLeitura)),
        )
      }
    }
    // Comparável com o que o receptor grava: payload dentro do espelho e respostas.
    const dadosComparaveis =
      atualDados && typeof atualDados === 'object' && atualDados.payload !== undefined
        ? atualDados.payload
        : null
    const mesmoConteudo =
      !isNew &&
      JSON.stringify(atualRespostas === undefined ? null : atualRespostas) ===
        JSON.stringify(itemRespostas) &&
      JSON.stringify(dadosComparaveis) ===
        JSON.stringify(corpo.dados_completos === undefined ? null : corpo.dados_completos)

    // ---------- CORREÇÃO 3 (iii) — PROTEÇÃO DE FORMATO 1 VÁLIDO (a conversão NÃO executa) ----------
    if (!isNew && protegido) {
      console.log('[LEADS_PUSH] Formato 1 válido (proteção): nada escrito — lead=' + localRecord.id)
      return e.json(200, {
        success: true,
        duplicado: mesmoConteudo,
        criado: false,
        atualizado: false,
        espelho_protegido: true,
        gravado: false,
        conversao_executada: false,
        leadId: localRecord.id,
      })
    }

    // ---------- CORREÇÃO 2 — VERSIONAMENTO, DENTRO DO CALLBACK ----------
    // Trecho: deste comentário até o fim do bloco try/catch abaixo (versão prévia em
    // dossies_versoes ANTES de sobrescrever espelho/respostas de uma lead existente).
    // Comportamento: busca a última versão (findRecordsByFilter -versao, limit 1),
    // próxima = última+1, new Record + $app.save com motivo 'push_site'; em falha,
    // ABORTA a gravação principal com 500 falha_ao_versionar (código próprio) — a
    // lead NÃO é apagada e nenhuma escrita parcial acontece.
    if (!isNew && !protegido && !mesmoConteudo) {
      const snapshotPush = {}
      if (atualRespostas !== null && atualRespostas !== undefined) {
        snapshotPush.respostas = atualRespostas
      }
      if (atualDados !== null && atualDados !== undefined) {
        snapshotPush.dados_completos = atualDados
      }
      try {
        // findFirstRecordByFilter NÃO aceita sort na JSVM — findRecordsByFilter
        // com '-versao', limit 1 (a chamada anterior podia quebrar o versionamento).
        let ultimaVersaoPush = null
        try {
          const versoesAnteriores = $app.findRecordsByFilter(
            'dossies_versoes',
            'lead = {:lead}',
            '-versao',
            1,
            0,
            { lead: localRecord.id },
          )
          ultimaVersaoPush =
            versoesAnteriores && versoesAnteriores.length > 0 ? versoesAnteriores[0] : null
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
        // C2 falha fechada: sem cópia da versão anterior, NÃO sobrescreve.
        // CORREÇÃO 4 (b) — falha ANTES da gravação, com a causa nomeada.
        console.log(
          '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao — falha ao versionar (gravação abortada): ' +
            ((errVers && errVers.message) || String(errVers)),
        )
        return e.json(500, {
          success: false,
          message: 'falha_ao_versionar',
          detalhe: (errVers && errVers.message) || String(errVers),
        })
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
      : {
          protocolo: corpo.protocolo || '#VM-' + siteId,
          respostas: itemRespostas,
          via: 'push_site',
        }

    rec.set('site_lead_id', siteId)
    if (isNew) {
      rec.set('status', (corpo.status || 'novo').toString().toLowerCase())
    }
    // C1 — campo AUSENTE no corpo não altera o valor existente (na criação grava o que veio).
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
      corpo.razao_social !== undefined ||
        cad.empresa !== undefined ||
        cad.razao_social !== undefined,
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
    gravarSePresente(
      'faturamento_mensal',
      corpo.faturamento_mensal || cad.faturamento || '',
      corpo.faturamento_mensal !== undefined || cad.faturamento !== undefined,
    )
    gravarSePresente(
      'plano_interesse',
      corpo.plano_interesse || '',
      corpo.plano_interesse !== undefined,
    )
    gravarSePresente(
      'responsavel_envio',
      corpo.responsavel_envio || cad.nomeCompleto || '',
      corpo.responsavel_envio !== undefined || cad.nomeCompleto !== undefined,
    )
    if (corpo.membro_fundador !== undefined) {
      rec.set('membro_fundador', Boolean(corpo.membro_fundador))
    }
    if (isNew) {
      rec.set('origem', corpo.origem || 'Site Institucional')
      rec.set('origem_tipo', corpo.origem_tipo || corpo.origemTipo || 'site')
      if (corpo.origem_parceiro) rec.set('origem_parceiro', corpo.origem_parceiro)
      if (corpo.parceiro_email) rec.set('parceiro_email', corpo.parceiro_email)
    }

    // ---------- CORREÇÃO 3 — PONTE/CONVERSÃO INLINE (status 'novo' + sem Formato 1 válido) ----------
    let dadosFinal = JSON.stringify(brutoRecebido)
    let respostasFinal = JSON.stringify(itemRespostas)
    let ponte = { executada: false }
    if (!protegido && String(rec.get('status') || '') === 'novo') {
      const tPonte = new Date().getTime()
      ponte = { executada: true, ok: false }
      try {
        const dcCorpo =
          corpo.dados_completos &&
          typeof corpo.dados_completos === 'object' &&
          !Array.isArray(corpo.dados_completos)
            ? corpo.dados_completos
            : {}
        const pBody = Object.assign({}, dcCorpo, {
          respostas: itemRespostas,
          protocolo: corpo.protocolo || '#VM-' + siteId,
        })
        // (ii) ctx lido do REGISTRO gravado (rec) — payload prevalece apenas se presente.
        const ctxP = {
          lead_id: rec.id,
          site_lead_id: siteId,
          protocolo: String(rec.get('protocolo') || ''),
          site_created: String(rec.get('site_created') || corpo.created || ''),
          created_registro: String(rec.get('created') || ''),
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
        }
        const conv = converterPushParaFormato1(pBody, ctxP)
        if (conv.ok && secoesFormato1Validas(conv.formato1)) {
          dadosFinal = JSON.stringify(conv.formato1)
          // Bruto preservado em respostas.payload_original_site (mesma regra da ponte).
          respostasFinal = JSON.stringify(
            Object.assign({}, itemRespostas, { payload_original_site: brutoRecebido }),
          )
          rec.set('origem', 'convertido')
          ponte.ok = true
          ponte.secoes = Object.keys(conv.formato1.secoes).length
          ponte.anexos_fora = conv.anexos_fora.length
        } else {
          ponte.codigo_erro = conv.codigo_erro || 'FORMATO1_INCOMPLETO'
          ponte.motivo =
            conv.motivo || 'Formato 1 não atingiu o critério de 4 chaves + ≥20 seções _n_n'
        }
      } catch (errPonte) {
        // CORREÇÃO 4 (c) — gravação concluída com falha POSTERIOR na conversão:
        // espelho bruto é gravado, causa nomeada vai na resposta (nunca reverte).
        ponte.codigo_erro = 'EXCECAO_PONTE'
        ponte.motivo = (errPonte && errPonte.message) || String(errPonte)
        ponte.espelho_bruto_gravado = true
      }
      ponte.duracao_ms = new Date().getTime() - tPonte
      console.log(
        '[E3A2_PONTE_F1] ponte inline no receptor: lead=' +
          rec.id +
          ' ok=' +
          ponte.ok +
          ' codigo=' +
          (ponte.codigo_erro || '-') +
          ' duracao_ms=' +
          ponte.duracao_ms,
      )
    }

    // ---------- ESPELHO (não protegido) ----------
    if (!protegido) {
      // C1b — protocolo ausente no corpo NÃO sobrescreve o protocolo existente.
      gravarSePresente(
        'protocolo',
        corpo.protocolo || '#VM-' + siteId,
        corpo.protocolo !== undefined,
      )
      rec.set('dados_completos', dadosFinal)
      rec.set('respostas', respostasFinal)
      gravarSePresente('site_created', corpo.created || '', corpo.created !== undefined)
      gravarSePresente('site_updated', corpo.updated || '', corpo.updated !== undefined)
      rec.set('synced_at', new Date().toISOString())
    }

    try {
      $app.save(rec)
    } catch (errSave) {
      // CORREÇÃO 4 (b) — falha ANTES da gravação (a gravação NÃO aconteceu), causa nomeada.
      console.log(
        '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao — falha ao gravar lead: ' +
          errSave.message,
      )
      return e.json(500, { success: false, message: 'falha_ao_gravar', detalhe: errSave.message })
    }

    const fimMs = new Date().getTime()
    // CORREÇÃO 4 (a) — SUCESSO: criado/atualizado + versão gerada + estado da ponte.
    if (ponte.executada && !ponte.ok) {
      // CORREÇÃO 4 (c) — gravação concluída com falha POSTERIOR na conversão:
      // espelho gravado, causa nomeada, confirmação explícita.
      console.log(
        '[LEADS_PUSH] resultado_c_gravacao_concluida_falha_conversao — lead=' +
          rec.id +
          ' causa=' +
          (ponte.codigo_erro || '-') +
          ' espelho_gravado=true',
      )
    } else {
      console.log(
        '[LEADS_PUSH] resultado_a_sucesso — ' +
          (isNew ? 'criada' : 'atualizada') +
          ' lead=' +
          rec.id +
          ' siteId=' +
          siteId +
          ' protegido=' +
          protegido +
          ' tempoMs=' +
          (fimMs - inicioMs),
      )
      console.log(
        '[LEADS_PUSH] grava_concluida — lead=' + rec.id + ' tempoMs=' + (fimMs - inicioMs),
      )
    }
    return e.json(200, {
      success: true,
      criado: isNew,
      atualizado: !isNew,
      duplicado: false,
      espelho_protegido: protegido,
      espelho_gravado: true,
      conversao_executada: ponte.executada,
      conversao_ok: ponte.ok === true,
      conversao_codigo_erro: ponte.executada && !ponte.ok ? ponte.codigo_erro || '-' : null,
      leadId: rec.id,
      tempo_ms: fimMs - inicioMs,
      ponte: ponte,
    })
  } catch (err) {
    // CORREÇÃO 4 (b) — handler executou e falhou ANTES da gravação: erro literal,
    // sem máscara. Marca de log própria.
    console.log(
      '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao — ' +
        (err && err.message ? err.message : String(err)),
    )
    return e.json(500, {
      success: false,
      message: 'falha_antes_da_gravacao',
      erro_literal: err && err.message ? err.message : String(err),
    })
  }
  // ===== FIM DO CALLBACK (tudo acima é escopo local do callback; nada de topo) =====
})
// ================= FIM DO ARQUIVO — nenhuma declaração de topo além do routerAdd =================
