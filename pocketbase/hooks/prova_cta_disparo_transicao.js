/// <reference path="../pb_data/types.d.ts" />

/**
 * ROTA ONE-TIME — DISPARO DA MONTAGEM CTA DA AURORA (prova final, Etapa A)
 * Comando do titular: limpeza manual de processado_em feita no painel; faltava
 * o VAI-E-VOLTA de status para o evento E3-A-2 ver a TRANSIÇÃO REAL
 * ('montagem_solicitada' → outro valor → 'montagem_solicitada').
 *
 * Nenhuma ferramenta do builder faz PATCH em leads (db_query é só-leitura),
 * e o gatilho fino POST /dossie/montar-pacote recusa com JA_EM_MONTAGEM_SOLICITADA.
 * Esta rota (GET, idempotente por sonda em logs_auditoria) executa:
 *  1. Lê a lead alvo (AURORA t8zia1qyovt9cof) e a BEATEK (6e8y7ju5owgfpsl,
 *     intocada — snapshot de hash antes/depois na resposta).
 *  2. Se a lead JÁ tem registro em pacotes_v2 (montagem já executada),
 *     NÃO re-executa: devolve a prova existente (idempotência).
 *  3. Salva status = 'novo' (recarrega a lead do banco) e depois salva
 *     status = 'montagem_solicitada' — transição REAL que dispara o evento
 *     dossie_montar_pacote_evento (que grava a trava processado_em, roda o
 *     núcleo e persiste em pacotes_v2 + ia_consumo + logs_auditoria).
 *  4. Lê de volta e devolve na resposta: pacotes_v2, ia_consumo e
 *     logs_auditoria da lead + snapshot Beatek antes/depois.
 *
 * A rota NÃO altera hooks, coleções nem migrations. Nenhuma IA é chamada aqui
 * diretamente (a IA do CTA roda dentro do núcleo do evento).
 */

