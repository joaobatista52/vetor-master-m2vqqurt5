/// <reference path="../pb_data/types.d.ts" />

// ============================================================================
// R4 — ROTA TEMPORARIA DE PROVA D30 (sentido ii da R12) — REMOVER APOS A PROVA
// ============================================================================
// Padrao ja provado na R-W rev.5 e na R-C:
//   - Caminho de alta entropia sob /backend/v1/.
//   - Token de prova LITERAL no codigo (Licao 2 — variavel de ambiente nao e
//     lida no preview); sem token responde 403.
//   - A validacao roda pelo MESMO CODIGO da rota real /validar (Licao 17):
//     o handler relaya o payload sintetico via $http.send POST interno para
//     /backend/v1/pacote-v2/validar (mesmo padrao do relay payload_custom do
//     selftest, pacote_v2.js l.1810-1835), com header Authorization de um
//     login admin interno. ZERO logica de regra duplicada aqui.
//   - A /validar e dry_run por desenho: NADA e persistido em pacotes_v2.
//   - Disparo: GET com query token + modo (a prova dispara cada caso uma
//     unica vez, pelo proprio chamador da prova):
//       GET ...?token=<TOKEN>&modo=ping        -> prova de deploy + login admin
//       GET ...?token=<TOKEN>&modo=exec&caso=1 -> Caso 1 (completo, so Parte A)
//       GET ...?token=<TOKEN>&modo=exec&caso=2 -> Caso 2 (completo, A + B)
//   - Registrada com metodo GET de proposito (permitir o disparo pelo canal
//     de leitura da prova). POST a este caminho responde 404.
// VEDACOES cumpridas: nenhuma regra alterada, nenhuma gravacao, nenhuma
// chamada de IA (validacao deterministica), lead intocada.
// ============================================================================

