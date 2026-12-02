/// <reference path="../pb_data/types.d.ts" />

/**
 * PACOTE V2.0 — ROTAS DE VALIDAÇÃO E INGESTÃO (ADMIN/CONSULTOR)
 * Rota: POST /backend/v1/pacote-v2/validar
 * Rota: POST /backend/v1/pacote-v2/ingestar
 *
 * ETAPA E2-F — VALIDAÇÃO COM MAPEAMENTO CORRETO (esta rodada):
 * O validador antigo procurava campos V1 na raiz (fases, dre, erec,
 * gabarito_auditoria, projetos, planos_acao, okrs) que não existem no
 * Pacote V2.0 real (que usa conteudo_fases, artefatos_financeiros.*,
 * projetos_e_planos.*). Correções:
 *   1. ADAPTADOR DE CAMPOS (criarPacoteNormalizado): função PURA, trabalha
 *      sobre leitura (não clona nem muta o pacote original — as regras lêem
 *      caminhos aninhados dele). Mapeia origem → destino:
 *        conteudo_fases → fases
 *        artefatos_financeiros.dre_15_linhas → dre {linhas:[...]}
 *        artefatos_financeiros.erec_a9 → erec
 *        artefatos_financeiros.gabarito_a8 → gabarito_auditoria
 *        nao_trafega → nao_trafega (mantém)
 *        projetos_e_planos.projetos → projetos
 *        projetos_e_planos.planos_acao → planos_acao
 *        projetos_e_planos.okrs → okrs
 *        projetos_e_planos.matriz_hoshin → matriz_hoshin
 *        projetos_e_planos.rituais_desdobramento → rituais
 *      Campo de origem ausente → destino null; presente (mesmo vazio) →
 *      valor real. Mesma entrada → mesma saída, sem efeito colateral.
 *   2. PARTIÇÃO EXPLÍCITA DE REGRAS POR PARTE (tabela em código, abaixo):
 *        PARTE A  → R1, R2, R3, R4, R5, R6
 *        PARTE B  → R1, R7, R8, R9, R10, R11 + bônus
 *        PARTE AB → R1..R11 + bônus
 *      Parte não detectada (null) → validação NÃO roda (415 já existente).
 *   3. REGRAS AJUSTADAS AO COMANDO 0 V2.0:
 *      R2 = conteudo_fases com P1..P13 (status ∈ {completo,parcial,bloqueado});
 *      R3 = DRE 15–18 linhas de conta com "fonte" (mantém E2-C);
 *      R4 = EREC A9 com 4 seções canônicas (contagem informativa);
 *      R5 = gabarito A8 aceita 7 OU 8 indicadores (total_indicadores);
 *      (E2-G) R4/R5 leem estruturas NORMALIZADAS no adaptador:
 *        erec vem de .secoes (case-insensitive), itens_por_secao e
 *        total_itens reportados; contagem ≠ Aurora (4/5/5/6=20) não falha.
 *        gabarito conta .indicadores (array); falha só se ausente, vazio
 *        ou fora da faixa 7–8. Faixa dentro → sem aviso.
 *      R6 = nao_trafega com 4 booleanos true;
 *      R7/R8/R9/bônus (okrs/hoshin/rituais) = contagens INFORMATIVAS.
 *
 * RODADA R-W (esta rodada):
 *   R14 — tipo_pacote='cta' com projetos_e_planos preenchido → BLOQUEIA.
 *   R15 — tipo_pacote='completo' exige nivel_profundidade definido e
 *     contagens dentro da matriz de faixas por nível → BLOQUEIA fora da
 *     faixa. NÃO se aplica a tipo_pacote='cta' nem a nivel_profundidade
 *     'indefinido' (esses passam sem checagem de contagem). Pacote sem
 *     tipo_pacote (legado/Aurora) segue sem R14/R15.
 *   REFERENCIA_CONTAGENS deixa de ser só informativa: passa a ser a FONTE
 *     ÚNICA de contagens da matriz (faixas derivadas por política de
 *     multiplicadores por nível — sem segunda tabela de contagens). Quando
 *     a contagem sai da faixa, o aviso "referência Aurora — informativo"
 *     vira violação BLOQUEANTE. Níveis: profundo=Bespoke CaaS,
 *     intermediario=MaaS Híbrido, essencial=SaaS Puro.
 *
 * RODADA R-W rev.4 (esta rodada):
 *   A checagem de faixa da matriz (R15) agora roda SEMPRE que o pacote tem
 *     tipo_pacote='completo' com nivel_profundidade reconhecido — inclusive
 *     quando a contagem coincide com a referência Aurora. Removida a guarda
 *     "!== REFERENCIA_CONTAGENS.<campo>" que curto-circuitava a faixa
 *     (efeito antigo: pacote 'essencial' com 6 projetos passava sem
 *     bloqueio por excesso). Ainda informativo (não bloqueia) quando a
 *     matriz não cobre o nível (chave null). Sem segunda tabela:
 *     REFERENCIA_CONTAGENS segue sendo a fonte única das contagens.
 *   avaliarR14R15RW (selftest) delega a validarR14/validarR15 — sem lógica
 *     própria duplicada: selftest e rota /validar dão o mesmo veredito.
 *   Escudo legado INTACTO: cabeçalho R-W (l.46-52) e early-returns de
 *     validarR14/validarR15 — pacote sem tipo_pacote (legado/Aurora)
 *     continua passando sem R14/R15.
 * RODADA R-X (esta rodada):
 *   R12 — parte "B" com projetos_e_planos nulo ou vazio → BLOQUEIA com o
 *     código NOVO PACOTE_V2_PARTE_B_VAZIA_419 (independe de tipo_pacote).
 *     Entra nas DUAS cópias do validador (/validar e /ingestar) e no
 *     selftest (casos R-X1..R-X4). R14, R15 e o escudo legado
 *     (pacote sem tipo_pacote) permanecem INTACTOS.
 *
 * RODADA R-Z (ITEM 3 — esta rodada):
 *   Selftest PARAMETRIZÁVEL: o corpo do POST ao /selftest pode carregar
 *     { "payload_custom": { ...pacote V2... } }. Quando presente, a rota
 *     executa ESSE pacote pelo MESMO caminho de validação da rota /validar
 *     — via $http.send interno (host 127.0.0.1:8090, padrão já usado por
 *     reprocessar_fase.js e pelas provas R-C/R-W rev.5), postando o pacote
 *     na própria /validar e devolvendo o MESMO JSON (valido, erros, codigos,
 *     blocos, regras_aplicadas, avisos, contagens) — sem NENHUMA lógica de
 *     regra duplicada e sem persistir nada (a /validar é dry_run). Sem
 *     payload_custom, os casos fixos (T1-T4, R-W1-R-W4, R-X1-R-X4) rodam
 *     como antes. Gate de admin existente mantido (sem token adicional).
 *
 *   4. MENSAGENS: cada erro/aviso carrega componente_validado (nome REAL
 *      V2.0 do campo), encontrado, esperado e status_regra
 *      (bloqueante | informativa). Códigos PACOTE_V2_* mantidos.
 *
 * CORREÇÃO DE SINTAXE (esta rodada): a tentativa anterior da E2-F (não
 * commitada) tinha o token solto "migrations" dentro de validarR9 da rota
 * /validar (linha ~698) — sintaxe inválida que impedia o hook inteiro de
 * carregar; por isso o validador antigo V1 continuava respondendo em
 * produção com 403/404/405/406/407/408/409/413. Corrigido.
 *
 * GARANTIAS E2-C/E2-E MANTIDAS (E2-E intacta — detecção em 4 níveis, 415/416):
 * (E2-G) EREC normalizado (.secoes case-insensitive) e gabarito contando
 * .indicadores; partição A ≠ B e detecção de parte NÃO alteradas.
 * 1. TODAS as respostas são JSON formatado — inclusive falha interna (500).
 * 2. Nenhuma regra lança throw (regraDefensiva converte exceção em erro).
 * 3. Detecção de parte em 4 níveis (E2-E) INTACTA — validada e não alterada.
 * 4. TODO o validador vive INLINE dentro de CADA callback: a JSVM executa
 *    callbacks em pools de VM separados e require() de módulo local falha
 *    ("Invalid module") — por isso nada é importado de pacote_v2_validacao.js.
 */

// ============================================================================
// ROTAS — cada callback é AUTOSSUFICIENTE (zero referências de topo).
// A TABELA DE PARTIÇÃO (E2-F 2.2) é declarada DENTRO de cada callback:
//   PARTE A  → ['R1','R2','R3','R4','R5','R6']
//   PARTE B  → ['R1','R7','R8','R9','R10','R11','BONUS']
//   PARTE AB → ['R1'..'R11','BONUS']
// ============================================================================