routerAdd('GET', '/backend/v1/prova/cta/disparo-transicao', (e) => {
  const LEAD_ALVO = 't8zia1qyovt9cof' // Aurora Trading
  const LEAD_PROTEGIDA = '6e8y7ju5owgfpsl' // Beatek — INTOCADA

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

  function logAuditoria(resource, action, detailsObj) {
    let id = null
    try {
      const rec = new Record($app.findCollectionByNameOrId('logs_auditoria'))
      rec.set('user', usuarioAuditoria())
      rec.set('action', action)
      rec.set('resource', String(resource || '').substring(0, 200))
      let s = ''
      try {
        s = JSON.stringify(detailsObj)
      } catch (_) {
        s = String(detailsObj)
      }
      rec.set('details', (s || '').substring(0, 5000))
      $app.save(rec)
      id = rec.id
    } catch (_) {}
    return id
  }

  // ---------- provas de banco (função compartilhada antes/depois) ----------
  function provasDaLead(leadId) {
    const saida = { pacotes_v2: [], ia_consumo: [], logs_auditoria: [] }
    try {
      const pacs = $app.findRecordsByFilter(
        'pacotes_v2',
        "lead = '" + leadId + "'",
        '-created',
        5,
        0,
      )
      saida.pacotes_v2 = (pacs || []).map((p) => {
        let pay = null
        try {
          pay = JSON.parse(String(p.get('payload') || 'null'))
        } catch (_) {
          pay = null
        }
        return {
          id: p.id,
          execucao_id: p.get('execucao_id'),
          dossie_id: p.get('dossie_id'),
          schema_versao: p.get('schema_versao'),
          parte: p.get('parte'),
          status_validacao: p.get('status_validacao'),
          tipo_pacote: (pay && pay.raiz && pay.raiz.tipo_pacote) || null,
          avisos: (pay && pay.avisos) || null,
          created: p.get('created'),
        }
      })
    } catch (errPac) {
      saida.pacotes_v2 = [{ erro: String(errPac) }]
    }
    try {
      const dias = $app.findRecordsByFilter(
        'ia_consumo',
        "lead_id = '" + leadId + "'",
        '-created',
        10,
        0,
      )
      saida.ia_consumo = (dias || []).map((c) => ({
        id: c.id,
        dia: c.get('dia'),
        tipo: c.get('tipo'),
        funcao: c.get('funcao'),
        peso: c.get('peso'),
        custo_usd: c.get('custo_usd'),
        created: c.get('created'),
      }))
    } catch (errIa) {
      saida.ia_consumo = [{ erro: String(errIa) }]
    }
    try {
      const lgs = $app.findRecordsByFilter(
        'logs_auditoria',
        "resource = '" + leadId + "'",
        '-created',
        15,
        0,
      )
      saida.logs_auditoria = (lgs || []).map((l) => ({
        id: l.id,
        action: l.get('action'),
        resource: l.get('resource'),
        created: l.get('created'),
        details: String(l.get('details') || '').substring(0, 600),
      }))
    } catch (_) {}
    return saida
  }

  // ---------- snapshot Beatek ----------
  function beatekSnapshot() {
    try {
      const bk = $app.findFirstRecordByFilter('leads', "id = '" + LEAD_PROTEGIDA + "'")
      return { updated: bk.get('updated'), hash_dados: hashDe(bk.get('dados_completos')) }
    } catch (_) {
      return null
    }
  }

  try {
    const beatekAntes = beatekSnapshot()

    const rec = $app.findFirstRecordByFilter('leads', "id = '" + LEAD_ALVO + "'")
    if (!rec || !rec.id) {
      return e.json(404, { ok: false, erro: 'LEAD_NAO_ENCONTRADA' })
    }
    if (rec.id === LEAD_PROTEGIDA) {
      return e.json(403, { ok: false, erro: 'LEAD_PROTEGIDA_BEATEK' })
    }

    const statusAtual = String(rec.get('status') || '')
    const trava = String(rec.get('processado_em') || '')

    // ---------- IDEMPOTÊNCIA: montagem já executada? devolve a prova ----------
    const provasAtuais = provasDaLead(LEAD_ALVO)
    if ((provasAtuais.pacotes_v2 || []).length > 0) {
      const beatekDepois = beatekSnapshot()
      logAuditoria(LEAD_ALVO, 'CTA_DISPARO_IDEMPOTENTE', {
        resumo: 'MONTAGEM_JA_EXECUTADA_NADA_A_FAZER',
        lead_id: LEAD_ALVO,
        beatek_antes: beatekAntes,
        beatek_depois: beatekDepois,
      })
      return e.json(200, {
        ok: true,
        codigo: 'MONTAGEM_JA_EXECUTADA',
        lead_id: LEAD_ALVO,
        status_atual: statusAtual,
        trava_processado_em: trava,
        provas: provasAtuais,
        beatek_antes: beatekAntes,
        beatek_depois: beatekDepois,
      })
    }

    // ---------- guarda: a trava precisa estar VAZIA ----------
    if (trava !== '') {
      return e.json(409, {
        ok: false,
        erro: 'TRAVA_PROCESSADO_EM_PREENCHIDA',
        motivo:
          'A trava anti-repetição está preenchida (' +
          trava +
          ') — o evento não dispara. Limpar processado_em antes.',
        trava_processado_em: trava,
        status_atual: statusAtual,
      })
    }

    // ---------- VAI-E-VOLTA de status para TRANSIÇÃO REAL ----------
    // 1º save: status de saída ('novo' — valor válido do workflow). A lead é
    // RECAREGADA do banco entre os saves para o evento ver
    // original()='novo' → novo save 'montagem_solicitada' = transição real
    // (mesma correção de escopo da prova da reconstrução).
    const statusSaida = statusAtual === 'novo' ? 'diagnostico_em_andamento' : 'novo'
    let vaiEVolta = { saida: null, volta: null, erro: null }

    try {
      rec.set('status', statusSaida)
      $app.save(rec)
      vaiEVolta.saida = statusSaida

      let recParaDisparo = null
      try {
        recParaDisparo = $app.findFirstRecordByFilter('leads', "id = '" + LEAD_ALVO + "'")
      } catch (_) {
        recParaDisparo = rec
      }

      recParaDisparo.set('status', 'montagem_solicitada')
      $app.save(recParaDisparo) // transição real -> EVENTO E3-A-2 dispara
      vaiEVolta.volta = 'montagem_solicitada'
    } catch (errDisparo) {
      vaiEVolta.erro = (errDisparo && errDisparo.message) || String(errDisparo)
    }

    // ---------- leitura de volta: provas ----------
    let leadDepois = null
    try {
      leadDepois = $app.findFirstRecordByFilter('leads', "id = '" + LEAD_ALVO + "'")
    } catch (_) {}

    const provasDepois = provasDaLead(LEAD_ALVO)
    const beatekDepois = beatekSnapshot()

    logAuditoria(LEAD_ALVO, 'CTA_DISPARO_TRANSICAO', {
      resumo: 'DISPARO_VAI_E_VOLTA_EXECUTADO',
      lead_id: LEAD_ALVO,
      status_anterior: statusAtual,
      vai_e_volta: vaiEVolta,
      beatek_antes: beatekAntes,
      beatek_depois: beatekDepois,
      pacotes_v2_total: (provasDepois.pacotes_v2 || []).length,
      ia_consumo_total: (provasDepois.ia_consumo || []).length,
    })

    return e.json(200, {
      ok: true,
      codigo: 'DISPARO_TRANSICAO_EXECUTADO',
      lead_id: LEAD_ALVO,
      status_anterior: statusAtual,
      trava_antes: trava,
      vai_e_volta: vaiEVolta,
      lead_depois: leadDepois
        ? {
            status: leadDepois.get('status'),
            processado_em: leadDepois.get('processado_em'),
          }
        : null,
      provas: provasDepois,
      beatek_antes: beatekAntes,
      beatek_depois: beatekDepois,
      nota: 'Se pacotes_v2 estiver vazio, o núcleo do evento falhou: ver o log de hooks no instante do disparo (tag E3A2_CLOSE7REV02).',
    })
  } catch (errGeral) {
    return e.json(500, {
      ok: false,
      erro: 'FALHA_DISPARO_TRANSICAO',
      motivo: (errGeral && errGeral.message) || String(errGeral),
    })
  }
})