routerAdd('GET', '/backend/v1/r4-prova-d30-temp/R4pR0vaD30-Kx7vR9mQ2wT5pZ8j', (e) => {
  const TOKEN = 'R4pR0vaD30-Kx7vR9mQ2wT5pZ8j'

  // ---------- utilidades (todas inline — VM re-vinculada, Licao 1) ----------
  function decodificar(raw) {
    if (raw === null || raw === undefined) return null
    if (typeof raw === 'string') return raw
    try {
      if (Array.isArray(raw)) {
        let s = ''
        for (let i = 0; i < raw.length; i++) s += String.fromCharCode(raw[i] & 0xff)
        return s
      }
      return String(raw)
    } catch (_) {
      return null
    }
  }

  function parseJson(raw) {
    const s = decodificar(raw)
    if (!s) return null
    try {
      return JSON.parse(s)
    } catch (_) {
      return null
    }
  }

  // Host: PB_INSTANCE_URL (alias interno deste mesmo backend — provado na
  // execucao 1: POST /validar respondeu em 44 ms e apareceu no log de requests).
  // O loopback 127.0.0.1:8090 NAO responde neste backend (2 execucoes travaram
  // 30 s sem o POST chegar a /validar — constatacao desta rodada).
  function hostBackend() {
    let host = 'http://127.0.0.1:8090'
    try {
      const pbUrl = $os.getenv('PB_INSTANCE_URL') || $os.getenv('VITE_POCKETBASE_URL')
      if (pbUrl) host = String(pbUrl).replace(/\/+$/, '')
    } catch (_) {}
    return host
  }

  // Login admin interno: token de auth gerado pela PROPRIA record (PB v0.36,
  // Record.newAuthToken) — padrao findFirstRecordByData (sync_site_leads.js
  // l.115). Sem senha, sem variavel de ambiente.
  function loginAdmin() {
    const rec = $app.findFirstRecordByData('users', 'role', 'admin')
    const token = rec.newAuthToken()
    if (!token) return { ok: false, erro_literal: 'newAuthToken devolveu vazio' }
    return { ok: true, token: token }
  }

  function postValidar(token, pacote) {
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers['Authorization'] = token.indexOf(' ') === -1 ? 'Bearer ' + token : token
    const res = $http.send({
      url: hostBackend() + '/backend/v1/pacote-v2/validar',
      method: 'POST',
      headers: headers,
      body: JSON.stringify(pacote),
      timeout: 120,
    })
    return { status: res ? res.statusCode : 0, json: parseJson(res && res.raw) }
  }

  // ---------- geradores de payload sintetico (ASCII; dado inventado) --------
  function fasesSinteticas() {
    const titulos = {
      P1: 'Ingestao de Dados',
      P2: 'F1 Diagnostico',
      P3: 'Bloco CTA',
      P4: 'Bloco Solucao',
      P5: 'F2 Foresight',
      P6: 'F3 Estrategia',
      P7: 'F4 Capacidade',
      P8: 'F5 Execucao',
      P9: 'F5-BIS Desdobramento',
      P10: 'F6 Validacao Financeira',
      P11: 'F7 Governanca',
      P12: 'F8 Inovacao',
      P13: 'Consolidacao',
    }
    const out = {}
    for (let i = 1; i <= 13; i++) {
      const id = 'P' + i
      out[id] = {
        fase_id: id,
        fase_titulo: titulos[id],
        status: 'completo',
        fonte_prompt: 'Prompt sintetico ' + id + ' (prova R4 — payload inventado)',
        campos: {},
        requer_verificacao: [],
      }
    }
    return out
  }

  function dre15Sintetica() {
    const contas = [
      'Receita bruta de vendas',
      'Deducoes e impostos sobre vendas',
      'Custo das mercadorias vendidas',
      'Custos variaveis de producao',
      'Despesas com pessoal',
      'Despesas administrativas',
      'Despesas comerciais e marketing',
      'Despesas com ociosidade',
      'Depreciacao e amortizacao',
      'Resultado financeiro liquido',
      'Provisoes e ajustes',
      'Despesas financeiras',
      'Receitas financeiras',
      'IR/CSLL',
      'Participacoes e doacoes',
    ]
    const linhas = []
    for (let i = 0; i < 15; i++) {
      const proj = {}
      for (let y = 1; y <= 5; y++) proj['Y' + y] = 1000000 * (i + 1) * y
      linhas.push({
        linha: i + 1,
        conta: contas[i],
        valor: 1000000 * (i + 1),
        fonte: 'DRE sintetica da prova R4 (nao representa empresa real)',
        requer_verificacao: false,
        valores_projetados: proj,
      })
    }
    return { linhas: linhas }
  }

  function erecSintetico() {
    const qtds = { Eliminar: 4, Reduzir: 5, Elevar: 5, Criar: 6 }
    const secoes = {}
    const chaves = Object.keys(qtds)
    for (let i = 0; i < chaves.length; i++) {
      const arr = []
      for (let k = 1; k <= qtds[chaves[i]]; k++) {
        arr.push({
          item: 'Item ' + chaves[i] + ' ' + k + ' (sintetico prova R4)',
          base_conclusiva: 'Secao de custo do questionario sintetico',
          dimensao: 'Financeiro',
          fonte: 'Prova R4 — payload inventado',
        })
      }
      secoes[chaves[i]] = arr
    }
    return { secoes: secoes }
  }

  function gabaritoSintetico() {
    const nomes = [
      'Margem EBITDA',
      'ROIC vs WACC + 5%',
      'Divida Liquida / EBITDA',
      'Margem de Seguranca',
      'LTV / CAC',
      'FCF > 0 em Y2',
      'ROE',
    ]
    const indicadores = []
    for (let i = 0; i < nomes.length; i++) {
      indicadores.push({
        indicador: nomes[i],
        valor: 'sintetico (prova R4)',
        referencia: 'payload inventado da prova R4',
        status_validacao: 'nao_avaliado',
      })
    }
    return {
      titulo: 'Stress Test de Buffett (sintetico prova R4)',
      indicadores: indicadores,
      total_indicadores: 7,
      veredito: 'sintetico — prova R4',
    }
  }

  function cs19Sintetico() {
    const slots = []
    const nomes = ['Slot 1', 'Slot 2', 'Slot 3', 'Slot 4', 'Slot 5']
    for (let i = 0; i < nomes.length; i++) {
      slots.push({ slot: nomes[i], descricao: 'slot sintetico prova R4', status: 'carregado' })
    }
    return {
      titulo: 'Confirmacao de Carga dos 5 Slots (sintetico prova R4)',
      questionario_versao: '7.2',
      dossie_id: 'r4-prova-d30',
      slots: slots,
      declaracao_carga: 'CARGA DE DADOS CONFIRMADA — payload sintetico da prova R4',
      autorizacao_devolutiva_cs20: 'Sim, autorizo',
      slots_carregados: 5,
      slots_pendentes: 0,
    }
  }

  function metadadosSinteticos() {
    return {
      timestamp_inicio: new Date().toISOString(),
      timestamp_fim: new Date().toISOString(),
      custo_gateway_usd: null,
      tokens_entrada: null,
      tokens_saida: null,
      schema_versao: '2.0',
      questionario_versao: '7.2',
      motor_versao: 'prova-r4-d30',
      nivel_assinatura: 'Bespoke CaaS',
    }
  }

  function naoTrafegaSintetico() {
    return {
      prompts_sintese: true,
      regras_orquestracao: true,
      curadoria_base: true,
      raciocinio_interno: true,
      observacao: 'Bloco nao trafega — payload sintetico da prova R4.',
    }
  }

  // Caso 1 — tipo_pacote completo, nivel profundo, parte A, 13 fases validas,
  // projetos_e_planos null, SEM Parte B emitida (D30 sentido ii da R12).
  function pacoteCaso1() {
    return {
      schema_versao: '2.0',
      parte: 'A',
      execucao_id: 'r4-prova-d30-exec-caso1',
      dossie_id: 'r4-prova-d30-caso1',
      nivel_profundidade: 'profundo',
      tipo_pacote: 'completo',
      origem_pacote: 'automatico',
      conteudo_fases: fasesSinteticas(),
      artefatos_financeiros: {
        dre_15_linhas: dre15Sintetica(),
        erec_a9: erecSintetico(),
        gabarito_a8: gabaritoSintetico(),
        cs19: cs19Sintetico(),
      },
      projetos_e_planos: null,
      metadados_execucao: metadadosSinteticos(),
      nao_trafega: naoTrafegaSintetico(),
    }
  }

  // Caso 2 — equivalente ao Caso 1 COM as duas metades: mesma Parte A +
  // Parte B emitida (projetos_e_planos com as contagens do profundo:
  // 6 projetos, 12 planos, 116 etapas, 7 OKRs, 7 linhas Hoshin, 5 rituais).
  function pacoteCaso2() {
    const p1 = pacoteCaso1()
    const objetivos = []
    const perspectivas = ['Financeira', 'Cliente', 'Processos', 'Aprendizado']
    for (let i = 1; i <= 14; i++) {
      objetivos.push({
        objetivo_id: 'OBJ-' + (i < 10 ? '0' + i : i),
        perspectiva: perspectivas[(i - 1) % 4],
        descricao: 'Objetivo estrategico sintetico ' + i + ' (prova R4)',
      })
    }
    const projetos = []
    for (let i = 1; i <= 6; i++) {
      projetos.push({
        projeto_id: 'PRJ-0' + i,
        projeto_nome: 'Projeto Sintetico ' + i + ' (prova R4)',
        objetivo_estrategico_id: 'OBJ-0' + i,
      })
    }
    const planos = []
    for (let i = 1; i <= 12; i++) {
      const nEtapas = i <= 8 ? 10 : 9 // 8*10 + 4*9 = 116
      const etapas = []
      for (let k = 1; k <= nEtapas; k++) {
        etapas.push({
          etapa_id: 'PAC-' + (i < 10 ? '0' + i : i) + '-E' + (k < 10 ? '0' + k : k),
          o_que: 'Executar entrega sintetica ' + k + ' do plano ' + i,
          por_que: 'Sustenta o projeto ' + i + ' da prova R4',
          onde: 'Empresa sintetica da prova R4',
          quem: 'Consultor sintetico',
          quando: 'Semana ' + k,
          como: 'Rotina sintetica de execucao',
          quanto: 'R$ 1.000 (sintetico)',
          risco: {
            descricao: 'Risco sintetico ' + k,
            probabilidade: 'baixa',
            impacto: 'medio',
            mitigacao: 'Mitigacao sintetica da prova R4',
          },
        })
      }
      planos.push({
        plano_id: 'PAC-' + (i < 10 ? '0' + i : i),
        projeto_id: 'PRJ-0' + (((i - 1) % 6) + 1),
        titulo: 'Plano de Acao Sintetico ' + i,
        etapas: etapas,
      })
    }
    const okrs = []
    for (let i = 1; i <= 7; i++) {
      okrs.push({
        okr_id: 'OKR-0' + i,
        projeto_id: 'PRJ-0' + (((i - 1) % 6) + 1),
        plano_id: null,
        objetivo: 'OKR sintetico ' + i + ' (prova R4)',
        krs: [],
      })
    }
    const hoshin = []
    for (let i = 1; i <= 7; i++) {
      hoshin.push({
        objetivo_estrategico_id: 'OBJ-0' + i,
        area: 'Area sintetica ' + i,
        meta: 'Meta sintetica ' + i + ' (prova R4)',
      })
    }
    const rituais = []
    for (let i = 1; i <= 5; i++) {
      rituais.push({
        ritual_id: 'RIT-0' + i,
        nome: 'Ritual sintetico ' + i,
        cadencia: 'mensal',
      })
    }
    p1.parte = 'AB'
    p1.execucao_id = 'r4-prova-d30-exec-caso2'
    p1.dossie_id = 'r4-prova-d30-caso2'
    p1.projetos_e_planos = {
      objetivos_estrategicos: objetivos,
      projetos: projetos,
      planos_acao: planos,
      okrs: okrs,
      matriz_hoshin: hoshin,
      rituais_desdobramento: rituais,
    }
    return p1
  }

  // ------------------------------- Corpo -----------------------------------
  try {
    const info = e.requestInfo ? e.requestInfo() : {}
    const q = (info && info.query) || {}

    if (!q.token || q.token !== TOKEN) {
      return e.json(403, {
        ok: false,
        codigo: 'R4_PROVA_TOKEN_INVALIDO',
        mensagem: 'Rota de prova sem token — acesso negado.',
      })
    }

    const modo = String(q.modo || 'ping')

    if (modo === 'ping') {
      let login = null
      let erroLogin = null
      try {
        login = loginAdmin()
      } catch (errL) {
        erroLogin = errL && errL.message ? String(errL.message) : String(errL)
      }
      return e.json(200, {
        ok: true,
        modo: 'ping',
        rota: 'r4-prova-d30-temp',
        host_usado: hostBackend(),
        admin_login_ok: !!(login && login.ok),
        admin_login_erro: erroLogin || (login && !login.ok ? login.erro_literal : null),
        observacao: 'Prova de deploy da rota temporaria R4. Nada persistido.',
      })
    }

    if (modo === 'exec') {
      const caso = String(q.caso || '')
      let pacote = null
      try {
        pacote = caso === '1' ? pacoteCaso1() : caso === '2' ? pacoteCaso2() : null
      } catch (errP) {
        return e.json(200, {
          ok: false,
          modo: 'exec',
          caso: caso,
          erro_literal: 'falha ao montar payload: ' + (errP && errP.message ? errP.message : errP),
          persistiu_dados: false,
        })
      }
      if (!pacote) {
        return e.json(200, {
          ok: false,
          modo: 'exec',
          caso: caso,
          erro_literal: 'caso desconhecido (use caso=1 ou caso=2)',
          persistiu_dados: false,
        })
      }
      let login = null
      let erroLogin = null
      try {
        login = loginAdmin()
      } catch (errL2) {
        erroLogin = errL2 && errL2.message ? String(errL2.message) : String(errL2)
      }
      const token = login && login.ok ? login.token : null
      let res = null
      let erroHttp = null
      try {
        res = postValidar(token, pacote)
      } catch (errH) {
        erroHttp = errH && errH.message ? String(errH.message) : String(errH)
      }
      return e.json(200, {
        ok: !erroHttp && res && res.status > 0,
        modo: 'exec',
        caso:
          caso === '1'
            ? 'Caso 1 — completo, so Parte A, sem Parte B'
            : 'Caso 2 — completo, Parte A + Parte B',
        host_usado: hostBackend(),
        admin_login_ok: !!(login && login.ok),
        admin_login_erro: erroLogin || (login && !login.ok ? login.erro_literal : null),
        erro_http_interno: erroHttp,
        status_http_validar: res ? res.status : 0,
        resposta_validar_literal: res ? res.json : null,
        payload_resumo: {
          tipo_pacote: pacote.tipo_pacote,
          parte: pacote.parte,
          nivel_profundidade: pacote.nivel_profundidade,
          projetos_e_planos: pacote.projetos_e_planos === null ? null : 'preenchido',
        },
        persistiu_dados: false,
        dry_run: true,
      })
    }

    return e.json(200, { ok: false, erro_literal: 'modo desconhecido (use ping ou exec)' })
  } catch (errG) {
    try {
      console.error('[r4-prova-temp] erro geral: ' + (errG && errG.message ? errG.message : errG))
    } catch (_) {}
    return e.json(500, {
      ok: false,
      codigo: 'R4_PROVA_ERRO_INTERNO_500',
      mensagem: errG && errG.message ? String(errG.message) : String(errG),
    })
  }
})