routerAdd('POST', '/backend/v1/pacote-v2/validar', (e) => {
  // --------------------- Constantes locais do callback ---------------------
  // TABELA DE PARTIÇÃO DE REGRAS POR PARTE (E2-F 2.2 — declarada em código)
  // R-W: R14 (CTA) e R15 (matriz por nível) entram na Parte B e AB.
  // R-X (R12) entra também (parte B vazia — bloqueante).
  const PARTITION_TABLE = {
    A: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'],
    B: ['R1', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R14', 'R15', 'BONUS'],
    AB: [
      'R1',
      'R2',
      'R3',
      'R4',
      'R5',
      'R6',
      'R7',
      'R8',
      'R9',
      'R10',
      'R11',
      'R12',
      'R14',
      'R15',
      'BONUS',
    ],
  }
  const CODIGOS = {
    JSON_INVALIDO: 'PACOTE_V2_JSON_INVALIDO_401',
    SCHEMA: 'PACOTE_V2_SCHEMA_INVALIDO_402',
    FASES: 'PACOTE_V2_FASES_INVALIDAS_403',
    DRE: 'PACOTE_V2_DRE_INVALIDA_404',
    EREC: 'PACOTE_V2_EREC_INVALIDO_405',
    GABARITO: 'PACOTE_V2_GABARITO_INVALIDO_406',
    NAOTRAFEGA: 'PACOTE_V2_NAOTRAFEGA_INVALIDO_407',
    PRJ: 'PACOTE_V2_PRJ_INVALIDO_408',
    PAC: 'PACOTE_V2_PAC_INVALIDO_409',
    ETAPAS: 'PACOTE_V2_ETAPAS_INVALIDAS_410',
    W2H: 'PACOTE_V2_5W2H_INCOMPLETO_411',
    FK: 'PACOTE_V2_FK_INVALIDA_412',
    DESDOBRAMENTO: 'PACOTE_V2_DESDOBRAMENTO_INVALIDO_413',
    PARTE_INDETERMINADA: 'PACOTE_V2_PARTE_INDETERMINADA_415',
    PARTE_INCOERENTE: 'PACOTE_V2_PARTE_INCOERENTE_416',
    AVISO_DRE: 'PACOTE_V2_DRE_AVISO_404A',
    R14: 'PACOTE_V2_CTA_COM_PLANOS_417',
    R15: 'PACOTE_V2_MATRIZ_NIVEL_418',
    R12: 'PACOTE_V2_PARTE_B_VAZIA_419',
  }
  const CODIGO_INTERNO = 'PACOTE_V2_ERRO_INTERNO_500'

  // R-W — REFERENCIA_CONTAGENS: FONTE ÚNICA de contagens da matriz (antes
  // era só informativa; agora alimenta as faixas bloqueantes de R15).
  const REFERENCIA_CONTAGENS = {
    projetos: 6,
    planos_acao: 12,
    etapas: 116,
    okrs: 7,
    hoshin: 7,
    rituais: 5,
  }

  // Normaliza o vocabulário do nivel_profundidade (montador: Bespoke CaaS /
  // MaaS Híbrido / SaaS Puro; titular: profundo / intermediário / essencial).
  // null → sem matriz: 'indefinido' ou não reconhecido passa SEM checagem
  // de contagem (regra R15).
  function chaveNivel(nivelStr) {
    const s = String(nivelStr || '')
      .trim()
      .toLowerCase()
    if (!s || s === 'indefinido') return null
    if (s.indexOf('bespoke') !== -1 || s.indexOf('caas') !== -1 || s.indexOf('profundo') !== -1)
      return 'profundo'
    if (
      s.indexOf('maas') !== -1 ||
      s.indexOf('híbrido') !== -1 ||
      s.indexOf('hibrido') !== -1 ||
      s.indexOf('intermedi') !== -1
    )
      return 'intermediario'
    if (s.indexOf('saas') !== -1 || s.indexOf('essencial') !== -1) return 'essencial'
    return null
  }

  // MATRIZ DE FAIXAS por nível — derivada de REFERENCIA_CONTAGENS (fonte
  // única de contagens; aqui vive apenas a POLÍTICA de faixa de cada nível).
  function faixasDoNivel(chave) {
    const r = REFERENCIA_CONTAGENS
    if (chave === 'profundo') {
      return {
        projetos: { min: r.projetos, max: r.projetos },
        planos_acao: { min: r.planos_acao - 4, max: r.planos_acao },
        etapas: { min: Math.round(r.etapas * 0.3), max: Math.round(r.etapas * 1.2) },
        okrs: { min: r.okrs, max: r.okrs },
        hoshin: { min: r.hoshin, max: r.hoshin },
        rituais: { min: r.rituais - 1, max: r.rituais + 1 },
      }
    }
    if (chave === 'intermediario') {
      return {
        projetos: { min: Math.round(r.projetos * 0.5), max: Math.round(r.projetos * 0.83) },
        planos_acao: {
          min: Math.round(r.planos_acao * 0.5),
          max: Math.round(r.planos_acao * 0.83),
        },
        etapas: { min: Math.round(r.etapas * 0.15), max: Math.round(r.etapas * 0.75) },
        okrs: { min: Math.round(r.okrs * 0.57), max: Math.round(r.okrs * 1.15) },
        hoshin: { min: 1, max: Math.round(r.hoshin * 0.86) },
        rituais: { min: 1, max: r.rituais + 1 },
      }
    }
    return {
      projetos: { min: 1, max: Math.round(r.projetos * 0.58) },
      planos_acao: { min: 1, max: Math.round(r.planos_acao * 0.5) },
      etapas: { min: 1, max: Math.round(r.etapas * 0.45) },
      okrs: { min: 1, max: Math.round(r.okrs * 0.58) },
      hoshin: { min: 0, max: Math.round(r.hoshin * 0.58) },
      rituais: { min: 1, max: r.rituais + 1 },
    }
  }

  // R14 — tipo_pacote='cta' com projetos_e_planos preenchido: BLOQUEIA.
  function validarR14(pacote, tipoPacote, erros) {
    if (tipoPacote !== 'cta') return
    const pep = pacote.projetos_e_planos
    const preenchido =
      pep !== undefined &&
      pep !== null &&
      ((typeof pep === 'object' && Object.keys(pep).length > 0) || typeof pep !== 'object')
    if (preenchido) {
      erros.push(
        erro(
          CODIGOS.R14,
          'projetos_e_planos',
          ehObjeto(pep) ? 'objeto (' + Object.keys(pep).length + ' chaves)' : typeof pep,
          'projetos_e_planos ausente ou vazio em pacote CTA',
          'R14: tipo_pacote=cta não pode vir com projetos_e_planos preenchido — pacote rejeitado.',
        ),
      )
    }
  }

  // R15 — tipo_pacote='completo': exige nivel_profundidade definido; as
  // contagens são checadas contra a matriz pelas regras R7/R8/R9/bônus
  // quando recebem a chave do nível. 'cta' e 'indefinido' passam sem
  // checagem de contagem. Devolve a chave do nível (ou null).
  function validarR15(pacote, tipoPacote, erros, avisos) {
    if (tipoPacote !== 'completo') return null
    const nivelBruto =
      typeof pacote.nivel_profundidade === 'string' ? pacote.nivel_profundidade.trim() : ''
    if (!nivelBruto) {
      erros.push(
        erro(
          CODIGOS.R15,
          'nivel_profundidade',
          null,
          'nivel_profundidade definido para tipo_pacote=completo',
          'R15: pacote completo sem nivel_profundidade — pacote rejeitado.',
        ),
      )
      return null
    }
    const chave = chaveNivel(nivelBruto)
    if (!chave) {
      avisos.push(
        aviso(
          CODIGOS.R15,
          'nivel_profundidade',
          nivelBruto,
          'nível reconhecido (profundo/intermediário/essencial) ou "indefinido"',
          'nivel_profundidade não reconhecido — contagens seguem sem checagem de matriz (informativo).',
        ),
      )
    }
    return chave
  }

  // --------------------- Helpers locais (defensivos) ----------------------

  function ehObjeto(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v)
  }

  function responder500(err, contexto) {
    const mensagem = err && err.message ? String(err.message) : String(err)
    try {
      console.error('[pacote_v2/validar] ' + contexto + ': ' + mensagem)
      if (err && err.stack) {
        console.error('[pacote_v2/validar] stack: ' + String(err.stack))
      }
    } catch (_) {}
    return e.json(500, {
      ok: false,
      codigo: CODIGO_INTERNO,
      mensagem: mensagem,
    })
  }

  function extrairJsonCorpo() {
    try {
      const info = e.requestInfo ? e.requestInfo() : {}
      const raw = (info && info.body) || {}
      if (typeof raw === 'string') {
        return JSON.parse(raw)
      }
      return raw
    } catch (_) {
      return null
    }
  }

  // Extrai o primeiro objeto JSON embutido em texto (com ou sem texto ao redor)
  function extrairJsonDeTexto(texto) {
    const trimmed = (texto || '').trim()
    if (!trimmed) return null
    try {
      return JSON.parse(trimmed)
    } catch (_) {
      // continua: procura objeto embutido balanceado
    }
    const start = trimmed.indexOf('{')
    if (start === -1) return null
    let depth = 0
    let inString = false
    let escaped = false
    for (let i = start; i < trimmed.length; i++) {
      const ch = trimmed.charAt(i)
      if (escaped) {
        escaped = false
        continue
      }
      if (ch === '\\') {
        escaped = true
        continue
      }
      if (ch === '"') inString = !inString
      if (inString) continue
      if (ch === '{') depth++
      if (ch === '}') {
        depth--
        if (depth === 0) {
          const candidate = trimmed.slice(start, i + 1)
          try {
            return JSON.parse(candidate)
          } catch (_) {
            // continua procurando outro início
          }
        }
      }
    }
    return null
  }

  // ---------------- E2-F — formatadores de erro/aviso (modo auditoria) ----

  // Descritor compacto do valor encontrado (nunca vaza o objeto inteiro)
  function descriptorDe(v) {
    if (v === undefined || v === null) return null
    if (Array.isArray(v)) return 'array (' + v.length + ' itens)'
    if (typeof v === 'object') return 'objeto (' + Object.keys(v).length + ' chaves)'
    return String(v)
  }

  function erro(codigo, componente, encontrado, esperado, mensagem, extra) {
    const item = {
      codigo: codigo,
      mensagem: mensagem,
      componente_validado: componente,
      status_regra: 'bloqueante',
    }
    item.detalhe = { encontrado: encontrado === undefined ? null : encontrado, esperado: esperado }
    if (extra) {
      for (const k in extra) item.detalhe[k] = extra[k]
    }
    return item
  }

  function aviso(codigo, componente, encontrado, esperado, mensagem, extra) {
    const item = erro(codigo, componente, encontrado, esperado, mensagem, extra)
    item.status_regra = 'informativa'
    return item
  }

  function regraDefensiva(nomeRegra, fn) {
    try {
      return fn()
    } catch (err) {
      // Nunca propaga: converte qualquer exceção de regra em erro formatado
      return {
        ok: false,
        erros: [
          {
            codigo: CODIGO_INTERNO,
            mensagem:
              'Regra ' +
              nomeRegra +
              ' falhou inesperadamente: ' +
              String(err && err.message ? err.message : err),
            componente_validado: nomeRegra,
            status_regra: 'bloqueante',
            detalhe: { encontrado: null, esperado: null },
          },
        ],
        avisos: [],
        contagens: null,
      }
    }
  }

  // ---------------- E2-F — ADAPTADOR DE CAMPOS (V2.0 → normalizado) -------
  /**
   * Função PURA: recebe o objeto raiz do pacote e devolve um leitor com os
   * nomes que as 11 regras conhecem. NÃO muta nem clona o pacote original —
   * apenas lê caminhos aninhados dele. Mesma entrada → mesma saída.
   * Origem ausente → destino null; origem presente (mesmo vazia) → valor real.
   *
   * E2-G — NORMALIZAÇÃO DO EREC (R4) E DO GABARITO (R5) no adaptador:
   *   erec: se existir .secoes, usa .secoes como fonte (JSON real da Aurora
   *     coloca as 4 seções lá, capitalizadas); senão usa o próprio EREC.
   *     As 4 chaves são procuradas CASE-INSENSITIVE ("Eliminar"/"eliminar").
   *     Saída normalizada: { eliminar:[], reduzir:[], elevar:[], criar:[],
   *     _erec_meta: { secoes_encontradas, itens_por_secao, total_itens } }.
   *     Itens preservados como estão.
   *   gabarito_auditoria: se o objeto tiver .indicadores (array), esse é o
   *     array de indicadores; se NÃO tiver (array cru), é tratado como
   *     array direto (compatibilidade). _gabarito_meta carrega
   *     total_indicadores (do ARRAY, não das chaves do objeto pai),
   *     faixa_aceita ("7-8") e nomes_dos_indicadores.
   *     Ausente → null (e meta = null), como antes.
   */
  function normalizarErec(erec) {
    if (!ehObjeto(erec)) return { norm: null, meta: null }
    const fonte = ehObjeto(erec.secoes) ? erec.secoes : erec
    const mapa = {}
    const chaves = Object.keys(fonte)
    for (let i = 0; i < chaves.length; i++) {
      mapa[String(chaves[i]).trim().toLowerCase()] = fonte[chaves[i]]
    }
    const secoes = ['eliminar', 'reduzir', 'elevar', 'criar']
    const secoesEncontradas = []
    const itensPorSecao = {}
    const norm = {}
    let totalItens = 0
    for (let i = 0; i < secoes.length; i++) {
      const s = secoes[i]
      const v = mapa[s]
      if (v === undefined) continue
      secoesEncontradas.push(s)
      const itens = Array.isArray(v) ? v : ehObjeto(v) ? Object.keys(v).length : []
      const n = Array.isArray(itens) ? itens.length : itens
      itensPorSecao[s] = n
      totalItens += n
      norm[s] = Array.isArray(v) ? v : ehObjeto(v) ? v : []
    }
    return {
      norm: norm,
      meta: {
        secoes_encontradas: secoesEncontradas,
        itens_por_secao: itensPorSecao,
        total_itens: totalItens,
      },
    }
  }

  function normalizarGabarito(g) {
    if (!ehObjeto(g) && !Array.isArray(g)) return { norm: null, meta: null }
    const indicadores = Array.isArray(g) ? g : Array.isArray(g.indicadores) ? g.indicadores : null
    const meta = {
      total_indicadores: indicadores ? indicadores.length : 0,
      faixa_aceita: '7-8',
      nomes_dos_indicadores: [],
    }
    if (indicadores) {
      const nomes = []
      for (let i = 0; i < indicadores.length; i++) {
        const it = indicadores[i]
        nomes.push(
          ehObjeto(it) && it.nome
            ? String(it.nome)
            : ehObjeto(it) && it.indicador
              ? String(it.indicador)
              : ehObjeto(it) && it.titulo
                ? String(it.titulo)
                : 'indicador ' + (i + 1),
        )
      }
      meta.nomes_dos_indicadores = nomes
    }
    return { norm: g, meta: meta }
  }

  function criarPacoteNormalizado(pacote) {
    const raiz = ehObjeto(pacote) ? pacote : null
    const af = raiz && ehObjeto(raiz.artefatos_financeiros) ? raiz.artefatos_financeiros : null
    const pep = raiz && ehObjeto(raiz.projetos_e_planos) ? raiz.projetos_e_planos : null

    function pegar(v) {
      return v === undefined ? null : v
    }

    // DRE: array cru → { linhas: [...] }; objeto com .linhas → mantém;
    // objeto sem .linhas → { linhas: [] } (presente mas sem linhas).
    function wrapDre(v) {
      if (v === undefined) return null
      if (Array.isArray(v)) return { linhas: v }
      if (ehObjeto(v)) {
        if (Array.isArray(v.linhas)) return v
        return { linhas: [] }
      }
      return v
    }

    const erecNorm = normalizarErec(af ? af.erec_a9 : undefined)
    const gabNorm = normalizarGabarito(af ? af.gabarito_a8 : undefined)

    return {
      original: pacote,
      norm: {
        fases: pegar(raiz ? raiz.conteudo_fases : undefined),
        dre: wrapDre(af ? af.dre_15_linhas : undefined),
        erec: erecNorm.norm,
        erec_meta: erecNorm.meta,
        gabarito_auditoria: gabNorm.norm,
        gabarito_meta: gabNorm.meta,
        nao_trafega: pegar(raiz ? raiz.nao_trafega : undefined),
        projetos: pegar(pep ? pep.projetos : undefined),
        planos_acao: pegar(pep ? pep.planos_acao : undefined),
        okrs: pegar(pep ? pep.okrs : undefined),
        matriz_hoshin: pegar(pep ? pep.matriz_hoshin : undefined),
        rituais: pegar(pep ? pep.rituais_desdobramento : undefined),
        // E2-I: objetivos_estrategicos vive DENTRO de projetos_e_planos no
        // JSON real da Aurora; fallback para a raiz (V1) por compatibilidade.
        objetivos_estrategicos:
          pegar(pep ? pep.objetivos_estrategicos : undefined) ||
          pegar(raiz ? raiz.objetivos_estrategicos : undefined) ||
          [],
      },
    }
  }

  // Contagens encontradas (informativas) para o resumo da resposta
  function contagensNorm(norm) {
    let etapas = 0
    if (Array.isArray(norm.planos_acao)) {
      for (let i = 0; i < norm.planos_acao.length; i++) {
        const p = norm.planos_acao[i]
        if (p && Array.isArray(p.etapas)) etapas += p.etapas.length
      }
    }
    return {
      fases: ehObjeto(norm.fases) ? Object.keys(norm.fases).length : 0,
      projetos: Array.isArray(norm.projetos) ? norm.projetos.length : 0,
      planos_acao: Array.isArray(norm.planos_acao) ? norm.planos_acao.length : 0,
      etapas: etapas,
      okrs: Array.isArray(norm.okrs) ? norm.okrs.length : 0,
      hoshin: Array.isArray(norm.matriz_hoshin)
        ? norm.matriz_hoshin.length
        : ehObjeto(norm.matriz_hoshin)
          ? Object.keys(norm.matriz_hoshin).length
          : 0,
      rituais: Array.isArray(norm.rituais) ? norm.rituais.length : 0,
    }
  }

  // ------------------- Regras (E2-F — leitura do pacote NORMALIZADO) ------

  // R1 — schema_versao + dossie_id (estrutural, bloqueante; roda em A, B e AB)
  function validarR1(pacote, erros) {
    const sv = typeof pacote.schema_versao === 'string' ? pacote.schema_versao.trim() : ''
    if (!sv) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'schema_versao',
          null,
          'string iniciada por "2." (ex.: 2.0)',
          'Campo obrigatório ausente: schema_versao.',
        ),
      )
    } else if (!/^2\./.test(sv)) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'schema_versao',
          sv,
          'string iniciada por "2." (ex.: 2.0)',
          'schema_versao fora do padrão do Pacote V2.0.',
        ),
      )
    }
    const did = typeof pacote.dossie_id === 'string' ? pacote.dossie_id.trim() : ''
    if (!did) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'dossie_id',
          null,
          'string não vazia',
          'Campo obrigatório ausente: dossie_id.',
        ),
      )
    }
  }

  // R2 — conteudo_fases: objeto com P1..P13, status ∈ {completo,parcial,bloqueado}
  function validarR2(norm, erros) {
    const fases = norm.fases
    if (!ehObjeto(fases)) {
      erros.push(
        erro(
          CODIGOS.FASES,
          'conteudo_fases',
          descriptorDe(fases),
          'objeto com fases P1..P13',
          'Bloco "conteudo_fases" ausente ou inválido (esperado objeto com P1..P13).',
        ),
      )
      return
    }
    const faltando = []
    for (let i = 1; i <= 13; i++) {
      if (!ehObjeto(fases['P' + i])) faltando.push('P' + i)
    }
    if (faltando.length > 0) {
      erros.push(
        erro(
          CODIGOS.FASES,
          'conteudo_fases',
          'faltando: ' + faltando.join(', '),
          '13 fases P1..P13, cada uma objeto',
          'Bloco "conteudo_fases" incompleto: fases ausentes ou não-objeto.',
        ),
      )
    }
    const statusInvalidos = []
    const chaves = Object.keys(fases)
    for (let i = 0; i < chaves.length; i++) {
      const f = fases[chaves[i]]
      if (!ehObjeto(f)) continue
      const st = typeof f.status === 'string' ? f.status.trim().toLowerCase() : ''
      if (st !== 'completo' && st !== 'parcial' && st !== 'bloqueado') {
        statusInvalidos.push(chaves[i] + '="' + st + '"')
      }
    }
    if (statusInvalidos.length > 0) {
      erros.push(
        erro(
          CODIGOS.FASES,
          'conteudo_fases',
          statusInvalidos.join(', '),
          'status de cada fase ∈ {completo, parcial, bloqueado}',
          'Fases com status ausente ou fora dos valores canônicos.',
        ),
      )
    }
  }

  // R3 — DRE (mantém E2-C): 15–18 linhas de conta com "fonte" em cada
  function validarR3(norm, erros, avisos) {
    const dre = norm.dre
    if (!ehObjeto(dre)) {
      erros.push(
        erro(
          CODIGOS.DRE,
          'artefatos_financeiros.dre_15_linhas',
          descriptorDe(dre),
          'objeto com array "linhas" (15 a 18 linhas de conta)',
          'Bloco DRE (dre_15_linhas) ausente ou inválido.',
        ),
      )
      return
    }
    const linhas = Array.isArray(dre.linhas) ? dre.linhas : []
    const linhasConta = []
    const linhasIgnoradas = []
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i]
      if (!ehObjeto(l)) continue
      const rotulo = String(l.linha || l.rotulo || l.conta || l.nome || '').trim()
      if (!rotulo) continue
      const ehSubtotal =
        /^(=|\(-\)|\(\+\)|\(\+\/-\)|subtotal|total|demonstração)/i.test(rotulo) ||
        /^receita\s+bruta$|^receita\s+l[íi]quida$|^margem\s+bruta$|^margem\s+de\s+contribui[çc][ãa]o$|^ebitda$|^ebit\b|^lucro\s+l[íi]quido$|^ebt\b/i.test(
          rotulo,
        )
      if (ehSubtotal) {
        linhasIgnoradas.push(rotulo)
        continue
      }
      linhasConta.push(l)
    }
    const qtdConta = linhasConta.length
    if (qtdConta < 15 || qtdConta > 18) {
      erros.push(
        erro(
          CODIGOS.DRE,
          'artefatos_financeiros.dre_15_linhas',
          qtdConta,
          '15 a 18 linhas de conta (ignorando subtotais e cabeçalhos)',
          'DRE fora da faixa aceitável de LINHAS DE CONTA.',
          { ignoradas: linhasIgnoradas.length },
        ),
      )
    } else if (qtdConta !== 15) {
      avisos.push(
        aviso(
          CODIGOS.AVISO_DRE,
          'artefatos_financeiros.dre_15_linhas',
          qtdConta,
          15,
          'DRE com ' +
            qtdConta +
            ' linhas de conta (faixa 15–18 aceita com aviso; padrão canônico = 15).',
        ),
      )
    }
    const semFonte = []
    for (let i = 0; i < linhasConta.length; i++) {
      const f = linhasConta[i].fonte
      const temFonte = typeof f === 'string' ? f.trim().length > 0 : !!f
      if (!temFonte) {
        semFonte.push(linhasConta[i].linha || linhasConta[i].rotulo || 'linha ' + (i + 1))
      }
    }
    if (semFonte.length > 0) {
      erros.push(
        erro(
          CODIGOS.DRE,
          'artefatos_financeiros.dre_15_linhas',
          semFonte.length + ' linha(s) sem fonte',
          'todas as linhas de conta com "fonte"',
          'Linhas de conta da DRE sem o campo obrigatório "fonte".',
          { linhas: semFonte },
        ),
      )
    }
  }

  // R4 — EREC A9: normalizado (4 seções canônicas); contagem INFORMATIVA.
  // E2-G: norm.erec já vem da fonte .secoes (case-insensitive) com as 4
  // chaves minúsculas; faltando APÓS normalização é o único bloqueio de
  // estrutura. R4 só falha também se as 4 presentes estiverem VAZIAS.
  function validarR4(norm, erros, avisos) {
    const erec = norm.erec
    if (!ehObjeto(erec)) {
      erros.push(
        erro(
          CODIGOS.EREC,
          'artefatos_financeiros.erec_a9',
          descriptorDe(erec),
          'objeto com 4 seções canônicas (Eliminar, Reduzir, Elevar, Criar) [fonte .secoes aceita]',
          'Bloco EREC (erec_a9) ausente ou inválido.',
        ),
      )
      return
    }
    const meta = norm.erec_meta || { secoes_encontradas: [], itens_por_secao: {}, total_itens: 0 }
    const secoes = ['eliminar', 'reduzir', 'elevar', 'criar']
    const faltando = []
    const todasVazias = []
    for (let i = 0; i < secoes.length; i++) {
      const s = secoes[i]
      const v = erec[s]
      if (v === undefined || v === null) {
        faltando.push(s)
        continue
      }
      const n = Array.isArray(v) ? v.length : ehObjeto(v) ? Object.keys(v).length : 0
      if (n === 0) todasVazias.push(s)
    }
    if (faltando.length > 0) {
      erros.push(
        erro(
          CODIGOS.EREC,
          'artefatos_financeiros.erec_a9',
          'faltando seções após normalização: ' + faltando.join(', '),
          '4 seções canônicas (Eliminar, Reduzir, Elevar, Criar) em .secoes (case-insensitive)',
          'Bloco EREC sem as 4 seções canônicas.',
          {
            secoes_encontradas: meta.secoes_encontradas,
            itens_por_secao: JSON.stringify(meta.itens_por_secao),
            total_itens: meta.total_itens,
          },
        ),
      )
    } else if (todasVazias.length === 4) {
      erros.push(
        erro(
          CODIGOS.EREC,
          'artefatos_financeiros.erec_a9',
          'as 4 seções presentes mas todas vazias',
          'pelo menos um item em alguma seção do EREC',
          'Bloco EREC com as 4 seções canônicas todas vazias.',
          {
            secoes_encontradas: meta.secoes_encontradas,
            itens_por_secao: JSON.stringify(meta.itens_por_secao),
            total_itens: meta.total_itens,
          },
        ),
      )
    }
    // Contagem de itens é INFORMATIVA (Aurora = 20: 4+5+5+6) — divergência
    // da referência NÃO é falha (definido na E2-F).
    avisos.push(
      aviso(
        CODIGOS.EREC,
        'artefatos_financeiros.erec_a9',
        meta.total_itens + ' itens (' + meta.secoes_encontradas.join(' · ') + ')',
        'contagem informativa (referência Aurora = 20 itens: 4+5+5+6)',
        'Contagem de itens do EREC (informativa, não bloqueia).',
        { itens_por_secao: JSON.stringify(meta.itens_por_secao) },
      ),
    )
  }

  // R5 — gabarito A8: aceita 7 OU 8 indicadores (declara total_indicadores).
  // E2-G: norm.gabarito_meta.total_indicadores conta o ARRAY .indicadores
  // (não as chaves do objeto pai: titulo/indicadores/total_indicadores/
  // veredito = 4 era o erro antigo). Falha só se ausente, vazio ou fora
  // da faixa 7–8. Dentro da faixa → sem aviso.
  function validarR5(norm, erros) {
    const g = norm.gabarito_auditoria
    const meta = norm.gabarito_meta
    const total = meta && meta.total_indicadores !== undefined ? meta.total_indicadores : 0
    if (!ehObjeto(g) && !Array.isArray(g)) {
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          descriptorDe(g),
          'objeto com array ".indicadores" (ou array direto) com 7 ou 8 indicadores',
          'Bloco gabarito_a8 (gabarito de auditoria) ausente ou inválido.',
          { total_indicadores: 0, faixa_aceita: '7-8' },
        ),
      )
      return
    }
    if (!meta || (!Array.isArray(g) && !(ehObjeto(g) && Array.isArray(g.indicadores)))) {
      // estrutura sem array de indicadores identificável
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          typeof g,
          'array ".indicadores" presente e não vazio (ou array direto)',
          'Gabarito de auditoria (gabarito_a8) sem array ".indicadores" identificável.',
          { total_indicadores: total, faixa_aceita: '7-8' },
        ),
      )
      return
    }
    if (total < 1) {
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          0,
          '7 ou 8 indicadores',
          'Gabarito de auditoria (gabarito_a8) com array ".indicadores" vazio.',
          { total_indicadores: 0, faixa_aceita: '7-8', nomes_dos_indicadores: [] },
        ),
      )
      return
    }
    if (total !== 7 && total !== 8) {
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          total,
          '7 ou 8 indicadores (faixa aceita: 7-8)',
          'Gabarito de auditoria (gabarito_a8) com quantidade de indicadores inválida.',
          {
            total_indicadores: total,
            faixa_aceita: '7-8',
            nomes_dos_indicadores: meta.nomes_dos_indicadores,
          },
        ),
      )
    }
  }

  // R6 — nao_trafega: 4 booleanos = true (só Parte A)
  function validarR6(norm, erros) {
    const nt = norm.nao_trafega
    if (!ehObjeto(nt)) {
      erros.push(
        erro(
          CODIGOS.NAOTRAFEGA,
          'nao_trafega',
          descriptorDe(nt),
          'objeto com 4 booleanos true (prompts_sintese, regras_orquestracao, curadoria_base, raciocinio_interno)',
          'Bloco "nao_trafega" ausente ou inválido.',
        ),
      )
      return
    }
    const chaves = [
      'prompts_sintese',
      'regras_orquestracao',
      'curadoria_base',
      'raciocinio_interno',
    ]
    const falsos = []
    for (let i = 0; i < chaves.length; i++) {
      const v = nt[chaves[i]]
      if (v !== true) falsos.push(chaves[i] + '=' + (v === undefined ? 'ausente' : String(v)))
    }
    if (falsos.length > 0) {
      erros.push(
        erro(
          CODIGOS.NAOTRAFEGA,
          'nao_trafega',
          falsos.join(', '),
          'os 4 booleanos = true',
          'Bloco "nao_trafega" com sinalizações falsas ou ausentes.',
        ),
      )
    }
  }

  // R7 — projetos: array é ESTRUTURAL (bloqueante); contagem: fora da faixa
  // da matriz do nível (R-W/R15) BLOQUEIA; sem matriz → informativo (como antes)
  function validarR7(norm, erros, avisos, nivelChave) {
    const prj = norm.projetos
    if (!Array.isArray(prj)) {
      erros.push(
        erro(
          CODIGOS.PRJ,
          'projetos_e_planos.projetos',
          descriptorDe(prj),
          'array de projetos',
          'Bloco "projetos" ausente ou não é array.',
        ),
      )
      return
    }
    for (let i = 0; i < prj.length; i++) {
      const p = prj[i]
      if (!ehObjeto(p)) {
        erros.push(
          erro(
            CODIGOS.PRJ,
            'projetos_e_planos.projetos[' + i + ']',
            typeof p,
            'objeto com projeto_id e projeto_nome',
            'Projeto no índice ' + i + ' não é objeto.',
          ),
        )
        continue
      }
      const faltandoCampos = []
      if (!p.projeto_id) faltandoCampos.push('projeto_id')
      if (!p.projeto_nome) faltandoCampos.push('projeto_nome')
      if (faltandoCampos.length > 0) {
        erros.push(
          erro(
            CODIGOS.PRJ,
            'projetos_e_planos.projetos[' + i + ']',
            'faltando: ' + faltandoCampos.join(', '),
            'projeto_id + projeto_nome',
            'Projeto no índice ' + i + ' sem campos obrigatórios.',
          ),
        )
      }
    }
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (a guarda antiga que curto-circuitava
      // a faixa aqui foi removida).
      const f = faixasDoNivel(nivelChave).projetos
      if (prj.length < f.min || prj.length > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.projetos',
            prj.length,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de projetos fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.PRJ,
          'projetos_e_planos.projetos',
          prj.length,
          REFERENCIA_CONTAGENS.projetos + ' (referência Aurora — informativo)',
          'Quantidade de projetos (contagem informativa, não bloqueia).',
        ),
      )
    }
  }

  // R8 — planos_acao: array é ESTRUTURAL (bloqueante); contagem: fora da
  // matriz (R-W/R15) BLOQUEIA; sem matriz → informativo (como antes).
  // E2-I: aceita pac_id OU plano_id (JSON real da Aurora usa plano_id).
  function validarR8(norm, erros, avisos, nivelChave) {
    const pac = norm.planos_acao
    if (!Array.isArray(pac)) {
      erros.push(
        erro(
          CODIGOS.PAC,
          'projetos_e_planos.planos_acao',
          descriptorDe(pac),
          'array de planos de ação',
          'Bloco "planos_acao" ausente ou não é array.',
        ),
      )
      return
    }
    for (let i = 0; i < pac.length; i++) {
      const p = pac[i]
      const idPlano = ehObjeto(p) ? p.pac_id || p.plano_id || null : null
      if (!idPlano) {
        erros.push(
          erro(
            CODIGOS.PAC,
            'projetos_e_planos.planos_acao[' + i + ']',
            ehObjeto(p) ? 'faltando: pac_id ou plano_id' : typeof p,
            'objeto com pac_id ou plano_id',
            'Plano de ação no índice ' + i + ' sem pac_id/plano_id ou não é objeto.',
            { nome_campo_procurado: 'pac_id ou plano_id', encontrado: 'ausente' },
          ),
        )
      }
    }
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).planos_acao
      if (pac.length < f.min || pac.length > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.planos_acao',
            pac.length,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de planos de ação fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.PAC,
          'projetos_e_planos.planos_acao',
          pac.length,
          REFERENCIA_CONTAGENS.planos_acao + ' (referência Aurora — informativo)',
          'Quantidade de planos de ação (contagem informativa, não bloqueia).',
        ),
      )
    }
  }

  // R9 — soma de etapas: fora da matriz (R-W/R15) BLOQUEIA; sem matriz →
  // informativa (reporta o total, não bloqueia) como antes.
  function validarR9(norm, avisos, erros, nivelChave) {
    const pac = norm.planos_acao
    let totalEtapas = 0
    if (Array.isArray(pac)) {
      for (let i = 0; i < pac.length; i++) {
        const p = pac[i]
        if (p && Array.isArray(p.etapas)) totalEtapas += p.etapas.length
      }
    }
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).etapas
      if (totalEtapas < f.min || totalEtapas > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.planos_acao[].etapas',
            totalEtapas,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: total de etapas fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.ETAPAS,
          'projetos_e_planos.planos_acao[].etapas',
          totalEtapas,
          REFERENCIA_CONTAGENS.etapas + ' (referência Aurora — informativo)',
          'Total de etapas (soma dos planos de ação) — contagem informativa, não bloqueia.',
        ),
      )
    }
  }

  // R10 — 5W2H de cada etapa: ESTRUTURAL (bloqueante). Aceita chaves em PT
  // (o_que, por_que, onde, quem, quando, como, quanto) e o placeholder
  // "[REQUER VERIFICAÇÃO..." no campo quanto.
  function validarR10(norm, erros) {
    const pac = norm.planos_acao
    if (!Array.isArray(pac)) return
    const dimensoesPT = {
      o_que: 'what',
      por_que: 'why',
      onde: 'where',
      quem: 'who',
      quando: 'when',
      como: 'how',
      quanto: 'how_much',
    }
    const nomes = Object.keys(dimensoesPT)
    for (let i = 0; i < pac.length; i++) {
      const p = pac[i]
      const etapas = p && Array.isArray(p.etapas) ? p.etapas : []
      for (let j = 0; j < etapas.length; j++) {
        const et = etapas[j]
        if (!ehObjeto(et)) {
          erros.push(
            erro(
              CODIGOS.W2H,
              'projetos_e_planos.planos_acao[' + i + '].etapas[' + j + ']',
              typeof et,
              'objeto com 5W2H',
              'Etapa ' + j + ' do plano ' + i + ' não é objeto (5W2H inexistente).',
            ),
          )
          continue
        }
        const faltando = []
        for (let k = 0; k < nomes.length; k++) {
          const pt = nomes[k]
          let v = et[pt]
          if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
            v = et[dimensoesPT[pt]]
          }
          if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
            faltando.push(pt)
          }
        }
        if (faltando.length > 0) {
          erros.push(
            erro(
              CODIGOS.W2H,
              'projetos_e_planos.planos_acao[' + i + '].etapas[' + j + ']',
              'faltando: ' + faltando.join(', '),
              '7 dimensões 5W2H (o_que, por_que, onde, quem, quando, como, quanto)',
              'Etapa ' + j + ' do plano ' + i + ' com 5W2H incompleto.',
            ),
          )
        }
      }
    }
  }

  // R11 — FKs: objetivo_estrategico_id (projetos), projeto_id (planos, okrs)
  function validarR11(norm, pacote, erros) {
    const prj = Array.isArray(norm.projetos) ? norm.projetos : []
    const pac = Array.isArray(norm.planos_acao) ? norm.planos_acao : []
    const okrs = Array.isArray(norm.okrs) ? norm.okrs : []

    const idsProjetos = {}
    for (let i = 0; i < prj.length; i++) {
      const p = prj[i]
      if (ehObjeto(p) && p.projeto_id) idsProjetos[String(p.projeto_id)] = true
    }
    // E2-I: fonte = norm.objetivos_estrategicos (adaptador: pep ou raiz);
    // o item pode trazer objetivo_estrategico_id ou objetivo_id.
    const idsObjetivos = {}
    let temListaObjetivos = false
    const objetivos = norm.objetivos_estrategicos
    if (Array.isArray(objetivos) && objetivos.length > 0) {
      temListaObjetivos = true
      for (let i = 0; i < objetivos.length; i++) {
        const o = objetivos[i]
        const idObj = ehObjeto(o) ? o.objetivo_estrategico_id || o.objetivo_id : null
        if (idObj) idsObjetivos[String(idObj)] = true
      }
    }

    for (let i = 0; i < prj.length; i++) {
      const p = prj[i]
      if (!ehObjeto(p)) continue
      const fk = p.objetivo_estrategico_id
      if (fk === undefined || fk === null || String(fk).trim() === '') {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.projetos[' + i + '].objetivo_estrategico_id',
            null,
            'id de objetivo estratégico',
            'Projeto ' + i + ' sem objetivo_estrategico_id (FK).',
          ),
        )
        continue
      }
      if (temListaObjetivos && !idsObjetivos[String(fk)]) {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.projetos[' + i + '].objetivo_estrategico_id',
            String(fk),
            'id presente em objetivos_estrategicos',
            'FK objetivo_estrategico_id não encontrada na lista de objetivos.',
          ),
        )
      }
    }
    for (let i = 0; i < pac.length; i++) {
      const p = pac[i]
      if (!ehObjeto(p)) continue
      const fk = p.projeto_id
      if (fk === undefined || fk === null || String(fk).trim() === '') {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.planos_acao[' + i + '].projeto_id',
            null,
            'projeto_id existente',
            'Plano de ação ' + i + ' sem projeto_id (FK).',
          ),
        )
        continue
      }
      if (!idsProjetos[String(fk)]) {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.planos_acao[' + i + '].projeto_id',
            String(fk),
            'projeto_id existente em projetos_e_planos.projetos',
            'FK projeto_id do plano de ação não encontrada na lista de projetos.',
          ),
        )
      }
    }
    for (let i = 0; i < okrs.length; i++) {
      const o = okrs[i]
      if (!ehObjeto(o)) continue
      const fk = o.projeto_id
      if (fk === undefined || fk === null || String(fk).trim() === '') {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.okrs[' + i + '].projeto_id',
            null,
            'projeto_id existente',
            'OKR ' + i + ' sem projeto_id (FK).',
          ),
        )
        continue
      }
      if (!idsProjetos[String(fk)]) {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.okrs[' + i + '].projeto_id',
            String(fk),
            'projeto_id existente em projetos_e_planos.projetos',
            'FK projeto_id do OKR não encontrada na lista de projetos.',
          ),
        )
      }
    }
  }

  // Bônus — okrs/hoshin/rituais: fora da matriz (R-W/R15) BLOQUEIA; sem
  // matriz → contagens INFORMATIVAS (não bloqueiam) como antes.
  function validarBonus(norm, avisos, erros, nivelChave) {
    const nOkrs = Array.isArray(norm.okrs) ? norm.okrs.length : null
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).okrs
      if (nOkrs === null || nOkrs < f.min || nOkrs > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.okrs',
            nOkrs,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de OKRs fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.DESDOBRAMENTO,
          'projetos_e_planos.okrs',
          nOkrs,
          REFERENCIA_CONTAGENS.okrs + ' (referência Aurora — informativo)',
          'Quantidade de OKRs (contagem informativa, não bloqueia).',
        ),
      )
    }
    // E2-I: matriz_hoshin pode vir como ARRAY (JSON real da Aurora, 7 itens)
    // ou objeto; contagem + tipo reportados. Com matriz (R-W/R15): fora da
    // faixa BLOQUEIA; sem matriz → informativo como antes.
    const hoshinTipo = Array.isArray(norm.matriz_hoshin)
      ? 'array'
      : ehObjeto(norm.matriz_hoshin)
        ? 'objeto'
        : 'ausente'
    const hoshinValor = Array.isArray(norm.matriz_hoshin)
      ? norm.matriz_hoshin.length
      : ehObjeto(norm.matriz_hoshin)
        ? Object.keys(norm.matriz_hoshin).length
        : null
    if (nivelChave) {
      const f = faixasDoNivel(nivelChave).hoshin
      if (hoshinValor === null || hoshinValor < f.min || hoshinValor > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.matriz_hoshin',
            hoshinValor,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: objetivos da Matriz Hoshin fora da faixa da matriz do nível — pacote rejeitado.',
            { tipo_detectado: hoshinTipo },
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.DESDOBRAMENTO,
          'projetos_e_planos.matriz_hoshin',
          hoshinValor !== null ? hoshinValor + ' itens · tipo_detectado: ' + hoshinTipo : 'ausente',
          REFERENCIA_CONTAGENS.hoshin + ' objetivos (referência Aurora — informativo)',
          'Objetivos da Matriz Hoshin (contagem informativa, não bloqueia).',
          { tipo_detectado: hoshinTipo, itens_encontrados: hoshinValor },
        ),
      )
    }
    const rituais = Array.isArray(norm.rituais) ? norm.rituais.length : null
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).rituais
      if (rituais === null || rituais < f.min || rituais > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.rituais_desdobramento',
            rituais,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de rituais de desdobramento fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.DESDOBRAMENTO,
          'projetos_e_planos.rituais_desdobramento',
          rituais,
          REFERENCIA_CONTAGENS.rituais + ' (referência Aurora — informativo)',
          'Quantidade de rituais de desdobramento (contagem informativa, não bloqueia).',
        ),
      )
    }
  }

  // ---------- Composições por partição (tabela PARTITION_TABLE, topo) -----

  function validarParteA(pacote) {
    const erros = []
    const avisos = []
    if (!ehObjeto(pacote)) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'pacote',
          null,
          'objeto JSON',
          'Pacote ausente ou não é um objeto JSON válido.',
        ),
      )
      return { ok: false, erros: erros, avisos: avisos, contagens: null }
    }
    const norm = criarPacoteNormalizado(pacote).norm
    validarR1(pacote, erros) // PARTE A valida: R1
    validarR2(norm, erros) // R2 (conteudo_fases P1..P13)
    validarR3(norm, erros, avisos) // R3 (DRE 15 linhas)
    validarR4(norm, erros, avisos) // R4 (EREC A9, 4 seções)
    validarR5(norm, erros) // R5 (gabarito A8, 7 ou 8)
    validarR6(norm, erros) // R6 (nao_trafega, 4 true)
    // D30 — R12 sentido (ii): entrega declarada 'completo' sem a Parte B
    // emitida é recusada aqui (a validação da Parte A é o único ramo que
    // roda quando parte === 'A'). O modo 'cta' fica fora: nele a ausência
    // da Parte B é o desenho. Escudo Aurora intacto (tipo_pacote ausente
    // não ativa a regra). Código 419 reutilizado — contagem segue em 16.
    aplicaR12SentidoII(pacote, erros)
    return { ok: erros.length === 0, erros: erros, avisos: avisos, contagens: contagensNorm(norm) }
  }

  // D30/R12 sentido (ii) — entrega declarada tipo_pacote='completo' com
  // parte 'A' (Parte B não emitida): BLOQUEIA com o código 419 existente.
  // Não mexe nos portões 415/416, em bloqueiaParteBVazia, em validarParteB
  // nem no modo 'cta'. Mesma lógica nas duas cópias (/validar e /ingestar).
  function aplicaR12SentidoII(pacote, erros) {
    const tp =
      typeof pacote.tipo_pacote === 'string' ? pacote.tipo_pacote.trim().toLowerCase() : null
    if (tp !== 'completo') return
    if (pacote.parte !== 'A') return
    erros.push(
      erro(
        CODIGOS.R12,
        'projetos_e_planos',
        'Parte B não emitida (parte = "A")',
        'Parte B emitida na entrega declarada tipo_pacote=completo',
        'Pacote declarado como completo não contém a Parte B (instrumento de execução): projetos_e_planos não emitido — recusado pela R12.',
      ),
    )
  }

  // R-X (R12) — parte "B" com projetos_e_planos nulo ou vazio: BLOQUEIA
  // sempre (independe de tipo_pacote). Escudo legado intacto: um pacote SEM
  // tipo_pacote mas COM parte B declarada e bloco preenchido continua
  // passando como antes — o bloqueio novo só atinge a Parte B vazia.
  function bloqueiaParteBVazia(pacote, erros) {
    const pep = pacote.projetos_e_planos
    const temConteudoPep =
      pep !== undefined &&
      pep !== null &&
      ((typeof pep === 'object' && !Array.isArray(pep) && Object.keys(pep).length > 0) ||
        (Array.isArray(pep) && pep.length > 0) ||
        typeof pep !== 'object')
    if (!temConteudoPep) {
      erros.push(
        erro(
          CODIGOS.R12,
          'projetos_e_planos',
          pep === null ? 'null' : pep === undefined ? 'ausente' : descriptorDe(pep),
          'projetos_e_planos preenchido na Parte B',
          'R12: parte B com projetos_e_planos nulo ou vazio — pacote rejeitado.',
        ),
      )
    }
  }

  // R-W: Parte B recebe R14 (CTA) e R15 (matriz por nível). A chave do
  // nível, quando definida, é passada a R7/R8/R9/bônus para as contagens.
  function validarParteB(pacote) {
    const erros = []
    const avisos = []
    if (!ehObjeto(pacote)) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'pacote',
          null,
          'objeto JSON',
          'Pacote ausente ou não é um objeto JSON válido.',
        ),
      )
      return { ok: false, erros: erros, avisos: avisos, contagens: null }
    }
    const norm = criarPacoteNormalizado(pacote).norm
    // R-X (R12): parte B com projetos_e_planos nulo/vazio BLOQUEIA — antes de
    // R14/R15; escudo legado e o restante do fluxo seguem iguais.
    bloqueiaParteBVazia(pacote, erros) // R12 (parte B vazia — bloqueante)
    // R-W: tipo_pacote/nivel_profundidade vivem na raiz do pacote.
    const tipoPacote =
      typeof pacote.tipo_pacote === 'string' ? pacote.tipo_pacote.trim().toLowerCase() : null
    const nivelChave = validarR15(pacote, tipoPacote, erros, avisos) // R15 (nível/matriz)
    validarR14(pacote, tipoPacote, erros) // R14 (CTA com planos — bloqueante)
    validarR1(pacote, erros) // PARTE B valida: R1
    validarR7(norm, erros, avisos, nivelChave) // R7 (projetos — estrutura bloqueante; contagem via matriz)
    validarR8(norm, erros, avisos, nivelChave) // R8 (planos_acao — idem)
    validarR9(norm, avisos, erros, nivelChave) // R9 (etapas — contagem via matriz)
    validarR10(norm, erros) // R10 (5W2H — bloqueante)
    validarR11(norm, pacote, erros) // R11 (FKs — bloqueante)
    validarBonus(norm, avisos, erros, nivelChave) // bônus (contagens via matriz)
    return { ok: erros.length === 0, erros: erros, avisos: avisos, contagens: contagensNorm(norm) }
  }

  // ---------- ETAPA E2-E: DETECÇÃO DE PARTE EM 4 NÍVEIS (INTACTA) ----------

  function statusBlocoObjeto(v) {
    if (v === null) return 'null'
    if (v === undefined) return 'ausente'
    if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0)
      return 'presente_não_vazio'
    if (typeof v === 'object') return 'presente_vazio'
    return 'presente'
  }

  function statusBlocoSimples(v) {
    if (v === null) return 'null'
    if (v === undefined) return 'ausente'
    return 'presente'
  }

  function temConteudo(v) {
    return !!v && typeof v === 'object' && Object.keys(v).length > 0
  }

  function analisarDeteccao(pacote) {
    const out = {
      parte: null,
      metodo: null,
      campo_parte: null,
      tem_fases: false,
      tem_planos: false,
    }
    if (!ehObjeto(pacote)) return out
    out.campo_parte =
      typeof pacote.parte === 'string' && pacote.parte.trim() ? pacote.parte.trim() : null
    out.tem_fases = temConteudo(pacote.conteudo_fases)
    out.tem_planos = temConteudo(pacote.projetos_e_planos)

    // NÍVEL 1 — campo "parte" explícito (tem prioridade sobre blocos)
    if (out.campo_parte) {
      if (out.campo_parte === 'A' || out.campo_parte === 'B' || out.campo_parte === 'AB') {
        out.parte = out.campo_parte
        out.metodo = 'campo_parte'
      } else {
        out.parte = null
        out.metodo = null
      }
      return out
    }

    // NÍVEL 2 — blocos de conteúdo ("projetos_e_planos": null conta como AUSENTE)
    if (out.tem_fases && !out.tem_planos) {
      out.parte = 'A'
      out.metodo = 'blocos_conteudo'
      return out
    }
    if (!out.tem_fases && out.tem_planos) {
      out.parte = 'B'
      out.metodo = 'blocos_conteudo'
      return out
    }
    if (out.tem_fases && out.tem_planos) {
      out.parte = 'AB'
      out.metodo = 'blocos_conteudo'
      return out
    }

    // NÍVEL 3 — chaves auxiliares (fallback)
    const auxA =
      temConteudo(pacote.artefatos_financeiros) ||
      temConteudo(pacote.fases) ||
      temConteudo(pacote.dre)
    const auxB =
      temConteudo(pacote.objetivos_estrategicos) ||
      temConteudo(pacote.projetos) ||
      temConteudo(pacote.planos_acao) ||
      temConteudo(pacote.okrs)
    if (auxA && !auxB) {
      out.parte = 'A'
      out.metodo = 'chaves_auxiliares'
      return out
    }
    if (auxB && !auxA) {
      out.parte = 'B'
      out.metodo = 'chaves_auxiliares'
      return out
    }
    if (auxA && auxB) {
      out.parte = 'AB'
      out.metodo = 'chaves_auxiliares'
      return out
    }

    // NÍVEL 4 — nada determinável → 415 (tratado pelo chamador)
    return out
  }

  // BLOCO 2 — campo "parte" declara uma coisa, blocos dizem outra → 416
  function mensagemIncoerencia(parte, deteccao) {
    if (deteccao.metodo !== 'campo_parte') return null
    if (parte === 'A' && !deteccao.tem_fases)
      return "Campo 'parte' indica A, mas 'conteudo_fases' não foi encontrado."
    if (parte === 'B' && !deteccao.tem_planos)
      return "Campo 'parte' indica B, mas 'projetos_e_planos' não está presente."
    return null
  }

  // --------------------------- Corpo da rota ----------------------------

  try {
    // 1. Autenticação e autorização (E0: admin OU consultor)
    const info = e.requestInfo ? e.requestInfo() : {}
    const auth = info.auth || null
    const papel = auth && typeof auth.getString === 'function' ? auth.getString('role') : null
    if (!auth || (papel !== 'admin' && papel !== 'consultor')) {
      return e.json(403, {
        ok: false,
        codigo: 'PACOTE_V2_SEM_PERMISSAO_403',
        mensagem: 'Acesso restrito a admin ou consultor.',
      })
    }

    // 2. Corpo — a tela envia { texto, lead_id }: extrai o JSON embutido
    const body = extrairJsonCorpo()
    if (!ehObjeto(body)) {
      return e.json(400, {
        ok: false,
        codigo: CODIGOS.JSON_INVALIDO,
        mensagem: 'Corpo da requisição ausente, inválido ou não é um objeto JSON.',
      })
    }

    let pacote = ehObjeto(body.pacote) ? body.pacote : null
    if (!pacote && typeof body.texto === 'string' && body.texto.trim()) {
      pacote = extrairJsonDeTexto(body.texto)
    }
    if (!pacote) pacote = body
    if (!ehObjeto(pacote)) {
      return e.json(400, {
        ok: false,
        codigo: CODIGOS.JSON_INVALIDO,
        mensagem: 'Não foi possível extrair um objeto JSON do conteúdo enviado.',
      })
    }

    // ETAPA E2-E — detecção em 4 níveis (INTACTA); null → 415, validação não roda
    const parteSolicitada =
      typeof body.parte === 'string' && body.parte.trim() ? body.parte.trim() : null
    const deteccao = analisarDeteccao(pacote)
    let parte = deteccao.parte
    let metodo = deteccao.metodo
    if (parteSolicitada) {
      if (parteSolicitada === 'A' || parteSolicitada === 'B' || parteSolicitada === 'AB') {
        parte = parteSolicitada
        metodo = 'campo_parte'
      } else {
        parte = null
        deteccao.valor_parte_invalido = parteSolicitada
      }
    }
    if (!parte) {
      // BLOCO 3 — 415 com diagnóstico completo
      return e.json(415, {
        ok: false,
        codigo: CODIGOS.PARTE_INDETERMINADA,
        mensagem: 'Não foi possível determinar a parte do pacote',
        chaves_encontradas: Object.keys(pacote),
        campo_parte: deteccao.valor_parte_invalido || deteccao.campo_parte || null,
        conteudo_fases: statusBlocoObjeto(pacote.conteudo_fases),
        projetos_e_planos: statusBlocoObjeto(pacote.projetos_e_planos),
        artefatos_financeiros: statusBlocoSimples(pacote.artefatos_financeiros),
      })
    }
    // BLOCO 2 — parte declarada mas bloco correspondente ausente → 416
    const msgIncoerente = mensagemIncoerencia(parte, deteccao)
    if (msgIncoerente) {
      return e.json(416, {
        ok: false,
        codigo: CODIGOS.PARTE_INCOERENTE,
        mensagem: msgIncoerente,
        chaves_encontradas: Object.keys(pacote),
        campo_parte: deteccao.campo_parte || parteSolicitada || null,
        parte_detectada: parte,
      })
    }

    // 3. Validação COM PARTIÇÃO (E2-F): só as regras da parte detectada
    const resultadoA = regraDefensiva('validarParteA', function () {
      return validarParteA(pacote)
    })
    const resultadoB = regraDefensiva('validarParteB', function () {
      return validarParteB(pacote)
    })

    const erros = []
    const avisos = []
    const blocos = []
    let contagens = null
    if (parte === 'A' || parte === 'AB') {
      for (let i = 0; i < (resultadoA.erros || []).length; i++) erros.push(resultadoA.erros[i])
      for (let i = 0; i < (resultadoA.avisos || []).length; i++) avisos.push(resultadoA.avisos[i])
      blocos.push({
        bloco: 'Parte A (R1–R6: fases P1..P13, DRE, EREC A9, gabarito A8, não-tráfega)',
        status: resultadoA.ok ? 'ok' : 'erro',
        erros: resultadoA.erros,
        avisos: resultadoA.avisos,
      })
      if (resultadoA.contagens) contagens = resultadoA.contagens
    }
    if (parte === 'B' || parte === 'AB') {
      for (let i = 0; i < (resultadoB.erros || []).length; i++) erros.push(resultadoB.erros[i])
      for (let i = 0; i < (resultadoB.avisos || []).length; i++) avisos.push(resultadoB.avisos[i])
      blocos.push({
        bloco:
          'Parte B (R1, R7–R12, R14, R15 + bônus: projetos, planos de ação, etapas/5W2H, FKs, okrs/hoshin/rituais)',
        status: resultadoB.ok ? 'ok' : 'erro',
        erros: resultadoB.erros,
        avisos: resultadoB.avisos,
      })
      if (resultadoB.contagens) contagens = resultadoB.contagens
    }

    return e.json(200, {
      ok: true,
      valido: erros.length === 0,
      parte: parte,
      parte_detectada: parte,
      metodo_deteccao: metodo || null,
      regras_aplicadas: PARTITION_TABLE[parte] || [],
      dossie_id: typeof pacote.dossie_id === 'string' ? pacote.dossie_id : '',
      contagens: contagens,
      blocos: blocos,
      erros: erros,
      avisos: avisos,
      dry_run: true,
      motivo: 'Validação somente leitura (não persiste).',
    })
  } catch (err) {
    return responder500(err, 'exceção não tratada')
  }
})

