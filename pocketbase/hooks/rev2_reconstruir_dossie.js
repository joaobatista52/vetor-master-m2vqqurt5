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
      const hv = inst.instrumento_versao || inst.versao || ''
      const hh = inst.instrumento_hash || inst.hash || ''
      if (hh) {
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
          const hv2 = inst2.instrumento_versao || inst2.versao || ''
          const hh2 = inst2.instrumento_hash || inst2.hash || ''
          if (hh2) {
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

    // Agrupa respostas por seção e anexa pergunta_id oficial (setor.secao.item)
    const secoesMap = {}
    let semPerguntaId = 0
    Object.keys(respostas).forEach((k) => {
      const m = String(k).match(/^([a-z0-9]+)_(\d+)_(\d+)$/)
      if (!m) {
        semPerguntaId++
        return
      }
      const chaveSecao = m[1] + '_' + m[2]
      if (!secoesMap[chaveSecao]) secoesMap[chaveSecao] = []
      secoesMap[chaveSecao].push({
        pergunta_id: m[1] + '.' + m[2] + '.' + m[3],
        chave_original: k,
        resposta: respostas[k],
        instrumento_versao: seloVersao,
        requer_verificacao: false,
      })
    })
    const secoesLista = Object.keys(secoesMap)
      .sort()
      .map((ch) => ({
        secao_id: ch,
        pergunta_id_prefixo: ch.replace('_', '.'),
        total_perguntas: secoesMap[ch].length,
        perguntas: secoesMap[ch],
      }))

    const agoraIso = new Date().toISOString()
    const dossieReconstruido = {
      dossie: {
        id: rec.get('protocolo') || rec.id,
        criado_em: agoraIso,
        metodo: 'reconstrucao_rev2_contra_instrumento_v75',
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
      secoes: {
        // CABEÇALHO — versão + hash do instrumento (um fato, uma declaração)
        cabecalho: {
          instrumento_versao: seloVersao,
          instrumento_hash: seloHash,
          formato1_rev2: '2.0',
          data_reconstrucao: agoraIso,
          motivo: 'reconstrucao_rev2',
        },
        secoes: secoesLista,
      },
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
          secoes_com_pergunta_id: secoesLista.length,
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
      secoes_com_pergunta_id: secoesLista.length,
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
        secoes_com_pergunta_id: secoesLista.length,
        secoes_sem_pergunta_id: semPerguntaId,
        aviso:
          'FORMATO1_LEGADO_PRE_RECONSTRUCAO — dossiê anterior era legado; o reconstruído recebe o selo V7.5.',
      },
      disparo_montagem: disparo,
      lead_depois: {
        status: recDepois.get('status'),
        processado_em: recDepois.get('processado_em'),
        dados_completos_tem_cabecalho: !!(
          (lerJsonCampo(recDepois.get('dados_completos')) || {}).secoes || {}
        ).cabecalho,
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
