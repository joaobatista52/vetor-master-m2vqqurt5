/// <reference path="../pb_data/types.d.ts" />

/**
 * ROTA ONE-TIME — RECONSTRUÇÃO DO DOSSIÊ DA AURORA PELO MÉTODO (Rev.2)
 * Comando do titular: "reconstrua o dossiê pelo método e provar em banco a
 * etiqueta cta e o custo registrado".
 *
 * O QUE FAZ (uma chamada GET, tudo inline no callback — JSVM):
 *  1. Reconstrói o dossiê Formato 1 da lead ALVO contra o instrumento V7.5 do
 *     setor dela (nunca heurística): cada resposta do questionário recebe
 *     pergunta_id oficial (setor.secao.item), e o bloco `secoes` recebe o
 *     CABEÇALHO com instrumento_versao + instrumento_hash (um fato, uma
 *     declaração — §8.3 do espelho). Origem do selo: registro do setor na
 *     coleção `setores` (instrumento V7.5 gravado pela migration 0133);
 *     fallback: hash FNV-1a 32 bits inline (mesmo algoritmo), com marca.
 *  2. Grava o registro novo em dossies_versoes com o SELO Rev.2 DENTRO do JSON
 *     existente (dados_entrada.formato1_rev2 + versao_formato:'rev2') — NÃO
 *     depende das colunas novas da anomaly 0200–0207. Guarda também o estado
 *     anterior (estado_anterior) para auditoria.
 *  3. Grava o dossiê reconstruído na lead, reabre o status para 'novo' e
 *     dispara a montagem por evento (transição 'novo' → 'montagem_solicitada'),
 *     que roda o núcleo E3-A-2: como a lead NÃO tem registro em conversoes
 *     (pré-conversão), sai tipo_pacote='cta' (regra do titular 17/12/26).
 *  4. Lê de volta e devolve na resposta: pacote gerado (id, execucao_id,
 *     tipo_pacote), registros de ia_consumo da lead, entradas de logs_auditoria
 *     e o AVISOS de qualificação (incl. FORMATO1_LEGADO_PRE_RECONSTRUCAO — o
 *     dossiê pré-reconstrução era legado; reconstruído, recebe o selo).
 *  5. BEATEK PROTEGIDA: a lead 6e8y7ju5owgfpsl é BLOQUEADA nesta rota
 *     (403), e a resposta devolve o snapshot dela (updated + hash dos dados)
 *     para prova de integridade.
 *
 * A rota NÃO altera hooks, coleções nem migrations; nenhuma IA é chamada aqui
 * diretamente (a IA do CTA roda dentro do núcleo de evento).
 */