// ============================================================================
// ETAPA E2-E — SELFTEST (SÓ ADMIN; consultor NÃO; NÃO persiste nada)
// Executa 4 casos com estruturas mínimas mockadas e retorna SIM/NÃO por caso.
// ============================================================================
routerAdd('POST', '/backend/v1/pacote-v2/selftest', (e) => {
  try {
    const info = e.requestInfo ? e.requestInfo() : {}
    const bodyCustom = (() => {
      try {
        const raw = (info && info.body) || {}
        if (typeof raw === 'string') return JSON.parse(raw)
        return raw
      } catch (_) {
        return null
      }
    })()
    const payloadCustom =
      bodyCustom && bodyCustom.payload_custom && typeof bodyCustom.payload_custom === 'object'
        ? bodyCustom.payload_custom
        : null

    const auth = info.auth || null
    const papel = auth && typeof auth.getString === 'function' ? auth.getString('role') : null
    if (!auth || papel !== 'admin') {
      return e.json(403, {
        ok: false,
        codigo: 'PACOTE_V2_SEM_PERMISSAO_403',
        mensagem: 'Selftest restrito a admin (consultor não tem acesso).',
      })
    }

    // Detecção em 4 níveis — cópia inline idêntica às rotas acima (INTACTA)
    function ehObjeto(v) {
      return !!v && typeof v === 'object' && !Array.isArray(v)
    }
    function temConteudo(v) {
      return !!v && typeof v === 'object' && Object.keys(v).length > 0
    }
    function analisarDeteccao(pacote) {
      const out = { parte: null, metodo: null, tem_fases: false, tem_planos: false }
      if (!ehObjeto(pacote)) return out
      out.tem_fases = temConteudo(pacote.conteudo_fases)
      out.tem_planos = temConteudo(pacote.projetos_e_planos)
      const campoParte =
        typeof pacote.parte === 'string' && pacote.parte.trim() ? pacote.parte.trim() : null
      if (campoParte) {
        if (campoParte === 'A' || campoParte === 'B' || campoParte === 'AB') {
          out.parte = campoParte
          out.metodo = 'campo_parte'
        }
        return out
      }
      if (out.tem_fases && !out.tem_planos) {
        out.parte = 'A'
        out.metodo = 'blocos_conteudo'
        return out
      }
      if (!out.tem_fases && out.tem_planos) {
        out.parte = 'B'
        out.metodo = 'blocos_conteudo'
        return out
      }
      if (out.tem_fases && out.tem_planos) {
        out.parte = 'AB'
        out.metodo = 'blocos_conteudo'
        return out
      }
      const auxA =
        temConteudo(pacote.artefatos_financeiros) ||
        temConteudo(pacote.fases) ||
        temConteudo(pacote.dre)
      const auxB =
        temConteudo(pacote.objetivos_estrategicos) ||
        temConteudo(pacote.projetos) ||
        temConteudo(pacote.planos_acao) ||
        temConteudo(pacote.okrs)
      if (auxA && !auxB) {
        out.parte = 'A'
        out.metodo = 'chaves_auxiliares'
        return out
      }
      if (auxB && !auxA) {
        out.parte = 'B'
        out.metodo = 'chaves_auxiliares'
        return out
      }
      if (auxA && auxB) {
        out.parte = 'AB'
        out.metodo = 'chaves_auxiliares'
        return out
      }
      return out
    }

    // ========= R-Z (ITEM 3) — MODO PARAMETRIZÁVEL: payload_custom =========
    // Quando presente, o pacote enviado é executado pelo MESMO caminho da
    // rota /validar: POST interno ($http.send) para /backend/v1/pacote-v2/
    // validar com o pacote no corpo. Zero lógica de regra aqui (mesmo
    // veredito garantido por construção); a /validar é dry_run — nada é
    // persistido em pacotes_v2.
    if (payloadCustom) {
      let host = 'http://127.0.0.1:8090'
      try {
        const pbUrlEnv = $os.getenv('PB_INSTANCE_URL') || $os.getenv('VITE_POCKETBASE_URL')
        if (pbUrlEnv) host = pbUrlEnv.replace(/\/+$/, '')
      } catch (_) {}
      try {
        // R-Z: encaminhar o header Authorization do chamador — sem ele o
        // $http.send interno chega à /validar sem auth e recebe 403
        // PACOTE_V2_SEM_PERMISSAO_403 (padrão de worker_leads_onda2.js).
        const authHeader =
          (e.request &&
            e.request.headers &&
            (e.request.headers['Authorization'] || e.request.headers['authorization'])) ||
          ''
        const headersCustom = { 'Content-Type': 'application/json' }
        if (authHeader) {
          headersCustom['Authorization'] = authHeader
        }
        const resHttp = $http.send({
          url: host + '/backend/v1/pacote-v2/validar',
          method: 'POST',
          headers: headersCustom,
          body: JSON.stringify(payloadCustom),
          timeout: 120,
        })
        let resposta = null
        try {
          resposta = resHttp && resHttp.raw ? JSON.parse(resHttp.raw) : null
        } catch (_) {}
        if (resposta) {
          resposta.modo = 'payload_custom'
          resposta.status_http = resHttp ? resHttp.statusCode : 0
          resposta.persistiu_dados = false
          // R-Z: campo "codigos" derivado da lista de erros (mesmos literais
          // da /validar — a /validar não tem "codigos" no nível raiz; aqui
          // o selftest deriva sem alterar a rota /validar).
          resposta.codigos = []
          if (Array.isArray(resposta.erros)) {
            for (let c = 0; c < resposta.erros.length; c++) {
              resposta.codigos.push(resposta.erros[c].codigo)
            }
          }
          return e.json(200, resposta)
        }
      } catch (errCustom) {
        const msgCustom =
          errCustom && errCustom.message ? String(errCustom.message) : String(errCustom)
        try {
          console.error('[pacote_v2/selftest] payload_custom: ' + msgCustom)
        } catch (_) {}
        return e.json(500, {
          ok: false,
          valido: false,
          modo: 'payload_custom',
          codigo: 'PACOTE_V2_ERRO_INTERNO_500',
          erros: [{ codigo: 'PACOTE_V2_ERRO_INTERNO_500', mensagem: msgCustom }],
          codigos: ['PACOTE_V2_ERRO_INTERNO_500'],
          mensagem: 'Falha ao executar payload_custom pelo caminho da /validar: ' + msgCustom,
          persistiu_dados: false,
        })
      }
      return e.json(500, {
        ok: false,
        valido: false,
        modo: 'payload_custom',
        codigo: 'PACOTE_V2_ERRO_INTERNO_500',
        erros: [
          {
            codigo: 'PACOTE_V2_ERRO_INTERNO_500',
            mensagem: 'Resposta da /validar ilegível (JSON vazio ou inválido).',
          },
        ],
        codigos: ['PACOTE_V2_ERRO_INTERNO_500'],
        status_http: resHttp ? resHttp.statusCode : 0,
        persistiu_dados: false,
      })
    }

    const casos = [
      {
        id: 'T1',
        descricao: 'conteudo_fases presente, sem campo "parte" → detectar A',
        entrada: { schema_versao: '2.0', conteudo_fases: { P1: { status: 'completo' } } },
        esperado: 'A',
      },
      {
        id: 'T2',
        descricao: 'campo "parte"="B" com projetos_e_planos → detectar B',
        entrada: {
          schema_versao: '2.0',
          parte: 'B',
          projetos_e_planos: { projetos: [{ projeto_id: 'PRJ-01', projeto_nome: 'Mock' }] },
        },
        esperado: 'B',
      },
      {
        id: 'T3',
        descricao: 'conteudo_fases presente com projetos_e_planos null → detectar A (caso Aurora)',
        entrada: {
          schema_versao: '2.0',
          conteudo_fases: { P1: { status: 'completo' }, P7: { status: 'parcial' } },
          projetos_e_planos: null,
        },
        esperado: 'A',
      },
      {
        id: 'T4',
        descricao: 'nenhum bloco reconhecível → 415',
        entrada: { schema_versao: '2.0' },
        esperado: '415',
      },
    ]

    const resultados = []
    let passaram = 0
    for (let i = 0; i < casos.length; i++) {
      const c = casos[i]
      const det = analisarDeteccao(c.entrada)
      const detectado = det.parte ? det.parte : '415'
      const passou = detectado === c.esperado
      if (passou) passaram++
      resultados.push({
        caso: c.id,
        descricao: c.descricao,
        esperado: c.esperado,
        detectado: detectado,
        metodo: det.parte ? det.metodo : null,
        resultado: passou ? 'SIM' : 'NÃO',
      })
    }

    // ========= R-W rev.4 — CASOS SINTÉTICOS R14/R15 (DELEGAÇÃO PURA) =========
    // Sem lógica própria duplicada: os casos rodam as MESMAS funções da rota
    // /validar (validarR14, validarR15 e validarR7 com a faixa incondicional
    // da matriz), redeclaradas inline com os MESMOS corpos — a JSVM executa
    // cada callback em VM re-vinculada e require() entre hooks falha (ver
    // cabeçalho, garantia 4). Selftest e /validar passam a dar o mesmo
    // veredito — inclusive no Caso R-W3: essencial com 6 projetos → BLOQUEIA
    // por excesso.
    const CODIGOS_RW = {
      PRJ: 'PACOTE_V2_PRJ_INVALIDO_408',
      R14: 'PACOTE_V2_CTA_COM_PLANOS_417',
      R15: 'PACOTE_V2_MATRIZ_NIVEL_418',
      R12: 'PACOTE_V2_PARTE_B_VAZIA_419',
    }
    // Mesma FONTE ÚNICA de contagens da rota /validar (l.136-143).
    const REFERENCIA_CONTAGENS = {
      projetos: 6,
      planos_acao: 12,
      etapas: 116,
      okrs: 7,
      hoshin: 7,
      rituais: 5,
    }
    function descriptorDe(v) {
      if (v === undefined || v === null) return null
      if (Array.isArray(v)) return 'array (' + v.length + ' itens)'
      if (typeof v === 'object') return 'objeto (' + Object.keys(v).length + ' chaves)'
      return String(v)
    }
    function erro(codigo, componente, encontrado, esperado, mensagem, extra) {
      const item = {
        codigo: codigo,
        mensagem: mensagem,
        componente_validado: componente,
        status_regra: 'bloqueante',
      }
      item.detalhe = {
        encontrado: encontrado === undefined ? null : encontrado,
        esperado: esperado,
      }
      if (extra) {
        for (const k in extra) item.detalhe[k] = extra[k]
      }
      return item
    }
    function aviso(codigo, componente, encontrado, esperado, mensagem, extra) {
      const item = erro(codigo, componente, encontrado, esperado, mensagem, extra)
      item.status_regra = 'informativa'
      return item
    }
    // MESMO CORPO da rota /validar — normalização do vocabulário do nível.
    function chaveNivel(nivelStr) {
      const s = String(nivelStr || '')
        .trim()
        .toLowerCase()
      if (!s || s === 'indefinido') return null
      if (s.indexOf('bespoke') !== -1 || s.indexOf('caas') !== -1 || s.indexOf('profundo') !== -1)
        return 'profundo'
      if (
        s.indexOf('maas') !== -1 ||
        s.indexOf('híbrido') !== -1 ||
        s.indexOf('hibrido') !== -1 ||
        s.indexOf('intermedi') !== -1
      )
        return 'intermediario'
      if (s.indexOf('saas') !== -1 || s.indexOf('essencial') !== -1) return 'essencial'
      return null
    }
    // MESMO CORPO da rota /validar — MATRIZ DE FAIXAS por nível, derivada de
    // REFERENCIA_CONTAGENS (fonte única; aqui vive apenas a POLÍTICA).
    function faixasDoNivel(chave) {
      const r = REFERENCIA_CONTAGENS
      if (chave === 'profundo') {
        return {
          projetos: { min: r.projetos, max: r.projetos },
          planos_acao: { min: r.planos_acao - 4, max: r.planos_acao },
          etapas: { min: Math.round(r.etapas * 0.3), max: Math.round(r.etapas * 1.2) },
          okrs: { min: r.okrs, max: r.okrs },
          hoshin: { min: r.hoshin, max: r.hoshin },
          rituais: { min: r.rituais - 1, max: r.rituais + 1 },
        }
      }
      if (chave === 'intermediario') {
        return {
          projetos: { min: Math.round(r.projetos * 0.5), max: Math.round(r.projetos * 0.83) },
          planos_acao: {
            min: Math.round(r.planos_acao * 0.5),
            max: Math.round(r.planos_acao * 0.83),
          },
          etapas: { min: Math.round(r.etapas * 0.15), max: Math.round(r.etapas * 0.75) },
          okrs: { min: Math.round(r.okrs * 0.57), max: Math.round(r.okrs * 1.15) },
          hoshin: { min: 1, max: Math.round(r.hoshin * 0.86) },
          rituais: { min: 1, max: r.rituais + 1 },
        }
      }
      return {
        projetos: { min: 1, max: Math.round(r.projetos * 0.58) },
        planos_acao: { min: 1, max: Math.round(r.planos_acao * 0.5) },
        etapas: { min: 1, max: Math.round(r.etapas * 0.45) },
        okrs: { min: 1, max: Math.round(r.okrs * 0.58) },
        hoshin: { min: 0, max: Math.round(r.hoshin * 0.58) },
        rituais: { min: 1, max: r.rituais + 1 },
      }
    }
    // MESMO CORPO da rota /validar (R14 — escudo e early-return intactos).
    function validarR14(pacote, tipoPacote, erros) {
      if (tipoPacote !== 'cta') return
      const pep = pacote.projetos_e_planos
      const preenchido =
        pep !== undefined &&
        pep !== null &&
        ((typeof pep === 'object' && Object.keys(pep).length > 0) || typeof pep !== 'object')
      if (preenchido) {
        erros.push(
          erro(
            CODIGOS_RW.R14,
            'projetos_e_planos',
            ehObjeto(pep) ? 'objeto (' + Object.keys(pep).length + ' chaves)' : typeof pep,
            'projetos_e_planos ausente ou vazio em pacote CTA',
            'R14: tipo_pacote=cta não pode vir com projetos_e_planos preenchido — pacote rejeitado.',
          ),
        )
      }
    }
    // MESMO CORPO da rota /validar (R15 — escudo e early-return intactos).
    function validarR15(pacote, tipoPacote, erros, avisos) {
      if (tipoPacote !== 'completo') return null
      const nivelBruto =
        typeof pacote.nivel_profundidade === 'string' ? pacote.nivel_profundidade.trim() : ''
      if (!nivelBruto) {
        erros.push(
          erro(
            CODIGOS_RW.R15,
            'nivel_profundidade',
            null,
            'nivel_profundidade definido para tipo_pacote=completo',
            'R15: pacote completo sem nivel_profundidade — pacote rejeitado.',
          ),
        )
        return null
      }
      const chave = chaveNivel(nivelBruto)
      if (!chave) {
        avisos.push(
          aviso(
            CODIGOS_RW.R15,
            'nivel_profundidade',
            nivelBruto,
            'nível reconhecido (profundo/intermediário/essencial) ou "indefinido"',
            'nivel_profundidade não reconhecido — contagens seguem sem checagem de matriz (informativo).',
          ),
        )
      }
      return chave
    }
    // MESMO CORPO da rota /validar (R7 — faixa da matriz INCONDICIONAL,
    // guard !== REFERENCIA_CONTAGENS removida na R-W rev.4).
    function validarR7(norm, erros, avisos, nivelChave) {
      const prj = norm.projetos
      if (!Array.isArray(prj)) {
        erros.push(
          erro(
            CODIGOS_RW.PRJ,
            'projetos_e_planos.projetos',
            descriptorDe(prj),
            'array de projetos',
            'Bloco "projetos" ausente ou não é array.',
          ),
        )
        return
      }
      for (let i = 0; i < prj.length; i++) {
        const p = prj[i]
        if (!ehObjeto(p)) {
          erros.push(
            erro(
              CODIGOS_RW.PRJ,
              'projetos_e_planos.projetos[' + i + ']',
              typeof p,
              'objeto com projeto_id e projeto_nome',
              'Projeto no índice ' + i + ' não é objeto.',
            ),
          )
          continue
        }
        const faltandoCampos = []
        if (!p.projeto_id) faltandoCampos.push('projeto_id')
        if (!p.projeto_nome) faltandoCampos.push('projeto_nome')
        if (faltandoCampos.length > 0) {
          erros.push(
            erro(
              CODIGOS_RW.PRJ,
              'projetos_e_planos.projetos[' + i + ']',
              'faltando: ' + faltandoCampos.join(', '),
              'projeto_id + projeto_nome',
              'Projeto no índice ' + i + ' sem campos obrigatórios.',
            ),
          )
        }
      }
      if (nivelChave) {
        const f = faixasDoNivel(nivelChave).projetos
        if (prj.length < f.min || prj.length > f.max) {
          erros.push(
            erro(
              CODIGOS_RW.R15,
              'projetos_e_planos.projetos',
              prj.length,
              'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
              'R15: quantidade de projetos fora da faixa da matriz do nível — pacote rejeitado.',
            ),
          )
        }
      } else {
        avisos.push(
          aviso(
            CODIGOS_RW.PRJ,
            'projetos_e_planos.projetos',
            prj.length,
            REFERENCIA_CONTAGENS.projetos + ' (referência Aurora — informativo)',
            'Quantidade de projetos (contagem informativa, não bloqueia).',
          ),
        )
      }
    }
    function mkProjetosRW(n) {
      const a = []
      for (let i = 0; i < n; i++) {
        a.push({ projeto_id: 'PRJ-' + (i + 1), projeto_nome: 'Mock ' + (i + 1) })
      }
      return a
    }
    // R-X (R12) — MESMO CORPO da rota /validar (bloqueia Parte B vazia).
    function bloqueiaParteBVaziaRW(p, errosCaso) {
      const pep = p.projetos_e_planos
      const temConteudoPep =
        pep !== undefined &&
        pep !== null &&
        ((typeof pep === 'object' && !Array.isArray(pep) && Object.keys(pep).length > 0) ||
          (Array.isArray(pep) && pep.length > 0) ||
          typeof pep !== 'object')
      if (!temConteudoPep) {
        errosCaso.push(
          erro(
            CODIGOS_RW.R12,
            'projetos_e_planos',
            pep === null ? 'null' : pep === undefined ? 'ausente' : descriptorDe(pep),
            'projetos_e_planos preenchido na Parte B',
            'R12: parte B com projetos_e_planos nulo ou vazio — pacote rejeitado.',
          ),
        )
      }
    }
    // Avalia APENAS R14 + R15 + R12 + faixa de projetos (mesmos passos da
    // validarParteB da rota /validar para esses campos — sem lógica própria).
    function avaliarR14R15RW(p) {
      const errosCaso = []
      const avisosCaso = []
      const tipoPacote =
        typeof p.tipo_pacote === 'string' ? p.tipo_pacote.trim().toLowerCase() : null
      const nivelChave = validarR15(p, tipoPacote, errosCaso, avisosCaso)
      validarR14(p, tipoPacote, errosCaso)
      bloqueiaParteBVaziaRW(p, errosCaso) // R12: parte B vazia
      const pep = p.projetos_e_planos
      const norm = { projetos: pep && ehObjeto(pep) ? pep.projetos : null }
      validarR7(norm, errosCaso, avisosCaso, nivelChave)
      return errosCaso
    }
    const casosRW = [
      {
        id: 'R-W1',
        descricao: 'Profundo com 6 projetos → PASSA',
        entrada: {
          tipo_pacote: 'completo',
          nivel_profundidade: 'profundo',
          projetos_e_planos: { projetos: mkProjetosRW(6) },
        },
        esperado: 'passa',
      },
      {
        id: 'R-W2',
        descricao: 'Profundo com 3 projetos → BLOQUEIA',
        entrada: {
          tipo_pacote: 'completo',
          nivel_profundidade: 'profundo',
          projetos_e_planos: { projetos: mkProjetosRW(3) },
        },
        esperado: 'bloqueia',
      },
      {
        id: 'R-W3',
        descricao: 'Essencial com 6 projetos → BLOQUEIA por excesso',
        entrada: {
          tipo_pacote: 'completo',
          nivel_profundidade: 'essencial',
          projetos_e_planos: { projetos: mkProjetosRW(6) },
        },
        esperado: 'bloqueia',
      },
      {
        id: 'R-W4',
        descricao: 'CTA com projetos_e_planos preenchido → BLOQUEIA',
        entrada: {
          tipo_pacote: 'cta',
          nivel_profundidade: 'indefinido',
          projetos_e_planos: { projetos: mkProjetosRW(1) },
        },
        esperado: 'bloqueia',
      },
      {
        id: 'R-X1',
        descricao: 'Parte B com projetos_e_planos null → BLOQUEIA (R12/419)',
        entrada: {
          tipo_pacote: 'completo',
          nivel_profundidade: 'profundo',
          projetos_e_planos: null,
        },
        esperado: 'bloqueia',
      },
      {
        id: 'R-X2',
        descricao: 'Parte B com projetos_e_planos {} vazio → BLOQUEIA (R12/419)',
        entrada: {
          tipo_pacote: 'completo',
          nivel_profundidade: 'profundo',
          projetos_e_planos: {},
        },
        esperado: 'bloqueia',
      },
      {
        id: 'R-X3',
        descricao: 'Parte B com projetos preenchidos → PASSA (R12 não bloqueia)',
        entrada: {
          tipo_pacote: 'completo',
          nivel_profundidade: 'profundo',
          projetos_e_planos: { projetos: mkProjetosRW(6) },
        },
        esperado: 'passa',
      },
      {
        id: 'R-X4',
        descricao: 'Sem tipo_pacote (legado) com projetos_e_planos preenchido → PASSA',
        entrada: {
          projetos_e_planos: { projetos: mkProjetosRW(6) },
        },
        esperado: 'passa',
      },
    ]
    const resultadosRW = []
    let passaramRW = 0
    for (let i = 0; i < casosRW.length; i++) {
      const c = casosRW[i]
      const errosCaso = avaliarR14R15RW(c.entrada)
      const resultado = errosCaso.length > 0 ? 'bloqueia' : 'passa'
      const passou = resultado === c.esperado
      if (passou) passaramRW++
      resultadosRW.push({
        caso: c.id,
        descricao: c.descricao,
        esperado: c.esperado,
        resultado: resultado,
        resultado_provado: passou ? 'SIM' : 'NÃO',
        erros: errosCaso,
      })
    }

    return e.json(200, {
      ok: true,
      total: casos.length,
      passaram: passaram,
      falharam: casos.length - passaram,
      resumo: passaram + '/' + casos.length,
      casos: resultados,
      casos_r14_r15: resultadosRW,
      r14_r15_passaram: passaramRW,
      r14_r15_total: casosRW.length,
      r14_r15_resumo: passaramRW + '/' + casosRW.length,
      persistiu_dados: false,
    })
  } catch (err) {
    const mensagem = err && err.message ? String(err.message) : String(err)
    try {
      console.error('[pacote_v2/selftest] ' + mensagem)
      if (err && err.stack) console.error('[pacote_v2/selftest] stack: ' + String(err.stack))
    } catch (_) {}
    return e.json(500, {
      ok: false,
      codigo: 'PACOTE_V2_ERRO_INTERNO_500',
      mensagem: mensagem,
    })
  }
})

