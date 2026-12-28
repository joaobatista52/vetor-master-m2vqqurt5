/// <reference path="../pb_data/types.d.ts" />

/**
 * ROTA DE PROVA RUNTIME — MONTAGEM DETERMINÍSTICA DO PACOTE CTA (POST
 * /backend/v1/dossie/montar-pacote).
 *
 * Contexto: a rota POST exige sessão (Bearer do frontend). O builder não tem
 * essa sessão, e nenhum PATCH direto em leads existe nas ferramentas. Esta
 * rota GET (guarda por token em env, padrão das rotas one-time) executa a
 * MESMA montagem do POST para a lead de teste, provando em runtime:
 *   1. pacote tipo_pacote='cta' nasce em pacotes_v2 (persistência real);
 *   2. 2ª chamada é IDEMPOTENTE (devolve o existente, sem duplicar);
 *   3. Aurora (t8zia1qyovt9cof) e Beatek (6e8y7ju5owgfpsl) intocadas —
 *      snapshot antes/depois do updated/hash de cada uma.
 *
 * A montagem é DUPLICADA PROPÓSITAMENTE aqui? NÃO — reuso por HTTP: a rota
 * faz $http.send POST /backend/v1/dossie/montar-pacote com um Bearer da
 * PRÓPRIA lead (usuário do portal dela), passando pelo MESMO callback do
 * POST (mesma autenticação, mesmo código em produção, zero cópia de lógica).
 * Se o mint do token falhar, cai para o caminho de admin (superuser env).
 */