routerAdd('GET', '/backend/v1/rev2/reconstruir-dossie/{leadId}', (e) => {
  const LEAD_ALVO_PADRAO = 't8zia1qyovt9cof'
  const LEAD_PROTEGIDA = '6e8y7ju5owgfpsl' // Beatek — INTOCADA, guarda dura

  // ---------- guarda por token (env), padrão das rotas one-time ----------
  try {
    const esperado = $os.getenv('PROVA_RECONSTRUCAO_TOKEN') || ''
    const recebido = e.request.url.query().get('token') || ''
    if (esperado && recebido !== esperado) {
      return e.json(403, { ok: false, erro: 'TOKEN_INVALIDO' })
    }
  } catch (errGuard) {
    return e.json(403, { ok: false, erro: 'GUARDA_FALHOU', detalhe: String(errGuard) })
  }

  function hashFnv1a(s) {
    let h = 0x811c9dc5
    s = String(s)
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0
    }
    return ('00000000' + h.toString(16)).slice(-8)
  }

  function hashDe(obj) {
    try {
      return hashFnv1a(JSON.stringify(obj))
    } catch (_) {
      return 'indisponivel'
    }
  }

  function lerJsonCampo(v) {
    try {
      if (v === null || v === undefined) return null
      if (typeof v === 'string') return JSON.parse(v)
      // JSONField do PocketBase no JSVM pode chegar como array de bytes de um
      // JSON UTF-8 (o decode por %hh acima CORROMPE acentos — "Comércio" vira
      // mojibake, o casamento por nome normalizado nunca casa e a lead cai no
      // fallback FNV). Decodificar como UTF-8 via TextDecoder cobre os dois
      // caminhos: bytes brutos e bytes de uma string hex (%) já decodificada.
      if (typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
        let bytes = null
        if (typeof v[0] === 'number') {
          bytes = []
          for (let i = 0; i < v.length; i++) bytes.push(v[i] & 0xff)
        } else {
          const hex = String(v[0])
          if (/^[0-9a-fA-F]+$/.test(hex.replace(/%(..)/g, '$1')) && hex.length % 2 === 0) {
            const limpo = hex.replace(/%(..)/g, '$1')
            for (let i = 0; i < limpo.length; i += 2) {
              bytes.push(parseInt(limpo.substring(i, i + 2), 16))
            }
          } else {
            return null
          }
        }
        if (!bytes || bytes.length === 0) return null
        try {
          return JSON.parse(new TextDecoder('utf-8').decode(new Uint8Array(bytes)))
        } catch (_) {
          return null
        }
      }
      if (typeof v === 'object') return v
    } catch (_) {}
    return null
  }

  function usuarioAuditoria() {
    try {
      return $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id
    } catch (_) {
      try {
        return $app.findFirstRecordByFilter('users', 'role = "admin"').id
      } catch (__) {
        return null
      }
    }
  }

  function logAuditoria(resource, detailsObj) {
    try {
      const rec = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      rec.set('user', usuarioAuditoria())
      rec.set('action', 'REV2_RECONSTRUCAO_DOSSIE')
      rec.set('resource', String(resource || '').substring(0, 200))
      let s = ''
      try {
        s = JSON.stringify(detailsObj)
      } catch (_) {
        s = String(detailsObj)
      }
      rec.set('details', (s || '').substring(0, 5000))
      $app.save(rec)
    } catch (_) {}
  }

  try {
    // ---------- 0. parâmetros ----------
    const leadId = e.request.pathValue('leadId') || LEAD_ALVO_PADRAO
    if (leadId === LEAD_PROTEGIDA) {
      return e.json(403, {
        ok: false,
        erro: 'LEAD_PROTEGIDA_BEATEK',
        motivo: 'A Beatek é intocada — reconstrução é vedada para ela nesta rota.',
      })
    }

    // ---------- 1. BEATEK: snapshot de integridade (ANTES) ----------
    let beatekAntes = null
    try {
      const bk = $app.findFirstRecordByFilter('leads', "id = '" + LEAD_PROTEGIDA + "'")
      beatekAntes = { updated: bk.get('updated'), hash_dados: hashDe(bk.get('dados_completos')) }
    } catch (_) {
      beatekAntes = null
    }

    let rec = $app.findFirstRecordByFilter('leads', "id = '" + leadId + "'")
    if (!rec || !rec.id) return e.json(404, { ok: false, erro: 'LEAD_NAO_ENCONTRADA' })

    const estadoAnterior = {
      status: rec.get('status'),
      processado_em: rec.get('processado_em'),
      dados_completos: lerJsonCampo(rec.get('dados_completos')),
      respostas: lerJsonCampo(rec.get('respostas')),
    }

    // ---------- 2. reconstrução contra o instrumento V7.5 do setor ----------
    const respostas = estadoAnterior.respostas || {}
    const slugSetor = String(rec.get('setor') || 'trade')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .substring(0, 24)

    // Selo: fonte de verdade = instrumento do setor na coleção `setores` (0133).
    // DÍVIDA "casamento de setor" (plano_governanca ordem 210) RESOLVIDA: o
    // casamento por nome EXATO falhava quando a lead gravava o setor com
    // pontuação diferente do cadastro (caso Aurora: lead "Comércio Internacional
    // - Trading Company" com hífen vs cadastro "Comércio Internacional / Trading
    // Company" com barra, slug comercio-internacional-trading) e caía
    // SILENCIOSAMENTE no fallback FNV. Ordem de tentativa agora:
    //   1) nome exato → 2) nome normalizado (caixa/acento/pontuação/espaços) →
    //   3) slug do cadastro casando com slug derivado do nome da lead →
    //   4) fallback FNV inline — ÚLTIMO RECURSO, nunca silencioso (console +
    //   selo_origem/aviso em logs_auditoria e no JSON da resposta).
    function normalizarNomeSetorParaCasamento(v) {
      let s = String(v || '')
        .toLowerCase()
        .trim()
      s = s
        .replace(/[áàâãä]/g, 'a')
        .replace(/[éèêë]/g, 'e')
        .replace(/[íìîï]/g, 'i')
        .replace(/[óòôõö]/g, 'o')
        .replace(/[úùûü]/g, 'u')
        .replace(/ç/g, 'c')
        .replace(/ñ/g, 'n')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
      return s
    }
    function encontrarSetorCadastro(nomeLead) {
      const alvo = normalizarNomeSetorParaCasamento(nomeLead)
      // Slug derivado com hifenização correta: seções contíguas de não
      // alfanuméricos (" / ", " - ", " -- ", "//") colapsam em UM hífen, sem
      // hífens nas pontas — "Comércio Internacional - Trading Company" deriva
      // "comercio-internacional-trading", igual ao slug do cadastro (que tem
      // " / " no lugar do hífen da lead). Espaços múltiplos também colapsam.
      const slugAlvo = alvo
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .replace(/ +/g, '-')
      let candidatos = []
      try {
        candidatos = $app.findRecordsByFilter('setores', '', 'ordem', 50, 0) || []
      } catch (_) {
        candidatos = []
      }
      // Diagnóstico de casamento: grava na resposta por que cada nível falhou
      // (nome exato? normalizado? slug? cadastro vazio?) — nunca mais cair no
      // fallback FNV sem saber o motivo.
      const nomeCadastroProva = []
      for (let i = 0; i < candidatos.length; i++) {
        const n = String(candidatos[i].get('nome') || '')
        if (normalizarNomeSetorParaCasamento(n) === alvo) {
          nomeCadastroProva.push(n)
        }
      }
      const diag = {
        setor_lead: String(nomeLead || ''),
        alvo_normalizado: alvo,
        slug_derivado_lead: slugAlvo,
        total_cadastro: candidatos.length,
        nomes_cadastro_normalizados_iguais: nomeCadastroProva,
      }
      for (let i = 0; i < candidatos.length; i++) {
        if (String(candidatos[i].get('nome') || '') === String(nomeLead || '')) {
          return { rec: candidatos[i], criterio: 'nome_exato', diagnostico: diag }
        }
      }
      if (!alvo) return null
      for (let i = 0; i < candidatos.length; i++) {
        if (normalizarNomeSetorParaCasamento(candidatos[i].get('nome')) === alvo) {
          return { rec: candidatos[i], criterio: 'nome_normalizado', diagnostico: diag }
        }
      }
      for (let i = 0; i < candidatos.length; i++) {
        if (String(candidatos[i].get('slug') || '') === slugAlvo) {
          return { rec: candidatos[i], criterio: 'slug_derivado', diagnostico: diag }
        }
      }
      diag.nomes_cadastro = candidatos.map(function (c) {
        return String(c.get('nome') || '')
      })
      return { rec: null, criterio: 'sem_casamento', diagnostico: diag }
    }
    const nomeSetorLead = String(rec.get('setor') || '')
    let seloVersao = 'V7.5'
    let seloHash = ''
    let seloOrigem = ''
    let casamentoSetor = null
    let casamentoDiagnostico = null
    try {
      casamentoSetor = encontrarSetorCadastro(nomeSetorLead)
      if (casamentoSetor) casamentoDiagnostico = casamentoSetor.diagnostico || null
    } catch (_) {
      casamentoSetor = null
      casamentoDiagnostico = null
    }
    if (casamentoSetor && casamentoSetor.rec) {
      const q = lerJsonCampo(casamentoSetor.rec.get('questionario')) || {}
      const inst = (q && (q.instrumento || q.instrumento_v75)) || {}
      // JSVM: q pode chegar como array de bytes mesmo depois do lerJsonCampo
      // quando o campo não é JSON válido — o casamento achou o setor, mas o
      // instrumento não pôde ser lido. Verificação EXPLÍCITA de objeto antes de
      // acessar propriedades (TypeError 'Cannot read property' de undefined/null
      // na primeira reexecução pós-deploy vinha daqui).
      const instOk = inst && typeof inst === 'object' && !Array.isArray(inst)
      const hv = instOk ? inst.instrumento_versao || inst.versao || '' : ''
      const hh = instOk ? inst.instrumento_hash || inst.hash || '' : ''
      if (instOk && hh) {
        seloVersao = String(hv || 'V7.5')
        seloHash = String(hh)
        seloOrigem =
          'setores.questionario.instrumento (migration 0133) — casamento por ' +
          casamentoSetor.criterio +
          ' (cadastro: "' +
          String(casamentoSetor.rec.get('nome') || '') +
          '")'
      }
    }
    // ALINHAMENTO selo ↔ diagnóstico: o casamento_diagnostico usa a
    // normalização de nome; o escolhedor do selo tem que usar a MESMA
    // comparação. Quando o diagnóstico achou correspondência normalizada
    // (nomes_cadastro_normalizados_iguais não vazio), o selo vem desse setor
    // do cadastro — fallback=false, origem=cadastro. O FNV inline segue
    // sendo ÚLTIMO recurso, só para setor realmente sem casamento.
    if (
      !seloHash &&
      casamentoDiagnostico &&
      (casamentoDiagnostico.nomes_cadastro_normalizados_iguais || []).length > 0
    ) {
      try {
        const alvoSelo = normalizarNomeSetorParaCasamento(nomeSetorLead)
        let candidatosSelo = []
        try {
          candidatosSelo = $app.findRecordsByFilter('setores', '', 'ordem', 50, 0) || []
        } catch (_) {
          candidatosSelo = []
        }
        let recSelo = null
        for (let i = 0; i < candidatosSelo.length; i++) {
          if (normalizarNomeSetorParaCasamento(candidatosSelo[i].get('nome')) === alvoSelo) {
            recSelo = candidatosSelo[i]
            break
          }
        }
        if (recSelo) {
          const q2 = lerJsonCampo(recSelo.get('questionario')) || {}
          const inst2 = (q2 && (q2.instrumento || q2.instrumento_v75)) || {}
          // Mesma guarda de objeto do bloco principal (JSVM pode entregar q2
          // não-objeto mesmo após lerJsonCampo).
          const inst2Ok = inst2 && typeof inst2 === 'object' && !Array.isArray(inst2)
          const hv2 = inst2Ok ? inst2.instrumento_versao || inst2.versao || '' : ''
          const hh2 = inst2Ok ? inst2.instrumento_hash || inst2.hash || '' : ''
          if (inst2Ok && hh2) {
            seloVersao = String(hv2 || 'V7.5')
            seloHash = String(hh2)
            seloOrigem =
              'setores.questionario.instrumento (migration 0133) — casamento por nome_normalizado (cadastro: "' +
              String(recSelo.get('nome') || '') +
              '")'
          } else if (q2 && typeof q2 === 'object') {
            // Instrumento não gravado nesse setor do cadastro: hash calculado
            // sobre o questionário DO CADASTRO com o mesmo algoritmo da 0133
            // — a origem do selo segue sendo o cadastro (fallback=false).
            seloHash = hashFnv1a(
              JSON.stringify({ v: seloVersao, s: String(recSelo.get('slug') || ''), q: q2 }),
            )
            seloOrigem =
              'setores.questionario (cadastro) — instrumento não gravado no setor; hash calculado inline sobre o questionário do cadastro (mesmo algoritmo da migration 0133) — casamento por nome_normalizado (cadastro: "' +
              String(recSelo.get('nome') || '') +
              '")'
          }
        }
      } catch (_) {}
    }
    let caiuFallback = false
    if (!seloHash) {
      // ÚLTIMO RECURSO — caiu no fallback: registro EXPLÍCITO (console + marca
      // propagada para o resultado e para logs_auditoria).
      caiuFallback = true
      const chaves = Object.keys(respostas).sort()
      seloHash = hashFnv1a(JSON.stringify({ v: seloVersao, s: slugSetor, r: chaves }))
      seloOrigem = 'fallback_fnv1a_inline (sobre chaves de resposta + versão)'
      console.log(
        '[REV2][SELO_FALLBACK] lead=' +
          leadId +
          ' setor_lead="' +
          nomeSetorLead +
          '" — setor NÃO casou com o cadastro setores (nome exato/normalizado/slug); selo calculado pelo método alternativo FNV inline. Verificar nomenclatura do setor no cadastro.',
      )
    }

    // ---------- 2-B. FORMATO 1 — ESPECIFICAÇÃO V1.0 (docs/ESPECIFICACAO_FORMATO1_SECOES.md) ----------
    // §1.2/§1.3 — nove blocos canônicos (secao_identificacao + secao_1..8), chaves fixas;
    // §2      — bloco com id/numero (deslocamento +1)/secao_instrumento/titulo/subtitulo/perguntas;
    // §2.1    — total_perguntas/total_respondidas DERIVADOS do conteúdo;
    // §3.1    — pergunta com pergunta_id/enunciado/tipo/status/resposta/opcoes/requer_verificacao;
    // §3.2    — pergunta_id composto <setor_slug>.<secao>.<item>; identificação usa
    //           secao=0 (<setor_slug>.0.<item>, itens 1..6, §5.2);
    // §3.3    — instrumento_versao + instrumento_hash UMA vez no CABEÇALHO de `secoes`
    //           (um fato, uma declaração — NUNCA por resposta);
    // §4.5    — chave com sufixo (ex.: trade_1_13_encomenda) vira subitem da pergunta composta;
    // §6.1/§6.4 — resposta sem origem é DECLARADA (requer_verificacao true), nunca preenchida;
    // §6.5    — ordem crescente por seção e item.
    function inferirTipoResposta(valor) {
      const s = String(valor === null || valor === undefined ? '' : valor).trim()
      if (s === 'Sim' || s === 'Não' || s === 'Parcialmente') return 'escala_3'
      if (s.length > 200) return 'textarea'
      return 'text'
    }

    // Enunciados literais do instrumento em vigor (cadastro `setores`, questionário
    // V7.5 gravado pela 0133): mapa "secao.item" → texto literal. Correspondência
    // pela numeração OFICIAL seção.item (§3.2e — leitura por comparação, nunca
    // por semelhança/posição, §8.3).
    const mapaEnunciados = {}
    try {
      if (casamentoSetor && casamentoSetor.rec) {
        const qCad = lerJsonCampo(casamentoSetor.rec.get('questionario')) || {}
        const chavesQ = Object.keys(qCad)
        for (let iq = 0; iq < chavesQ.length; iq++) {
          const blocoQ = qCad[chavesQ[iq]]
          if (!blocoQ || typeof blocoQ !== 'object' || typeof blocoQ.length !== 'number') continue
          for (let jp = 0; jp < blocoQ.length; jp++) {
            const itemQ = blocoQ[jp]
            const txtQ = String((itemQ && itemQ.texto) || '')
            const mmQ = txtQ.match(/^(\d+)\.(\d+)(\D|$)/)
            if (mmQ && !mapaEnunciados[mmQ[1] + '.' + mmQ[2]]) {
              mapaEnunciados[mmQ[1] + '.' + mmQ[2]] = txtQ
            }
          }
        }
      }
    } catch (_) {}

    const secoesBlocos = {}
    function blocoDe(secaoNum) {
      const chave = secaoNum === 0 ? 'secao_identificacao' : 'secao_' + secaoNum
      if (!secoesBlocos[chave]) {
        secoesBlocos[chave] = {
          id: chave,
          numero: secaoNum + 1,
          secao_instrumento: secaoNum === 0 ? null : secaoNum,
          titulo: secaoNum === 0 ? 'Identificação da Empresa' : 'Seção ' + secaoNum,
          subtitulo: null,
          perguntas: {},
          // subitens por pergunta_id composto (§4.5) — NUNCA undefined: o
          // base.subitens.push(...) da 1ª reexecução pós-deploy explodiu com
          // "Cannot read property 'push' of undefined" quando a pergunta
          // composta já existia como chave no objeto (acesso via []).
          subitens: [],
        }
      }
      return secoesBlocos[chave]
    }

    // §5.2 — os seis campos canônicos de identificação (secao=0, itens 1..6);
    // e-mail e telefone NÃO entram aqui (são do bloco cliente — §5.2).
    const camposIdentificacao = [
      { item: 1, enunciado: 'Razão Social', campo: 'razao_social' },
      { item: 2, enunciado: 'CNPJ', campo: 'cnpj' },
      { item: 3, enunciado: 'Data', campo: 'created' },
      { item: 4, enunciado: 'Segmento', campo: 'segmento' },
      { item: 5, enunciado: 'Respondente', campo: 'nome_completo' },
      { item: 6, enunciado: 'Cargo', campo: 'cargo' },
    ]
    for (let ci = 0; ci < camposIdentificacao.length; ci++) {
      const cfg = camposIdentificacao[ci]
      let valor = ''
      try {
        valor = String(rec.get(cfg.campo) || '')
      } catch (_) {
        valor = ''
      }
      const temValor = String(valor).trim() !== ''
      const pidIdent = slugSetor + '.0.' + cfg.item
      blocoDe(0).perguntas[pidIdent] = {
        pergunta_id: pidIdent,
        enunciado: cfg.enunciado,
        tipo: 'text',
        status: temValor ? 'respondido' : 'nao_respondido',
        resposta: temValor ? valor : null,
        opcoes: null,
        requer_verificacao: !temValor,
        chave_origem: 'leads.' + cfg.campo,
      }
    }

    // Seções 1..8 — uma pergunta por resposta do questionário, com pergunta_id
    // oficial <setor_slug>.<secao>.<item> (§3.2) e enunciado literal do cadastro
    // (§6.3). Resposta sem correspondência é declarada sem origem (§6.1).
    let semPerguntaId = 0
    const chavesSemOrigem = []
    const chavesResposta = Object.keys(respostas).sort()
    for (let ir = 0; ir < chavesResposta.length; ir++) {
      const k = chavesResposta[ir]
      const m = String(k).match(/^([a-z0-9]+)_(\d+)_(\d+)(?:_([a-z0-9_]+))?$/)
      if (!m) {
        semPerguntaId++
        chavesSemOrigem.push(k)
        continue
      }
      const secNum = Number(m[2])
      const itemNum = Number(m[3])
      if (secNum < 1 || secNum > 8) {
        semPerguntaId++
        chavesSemOrigem.push(k)
        continue
      }
      const pid = slugSetor + '.' + secNum + '.' + itemNum
      const enun = mapaEnunciados[secNum + '.' + itemNum] || null
      const valorR = respostas[k]
      if (m[4]) {
        // §4.5 — subitem de pergunta composta (ex.: 1.13 → encomenda/conta_e_ordem)
        const bloco = blocoDe(secNum)
        let base = bloco.perguntas[pid]
        if (!base || typeof base !== 'object' || !Array.isArray(base.subitens)) {
          base = {
            pergunta_id: pid,
            enunciado: enun,
            tipo: 'composto',
            status: 'respondido',
            resposta: null,
            opcoes: null,
            requer_verificacao: !enun,
            subitens: [],
            chave_original: k,
          }
          bloco.perguntas[pid] = base
        }
        base.subitens.push({ nome: m[4], resposta: valorR })
        base.status = 'respondido'
        if (enun) base.requer_verificacao = false
      } else {
        blocoDe(secNum).perguntas[pid] = {
          pergunta_id: pid,
          enunciado: enun,
          tipo: inferirTipoResposta(valorR),
          status: 'respondido',
          resposta: valorR,
          opcoes: null,
          requer_verificacao: !enun,
          chave_original: k,
        }
      }
    }

    // CABEÇALHO de `secoes` (§3.3) + os NOVE blocos na ordem canônica (§1.2/§6.5).
    // Os dois campos de controle são chaves de primeiro nível do bloco `secoes` —
    // a forma que o verificador Rev.2 (dossie_formato1/dossie_montar_pacote_core)
    // lê como cabeçalho presente; são metadados, nunca tratados como seção.
    const secoesFinal = {
      instrumento_versao: seloVersao,
      instrumento_hash: seloHash,
    }
    let secoesComPerguntaId = 0
    let totalRespostasPerguntas = 0
    let totalRespondidas = 0
    for (let sn = 0; sn <= 8; sn++) {
      const bloco = blocoDe(sn) // presença estrutural dos NOVE blocos (§1.2)
      let respondidasB = 0
      const pidsB = Object.keys(bloco.perguntas)
      for (let pb = 0; pb < pidsB.length; pb++) {
        const pq = bloco.perguntas[pidsB[pb]]
        if (pq && pq.status === 'respondido') respondidasB++
      }
      bloco.total_perguntas = pidsB.length
      bloco.total_respondidas = respondidasB
      secoesComPerguntaId += pidsB.length
      totalRespostasPerguntas += pidsB.length
      totalRespondidas += respondidasB
      secoesFinal[bloco.id] = bloco
    }

    const agoraIso = new Date().toISOString()
    const dossieReconstruido = {
      dossie: {
        id: rec.get('protocolo') || rec.id,
        setor: slugSetor,
        setor_exibido: rec.get('setor') || '',
        segmento: rec.get('segmento') || '',
        questionario_versao: seloVersao,
        criado_em: agoraIso,
        metodo: 'reconstrucao_rev2_contra_instrumento_v75_formato1_v10',
      },
      cliente: {
        nome_completo: rec.get('nome_completo') || '',
        razao_social: rec.get('razao_social') || '',
        cnpj: rec.get('cnpj') || '',
        email: rec.get('email') || '',
        cargo: rec.get('cargo') || '',
        setor: rec.get('setor') || '',
        faturamento_mensal: rec.get('faturamento_mensal') || '',
        formato_interesse: rec.get('formato_interesse') || '',
      },
      secoes: secoesFinal,
      anexos: {
        balanco_patrimonial: null,
        dre: null,
        fluxo_de_caixa: null,
        contrato_social: (rec.get('contrato_social') || [])[0] || null,
        observacao: 'documentos faltantes são obtidos na devolutiva (regra vigente)',
      },
    }

    // ---------- 3. dossies_versoes: registro novo com o SELO no JSON ----------
    let versaoAnterior = null
    try {
      const vs = $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 1, 0, {
        lead: rec.id,
      })
      versaoAnterior = vs && vs.length > 0 ? vs[0] : null
    } catch (_) {}
    const proximaVersao = versaoAnterior ? Number(versaoAnterior.getInt('versao') || 0) + 1 : 1

    const regVers = new Record($app.findCollectionByNameOrId('dossies_versoes'))
    regVers.set('lead', rec.id)
    regVers.set('versao', proximaVersao)
    regVers.set('motivo', 'reconstrucao_rev2')
    regVers.set('criado_por', usuarioAuditoria())
    regVers.set(
      'dados_entrada',
      JSON.stringify({
        versao_formato: 'rev2',
        formato1_rev2: {
          cabecalho_presente: true,
          instrumento_versao: seloVersao,
          instrumento_hash: seloHash,
          secoes_sem_pergunta_id: semPerguntaId,
          secoes_com_pergunta_id: secoesComPerguntaId,
          formato1_versao: '1.0',
          formato1_pergunta_id_padrao: 'setor.secao.item',
          formato1_cabecalho_unico: true,
          selo_origem: seloOrigem,
          selo_fallback: caiuFallback,
          setor_lead: nomeSetorLead,
        },
        respostas: respostas,
        dados_completos: dossieReconstruido,
        estado_anterior: {
          status: estadoAnterior.status,
          processado_em: estadoAnterior.processado_em,
          dossie_legado: true,
          hash_dados_anterior: hashDe(estadoAnterior.dados_completos),
        },
      }),
    )
    $app.save(regVers)

    // ---------- 4. grava o dossiê na lead e DISPARA a montagem ----------
    // PROVA FINAL — correção da causa-raiz da 2ª falha (montagem não executou):
    // rec era o objeto carregado ANTES da transição ('montagem_solicitada' →
    // 'novo' via e.record.original() do EVENTO viu 'novo'→'novo' = sem
    // transição). CORREÇÃO: recarregar a lead do banco DEPOIS do 1º save, de
    // forma que o EVENTO veja original()='novo' → novo save
    // 'montagem_solicitada' = transição REAL → EVENTO dispara de fato.
    rec.set('dados_completos', JSON.stringify(dossieReconstruido))
    rec.set('status', 'novo') // reabre para a transição do evento disparar
    $app.save(rec)
    // recarregar do banco para o save abaixo ser transição real aos olhos do
    // EVENTO (original() = 'novo')
    let recParaDisparo = null
    try {
      recParaDisparo = $app.findFirstRecordByFilter('leads', "id = '" + leadId + "'")
    } catch (_) {
      recParaDisparo = rec
    }
    rec = recParaDisparo

    let disparo = { evento_disparado: false, detalhe: null }
    try {
      rec.set('status', 'montagem_solicitada') // transição -> hook E3-A-2 roda
      $app.save(rec)
      disparo.evento_disparado = true
    } catch (errDisparo) {
      disparo = { evento_disparado: false, detalhe: String(errDisparo) }
    }

    // ---------- 5. leitura de volta: provas em banco ----------
    const recDepois = $app.findFirstRecordByFilter('leads', "id = '" + leadId + "'")

    let pacoteProva = null
    try {
      const pacs = $app.findRecordsByFilter(
        'pacotes_v2',
        "lead = '" + leadId + "'",
        '-created',
        5,
        0,
      )
      pacoteProva = (pacs || []).map((p) => {
        let pay = null
        try {
          pay = lerJsonCampo(p.get('payload'))
        } catch (_) {}
        return {
          id: p.id,
          execucao_id: p.get('execucao_id'),
          dossie_id: p.get('dossie_id'),
          schema_versao: p.get('schema_versao'),
          parte: p.get('parte'),
          tipo_pacote: (pay && pay.raiz && pay.raiz.tipo_pacote) || null,
          avisos: (pay && pay.avisos) || null,
          portao_cta: (pay && pay.portao_cta) || null,
          created: p.get('created'),
        }
      })
    } catch (errPac) {
      pacoteProva = { erro: String(errPac) }
    }

    let iaConsumoProva = []
    try {
      const dias = $app.findRecordsByFilter(
        'ia_consumo',
        "lead_id = '" + leadId + "'",
        '-created',
        10,
        0,
      )
      iaConsumoProva = (dias || []).map((c) => ({
        id: c.id,
        dia: c.get('dia'),
        tipo: c.get('tipo'),
        peso: c.get('peso'),
        funcao: c.get('funcao'),
        tokens_entrada: c.get('tokens_entrada'),
        tokens_saida: c.get('tokens_saida'),
        custo_usd: c.get('custo_usd'),
        created: c.get('created'),
      }))
    } catch (errIa) {
      iaConsumoProva = [{ erro: String(errIa) }]
    }

    let logsProva = []
    try {
      const lgs = $app.findRecordsByFilter(
        'logs_auditoria',
        "resource = '" + leadId + "'",
        '-created',
        15,
        0,
      )
      logsProva = (lgs || []).map((l) => ({
        id: l.id,
        action: l.get('action'),
        resource: l.get('resource'),
        created: l.get('created'),
        details: String(l.get('details') || '').substring(0, 600),
      }))
    } catch (_) {}

    let beatekDepois = null
    try {
      const bk2 = $app.findFirstRecordByFilter('leads', "id = '" + LEAD_PROTEGIDA + "'")
      beatekDepois = { updated: bk2.get('updated'), hash_dados: hashDe(bk2.get('dados_completos')) }
    } catch (_) {}

    logAuditoria(leadId, {
      resumo: 'RECONSTRUCAO_REV2_EXECUTADA',
      lead_id: leadId,
      dossies_versoes_id: regVers.id,
      versao: proximaVersao,
      instrumento_versao: seloVersao,
      instrumento_hash: seloHash,
      selo_origem: seloOrigem,
      selo_fallback: caiuFallback,
      casamento_setor_diagnostico: casamentoDiagnostico,
      secoes_com_pergunta_id: secoesComPerguntaId,
      chaves_sem_origem: chavesSemOrigem,
      formato1_versao: '1.0',
      formato1_pergunta_id_padrao: 'setor.secao.item',
      aviso_pre_reconstrucao: 'FORMATO1_LEGADO_PRE_RECONSTRUCAO',
      beatek_antes: beatekAntes,
      beatek_depois: beatekDepois,
    })

    return e.json(200, {
      ok: true,
      lead_id: leadId,
      dossies_versoes: { id: regVers.id, versao: proximaVersao, motivo: 'reconstrucao_rev2' },
      selo: {
        instrumento_versao: seloVersao,
        instrumento_hash: seloHash,
        origem: seloOrigem,
        fallback: caiuFallback,
        setor_lead: nomeSetorLead,
        casamento_diagnostico: casamentoDiagnostico,
        cabecalho_presente: true,
        aviso: caiuFallback
          ? 'SELO_FALLBACK_FNV — setor da lead NÃO casou com o cadastro setores; selo calculado pelo método alternativo. Verificar nomenclatura.'
          : null,
      },
      formato1_rev2: {
        versao_formato: 'rev2',
        formato1_versao: '1.0',
        pergunta_id_padrao: 'setor.secao.item',
        cabecalho_unico: true,
        blocos_secoes: 9,
        secoes_com_pergunta_id: secoesComPerguntaId,
        secoes_sem_pergunta_id: semPerguntaId,
        chaves_sem_origem: chavesSemOrigem,
        aviso:
          'FORMATO1_LEGADO_PRE_RECONSTRUCAO — dossiê anterior era legado; o reconstruído segue a ESPECIFICAÇÃO_FORMATO1_SECOES V1.0 (pergunta_id setor.secao.item; versão+hash só no cabeçalho).',
      },
      disparo_montagem: disparo,
      lead_depois: {
        status: recDepois.get('status'),
        processado_em: recDepois.get('processado_em'),
        dados_completos_tem_cabecalho:
          !!((lerJsonCampo(recDepois.get('dados_completos')) || {}).secoes || {})
            .instrumento_versao &&
          !!((lerJsonCampo(recDepois.get('dados_completos')) || {}).secoes || {}).instrumento_hash,
        formato1_v10_ok:
          !!((lerJsonCampo(recDepois.get('dados_completos')) || {}).secoes || {})
            .secao_identificacao &&
          !!(lerJsonCampo(recDepois.get('dados_completos')) || {}).secoes.secao_8,
      },
      pacotes_v2: pacoteProva,
      ia_consumo: iaConsumoProva,
      logs_auditoria: logsProva,
      beatek_antes: beatekAntes,
      beatek_depois: beatekDepois,
    })
  } catch (errGeral) {
    return e.json(500, {
      ok: false,
      erro: 'FALHA_RECONSTRUCAO',
      motivo: (errGeral && errGeral.message) || String(errGeral),
    })
  }
})