routerAdd('POST', '/backend/v1/pacote-v2/ingestar', (e) => {
  // --------------------- Constantes locais do callback ---------------------
  // TABELA DE PARTIÇÃO DE REGRAS POR PARTE (E2-F 2.2 — declarada em código)
  // R-W rev.4: R14 (CTA) e R15 (matriz por nível) entram na Parte B e AB —
  // mesma partição da rota /validar. R-X (R12) entra também.
  const PARTITION_TABLE = {
    A: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'],
    B: ['R1', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R14', 'R15', 'BONUS'],
    AB: [
      'R1',
      'R2',
      'R3',
      'R4',
      'R5',
      'R6',
      'R7',
      'R8',
      'R9',
      'R10',
      'R11',
      'R12',
      'R14',
      'R15',
      'BONUS',
    ],
  }
  const CODIGOS = {
    JSON_INVALIDO: 'PACOTE_V2_JSON_INVALIDO_401',
    SCHEMA: 'PACOTE_V2_SCHEMA_INVALIDO_402',
    FASES: 'PACOTE_V2_FASES_INVALIDAS_403',
    DRE: 'PACOTE_V2_DRE_INVALIDA_404',
    EREC: 'PACOTE_V2_EREC_INVALIDO_405',
    GABARITO: 'PACOTE_V2_GABARITO_INVALIDO_406',
    NAOTRAFEGA: 'PACOTE_V2_NAOTRAFEGA_INVALIDO_407',
    PRJ: 'PACOTE_V2_PRJ_INVALIDO_408',
    PAC: 'PACOTE_V2_PAC_INVALIDO_409',
    ETAPAS: 'PACOTE_V2_ETAPAS_INVALIDAS_410',
    W2H: 'PACOTE_V2_5W2H_INCOMPLETO_411',
    FK: 'PACOTE_V2_FK_INVALIDA_412',
    DESDOBRAMENTO: 'PACOTE_V2_DESDOBRAMENTO_INVALIDO_413',
    PARTE_INDETERMINADA: 'PACOTE_V2_PARTE_INDETERMINADA_415',
    PARTE_INCOERENTE: 'PACOTE_V2_PARTE_INCOERENTE_416',
    AVISO_DRE: 'PACOTE_V2_DRE_AVISO_404A',
    R14: 'PACOTE_V2_CTA_COM_PLANOS_417',
    R15: 'PACOTE_V2_MATRIZ_NIVEL_418',
    R12: 'PACOTE_V2_PARTE_B_VAZIA_419',
  }
  const CODIGO_INTERNO = 'PACOTE_V2_ERRO_INTERNO_500'
  const REFERENCIA_CONTAGENS = {
    projetos: 6,
    planos_acao: 12,
    etapas: 116,
    okrs: 7,
    hoshin: 7,
    rituais: 5,
  }

  // R-W rev.4 — MESMO CORPO da rota /validar: normaliza o vocabulário do
  // nivel_profundidade (null → sem matriz: 'indefinido' ou não reconhecido
  // passa SEM checagem de contagem, como antes).
  function chaveNivel(nivelStr) {
    const s = String(nivelStr || '')
      .trim()
      .toLowerCase()
    if (!s || s === 'indefinido') return null
    if (s.indexOf('bespoke') !== -1 || s.indexOf('caas') !== -1 || s.indexOf('profundo') !== -1)
      return 'profundo'
    if (
      s.indexOf('maas') !== -1 ||
      s.indexOf('híbrido') !== -1 ||
      s.indexOf('hibrido') !== -1 ||
      s.indexOf('intermedi') !== -1
    )
      return 'intermediario'
    if (s.indexOf('saas') !== -1 || s.indexOf('essencial') !== -1) return 'essencial'
    return null
  }

  // R-W rev.4 — MESMO CORPO da rota /validar: MATRIZ DE FAIXAS por nível,
  // derivada de REFERENCIA_CONTAGENS (fonte única; aqui vive apenas a POLÍTICA).
  function faixasDoNivel(chave) {
    const r = REFERENCIA_CONTAGENS
    if (chave === 'profundo') {
      return {
        projetos: { min: r.projetos, max: r.projetos },
        planos_acao: { min: r.planos_acao - 4, max: r.planos_acao },
        etapas: { min: Math.round(r.etapas * 0.3), max: Math.round(r.etapas * 1.2) },
        okrs: { min: r.okrs, max: r.okrs },
        hoshin: { min: r.hoshin, max: r.hoshin },
        rituais: { min: r.rituais - 1, max: r.rituais + 1 },
      }
    }
    if (chave === 'intermediario') {
      return {
        projetos: { min: Math.round(r.projetos * 0.5), max: Math.round(r.projetos * 0.83) },
        planos_acao: {
          min: Math.round(r.planos_acao * 0.5),
          max: Math.round(r.planos_acao * 0.83),
        },
        etapas: { min: Math.round(r.etapas * 0.15), max: Math.round(r.etapas * 0.75) },
        okrs: { min: Math.round(r.okrs * 0.57), max: Math.round(r.okrs * 1.15) },
        hoshin: { min: 1, max: Math.round(r.hoshin * 0.86) },
        rituais: { min: 1, max: r.rituais + 1 },
      }
    }
    return {
      projetos: { min: 1, max: Math.round(r.projetos * 0.58) },
      planos_acao: { min: 1, max: Math.round(r.planos_acao * 0.5) },
      etapas: { min: 1, max: Math.round(r.etapas * 0.45) },
      okrs: { min: 1, max: Math.round(r.okrs * 0.58) },
      hoshin: { min: 0, max: Math.round(r.hoshin * 0.58) },
      rituais: { min: 1, max: r.rituais + 1 },
    }
  }

  // --------------------- Helpers locais (defensivos) ----------------------

  function ehObjeto(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v)
  }

  function responder500(err, contexto) {
    const mensagem = err && err.message ? String(err.message) : String(err)
    try {
      console.error('[pacote_v2/ingestar] ' + contexto + ': ' + mensagem)
      if (err && err.stack) {
        console.error('[pacote_v2/ingestar] stack: ' + String(err.stack))
      }
    } catch (_) {}
    return e.json(500, {
      ok: false,
      codigo: CODIGO_INTERNO,
      mensagem: mensagem,
    })
  }

  function extrairJsonCorpo() {
    try {
      const info = e.requestInfo ? e.requestInfo() : {}
      const raw = (info && info.body) || {}
      if (typeof raw === 'string') {
        return JSON.parse(raw)
      }
      return raw
    } catch (_) {
      return null
    }
  }

  // Extrai o primeiro objeto JSON embutido em texto (com ou sem texto ao redor)
  function extrairJsonDeTexto(texto) {
    const trimmed = (texto || '').trim()
    if (!trimmed) return null
    try {
      return JSON.parse(trimmed)
    } catch (_) {
      // continua: procura objeto embutido balanceado
    }
    const start = trimmed.indexOf('{')
    if (start === -1) return null
    let depth = 0
    let inString = false
    let escaped = false
    for (let i = start; i < trimmed.length; i++) {
      const ch = trimmed.charAt(i)
      if (escaped) {
        escaped = false
        continue
      }
      if (ch === '\\') {
        escaped = true
        continue
      }
      if (ch === '"') inString = !inString
      if (inString) continue
      if (ch === '{') depth++
      if (ch === '}') {
        depth--
        if (depth === 0) {
          const candidate = trimmed.slice(start, i + 1)
          try {
            return JSON.parse(candidate)
          } catch (_) {
            // continua procurando outro início
          }
        }
      }
    }
    return null
  }

  // ---------------- E2-F — formatadores de erro/aviso (modo auditoria) ----

  function descriptorDe(v) {
    if (v === undefined || v === null) return null
    if (Array.isArray(v)) return 'array (' + v.length + ' itens)'
    if (typeof v === 'object') return 'objeto (' + Object.keys(v).length + ' chaves)'
    return String(v)
  }

  function erro(codigo, componente, encontrado, esperado, mensagem, extra) {
    const item = {
      codigo: codigo,
      mensagem: mensagem,
      componente_validado: componente,
      status_regra: 'bloqueante',
    }
    item.detalhe = { encontrado: encontrado === undefined ? null : encontrado, esperado: esperado }
    if (extra) {
      for (const k in extra) item.detalhe[k] = extra[k]
    }
    return item
  }

  function aviso(codigo, componente, encontrado, esperado, mensagem, extra) {
    const item = erro(codigo, componente, encontrado, esperado, mensagem, extra)
    item.status_regra = 'informativa'
    return item
  }

  function regraDefensiva(nomeRegra, fn) {
    try {
      return fn()
    } catch (err) {
      return {
        ok: false,
        erros: [
          {
            codigo: CODIGO_INTERNO,
            mensagem:
              'Regra ' +
              nomeRegra +
              ' falhou inesperadamente: ' +
              String(err && err.message ? err.message : err),
            componente_validado: nomeRegra,
            status_regra: 'bloqueante',
            detalhe: { encontrado: null, esperado: null },
          },
        ],
        avisos: [],
        contagens: null,
      }
    }
  }

  // ---------------- E2-F/E2-G — ADAPTADOR DE CAMPOS (V2.0 → normalizado) --
  // Função PURA: não muta nem clona o pacote original (só lê caminhos).
  // E2-G: normaliza EREC (fonte .secoes, case-insensitive) e GABARITO
  // (conta o array .indicadores, não as chaves do objeto pai) —
  // mesmas funções da rota /validar, cópia inline idêntica (padrão E2-F).
  function normalizarErec(erec) {
    if (!ehObjeto(erec)) return { norm: null, meta: null }
    const fonte = ehObjeto(erec.secoes) ? erec.secoes : erec
    const mapa = {}
    const chaves = Object.keys(fonte)
    for (let i = 0; i < chaves.length; i++) {
      mapa[String(chaves[i]).trim().toLowerCase()] = fonte[chaves[i]]
    }
    const secoes = ['eliminar', 'reduzir', 'elevar', 'criar']
    const secoesEncontradas = []
    const itensPorSecao = {}
    const norm = {}
    let totalItens = 0
    for (let i = 0; i < secoes.length; i++) {
      const s = secoes[i]
      const v = mapa[s]
      if (v === undefined) continue
      secoesEncontradas.push(s)
      const itens = Array.isArray(v) ? v : ehObjeto(v) ? Object.keys(v).length : []
      const n = Array.isArray(itens) ? itens.length : itens
      itensPorSecao[s] = n
      totalItens += n
      norm[s] = Array.isArray(v) ? v : ehObjeto(v) ? v : []
    }
    return {
      norm: norm,
      meta: {
        secoes_encontradas: secoesEncontradas,
        itens_por_secao: itensPorSecao,
        total_itens: totalItens,
      },
    }
  }

  function normalizarGabarito(g) {
    if (!ehObjeto(g) && !Array.isArray(g)) return { norm: null, meta: null }
    const indicadores = Array.isArray(g) ? g : Array.isArray(g.indicadores) ? g.indicadores : null
    const meta = {
      total_indicadores: indicadores ? indicadores.length : 0,
      faixa_aceita: '7-8',
      nomes_dos_indicadores: [],
    }
    if (indicadores) {
      const nomes = []
      for (let i = 0; i < indicadores.length; i++) {
        const it = indicadores[i]
        nomes.push(
          ehObjeto(it) && it.nome
            ? String(it.nome)
            : ehObjeto(it) && it.indicador
              ? String(it.indicador)
              : ehObjeto(it) && it.titulo
                ? String(it.titulo)
                : 'indicador ' + (i + 1),
        )
      }
      meta.nomes_dos_indicadores = nomes
    }
    return { norm: g, meta: meta }
  }

  function criarPacoteNormalizado(pacote) {
    const raiz = ehObjeto(pacote) ? pacote : null
    const af = raiz && ehObjeto(raiz.artefatos_financeiros) ? raiz.artefatos_financeiros : null
    const pep = raiz && ehObjeto(raiz.projetos_e_planos) ? raiz.projetos_e_planos : null

    function pegar(v) {
      return v === undefined ? null : v
    }

    function wrapDre(v) {
      if (v === undefined) return null
      if (Array.isArray(v)) return { linhas: v }
      if (ehObjeto(v)) {
        if (Array.isArray(v.linhas)) return v
        return { linhas: [] }
      }
      return v
    }

    const erecNorm = normalizarErec(af ? af.erec_a9 : undefined)
    const gabNorm = normalizarGabarito(af ? af.gabarito_a8 : undefined)

    return {
      original: pacote,
      norm: {
        fases: pegar(raiz ? raiz.conteudo_fases : undefined),
        dre: wrapDre(af ? af.dre_15_linhas : undefined),
        erec: erecNorm.norm,
        erec_meta: erecNorm.meta,
        gabarito_auditoria: gabNorm.norm,
        gabarito_meta: gabNorm.meta,
        nao_trafega: pegar(raiz ? raiz.nao_trafega : undefined),
        projetos: pegar(pep ? pep.projetos : undefined),
        planos_acao: pegar(pep ? pep.planos_acao : undefined),
        okrs: pegar(pep ? pep.okrs : undefined),
        matriz_hoshin: pegar(pep ? pep.matriz_hoshin : undefined),
        rituais: pegar(pep ? pep.rituais_desdobramento : undefined),
        // E2-I: objetivos_estrategicos vive DENTRO de projetos_e_planos no
        // JSON real da Aurora; fallback para a raiz (V1) por compatibilidade.
        objetivos_estrategicos:
          pegar(pep ? pep.objetivos_estrategicos : undefined) ||
          pegar(raiz ? raiz.objetivos_estrategicos : undefined) ||
          [],
      },
    }
  }

  function contagensNorm(norm) {
    let etapas = 0
    if (Array.isArray(norm.planos_acao)) {
      for (let i = 0; i < norm.planos_acao.length; i++) {
        const p = norm.planos_acao[i]
        if (p && Array.isArray(p.etapas)) etapas += p.etapas.length
      }
    }
    return {
      fases: ehObjeto(norm.fases) ? Object.keys(norm.fases).length : 0,
      projetos: Array.isArray(norm.projetos) ? norm.projetos.length : 0,
      planos_acao: Array.isArray(norm.planos_acao) ? norm.planos_acao.length : 0,
      etapas: etapas,
      okrs: Array.isArray(norm.okrs) ? norm.okrs.length : 0,
      hoshin: Array.isArray(norm.matriz_hoshin)
        ? norm.matriz_hoshin.length
        : ehObjeto(norm.matriz_hoshin)
          ? Object.keys(norm.matriz_hoshin).length
          : 0,
      rituais: Array.isArray(norm.rituais) ? norm.rituais.length : 0,
    }
  }

  // ------------------- Regras (E2-F — leitura do pacote NORMALIZADO) ------

  function validarR1(pacote, erros) {
    const sv = typeof pacote.schema_versao === 'string' ? pacote.schema_versao.trim() : ''
    if (!sv) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'schema_versao',
          null,
          'string iniciada por "2." (ex.: 2.0)',
          'Campo obrigatório ausente: schema_versao.',
        ),
      )
    } else if (!/^2\./.test(sv)) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'schema_versao',
          sv,
          'string iniciada por "2." (ex.: 2.0)',
          'schema_versao fora do padrão do Pacote V2.0.',
        ),
      )
    }
    const did = typeof pacote.dossie_id === 'string' ? pacote.dossie_id.trim() : ''
    if (!did) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'dossie_id',
          null,
          'string não vazia',
          'Campo obrigatório ausente: dossie_id.',
        ),
      )
    }
  }

  function validarR7(norm, erros, avisos, nivelChave) {
    const prj = norm.projetos
    if (!Array.isArray(prj)) {
      erros.push(
        erro(
          CODIGOS.PRJ,
          'projetos_e_planos.projetos',
          descriptorDe(prj),
          'array de projetos',
          'Bloco "projetos" ausente ou não é array.',
        ),
      )
      return
    }
    for (let i = 0; i < prj.length; i++) {
      const p = prj[i]
      if (!ehObjeto(p)) {
        erros.push(
          erro(
            CODIGOS.PRJ,
            'projetos_e_planos.projetos[' + i + ']',
            typeof p,
            'objeto com projeto_id e projeto_nome',
            'Projeto no índice ' + i + ' não é objeto.',
          ),
        )
        continue
      }
      const faltandoCampos = []
      if (!p.projeto_id) faltandoCampos.push('projeto_id')
      if (!p.projeto_nome) faltandoCampos.push('projeto_nome')
      if (faltandoCampos.length > 0) {
        erros.push(
          erro(
            CODIGOS.PRJ,
            'projetos_e_planos.projetos[' + i + ']',
            'faltando: ' + faltandoCampos.join(', '),
            'projeto_id + projeto_nome',
            'Projeto no índice ' + i + ' sem campos obrigatórios.',
          ),
        )
      }
    }
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (a guarda antiga que curto-circuitava
      // a faixa aqui foi removida).
      const f = faixasDoNivel(nivelChave).projetos
      if (prj.length < f.min || prj.length > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.projetos',
            prj.length,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de projetos fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.PRJ,
          'projetos_e_planos.projetos',
          prj.length,
          REFERENCIA_CONTAGENS.projetos + ' (referência Aurora — informativo)',
          'Quantidade de projetos (contagem informativa, não bloqueia).',
        ),
      )
    }
  }

  function validarR8(norm, erros, avisos, nivelChave) {
    const pac = norm.planos_acao
    if (!Array.isArray(pac)) {
      erros.push(
        erro(
          CODIGOS.PAC,
          'projetos_e_planos.planos_acao',
          descriptorDe(pac),
          'array de planos de ação',
          'Bloco "planos_acao" ausente ou não é array.',
        ),
      )
      return
    }
    for (let i = 0; i < pac.length; i++) {
      const p = pac[i]
      const idPlano = ehObjeto(p) ? p.pac_id || p.plano_id || null : null
      if (!idPlano) {
        erros.push(
          erro(
            CODIGOS.PAC,
            'projetos_e_planos.planos_acao[' + i + ']',
            ehObjeto(p) ? 'faltando: pac_id ou plano_id' : typeof p,
            'objeto com pac_id ou plano_id',
            'Plano de ação no índice ' + i + ' sem pac_id/plano_id ou não é objeto.',
            { nome_campo_procurado: 'pac_id ou plano_id', encontrado: 'ausente' },
          ),
        )
      }
    }
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).planos_acao
      if (pac.length < f.min || pac.length > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.planos_acao',
            pac.length,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de planos de ação fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.PAC,
          'projetos_e_planos.planos_acao',
          pac.length,
          REFERENCIA_CONTAGENS.planos_acao + ' (referência Aurora — informativo)',
          'Quantidade de planos de ação (contagem informativa, não bloqueia).',
        ),
      )
    }
  }

  function validarR9(norm, avisos, erros, nivelChave) {
    const pac = norm.planos_acao
    let totalEtapas = 0
    if (Array.isArray(pac)) {
      for (let i = 0; i < pac.length; i++) {
        const p = pac[i]
        if (p && Array.isArray(p.etapas)) totalEtapas += p.etapas.length
      }
    }
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).etapas
      if (totalEtapas < f.min || totalEtapas > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.planos_acao[].etapas',
            totalEtapas,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: total de etapas fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.ETAPAS,
          'projetos_e_planos.planos_acao[].etapas',
          totalEtapas,
          REFERENCIA_CONTAGENS.etapas + ' (referência Aurora — informativo)',
          'Total de etapas (soma dos planos de ação) — contagem informativa, não bloqueia.',
        ),
      )
    }
    return totalEtapas
  }

  function validarR10(norm, erros) {
    const pac = norm.planos_acao
    if (!Array.isArray(pac)) return
    const dimensoesPT = {
      o_que: 'what',
      por_que: 'why',
      onde: 'where',
      quem: 'who',
      quando: 'when',
      como: 'how',
      quanto: 'how_much',
    }
    const nomes = Object.keys(dimensoesPT)
    for (let i = 0; i < pac.length; i++) {
      const p = pac[i]
      const etapas = p && Array.isArray(p.etapas) ? p.etapas : []
      for (let j = 0; j < etapas.length; j++) {
        const et = etapas[j]
        if (!ehObjeto(et)) {
          erros.push(
            erro(
              CODIGOS.W2H,
              'projetos_e_planos.planos_acao[' + i + '].etapas[' + j + ']',
              typeof et,
              'objeto com 5W2H',
              'Etapa ' + j + ' do plano ' + i + ' não é objeto (5W2H inexistente).',
            ),
          )
          continue
        }
        const faltando = []
        for (let k = 0; k < nomes.length; k++) {
          const pt = nomes[k]
          let v = et[pt]
          if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
            v = et[dimensoesPT[pt]]
          }
          if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) {
            faltando.push(pt)
          }
        }
        if (faltando.length > 0) {
          erros.push(
            erro(
              CODIGOS.W2H,
              'projetos_e_planos.planos_acao[' + i + '].etapas[' + j + ']',
              'faltando: ' + faltando.join(', '),
              '7 dimensões 5W2H (o_que, por_que, onde, quem, quando, como, quanto)',
              'Etapa ' + j + ' do plano ' + i + ' com 5W2H incompleto.',
            ),
          )
        }
      }
    }
  }

  // E2-I: fonte = norm.objetivos_estrategicos (adaptador: pep ou raiz);
  // o item pode trazer objetivo_estrategico_id ou objetivo_id
  // (cópias /validar e /ingestar sincronizadas).
  function validarR11(norm, pacote, erros) {
    const prj = Array.isArray(norm.projetos) ? norm.projetos : []
    const pac = Array.isArray(norm.planos_acao) ? norm.planos_acao : []
    const okrs = Array.isArray(norm.okrs) ? norm.okrs : []

    const idsProjetos = {}
    for (let i = 0; i < prj.length; i++) {
      const p = prj[i]
      if (ehObjeto(p) && p.projeto_id) idsProjetos[String(p.projeto_id)] = true
    }
    const idsObjetivos = {}
    let temListaObjetivos = false
    const objetivos = norm.objetivos_estrategicos
    if (Array.isArray(objetivos) && objetivos.length > 0) {
      temListaObjetivos = true
      for (let i = 0; i < objetivos.length; i++) {
        const o = objetivos[i]
        // E2-I: alinhado à cópia /validar — o item pode trazer
        // objetivo_estrategico_id OU objetivo_id (JSON real da Aurora).
        const idObj = ehObjeto(o) ? o.objetivo_estrategico_id || o.objetivo_id : null
        if (idObj) idsObjetivos[String(idObj)] = true
      }
    }

    for (let i = 0; i < prj.length; i++) {
      const p = prj[i]
      if (!ehObjeto(p)) continue
      const fk = p.objetivo_estrategico_id
      if (fk === undefined || fk === null || String(fk).trim() === '') {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.projetos[' + i + '].objetivo_estrategico_id',
            null,
            'id de objetivo estratégico',
            'Projeto ' + i + ' sem objetivo_estrategico_id (FK).',
          ),
        )
        continue
      }
      if (temListaObjetivos && !idsObjetivos[String(fk)]) {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.projetos[' + i + '].objetivo_estrategico_id',
            String(fk),
            'id presente em objetivos_estrategicos',
            'FK objetivo_estrategico_id não encontrada na lista de objetivos.',
          ),
        )
      }
    }
    for (let i = 0; i < pac.length; i++) {
      const p = pac[i]
      if (!ehObjeto(p)) continue
      const fk = p.projeto_id
      if (fk === undefined || fk === null || String(fk).trim() === '') {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.planos_acao[' + i + '].projeto_id',
            null,
            'projeto_id existente',
            'Plano de ação ' + i + ' sem projeto_id (FK).',
          ),
        )
        continue
      }
      if (!idsProjetos[String(fk)]) {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.planos_acao[' + i + '].projeto_id',
            String(fk),
            'projeto_id existente em projetos_e_planos.projetos',
            'FK projeto_id do plano de ação não encontrada na lista de projetos.',
          ),
        )
      }
    }
    for (let i = 0; i < okrs.length; i++) {
      const o = okrs[i]
      if (!ehObjeto(o)) continue
      const fk = o.projeto_id
      if (fk === undefined || fk === null || String(fk).trim() === '') {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.okrs[' + i + '].projeto_id',
            null,
            'projeto_id existente',
            'OKR ' + i + ' sem projeto_id (FK).',
          ),
        )
        continue
      }
      if (!idsProjetos[String(fk)]) {
        erros.push(
          erro(
            CODIGOS.FK,
            'projetos_e_planos.okrs[' + i + '].projeto_id',
            String(fk),
            'projeto_id existente em projetos_e_planos.projetos',
            'FK projeto_id do OKR não encontrada na lista de projetos.',
          ),
        )
      }
    }
  }

  // E2-I: matriz_hoshin pode vir como ARRAY (JSON real da Aurora, 7 itens)
  // ou objeto; contagem + tipo reportados. Com matriz (R-W/R15): fora da
  // faixa BLOQUEIA; sem matriz → informativo como antes.
  function validarBonus(norm, avisos, erros, nivelChave) {
    const nOkrs = Array.isArray(norm.okrs) ? norm.okrs.length : null
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).okrs
      if (nOkrs === null || nOkrs < f.min || nOkrs > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.okrs',
            nOkrs,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de OKRs fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.DESDOBRAMENTO,
          'projetos_e_planos.okrs',
          nOkrs,
          REFERENCIA_CONTAGENS.okrs + ' (referência Aurora — informativo)',
          'Quantidade de OKRs (contagem informativa, não bloqueia).',
        ),
      )
    }
    const hoshinTipo = Array.isArray(norm.matriz_hoshin)
      ? 'array'
      : ehObjeto(norm.matriz_hoshin)
        ? 'objeto'
        : 'ausente'
    const hoshinValor = Array.isArray(norm.matriz_hoshin)
      ? norm.matriz_hoshin.length
      : ehObjeto(norm.matriz_hoshin)
        ? Object.keys(norm.matriz_hoshin).length
        : null
    avisos.push(
      aviso(
        CODIGOS.DESDOBRAMENTO,
        'projetos_e_planos.matriz_hoshin',
        hoshinValor !== null ? hoshinValor + ' itens · tipo_detectado: ' + hoshinTipo : 'ausente',
        REFERENCIA_CONTAGENS.hoshin + ' objetivos (referência Aurora — informativo)',
        'Objetivos da Matriz Hoshin (contagem informativa, não bloqueia).',
        { tipo_detectado: hoshinTipo, itens_encontrados: hoshinValor },
      ),
    )
    const rituais = Array.isArray(norm.rituais) ? norm.rituais.length : null
    if (nivelChave) {
      // R-W rev.4: faixa da matriz roda SEMPRE, inclusive quando a contagem
      // coincide com a referência Aurora (guarda antiga removida).
      const f = faixasDoNivel(nivelChave).rituais
      if (rituais === null || rituais < f.min || rituais > f.max) {
        erros.push(
          erro(
            CODIGOS.R15,
            'projetos_e_planos.rituais_desdobramento',
            rituais,
            'faixa da matriz (' + nivelChave + '): ' + f.min + '..' + f.max,
            'R15: quantidade de rituais de desdobramento fora da faixa da matriz do nível — pacote rejeitado.',
          ),
        )
      }
    } else {
      avisos.push(
        aviso(
          CODIGOS.DESDOBRAMENTO,
          'projetos_e_planos.rituais_desdobramento',
          rituais,
          REFERENCIA_CONTAGENS.rituais + ' (referência Aurora — informativo)',
          'Quantidade de rituais de desdobramento (contagem informativa, não bloqueia).',
        ),
      )
    }
  }

  // Revalidação compacta ANTES de persistir (mesma partição da rota /validar)
  function validarParteAIng(p) {
    const erros = []
    const avisos = []
    if (!ehObjeto(p)) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'pacote',
          null,
          'objeto JSON',
          'Pacote ausente ou não é um objeto JSON válido.',
        ),
      )
      return { ok: false, erros: erros, avisos: avisos, contagens: null }
    }
    const norm = criarPacoteNormalizado(p).norm
    validarR1(p, erros) // PARTE A valida: R1
    validarR2(norm, erros) // R2 (conteudo_fases P1..P13)
    validarR3(norm, erros, avisos) // R3 (DRE 15 linhas)
    validarR4(norm, erros, avisos) // R4 (EREC A9, 4 seções)
    validarR5(norm, erros) // R5 (gabarito A8, 7 ou 8)
    validarR6(norm, erros) // R6 (nao_trafega, 4 true)
    // D30 — R12 sentido (ii): entrega declarada 'completo' sem a Parte B
    // emitida é recusada aqui (a validação da Parte A é o único ramo que
    // roda quando parte === 'A'). O modo 'cta' fica fora: nele a ausência
    // da Parte B é o desenho. Escudo Aurora intacto (tipo_pacote ausente
    // não ativa a regra). Código 419 reutilizado — contagem segue em 16.
    aplicaR12SentidoIIIng(p, erros)
    return { ok: erros.length === 0, erros: erros, avisos: avisos, contagens: contagensNorm(norm) }
  }

  // D30/R12 sentido (ii) — cópia /ingestar: MESMA lógica e MESMA mensagem da
  // cópia /validar (paridade CS-77). Código 419 reutilizado; tipo_pacote
  // ausente (escudo Aurora) e modo 'cta' não ativam a regra.
  function aplicaR12SentidoIIIng(p, erros) {
    const tp = typeof p.tipo_pacote === 'string' ? p.tipo_pacote.trim().toLowerCase() : null
    if (tp !== 'completo') return
    if (p.parte !== 'A') return
    erros.push(
      erro(
        CODIGOS.R12,
        'projetos_e_planos',
        'Parte B não emitida (parte = "A")',
        'Parte B emitida na entrega declarada tipo_pacote=completo',
        'Pacote declarado como completo não contém a Parte B (instrumento de execução): projetos_e_planos não emitido — recusado pela R12.',
      ),
    )
  }
  // R2 (ingestar) — conteudo_fases P1..P13
  function validarR2AIng(norm, erros) {
    const fases = norm.fases
    if (!ehObjeto(fases)) {
      erros.push(
        erro(
          CODIGOS.FASES,
          'conteudo_fases',
          descriptorDe(fases),
          'objeto com fases P1..P13',
          'Bloco "conteudo_fases" ausente ou inválido (esperado objeto com P1..P13).',
        ),
      )
      return
    }
    const faltando = []
    for (let i = 1; i <= 13; i++) {
      if (!ehObjeto(fases['P' + i])) faltando.push('P' + i)
    }
    if (faltando.length > 0) {
      erros.push(
        erro(
          CODIGOS.FASES,
          'conteudo_fases',
          'faltando: ' + faltando.join(', '),
          '13 fases P1..P13, cada uma objeto',
          'Bloco "conteudo_fases" incompleto: fases ausentes ou não-objeto.',
        ),
      )
    }
    const statusInvalidos = []
    const chaves = Object.keys(fases)
    for (let i = 0; i < chaves.length; i++) {
      const f = fases[chaves[i]]
      if (!ehObjeto(f)) continue
      const st = typeof f.status === 'string' ? f.status.trim().toLowerCase() : ''
      if (st !== 'completo' && st !== 'parcial' && st !== 'bloqueado') {
        statusInvalidos.push(chaves[i] + '="' + st + '"')
      }
    }
    if (statusInvalidos.length > 0) {
      erros.push(
        erro(
          CODIGOS.FASES,
          'conteudo_fases',
          statusInvalidos.join(', '),
          'status de cada fase ∈ {completo, parcial, bloqueado}',
          'Fases com status ausente ou fora dos valores canônicos.',
        ),
      )
    }
  }

  // R3 — DRE (mantém E2-C): 15–18 linhas de conta com "fonte" em cada
  function validarR3(norm, erros, avisos) {
    const dre = norm.dre
    if (!ehObjeto(dre)) {
      erros.push(
        erro(
          CODIGOS.DRE,
          'artefatos_financeiros.dre_15_linhas',
          descriptorDe(dre),
          'objeto com array "linhas" (15 a 18 linhas de conta)',
          'Bloco DRE (dre_15_linhas) ausente ou inválido.',
        ),
      )
      return
    }
    const linhas = Array.isArray(dre.linhas) ? dre.linhas : []
    const linhasConta = []
    const linhasIgnoradas = []
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i]
      if (!ehObjeto(l)) continue
      const rotulo = String(l.linha || l.rotulo || l.conta || l.nome || '').trim()
      if (!rotulo) continue
      const ehSubtotal =
        /^(=|\(-\)|\(\+\)|\(\+\/-\)|subtotal|total|demonstração)/i.test(rotulo) ||
        /^receita\s+bruta$|^receita\s+l[íi]quida$|^margem\s+bruta$|^margem\s+de\s+contribui[çc][ãa]o$|^ebitda$|^ebit\b|^lucro\s+l[íi]quido$|^ebt\b/i.test(
          rotulo,
        )
      if (ehSubtotal) {
        linhasIgnoradas.push(rotulo)
        continue
      }
      linhasConta.push(l)
    }
    const qtdConta = linhasConta.length
    if (qtdConta < 15 || qtdConta > 18) {
      erros.push(
        erro(
          CODIGOS.DRE,
          'artefatos_financeiros.dre_15_linhas',
          qtdConta,
          '15 a 18 linhas de conta (ignorando subtotais e cabeçalhos)',
          'DRE fora da faixa aceitável de LINHAS DE CONTA.',
          { ignoradas: linhasIgnoradas.length },
        ),
      )
    } else if (qtdConta !== 15) {
      avisos.push(
        aviso(
          CODIGOS.AVISO_DRE,
          'artefatos_financeiros.dre_15_linhas',
          qtdConta,
          15,
          'DRE com ' +
            qtdConta +
            ' linhas de conta (faixa 15–18 aceita com aviso; padrão canônico = 15).',
        ),
      )
    }
    const semFonte = []
    for (let i = 0; i < linhasConta.length; i++) {
      const f = linhasConta[i].fonte
      const temFonte = typeof f === 'string' ? f.trim().length > 0 : !!f
      if (!temFonte) {
        semFonte.push(linhasConta[i].linha || linhasConta[i].rotulo || 'linha ' + (i + 1))
      }
    }
    if (semFonte.length > 0) {
      erros.push(
        erro(
          CODIGOS.DRE,
          'artefatos_financeiros.dre_15_linhas',
          semFonte.length + ' linha(s) sem fonte',
          'todas as linhas de conta com "fonte"',
          'Linhas de conta da DRE sem o campo obrigatório "fonte".',
          { linhas: semFonte },
        ),
      )
    }
  }

  // R4 — EREC A9: normalizado (4 seções canônicas); contagem INFORMATIVA.
  // E2-G: norm.erec já vem da fonte .secoes (case-insensitive) com as 4
  // chaves minúsculas; faltando APÓS normalização é o único bloqueio de
  // estrutura. R4 só falha também se as 4 presentes estiverem VAZIAS.
  function validarR4(norm, erros, avisos) {
    const erec = norm.erec
    if (!ehObjeto(erec)) {
      erros.push(
        erro(
          CODIGOS.EREC,
          'artefatos_financeiros.erec_a9',
          descriptorDe(erec),
          'objeto com 4 seções canônicas (Eliminar, Reduzir, Elevar, Criar) [fonte .secoes aceita]',
          'Bloco EREC (erec_a9) ausente ou inválido.',
        ),
      )
      return
    }
    const meta = norm.erec_meta || { secoes_encontradas: [], itens_por_secao: {}, total_itens: 0 }
    const secoes = ['eliminar', 'reduzir', 'elevar', 'criar']
    const faltando = []
    const todasVazias = []
    for (let i = 0; i < secoes.length; i++) {
      const s = secoes[i]
      const v = erec[s]
      if (v === undefined || v === null) {
        faltando.push(s)
        continue
      }
      const n = Array.isArray(v) ? v.length : ehObjeto(v) ? Object.keys(v).length : 0
      if (n === 0) todasVazias.push(s)
    }
    if (faltando.length > 0) {
      erros.push(
        erro(
          CODIGOS.EREC,
          'artefatos_financeiros.erec_a9',
          'faltando seções após normalização: ' + faltando.join(', '),
          '4 seções canônicas (Eliminar, Reduzir, Elevar, Criar) em .secoes (case-insensitive)',
          'Bloco EREC sem as 4 seções canônicas.',
          {
            secoes_encontradas: meta.secoes_encontradas,
            itens_por_secao: JSON.stringify(meta.itens_por_secao),
            total_itens: meta.total_itens,
          },
        ),
      )
    } else if (todasVazias.length === 4) {
      erros.push(
        erro(
          CODIGOS.EREC,
          'artefatos_financeiros.erec_a9',
          'as 4 seções presentes mas todas vazias',
          'pelo menos um item em alguma seção do EREC',
          'Bloco EREC com as 4 seções canônicas todas vazias.',
          {
            secoes_encontradas: meta.secoes_encontradas,
            itens_por_secao: JSON.stringify(meta.itens_por_secao),
            total_itens: meta.total_itens,
          },
        ),
      )
    }
    // Contagem de itens é INFORMATIVA (Aurora = 20: 4+5+5+6) — divergência
    // da referência NÃO é falha (definido na E2-F).
    avisos.push(
      aviso(
        CODIGOS.EREC,
        'artefatos_financeiros.erec_a9',
        meta.total_itens + ' itens (' + meta.secoes_encontradas.join(' · ') + ')',
        'contagem informativa (referência Aurora = 20 itens: 4+5+5+6)',
        'Contagem de itens do EREC A9 (informativa, não bloqueia).',
        { itens_por_secao: JSON.stringify(meta.itens_por_secao) },
      ),
    )
  }

  // R5 — gabarito A8: aceita 7 OU 8 indicadores (declara total_indicadores).
  // E2-G: norm.gabarito_meta.total_indicadores conta o ARRAY .indicadores
  // (não as chaves do objeto pai: titulo/indicadores/total_indicadores/
  // veredito = 4 era o erro antigo). Falha só se ausente, vazio ou fora
  // da faixa 7–8. Dentro da faixa → sem aviso.
  function validarR5(norm, erros) {
    const g = norm.gabarito_auditoria
    const meta = norm.gabarito_meta
    const total = meta && meta.total_indicadores !== undefined ? meta.total_indicadores : 0
    if (!ehObjeto(g) && !Array.isArray(g)) {
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          descriptorDe(g),
          'objeto com array ".indicadores" (ou array direto) com 7 ou 8 indicadores',
          'Bloco gabarito_a8 (gabarito de auditoria) ausente ou inválido.',
          { total_indicadores: 0, faixa_aceita: '7-8' },
        ),
      )
      return
    }
    if (!meta || (!Array.isArray(g) && !(ehObjeto(g) && Array.isArray(g.indicadores)))) {
      // estrutura sem array de indicadores identificável
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          typeof g,
          'array ".indicadores" presente e não vazio (ou array direto)',
          'Gabarito de auditoria (gabarito_a8) sem array ".indicadores" identificável.',
          { total_indicadores: total, faixa_aceita: '7-8' },
        ),
      )
      return
    }
    if (total < 1) {
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          0,
          '7 ou 8 indicadores',
          'Gabarito de auditoria (gabarito_a8) com array ".indicadores" vazio.',
          { total_indicadores: 0, faixa_aceita: '7-8', nomes_dos_indicadores: [] },
        ),
      )
      return
    }
    if (total !== 7 && total !== 8) {
      erros.push(
        erro(
          CODIGOS.GABARITO,
          'artefatos_financeiros.gabarito_a8',
          total,
          '7 ou 8 indicadores (faixa aceita: 7-8)',
          'Gabarito de auditoria (gabarito_a8) com quantidade de indicadores inválida.',
          {
            total_indicadores: total,
            faixa_aceita: '7-8',
            nomes_dos_indicadores: meta.nomes_dos_indicadores,
          },
        ),
      )
    }
  }

  // R6 — nao_trafega: 4 booleanos = true (só Parte A)
  function validarR6(norm, erros) {
    const nt = norm.nao_trafega
    if (!ehObjeto(nt)) {
      erros.push(
        erro(
          CODIGOS.NAOTRAFEGA,
          'nao_trafega',
          descriptorDe(nt),
          'objeto com 4 booleanos true (prompts_sintese, regras_orquestracao, curadoria_base, raciocinio_interno)',
          'Bloco "nao_trafega" ausente ou inválido.',
        ),
      )
      return
    }
    const chaves = [
      'prompts_sintese',
      'regras_orquestracao',
      'curadoria_base',
      'raciocinio_interno',
    ]
    const falsos = []
    for (let i = 0; i < chaves.length; i++) {
      const v = nt[chaves[i]]
      if (v !== true) falsos.push(chaves[i] + '=' + (v === undefined ? 'ausente' : String(v)))
    }
    if (falsos.length > 0) {
      erros.push(
        erro(
          CODIGOS.NAOTRAFEGA,
          'nao_trafega',
          falsos.join(', '),
          'os 4 booleanos = true',
          'Bloco "nao_trafega" com sinalizações falsas ou ausentes.',
        ),
      )
    }
  }

  function validarParteBIng(p) {
    const erros = []
    const avisos = []
    if (!ehObjeto(p)) {
      erros.push(
        erro(
          CODIGOS.SCHEMA,
          'pacote',
          null,
          'objeto JSON',
          'Pacote ausente ou não é um objeto JSON válido.',
        ),
      )
      return { ok: false, erros: erros, avisos: avisos, contagens: null }
    }
    const norm = criarPacoteNormalizado(p).norm
    validarR1(p, erros)
    // R-X (R12): parte B com projetos_e_planos nulo/vazio BLOQUEIA — antes de
    // R14/R15; escudo legado e o restante do fluxo seguem iguais.
    bloqueiaParteBVaziaIng(p, erros) // R12 (parte B vazia — bloqueante)
    // R-W rev.4 — MESMO CORPO da rota /validar: tipo_pacote/nivel_profundidade
    // vivem na raiz do pacote; R14 e R15 antes da checagem de contagens.
    const tipoPacote = typeof p.tipo_pacote === 'string' ? p.tipo_pacote.trim().toLowerCase() : null
    const nivelChave = validarR15Ing(p, tipoPacote, erros, avisos) // R15 (nível/matriz)
    validarR14Ing(p, tipoPacote, erros) // R14 (CTA com planos — bloqueante)
    validarR7(norm, erros, avisos, nivelChave) // R7 (projetos — estrutura bloqueante; contagem via matriz)
    validarR8(norm, erros, avisos, nivelChave) // R8 (planos_acao — idem)
    validarR9(norm, avisos, erros, nivelChave) // R9 (etapas — contagem via matriz)
    validarR10(norm, erros)
    validarR11(norm, p, erros)
    validarBonus(norm, avisos, erros, nivelChave) // bônus (contagens via matriz)
    return { ok: erros.length === 0, erros: erros, avisos: avisos, contagens: contagensNorm(norm) }
  }

  // R-X (R12) — MESMO CORPO da rota /validar (parte B vazia BLOQUEIA,
  // independente de tipo_pacote).
  function bloqueiaParteBVaziaIng(pacote, erros) {
    const pep = pacote.projetos_e_planos
    const temConteudoPep =
      pep !== undefined &&
      pep !== null &&
      ((typeof pep === 'object' && !Array.isArray(pep) && Object.keys(pep).length > 0) ||
        (Array.isArray(pep) && pep.length > 0) ||
        typeof pep !== 'object')
    if (!temConteudoPep) {
      erros.push(
        erro(
          CODIGOS.R12,
          'projetos_e_planos',
          pep === null ? 'null' : pep === undefined ? 'ausente' : descriptorDe(pep),
          'projetos_e_planos preenchido na Parte B',
          'R12: parte B com projetos_e_planos nulo ou vazio — pacote rejeitado.',
        ),
      )
    }
  }

  // R-W rev.4 — MESMO CORPO da rota /validar (R14 — escudo e early-return
  // intactos): pacote sem tipo_pacote (legado/Aurora) passa sem R14.
  function validarR14Ing(pacote, tipoPacote, erros) {
    if (tipoPacote !== 'cta') return
    const pep = pacote.projetos_e_planos
    const preenchido =
      pep !== undefined &&
      pep !== null &&
      ((typeof pep === 'object' && Object.keys(pep).length > 0) || typeof pep !== 'object')
    if (preenchido) {
      erros.push(
        erro(
          'PACOTE_V2_CTA_COM_PLANOS_417',
          'projetos_e_planos',
          ehObjeto(pep) ? 'objeto (' + Object.keys(pep).length + ' chaves)' : typeof pep,
          'projetos_e_planos ausente ou vazio em pacote CTA',
          'R14: tipo_pacote=cta não pode vir com projetos_e_planos preenchido — pacote rejeitado.',
        ),
      )
    }
  }

  // R-W rev.4 — MESMO CORPO da rota /validar (R15 — escudo e early-return
  // intactos): pacote sem tipo_pacote (legado/Aurora) passa sem R15.
  function validarR15Ing(pacote, tipoPacote, erros, avisos) {
    if (tipoPacote !== 'completo') return null
    const nivelBruto =
      typeof pacote.nivel_profundidade === 'string' ? pacote.nivel_profundidade.trim() : ''
    if (!nivelBruto) {
      erros.push(
        erro(
          CODIGOS.R15,
          'nivel_profundidade',
          null,
          'nivel_profundidade definido para tipo_pacote=completo',
          'R15: pacote completo sem nivel_profundidade — pacote rejeitado.',
        ),
      )
      return null
    }
    const chave = chaveNivel(nivelBruto)
    if (!chave) {
      avisos.push(
        aviso(
          CODIGOS.R15,
          'nivel_profundidade',
          nivelBruto,
          'nível reconhecido (profundo/intermediário/essencial) ou "indefinido"',
          'nivel_profundidade não reconhecido — contagens seguem sem checagem de matriz (informativo).',
        ),
      )
    }
    return chave
  }

  // ---------- ETAPA E2-E: DETECÇÃO DE PARTE EM 4 NÍVEIS (cópia inline) ----
  function statusBlocoObjeto(v) {
    if (v === null) return 'null'
    if (v === undefined) return 'ausente'
    if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0)
      return 'presente_não_vazio'
    if (typeof v === 'object') return 'presente_vazio'
    return 'presente'
  }

  function statusBlocoSimples(v) {
    if (v === null) return 'null'
    if (v === undefined) return 'ausente'
    return 'presente'
  }

  function temConteudo(v) {
    return !!v && typeof v === 'object' && Object.keys(v).length > 0
  }

  function analisarDeteccao(pacote) {
    const out = {
      parte: null,
      metodo: null,
      campo_parte: null,
      tem_fases: false,
      tem_planos: false,
    }
    if (!ehObjeto(pacote)) return out
    out.campo_parte =
      typeof pacote.parte === 'string' && pacote.parte.trim() ? pacote.parte.trim() : null
    out.tem_fases = temConteudo(pacote.conteudo_fases)
    out.tem_planos = temConteudo(pacote.projetos_e_planos)

    // NÍVEL 1 — campo "parte" explícito (prioridade sobre blocos)
    if (out.campo_parte) {
      if (out.campo_parte === 'A' || out.campo_parte === 'B' || out.campo_parte === 'AB') {
        out.parte = out.campo_parte
        out.metodo = 'campo_parte'
      } else {
        out.parte = null
        out.metodo = null
      }
      return out
    }

    // NÍVEL 2 — blocos de conteúdo (null de projetos_e_planos = ausente)
    if (out.tem_fases && !out.tem_planos) {
      out.parte = 'A'
      out.metodo = 'blocos_conteudo'
      return out
    }
    if (!out.tem_fases && out.tem_planos) {
      out.parte = 'B'
      out.metodo = 'blocos_conteudo'
      return out
    }
    if (out.tem_fases && out.tem_planos) {
      out.parte = 'AB'
      out.metodo = 'blocos_conteudo'
      return out
    }

    // NÍVEL 3 — chaves auxiliares
    const auxA =
      temConteudo(pacote.artefatos_financeiros) ||
      temConteudo(pacote.fases) ||
      temConteudo(pacote.dre)
    const auxB =
      temConteudo(pacote.objetivos_estrategicos) ||
      temConteudo(pacote.projetos) ||
      temConteudo(pacote.planos_acao) ||
      temConteudo(pacote.okrs)
    if (auxA && !auxB) {
      out.parte = 'A'
      out.metodo = 'chaves_auxiliares'
      return out
    }
    if (auxB && !auxA) {
      out.parte = 'B'
      out.metodo = 'chaves_auxiliares'
      return out
    }
    if (auxA && auxB) {
      out.parte = 'AB'
      out.metodo = 'chaves_auxiliares'
      return out
    }

    // NÍVEL 4 — nada determinável → 415
    return out
  }

  // BLOCO 2 — parte declarada mas bloco correspondente ausente → 416
  function mensagemIncoerencia(parte, deteccao) {
    if (deteccao.metodo !== 'campo_parte') return null
    if (parte === 'A' && !deteccao.tem_fases)
      return "Campo 'parte' indica A, mas 'conteudo_fases' não foi encontrado."
    if (parte === 'B' && !deteccao.tem_planos)
      return "Campo 'parte' indica B, mas 'projetos_e_planos' não está presente."
    return null
  }

  // --------------------------- Corpo da rota ----------------------------

  try {
    // 1. Autenticação e autorização (E0: admin OU consultor)
    const info = e.requestInfo ? e.requestInfo() : {}
    const auth = info.auth || null
    const papel = auth && typeof auth.getString === 'function' ? auth.getString('role') : null
    if (!auth || (papel !== 'admin' && papel !== 'consultor')) {
      return e.json(403, {
        ok: false,
        codigo: 'PACOTE_V2_SEM_PERMISSAO_403',
        mensagem: 'Acesso restrito a admin ou consultor.',
      })
    }

    // 2. Corpo — a tela envia { texto, lead_id }: extrai o JSON embutido
    const body = extrairJsonCorpo()
    if (!ehObjeto(body)) {
      return e.json(400, {
        ok: false,
        codigo: CODIGOS.JSON_INVALIDO,
        mensagem: 'Corpo da requisição ausente, inválido ou não é um objeto JSON.',
      })
    }

    let pacote = ehObjeto(body.pacote) ? body.pacote : null
    if (!pacote && typeof body.texto === 'string' && body.texto.trim()) {
      pacote = extrairJsonDeTexto(body.texto)
    }
    if (!pacote) pacote = body
    if (!ehObjeto(pacote)) {
      return e.json(400, {
        ok: false,
        codigo: CODIGOS.JSON_INVALIDO,
        mensagem: 'Não foi possível extrair um objeto JSON do conteúdo enviado.',
      })
    }

    // ETAPA E2-E — detecção em 4 níveis (INTACTA); null → 415
    const parteSolicitada =
      typeof body.parte === 'string' && body.parte.trim() ? body.parte.trim() : null
    const deteccao = analisarDeteccao(pacote)
    let parte = deteccao.parte
    if (parteSolicitada) {
      if (parteSolicitada === 'A' || parteSolicitada === 'B' || parteSolicitada === 'AB') {
        parte = parteSolicitada
      } else {
        parte = null
        deteccao.valor_parte_invalido = parteSolicitada
      }
    }
    if (!parte) {
      return e.json(415, {
        ok: false,
        codigo: CODIGOS.PARTE_INDETERMINADA,
        mensagem: 'Não foi possível determinar a parte do pacote',
        chaves_encontradas: Object.keys(pacote),
        campo_parte: deteccao.valor_parte_invalido || deteccao.campo_parte || null,
        conteudo_fases: statusBlocoObjeto(pacote.conteudo_fases),
        projetos_e_planos: statusBlocoObjeto(pacote.projetos_e_planos),
        artefatos_financeiros: statusBlocoSimples(pacote.artefatos_financeiros),
      })
    }
    const msgIncoerente = mensagemIncoerencia(parte, deteccao)
    if (msgIncoerente) {
      return e.json(416, {
        ok: false,
        codigo: CODIGOS.PARTE_INCOERENTE,
        mensagem: msgIncoerente,
        chaves_encontradas: Object.keys(pacote),
        campo_parte: deteccao.campo_parte || parteSolicitada || null,
        parte_detectada: parte,
      })
    }

    const dossieId = typeof pacote.dossie_id === 'string' ? pacote.dossie_id : ''
    if (!dossieId) {
      return e.json(400, {
        ok: false,
        codigo: CODIGOS.SCHEMA,
        mensagem: 'Campo obrigatório ausente: dossie_id.',
      })
    }

    // 3. Revalida inline com PARTIÇÃO (E2-F) ANTES de persistir
    const resultadoA = regraDefensiva('validarParteA', function () {
      return validarParteAIng(pacote)
    })
    const resultadoB = regraDefensiva('validarParteB', function () {
      return validarParteBIng(pacote)
    })

    const erros = []
    const avisos = []
    const blocos = []
    let contagens = null
    if (parte === 'A' || parte === 'AB') {
      for (let i = 0; i < (resultadoA.erros || []).length; i++) erros.push(resultadoA.erros[i])
      for (let i = 0; i < (resultadoA.avisos || []).length; i++) avisos.push(resultadoA.avisos[i])
      blocos.push({
        bloco: 'Parte A',
        status: resultadoA.ok ? 'ok' : 'erro',
        erros: resultadoA.erros,
        avisos: resultadoA.avisos,
      })
      if (resultadoA.contagens) contagens = resultadoA.contagens
    }
    if (parte === 'B' || parte === 'AB') {
      for (let i = 0; i < (resultadoB.erros || []).length; i++) erros.push(resultadoB.erros[i])
      for (let i = 0; i < (resultadoB.avisos || []).length; i++) avisos.push(resultadoB.avisos[i])
      blocos.push({
        bloco: 'Parte B',
        status: resultadoB.ok ? 'ok' : 'erro',
        erros: resultadoB.erros,
        avisos: resultadoB.avisos,
      })
      if (resultadoB.contagens) contagens = resultadoB.contagens
    }

    if (erros.length > 0) {
      return e.json(422, {
        ok: false,
        valido: false,
        parte: parte,
        regras_aplicadas: PARTITION_TABLE[parte] || [],
        dossie_id: dossieId,
        blocos: blocos,
        erros: erros,
        avisos: avisos,
        motivo: 'Ingestão bloqueada: validação reprovada.',
      })
    }

    // 4. Persistência (registro NOVO por ingestão — histórico da E2-B)
    //    O payload gravado é o pacote ORIGINAL (o adaptador nunca o altera).
    const colPacotes = $app.findCollectionByNameOrId('pacotes_v2')
    const recPacote = new Record(colPacotes)
    recPacote.set('dossie_id', dossieId)
    recPacote.set('schema_versao', '2.0')
    recPacote.set('parte', parte)
    recPacote.set('payload', pacote)
    recPacote.set('status_validacao', 'valido')
    recPacote.set('erros_validacao', [])
    recPacote.set('importado_em', new Date().toISOString())
    recPacote.set('importado_por', auth.id)
    $app.save(recPacote)

    // 5. Contadores de propagação — lidos do pacote NORMALIZADO (E2-F corrige
    //    a leitura antiga, que procurava okrs/hoshin/rituais na raiz V1)
    const normInfo = criarPacoteNormalizado(pacote).norm
    const prj = Array.isArray(normInfo.projetos) ? normInfo.projetos.length : 0
    const pac = Array.isArray(normInfo.planos_acao) ? normInfo.planos_acao.length : 0
    let etapas = 0
    if (Array.isArray(normInfo.planos_acao)) {
      for (let i = 0; i < normInfo.planos_acao.length; i++) {
        const p = normInfo.planos_acao[i]
        if (p && Array.isArray(p.etapas)) etapas += p.etapas.length
      }
    }
    const okrs = Array.isArray(normInfo.okrs) ? normInfo.okrs.length : 0
    const hoshin = Array.isArray(normInfo.matriz_hoshin)
      ? normInfo.matriz_hoshin.length
      : ehObjeto(normInfo.matriz_hoshin)
        ? Object.keys(normInfo.matriz_hoshin).length
        : 0
    const rituais = Array.isArray(normInfo.rituais) ? normInfo.rituais.length : 0

    return e.json(200, {
      ok: true,
      valido: true,
      parte: parte,
      regras_aplicadas: PARTITION_TABLE[parte] || [],
      prj: prj,
      pac: pac,
      etapas: etapas,
      okrs: okrs,
      hoshin: hoshin,
      rituais: rituais,
      contagens: contagens,
      pacote_id: recPacote.id,
      dossie_id: dossieId,
      blocos: [
        { bloco: 'Parte A', status: 'ok', erros: [], avisos: resultadoA.avisos },
        { bloco: 'Parte B', status: 'ok', erros: [], avisos: resultadoB.avisos },
      ],
      motivo: 'Ingestão concluída.',
    })
  } catch (err) {
    return responder500(err, 'exceção não tratada')
  }
})