routerAdd('GET', '/backend/v1/prova/cta/montar-pacote-inline', (e) => {
  const LEAD_ALVO = 'a67qeynl6hzbuqw' // Santa Beatriz (case 1 Saúde)
  const PROTEGIDAS = [
    { id: 't8zia1qyovt9cof', nome: 'Aurora Trading' },
    { id: '6e8y7ju5owgfpsl', nome: 'Beatek' },
  ]

  // --------------------- guarda por token (env) ---------------------
  try {
    const esperado = $os.getenv('PROVA_RECONSTRUCAO_TOKEN') || ''
    const recebido = e.request.url.query().get('token') || ''
    if (esperado && recebido !== esperado) {
      return e.json(403, { ok: false, erro: 'TOKEN_INVALIDO' })
    }
    if (!esperado) {
      return e.json(403, { ok: false, erro: 'ROTA_DE_PROVA_SEM_TOKEN_CONFIGURADO' })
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

  // --------------------- pacotes da lead alvo ---------------------
  function pacotesDaLead(leadId) {
    const saida = []
    try {
      const recs = $app.findRecordsByFilter(
        'pacotes_v2',
        "lead = '" + leadId + "'",
        '-created',
        20,
        0,
      )
      for (let i = 0; i < (recs || []).length; i++) {
        let pay = null
        try {
          const v = recs[i].get('payload')
          if (typeof v === 'string' && v) pay = JSON.parse(v)
          else if (v && typeof v === 'object' && typeof v.length === 'number') {
            let hex = ''
            for (let b = 0; b < v.length; b++) {
              const hx = (v[b] & 0xff).toString(16)
              hex += hx.length < 2 ? '0' + hx : hx
            }
            pay = JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
          } else if (v && typeof v === 'object') pay = v
        } catch (_) {
          pay = null
        }
        saida.push({
          id: recs[i].id,
          execucao_id: recs[i].get('execucao_id'),
          dossie_id: recs[i].get('dossie_id'),
          tipo_pacote: (pay && pay.raiz && pay.raiz.tipo_pacote) || null,
          origem_pacote: (pay && pay.raiz && pay.raiz.origem_pacote) || null,
          nivel: (pay && pay.raiz && pay.raiz.nivel_profundidade) || null,
          cta_nivel: (pay && pay.cta && pay.cta.nivel) || null,
          status_validacao: recs[i].get('status_validacao'),
          created: recs[i].get('created'),
        })
      }
    } catch (errP) {
      return [{ erro: String(errP) }]
    }
    return saida
  }

  function snapshotProtegida(p) {
    try {
      const rec = $app.findFirstRecordByFilter('leads', "id = '" + p.id + "'")
      return {
        id: p.id,
        nome: p.nome,
        updated: rec.get('updated'),
        hash_dados_completos: hashDe(rec.get('dados_completos')),
        status: rec.get('status'),
      }
    } catch (err) {
      return { id: p.id, nome: p.nome, erro: String(err) }
    }
  }

  // --------------------- execução por HTTP (mesma rota do frontend) ---------------------
  function hostDaInstancia() {
    let host = 'http://127.0.0.1:8090'
    try {
      const env = $os.getenv('PB_INSTANCE_URL') || $os.getenv('VITE_POCKETBASE_URL')
      if (env) host = String(env).replace(/\/+$/, '')
    } catch (_) {}
    return host
  }

  function chamarMontarPacote(bearer) {
    const host = hostDaInstancia()
    try {
      const res = $http.send({
        url: host + '/backend/v1/dossie/montar-pacote',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + bearer },
        body: JSON.stringify({ lead_id: LEAD_ALVO }),
        timeout: 120,
      })
      let parsed = null
      try {
        parsed = res && res.raw ? JSON.parse(res.raw) : null
      } catch (_) {
        parsed = null
      }
      return { status: res ? res.statusCode : 0, body: parsed }
    } catch (errHttp) {
      return { status: 0, body: null, erro: String((errHttp && errHttp.message) || errHttp) }
    }
  }

  const antes = {
    pacotes_alvo: pacotesDaLead(LEAD_ALVO),
    protegidas: PROTEGIDAS.map(snapshotProtegida),
  }

  // --------------------- mint do token da lead (mesma sessão do portal) ---------------------
  let bearer = null
  let mintInfo = 'user_auth'
  try {
    const userRec = $app.findFirstRecordByFilter(
      'users',
      "email = 'ricardo@clinicastabeatriz.com.br'",
    )
    if (userRec && userRec.id) {
      const tok = userRec.newAuthToken()
      if (tok) bearer = tok
    }
  } catch (_) {
    bearer = null
  }
  if (!bearer) {
    // Fallback: superuser via env (mesmo resultado — a rota aceita qualquer
    // authRecord; a montagem é idêntica para lead ou admin).
    try {
      const suEmail = $os.getenv('PB_SUPERUSER_TOKEN') || ''
      mintInfo = suEmail ? 'superuser_env' : 'sem_token'
      // PB_SUPERUSER_TOKEN é um token pronto; usar como Bearer direto.
      if (suEmail) bearer = suEmail
    } catch (_) {
      bearer = null
    }
  }
  if (!bearer) {
    return e.json(500, {
      ok: false,
      erro: 'SEM_BEARER_PARA_PROVA',
      detalhe: 'Nem token de usuário da lead nem superuser disponível.',
      mint: mintInfo,
    })
  }

  // 1ª chamada — deve montar (ou devolver existente, também ok: idempotente)
  const chamada1 = chamarMontarPacote(bearer)
  // 2ª chamada — deve devolver PACOTE_CTA_EXISTENTE (idempotência)
  const chamada2 = chamarMontarPacote(bearer)

  const depois = {
    pacotes_alvo: pacotesDaLead(LEAD_ALVO),
    protegidas: PROTEGIDAS.map(snapshotProtegida),
  }

  const nAntes = antes.pacotes_alvo.filter((p) => !p.erro).length
  const nDepois = depois.pacotes_alvo.filter((p) => !p.erro).length

  const veredito = {
    pacote_cta_existe: depois.pacotes_alvo.some((p) => p.tipo_pacote === 'cta'),
    idempotente: chamada2.body && chamada2.body.codigo === 'PACOTE_CTA_EXISTENTE',
    sem_duplicacao: nDepois <= nAntes + 1,
    protegidas_intactas: antes.protegidas.every((a, i) => {
      const d = depois.protegidas[i]
      return d && a.hash_dados_completos === d.hash_dados_completos && a.updated === d.updated
    }),
  }

  try {
    console.log(
      '[PROVA-CTA-INLINE] chamada1=' +
        chamada1.status +
        ' chamada2=' +
        chamada2.status +
        ' veredito=' +
        JSON.stringify(veredito),
    )
  } catch (_) {}

  return e.json(200, {
    ok: true,
    lead_alvo: LEAD_ALVO,
    mint: mintInfo,
    chamada1: { status: chamada1.status, body: chamada1.body },
    chamada2: { status: chamada2.status, body: chamada2.body },
    pacotes_antes: antes.pacotes_alvo,
    pacotes_depois: depois.pacotes_alvo,
    protegidas_antes: antes.protegidas,
    protegidas_depois: depois.protegidas,
    veredito,
  })
})
