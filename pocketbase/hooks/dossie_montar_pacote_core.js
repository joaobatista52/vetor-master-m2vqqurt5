// E3-A-2-CLOSE-8F-2 — NÚCLEO DE MONTAGEM (versão CLOSE-8F)
/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F-2 — NÚCLEO DE MONTAGEM (versão CLOSE-8F)
 * Módulo puro-biblioteca: SEM rotas (as rotas de prova close8f2 foram removidas
 * na limpeza pós-prova) e SEM gatilho de evento (o gatilho vive no
 * dossie_montar_pacote_evento.js). Nenhuma chamada de IA fora do guard inline.
 *
 * Lição da JSVM provada NESTA rodada (v0.0.23x): require() entre arquivos de
 * hooks NÃO funciona no Skip Cloud ("Invalid module" — mesmo com módulo
 * puro-biblioteca, mesmo para o helper minúsculo) e globalThis do boot não é
 * visível dentro de callback de rota (VM re-vinculada). Por isso o EVENTO
 * (dossie_montar_pacote_evento.js) mantém CÓPIA INLINE do núcleo — padrão
 * R4/R5: ao alterar o núcleo, alterar todas as cópias.
 *
 * Consumidores deste módulo:
 *   - dossie_formato1.js — POST /dossie/montar-pacote: require(`${__hooks}/
 *     dossie_montar_pacote_core.js`) como primeira via e globalThis.
 *     $e3a2MontarPacoteCore como via redundante; chama
 *     executarMontagemPacoteE3A2(leadId) e devolve { status, payload }.
 *   - dossie_montar_pacote_evento.js — cópia inline do mesmo núcleo.
 *
 * Registro de boot: globalThis.$e3a2MontarPacoteCore + module.exports.
 *
 * E3-A-3 (comando do titular, 17/12/26): o filtro origem_tipo='teste' da
 * qualificação vivia SOMENTE no EVENTO (dossie_montar_pacote_evento.js,
 * função leadQualificaParaMontagem) — este módulo NUNCA filtrou por origem
 * (sem mudança de lógica aqui nesta rodada). Com a liberação, leads de
 * TODAS as origens válidas (site, parceiro, direto e teste) qualificam
 * para a montagem pelo gatilho de status 'montagem_solicitada'. O gatilho
 * CTA×completo (conversão em `conversoes`, regra do titular 17/12/26 /
 * commit 0.0.333) segue intacto: pré-conversão sai CTA.
 *
 * E3-A-3 fase 2 (comando do titular, 18/12/26): o 2º bloqueio da
 * qualificação — 'lead_do_site_imune_regra_sync' (site_lead_id
 * preenchido) — foi REMOVIDO do EVENTO. Nenhuma lógica deste módulo muda:
 * segue puro-biblioteca, nunca filtrou por site_lead_id nem por origem.
 */

// ===================== NÚCLEO DE MONTAGEM (versão CLOSE-8F) =====================
// Restaurado do commit 8c3e17a (v0.0.233) na rodada E3-A-2-CLOSE-8F-3.
// Módulo puro-biblioteca: exportado via module.exports (canal provado pela
// sonda dossie_core_prova_carga.js) + registrado em globalThis no boot.

function executarMontagemPacoteE3A2(leadId, leadRecParam, opcoesProva) {
  const T0 = Date.now()

  // R-6 (D30) — PROVA POR EXECUÇÃO: quando um normalizado sintético é
  // injetado (modo_prova), executa SOMENTE a montagem determinística e
  // retorna — zero IA, zero escrita em diagnosticos/pacotes_v2, zero crédito.
  if (opcoesProva && opcoesProva.normalizado_prova) {
    try {
      const respProva = montarPacoteV2E3A2(opcoesProva.normalizado_prova)
      if (!respProva.ok) {
        return {
          ok: false,
          modo_prova: true,
          codigo_erro: respProva.codigo_erro,
          motivo: respProva.motivo,
          detalhe: respProva.detalhe || null,
        }
      }
      console.log(
        '[R6-PROVA][MONTAGEM] pacote tipo=' +
          respProva.pacote.raiz.tipo_pacote +
          ' parte=' +
          respProva.pacote.raiz.parte +
          ' fases=' +
          respProva.pacote.parte_a.conteudo_fases.length +
          ' parte_b=' +
          (respProva.pacote.parte_b ? 'emitida' : 'NAO_EMITIDA') +
          ' fk_orfas=' +
          respProva.pacote.integridade.fk_orfas.length,
      )
      return { ok: true, modo_prova: true, pacote: respProva.pacote }
    } catch (errProva) {
      return {
        ok: false,
        modo_prova: true,
        codigo_erro: 'MONTAGEM_PROVA_EXCECAO',
        motivo:
          'Exceção na montagem de prova: ' + String((errProva && errProva.message) || errProva),
      }
    }
  }

  // E3-A-2-GUARD-1b: id do lead corrente, lido pelo gate dentro de chatIaE3A2
  var leadIdAtualE3A2 = leadId || null

  // ---------- Tabela de contagens por nível (Comando E3-A-2 item 4b — Comando 0 V2.2) ----------
  const CONTAGENS_POR_NIVEL_E3A2 = {
    'Bespoke CaaS': {
      projetos: 6,
      planos_acao: 12,
      okrs: 7,
      objetivos_bsc: 14,
      itens_erec: 20,
      linhas_hoshin: 7,
      ews: 8,
      indicadores_buffett: [7, 8],
      linhas_dre: 15,
      conselho_consultivo: true,
      conselho_administracao: true,
      benchmark_setorial: true,
      valuation: true,
    },
    // CORREÇÃO E3-A-2-FIX-B (Tabela 2.1): SaaS Puro = Essencial e
    // MaaS Híbrido = Completo — as duas linhas estavam trocadas.
    // Buffett: Essencial = 4, Completo = 7 ou 8 (mantida a forma [min, max]).
    // DRE: Essencial = 8 a 10 (intervalo), Completo = 15 (valor único).
    'MaaS Híbrido': {
      projetos: 4,
      planos_acao: 8,
      okrs: 7,
      objetivos_bsc: 8,
      itens_erec: 12,
      linhas_hoshin: 4,
      ews: 5,
      indicadores_buffett: [7, 8],
      linhas_dre: 15,
      conselho_consultivo: true,
      conselho_administracao: false,
      benchmark_setorial: false,
      valuation: false,
    },
    'SaaS Puro': {
      projetos: 3,
      planos_acao: 6,
      okrs: 3,
      objetivos_bsc: 4,
      itens_erec: 8,
      linhas_dre: [8, 10],
      linhas_hoshin: 0,
      ews: 2,
      indicadores_buffett: [4, 4],
      conselho_consultivo: false,
      conselho_administracao: false,
      benchmark_setorial: false,
      valuation: false,
    },
  }

  const TITULOS_FASES_E3A2 = [
    'P1 — Diagnóstico e Estruturação (Skill 13 Prompts V7.2.3-A9 · Prompt 1)',
    'P2 — Contexto Estratégico Global (Skill 13 Prompts V7.2.3-A9 · Prompt 2)',
    'P3 — Epifanias e Causa Raiz (Skill 13 Prompts V7.2.3-A9 · Prompt 3)',
    'P4 — Estratégia e Curva de Valor (Skill 13 Prompts V7.2.3-A9 · Prompt 4)',
    'P5 — BSC e Desdobramento (Skill 13 Prompts V7.2.3-A9 · Prompt 5)',
    'P6 — Validação Financeira e Alocação (Skill 13 Prompts V7.2.3-A9 · Prompt 6)',
    'P7 — Governança e Liderança (Skill 13 Prompts V7.2.3-A9 · Prompt 7)',
    'P8 — Inovação e Tecnologia (Skill 13 Prompts V7.2.3-A9 · Prompt 8)',
    'P9 — Consolidação do Bloco Solução (Skill 13 Prompts V7.2.3-A9 · Prompt 9)',
    'P10 — Auditoria de Aderência (Skill 13 Prompts V7.2.3-A9 · Prompt 10)',
    'P11 — DRE de 15 Linhas (Skill 13 Prompts V7.2.3-A9 · Prompt 11)',
    'P12 — EREC e Gabaritos (Skill 13 Prompts V7.2.3-A9 · Prompt 12)',
    'P13 — Consolidação do Pacote (Skill 13 Prompts V7.2.3-A9 · Prompt 13)',
  ]

  // Hash FNV-1a 32 bits → base36 (IDs determinísticos, sem aleatoriedade)
  function hashIdE3A2(entrada) {
    const s = String(entrada)
    let h = 0x811c9dc5
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = (h * 0x01000193) >>> 0
    }
    return h.toString(36)
  }
  function idObjetivoE3A2(execId, i) {
    return 'obj-' + hashIdE3A2(execId + '|obj|' + i)
  }
  function idProjetoE3A2(execId, i) {
    return 'prj-' + hashIdE3A2(execId + '|prj|' + i)
  }
  function idPlanoE3A2(execId, i) {
    return 'pln-' + hashIdE3A2(execId + '|pln|' + i)
  }
  function idOkrE3A2(execId, i) {
    return 'okr-' + hashIdE3A2(execId + '|okr|' + i)
  }
  function idHoshinE3A2(execId, i) {
    return 'hsh-' + hashIdE3A2(execId + '|hsh|' + i)
  }
  function idEtapaE3A2(execId, planoIdx, i) {
    return 'etp-' + hashIdE3A2(execId + '|etp|' + planoIdx + '|' + i)
  }

  function montarPacoteV2E3A2(normalizado) {
    try {
      const nivel = normalizado.nivel.nivel
      const cont = CONTAGENS_POR_NIVEL_E3A2[nivel]
      if (!cont) {
        return {
          ok: false,
          codigo_erro: 'NIVEL_SEM_TABELA',
          motivo: 'Nível sem tabela de contagens: ' + nivel,
        }
      }
      const ident = normalizado.identificacao || {}
      const dossieId = ident.id_dossie || normalizado.lead_id || ''
      const execId =
        'exec-' +
        hashIdE3A2(
          (dossieId || '') +
            '|' +
            (ident.protocolo || '') +
            '|' +
            (normalizado.lead_id || '') +
            '|v7.2|' +
            nivel,
        )

      // (a) 13 objetos conteudo_fases — cobertura P1..P13 é condição da montagem
      const conteudoFases = []
      for (let i = 1; i <= 13; i++) {
        conteudoFases.push({
          fase_id: 'P' + i,
          fase_titulo: TITULOS_FASES_E3A2[i - 1],
          status: 'pendente_execucao',
          fonte_prompt: 'Skill 13 Prompts V7.2.3-A9 · Prompt ' + i,
          campos: {},
        })
      }
      if (conteudoFases.length !== 13) {
        return {
          ok: false,
          codigo_erro: 'COBERTURA_FASES_INCOMPLETA',
          motivo: 'Esperadas 13 fases, montadas ' + conteudoFases.length,
        }
      }

      // (c) artefatos_financeiros — 4 subobjetos, estrutura vazia (valores = E3-B)
      const artefatosFinanceiros = {
        dre_15_linhas: { total_linhas: cont.linhas_dre, linhas: [] },
        erec_a9: { total_itens: cont.itens_erec, itens: [] },
        gabarito_a8: { itens: [] },
        cs19: { itens: [] },
      }

      const metadadosExecucao = {
        execucao_id: execId,
        dossie_id: dossieId,
        lead_id: normalizado.lead_id || '',
        nivel_profundidade: nivel,
        versao_questionario: ident.versao_questionario || 'V7.2',
        setor: ident.setor || '',
        protocolo: ident.protocolo || '',
        respondente: ident.respondente || '',
        montado_em: new Date().toISOString(),
        modo: 'deterministico_sem_ia',
      }

      const parteA = {
        conteudo_fases: conteudoFases,
        artefatos_financeiros: artefatosFinanceiros,
        metadados_execucao: metadadosExecucao,
        projetos_e_planos: null,
        nao_trafega: {
          dados_sensiveis: false,
          motivo: 'Parte A sem dados sensíveis do cliente (regra E3-A-2 4c)',
        },
      }

      // (b)+(d) Parte B — seis arrays com a contagem do nível derivado
      const areasBsc = ['Financeira', 'Clientes', 'Processos Internos', 'Aprendizado e Crescimento']
      const objetivosEstrategicos = []
      for (let i = 1; i <= cont.objetivos_bsc; i++) {
        objetivosEstrategicos.push({
          objetivo_estrategico_id: idObjetivoE3A2(execId, i),
          perspectiva: areasBsc[(i - 1) % 4],
          sequencia: i,
          titulo: '',
          descricao: '',
          requer_verificacao: false,
          fonte: 'estrutura_deterministica',
        })
      }
      const projetos = []
      for (let i = 1; i <= cont.projetos; i++) {
        const objVinc = objetivosEstrategicos[(i - 1) % objetivosEstrategicos.length]
        projetos.push({
          projeto_id: idProjetoE3A2(execId, i),
          sequencia: i,
          titulo: '',
          objetivo_estrategico_id: objVinc.objetivo_estrategico_id,
          escopo: '',
          riscos: '',
          horizonte_roadmap: 'H1',
          requer_verificacao: false,
          fonte: 'estrutura_deterministica',
        })
      }
      const planosAcao = []
      for (let i = 1; i <= cont.planos_acao; i++) {
        const prjVinc = projetos[(i - 1) % projetos.length]
        planosAcao.push({
          plano_id: idPlanoE3A2(execId, i),
          sequencia: i,
          projeto_id: prjVinc.projeto_id,
          objetivo_estrategico_id: prjVinc.objetivo_estrategico_id,
          titulo: '',
          etapas_5w2h: [],
          requer_verificacao: false,
          fonte: 'estrutura_deterministica',
        })
      }
      // Etapas 5W2H determinísticas (títulos/escopo = Etapa 5 IA; estrutura já aqui)
      for (let p = 0; p < planosAcao.length; p++) {
        const nEtapas = 4
        for (let t = 1; t <= nEtapas; t++) {
          planosAcao[p].etapas_5w2h.push({
            etapa_id: idEtapaE3A2(execId, p + 1, t),
            sequencia: t,
            o_que: '',
            porque: '',
            como: '',
            quem: '',
            quando: '',
            quanto: null,
            requer_verificacao: false,
            fonte: 'estrutura_deterministica',
          })
        }
      }
      const okrs = []
      for (let i = 1; i <= cont.okrs; i++) {
        const prjVinc = projetos[(i - 1) % projetos.length]
        okrs.push({
          okr_id: idOkrE3A2(execId, i),
          sequencia: i,
          projeto_id: prjVinc.projeto_id,
          plano_id: i <= planosAcao.length ? planosAcao[i - 1].plano_id : null,
          objetivo: '',
          resultados_chave: [],
          requer_verificacao: false,
          fonte: 'estrutura_deterministica',
        })
      }
      const matrizHoshin = []
      for (let i = 1; i <= cont.linhas_hoshin; i++) {
        const objVinc = objetivosEstrategicos[(i - 1) % objetivosEstrategicos.length]
        matrizHoshin.push({
          linha_hoshin_id: idHoshinE3A2(execId, i),
          sequencia: i,
          objetivo_estrategico_id: objVinc.objetivo_estrategico_id,
          meta: '',
          plano_id: i <= planosAcao.length ? planosAcao[i - 1].plano_id : null,
          requer_verificacao: false,
          fonte: 'estrutura_deterministica',
        })
      }
      const rituais = []
      const tiposRitual = [
        'Reunião semanal de acompanhamento',
        'Revisão mensal de OKRs',
        'Roda de revisão trimestral',
        'Revisão anual de estratégia',
        'Cadência de epifanias e causa raiz',
        'Ritual de early warning signals',
      ]
      for (let i = 0; i < tiposRitual.length; i++) {
        rituais.push({
          ritual_id: 'rit-' + hashIdE3A2(execId + '|rit|' + (i + 1)),
          sequencia: i + 1,
          tipo: tiposRitual[i],
          periodicidade: ['semanal', 'mensal', 'trimestral', 'anual', 'quinzenal', 'semanal'][i],
          vinculado_a: 'pacote',
          requer_verificacao: false,
          fonte: 'estrutura_deterministica',
        })
      }

      const parteB = {
        objetivos_estrategicos: objetivosEstrategicos,
        projetos: projetos,
        planos_acao: planosAcao,
        okrs: okrs,
        matriz_hoshin: matrizHoshin,
        rituais_desdobramento: rituais,
      }

      // (e) Integridade referencial — FK órfã bloqueia o pacote
      const fkOrfas = []
      const idxObj = {}
      for (let i = 0; i < objetivosEstrategicos.length; i++) {
        idxObj[objetivosEstrategicos[i].objetivo_estrategico_id] = true
      }
      const idxPrj = {}
      for (let i = 0; i < projetos.length; i++) {
        idxPrj[projetos[i].projeto_id] = true
      }
      const idxPln = {}
      for (let i = 0; i < planosAcao.length; i++) {
        idxPln[planosAcao[i].plano_id] = true
      }
      for (let i = 0; i < projetos.length; i++) {
        if (!idxObj[projetos[i].objetivo_estrategico_id]) {
          fkOrfas.push('projetos[' + i + '].objetivo_estrategico_id')
        }
      }
      for (let i = 0; i < planosAcao.length; i++) {
        if (!idxPrj[planosAcao[i].projeto_id]) fkOrfas.push('planos_acao[' + i + '].projeto_id')
        if (!idxObj[planosAcao[i].objetivo_estrategico_id]) {
          fkOrfas.push('planos_acao[' + i + '].objetivo_estrategico_id')
        }
        for (let t = 0; t < planosAcao[i].etapas_5w2h.length; t++) {
          if (!idxPln[planosAcao[i].plano_id]) {
            fkOrfas.push('planos_acao[' + i + '].etapas_5w2h[' + t + ']')
          }
        }
      }
      for (let i = 0; i < okrs.length; i++) {
        if (!idxPrj[okrs[i].projeto_id]) fkOrfas.push('okrs[' + i + '].projeto_id')
        if (okrs[i].plano_id && !idxPln[okrs[i].plano_id]) fkOrfas.push('okrs[' + i + '].plano_id')
      }
      for (let i = 0; i < matrizHoshin.length; i++) {
        if (!idxObj[matrizHoshin[i].objetivo_estrategico_id]) {
          fkOrfas.push('matriz_hoshin[' + i + '].objetivo_estrategico_id')
        }
        if (matrizHoshin[i].plano_id && !idxPln[matrizHoshin[i].plano_id]) {
          fkOrfas.push('matriz_hoshin[' + i + '].plano_id')
        }
      }

      const integridade = {
        fk_orfas: fkOrfas,
        total_fk_orfas: fkOrfas.length,
        teste_integridade_passou: fkOrfas.length === 0,
      }
      if (fkOrfas.length > 0) {
        return {
          ok: false,
          codigo_erro: 'FK_ORFA_BLOQUEIA_PACOTE',
          motivo: 'Integridade referencial reprovada — há FK sem destino no pacote.',
          detalhe: { fk_orfas: fkOrfas },
        }
      }

      const contagens = {
        nivel_profundidade: nivel,
        fases: conteudoFases.length,
        objetivos_estrategicos: objetivosEstrategicos.length,
        projetos: projetos.length,
        planos_acao: planosAcao.length,
        etapas_5w2h: planosAcao.reduce((a, p) => a + p.etapas_5w2h.length, 0),
        okrs: okrs.length,
        linhas_hoshin: matrizHoshin.length,
        rituais_desdobramento: rituais.length,
        itens_erec_previstos: cont.itens_erec,
        linhas_dre_previstas: cont.linhas_dre,
        ews_previstos: cont.ews,
        indicadores_buffett_previstos: cont.indicadores_buffett,
        conselho_consultivo: cont.conselho_consultivo,
        conselho_administracao: cont.conselho_administracao,
        benchmark_setorial: cont.benchmark_setorial,
        valuation: cont.valuation,
      }

      // R-6 bis rev.3 — PORTÃO CTA × COMPLETO (regra do titular, 17/12/26):
      // modo CTA (P3) para TODO lead PRÉ-CONVERSÃO, independentemente do
      // formato_interesse declarado — a conversão só ocorre na devolutiva.
      // O pacote completo só é montado APÓS a conversão (portão P4
      // pós-assinatura), conforme o nível fechado em conversoes. No modo CTA a
      // Parte B NÃO é emitida (parte_b nula; os 6 arrays de Parte B não
      // trafegam — projetos_e_planos permanece nulo na Parte A), P1–P4 ficam
      // com status válido (pendente_execucao) e P5–P13 com status
      // nao_executada, e os artefatos_financeiros seguem presentes.
      // Lead convertida (registro em conversoes) => pacote completo do nível.
      // Em modo_prova (normalizado sintético, sem conversão consultável) o
      // gatilho antigo por fallback é preservado p/ prova do pacote completo.
      function leadConvertidaE3A2() {
        try {
          $app.findFirstRecordByFilter(
            'conversoes',
            "lead = '" + String(leadIdAtualE3A2 || '') + "'",
          )
          return true
        } catch (_) {
          return false
        }
      }
      const emModoProvaE3A2 = typeof opcoesProva !== 'undefined' && !!opcoesProva
      const ehModoCtaE3A2 = emModoProvaE3A2
        ? !!(normalizado.nivel && normalizado.nivel.fallback === true)
        : !leadConvertidaE3A2()
      if (ehModoCtaE3A2) {
        // ===== PARTE 2-A — PORTÃO CTA LEVE (docs/ESPECIFICACAO_FORMATO1_SECOES.md,
        // espelho V1.0): no modo CTA pré-conversão a montagem é QUALIFICADA com
        // (a) respostas válidas do questionário V7.5, (b) lead não processada e
        // (c) rastreabilidade até a pergunta de origem — SEM exigir dossiê
        // Formato 1 Rev.2 completo. Dossiê legado QUALIFICA com aviso
        // FORMATO1_LEGADO (já emitido acima em normalizado.avisos; nunca
        // bloqueado). O portão Formato 1 Rev.2 completo permanece ABSOLUTO para
        // o pacote completo pós-conversão (ramo abaixo, intocado). NUNCA
        // reescreve dados_completos armazenado (Beatek intocada — leitura apenas).
        // Em modo_prova leadRec está fora de execução (TDZ): referência guardada
        // por try/catch => sem lead, critério (b) não bloqueia a prova.
        const dadosCompletosCtaCore = normalizado.dados_completos || null
        const chavesF1Core =
          !!dadosCompletosCtaCore &&
          typeof dadosCompletosCtaCore === 'object' &&
          !!dadosCompletosCtaCore.dossie &&
          !!dadosCompletosCtaCore.cliente &&
          !!dadosCompletosCtaCore.secoes &&
          !!dadosCompletosCtaCore.anexos
        // (a) respostas válidas: ≥1 pergunta em qualquer seção do dossiê
        let totalPerguntasValidasCore = 0
        const secoesCore = normalizado.secoes || []
        for (let sC = 0; sC < secoesCore.length; sC++) {
          totalPerguntasValidasCore += Number(
            (secoesCore[sC] && secoesCore[sC].total_perguntas) || 0,
          )
        }
        const temRespostasValidasCore = totalPerguntasValidasCore > 0
        // (b) lead não processada (pré-conversão: sem devolutiva entregue)
        let processadaCore = false
        try {
          if (leadRec) {
            processadaCore = String(leadRec.getString('processado_em') || '').trim() !== ''
          }
        } catch (_) {
          processadaCore = false
        }
        // (c) rastreabilidade: pergunta_id composto em ≥1 seção OU dossiê legado
        // (aviso FORMATO1_LEGADO já em normalizado.avisos — nunca bloqueio)
        const f1r2Core = normalizado.formato1_rev2 || null
        const temPerguntaIdCore =
          !!f1r2Core &&
          typeof f1r2Core.secoes_sem_pergunta_id === 'number' &&
          f1r2Core.secoes_sem_pergunta_id < secoesCore.length
        const legadoCore = !!(f1r2Core && f1r2Core.legado)
        const avisosCtaCore = []
        if (!chavesF1Core) avisosCtaCore.push('FORMATO1_INCOMPLETO_CTA')
        if (!temPerguntaIdCore && !legadoCore) avisosCtaCore.push('PERGUNTA_ID_AUSENTE_CTA')
        const ctaQualificadaCore = !!chavesF1Core && temRespostasValidasCore && !processadaCore
        if (!ctaQualificadaCore) {
          const motivosRejeicaoCtaCore = []
          if (!chavesF1Core)
            motivosRejeicaoCtaCore.push('dados_completos sem as 4 chaves do Formato 1')
          if (!temRespostasValidasCore)
            motivosRejeicaoCtaCore.push('nenhuma resposta de questionário válida no dossiê')
          if (processadaCore)
            motivosRejeicaoCtaCore.push('lead já processada (devolutiva entregue)')
          return {
            ok: false,
            codigo_erro: 'CTA_NAO_QUALIFICADA',
            motivo:
              'PORTÃO CTA LEVE — montagem pré-conversão não qualificada. Nada foi processado. Motivos: ' +
              motivosRejeicaoCtaCore.join('; '),
            detalhe: {
              motivos_rejeicao: motivosRejeicaoCtaCore,
              avisos: avisosCtaCore,
            },
          }
        }
        for (let aC = 0; aC < avisosCtaCore.length; aC++) {
          normalizado.avisos.push(avisosCtaCore[aC])
        }
        for (let iCta = 0; iCta < conteudoFases.length; iCta++) {
          conteudoFases[iCta].status = iCta < 4 ? 'pendente_execucao' : 'nao_executada'
        }
        const contagensCta = {
          nivel_profundidade: nivel,
          fases: conteudoFases.length,
          objetivos_estrategicos: 0,
          projetos: 0,
          planos_acao: 0,
          etapas_5w2h: 0,
          okrs: 0,
          linhas_hoshin: 0,
          rituais_desdobramento: 0,
          itens_erec_previstos: cont.itens_erec,
          linhas_dre_previstas: cont.linhas_dre,
          ews_previstos: cont.ews,
          indicadores_buffett_previstos: cont.indicadores_buffett,
          conselho_consultivo: cont.conselho_consultivo,
          conselho_administracao: cont.conselho_administracao,
          benchmark_setorial: cont.benchmark_setorial,
          valuation: cont.valuation,
        }
        return {
          ok: true,
          pacote: {
            raiz: {
              schema_versao: '2.0',
              parte: 'A',
              execucao_id: execId,
              dossie_id: dossieId,
              nivel_profundidade: nivel,
              tipo_pacote: 'cta',
              origem_pacote: 'automatico',
            },
            parte_a: parteA,
            parte_b: null,
            contagens: contagensCta,
            integridade: { fk_orfas: [], total_fk_orfas: 0, teste_integridade_passou: true },
            portao_cta: {
              qualificada: true,
              criterios: {
                respostas_validas: temRespostasValidasCore,
                total_perguntas_validas: totalPerguntasValidasCore,
                lead_nao_processada: !processadaCore,
                rastreabilidade: temPerguntaIdCore
                  ? 'pergunta_id'
                  : legadoCore
                    ? 'legado'
                    : 'ausente',
              },
              avisos: avisosCtaCore,
            },
          },
        }
      }

      const raiz = {
        schema_versao: '2.0',
        parte: 'A/B',
        execucao_id: execId,
        dossie_id: dossieId,
        nivel_profundidade: nivel,
        tipo_pacote: 'completo',
        origem_pacote: 'automatico',
      }

      return {
        ok: true,
        pacote: {
          raiz: raiz,
          parte_a: parteA,
          parte_b: parteB,
          contagens: contagens,
          integridade: integridade,
        },
      }
    } catch (errMont) {
      return {
        ok: false,
        codigo_erro: 'MONTAGEM_EXCECAO',
        motivo: 'Exceção na montagem determinística: ' + errMont.message,
      }
    }
  }

  // ======================= E3-A-2 · Etapa 5: 5 SLOTS DE CONTEXTO =======================
  // Carrega os 5 Slots de contexto do agente jbp-gestao-master (Seção 11 do
  // System Prompt V7.2 A5–A10). Slot sem conteúdo no ambiente => retorna vazio
  // com marca de ausência; NUNCA bloqueia a execução por slot ausente.

  function carregarSlotsContextoE3A2(recLead) {
    function slotVazio(identificador, motivo) {
      return { identificador: identificador, carregou: false, entradas: [], ausencia: motivo }
    }

    // Slot 1 + 4: System Prompt integral do agente nativo (agentes_versoes)
    let slot1 = slotVazio('slot_1_contexto_estrategico_global_v72', 'agentes_versoes indisponível')
    let slot4 = slotVazio('slot_4_historico_profissional_jbp', 'agentes_versoes indisponível')
    try {
      const recsAg = $app.findRecordsByFilter(
        'agentes_versoes',
        "slug_agente='jbp-gestao-master'",
        '-created',
        1,
        0,
      )
      if (recsAg && recsAg.length > 0) {
        const sp = String(recsAg[0].get('system_prompt') || '')
        if (sp.length > 0) {
          slot1 = {
            identificador: 'slot_1_contexto_estrategico_global_v72',
            carregou: true,
            entradas: [sp.substring(0, 3000)],
          }
          slot4 = {
            identificador: 'slot_4_historico_profissional_jbp',
            carregou: sp.length > 3000,
            entradas: sp.length > 3000 ? [sp.substring(3000, 6000)] : [],
            ausencia: sp.length > 3000 ? null : 'system_prompt abaixo de 3000 caracteres',
          }
        }
      }
    } catch (_) {
      // coleção agentes_versoes indisponível no ambiente — slots ficam vazios
    }

    // Slot 2: Master Framework V2.4 (frameworks — áreas 1 a 8)
    let slot2 = slotVazio('slot_2_master_framework_v24', 'frameworks indisponível')
    try {
      const recsFr = $app.findRecordsByFilter('frameworks', '', 'area_numero', 8, 0)
      if (recsFr && recsFr.length > 0) {
        const digFr = []
        for (let i = 0; i < recsFr.length; i++) {
          digFr.push(
            'Área ' +
              recsFr[i].get('area_numero') +
              ' — ' +
              recsFr[i].get('titulo') +
              ': ' +
              String(recsFr[i].get('conteudo') || '').substring(0, 300),
          )
        }
        slot2 = {
          identificador: 'slot_2_master_framework_v24',
          carregou: true,
          entradas: digFr,
        }
      }
    } catch (_) {
      // coleção frameworks indisponível — slot fica vazio
    }

    // Slot 3: Biblioteca Profissional V2.4 (livros)
    let slot3 = slotVazio('slot_3_biblioteca_profissional_v24', 'livros indisponível')
    try {
      const recsLv = $app.findRecordsByFilter('livros', '', '-created', 15, 0)
      if (recsLv && recsLv.length > 0) {
        const digLv = []
        for (let i = 0; i < recsLv.length; i++) {
          digLv.push(
            String(recsLv[i].get('titulo') || '') + ' — ' + String(recsLv[i].get('autor') || ''),
          )
        }
        slot3 = {
          identificador: 'slot_3_biblioteca_profissional_v24',
          carregou: true,
          entradas: digLv,
        }
      }
    } catch (_) {
      // coleção livros indisponível — slot fica vazio
    }

    // Slot 5: Demonstrativos do cliente (anexos do lead — rotativo)
    let slot5 = slotVazio(
      'slot_5_demonstrativos_cliente',
      recLead ? 'sem anexos no lead' : 'lead não carregado',
    )
    try {
      if (recLead) {
        const camposAnexo = ['documentacao_adicional', 'certificacoes', 'contrato_social']
        const digAn = []
        for (let i = 0; i < camposAnexo.length; i++) {
          const v = recLead.get(camposAnexo[i])
          if (v && (typeof v !== 'string' || v.trim())) {
            digAn.push(camposAnexo[i] + '=' + JSON.stringify(v).substring(0, 500))
          }
        }
        if (digAn.length > 0) {
          slot5 = {
            identificador: 'slot_5_demonstrativos_cliente',
            carregou: true,
            entradas: digAn,
          }
        }
      }
    } catch (_) {
      // anexos do lead indisponíveis — slot fica vazio
    }

    const slots = [slot1, slot2, slot3, slot4, slot5]
    return {
      slots: slots,
      total_carregados: slots.filter(function (s) {
        return s.carregou
      }).length,
    }
  }

  // Contexto compacto por fase — comprime os 5 Slots por relevância à fase
  // pedida (ex.: 'P3'), com teto rígido de caracteres por bloco.
  function construirContextoCompactoE3A2(slotsCarregados, identificadorFase) {
    const TETO_CARACTERES = 2400
    const fase = String(identificadorFase || '')
    const partes = []

    function peso(f, n) {
      const nT = parseInt(String(n).replace(/[^0-9]/g, ''), 10)
      if (f.indexOf('F1') !== -1 || f.indexOf('P1') !== -1 || f.indexOf('P3') !== -1) {
        return n === 1 ? 1200 : n === 2 ? 600 : n === 4 ? 300 : 100
      }
      if (f.indexOf('P4') !== -1 || f.indexOf('P5') !== -1 || f.indexOf('P6') !== -1) {
        return n === 2 ? 1200 : n === 1 ? 600 : n === 4 ? 300 : 100
      }
      if (f.indexOf('P10') !== -1 || f.indexOf('P12') !== -1 || f.indexOf('P13') !== -1) {
        return n === 3 ? 1200 : n === 1 ? 600 : n === 2 ? 300 : 100
      }
      return n === 1 ? 600 : n === 2 ? 600 : n === 3 ? 300 : n === 4 ? 200 : 100
    }

    if (slotsCarregados && Array.isArray(slotsCarregados.slots)) {
      for (let i = 0; i < slotsCarregados.slots.length; i++) {
        const s = slotsCarregados.slots[i]
        if (!s || !s.carregou) continue
        const teto = peso(fase, i + 1)
        if (teto <= 0) continue
        const dig = (s.entradas || []).join(' | ').substring(0, teto)
        if (dig) {
          partes.push('[' + s.identificador + '] ' + dig)
        }
      }
    }
    const marcadosAusentes = []
    if (slotsCarregados && Array.isArray(slotsCarregados.slots)) {
      for (let i = 0; i < slotsCarregados.slots.length; i++) {
        const s = slotsCarregados.slots[i]
        if (!s || !s.carregou) marcadosAusentes.push(s ? s.identificador : 'slot_' + (i + 1))
      }
    }
    if (marcadosAusentes.length > 0) {
      partes.push('SLOTS AUSENTES (não bloqueiam a execução): ' + marcadosAusentes.join(', '))
    }
    return partes.join('\n').substring(0, TETO_CARACTERES)
  }

  // ------------------------------- corpo do núcleo -------------------------------
  // Normalização da Etapa 3 — MESMA lógica do POST /dossie/normalizar, inline
  // (a JSVM executa cada callback em VM própria).
  let leadRec = leadRecParam || null
  if (!leadRec) {
    try {
      leadRec = $app.findRecordById('leads', leadId)
    } catch (_) {
      leadRec = null
    }
  }
  if (!leadRec) {
    return {
      status: 404,
      payload: {
        ok: false,
        codigo_erro: 'LEAD_NAO_ENCONTRADO',
        motivo: 'Lead não encontrado: ' + leadId,
      },
    }
  }

  function recStrE3(nome) {
    try {
      const v = leadRec.get(nome)
      return v === undefined || v === null || typeof v === 'object' ? '' : String(v)
    } catch (_) {
      return ''
    }
  }
  // E3-A-2-FIX-C: campos JSON lidos via findRecordById().get() chegam como BYTES
  // UTF-8 crus na JSVM — decodificação byte→UTF-8→JSON.
  function decodificarJsonBytesE3(v) {
    try {
      if (v && typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
        let hex = ''
        for (let i = 0; i < v.length; i++) {
          const h = (v[i] & 0xff).toString(16)
          hex += h.length < 2 ? '0' + h : h
        }
        const dec = decodeURIComponent(hex.replace(/(.{2})/g, '%$1'))
        return JSON.parse(dec)
      }
    } catch (_) {}
    return null
  }
  function recObjE3(nome) {
    try {
      const v = leadRec.get(nome)
      if (typeof v === 'string' && v.length > 0) {
        try {
          return JSON.parse(v)
        } catch (_) {
          return null
        }
      }
      if (v && typeof v === 'object') {
        if (typeof v.length === 'number') {
          // bytes crus: decodifica; se falhar, null (não vaza bytes como objeto)
          const d = decodificarJsonBytesE3(v)
          return d || null
        }
        return v || null
      }
      return v || null
    } catch (_) {
      return null
    }
  }
  function derivarNivelE3(valor, origem) {
    const fmt = String(valor || '')
    if (fmt.indexOf('Bespoke') !== -1) {
      return { nivel: 'Bespoke CaaS', origem: origem, fallback: false, valor_bruto: valor }
    }
    if (fmt.indexOf('CaaS') !== -1) {
      return { nivel: 'Bespoke CaaS', origem: origem, fallback: false, valor_bruto: valor }
    }
    if (fmt.indexOf('MaaS') !== -1 || fmt.indexOf('Híbrido') !== -1) {
      return { nivel: 'MaaS Híbrido', origem: origem, fallback: false, valor_bruto: valor }
    }
    if (fmt.indexOf('SaaS') !== -1) {
      return { nivel: 'SaaS Puro', origem: origem, fallback: false, valor_bruto: valor }
    }
    return { nivel: 'SaaS Puro', origem: origem, fallback: true, valor_bruto: valor }
  }

  const fc = recObjE3('dados_completos')
  if (!fc || typeof fc !== 'object' || Array.isArray(fc)) {
    return {
      status: 422,
      payload: {
        ok: false,
        codigo_erro: 'FORMATO1_AUSENTE',
        motivo: 'dados_completos ausente ou inválido (não é objeto).',
      },
    }
  }
  const chavesObrigatorias = ['dossie', 'cliente', 'secoes', 'anexos']
  const chavesFaltantes = []
  for (let i = 0; i < chavesObrigatorias.length; i++) {
    if (fc[chavesObrigatorias[i]] === undefined || fc[chavesObrigatorias[i]] === null) {
      chavesFaltantes.push(chavesObrigatorias[i])
    }
  }
  if (chavesFaltantes.length > 0) {
    return {
      status: 422,
      payload: {
        ok: false,
        codigo_erro: 'FORMATO1_CHAVE_AUSENTE_' + chavesFaltantes.join('_').toUpperCase(),
        motivo:
          'FORMATO 1 inválido — chaves de 1º nível ausentes em dados_completos: ' +
          chavesFaltantes.join(', ') +
          '. Nada foi processado.',
        chaves_obrigatorias: chavesObrigatorias,
        chaves_ausentes: chavesFaltantes,
      },
    }
  }

  const fcDossie = fc.dossie || {}
  const fcCliente = fc.cliente || {}
  const fcSecoes = fc.secoes || {}
  const fcAnexos = fc.anexos || {}
  const fcMeta = fc.metadados || fc.meta || {}

  // Nível — precedência idêntica ao POST /dossie/normalizar (CS-63), com UMA
  // exceção Fase 2-A parte 2 (regra do titular, 17/12/26): quando a lead tem
  // conversão registrada, o nível VEM DE conversoes.nivel (mesma precedência da
  // cópia inline em dossie_montar_pacote_evento.js) — nunca do pré-pagamento.
  // Conversão com nível inválido bloqueia a montagem (NIVEL_CONVERSAO_INVALIDO).
  // SEM conversão, a cadeia de fallback pré-pagamento permanece (ela só alimenta
  // o modo CTA pré-conversão — o pacote completo é bloqueado sem conversão).
  let nivelInfo = null
  let conversaoNivelCore = null
  try {
    conversaoNivelCore = $app.findFirstRecordByFilter(
      'conversoes',
      "lead = '" + String(leadIdAtualE3A2 || leadId || '') + "'",
    )
  } catch (_) {
    conversaoNivelCore = null
  }
  if (conversaoNivelCore && conversaoNivelCore.id) {
    nivelInfo = derivarNivelE3(String(conversaoNivelCore.get('nivel') || ''), 'conversoes.nivel')
    if (nivelInfo.fallback) {
      return {
        status: 422,
        payload: {
          ok: false,
          codigo_erro: 'NIVEL_CONVERSAO_INVALIDO',
          motivo:
            'Conversão registrada com nível inválido (' +
            String(conversaoNivelCore.get('nivel') || '') +
            ') — montagem bloqueada.',
        },
      }
    }
  }
  if (!nivelInfo) {
    const nivelAssinaturaLeadE3 = recStrE3('nivel_assinatura')
    if (nivelAssinaturaLeadE3) {
      nivelInfo = derivarNivelE3(nivelAssinaturaLeadE3, 'leads.nivel_assinatura')
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtLead = recStrE3('formato_interesse')
    if (fmtLead) {
      const candidata = derivarNivelE3(fmtLead, 'leads.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtCli = fcCliente.formato_interesse || fcCliente.formatoContratado || ''
    if (fmtCli) {
      const candidata = derivarNivelE3(fmtCli, 'dados_completos.cliente.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtMeta = fcMeta.formato_interesse || fcMeta.formato_interesse_lead || ''
    if (fmtMeta) {
      const candidata = derivarNivelE3(fmtMeta, 'dados_completos.metadados.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    const fmtDoss = fcDossie.formato_interesse || ''
    if (fmtDoss) {
      const candidata = derivarNivelE3(fmtDoss, 'dados_completos.dossie.formato_interesse')
      if (!candidata.fallback) nivelInfo = candidata
    }
  }
  if (!nivelInfo || nivelInfo.fallback) {
    nivelInfo = {
      nivel: 'SaaS Puro',
      origem: 'nenhum_campo_informado',
      fallback: true,
      valor_bruto: '',
    }
  }

  // ===== FORMATO 1 Rev.2 — CABEÇALHO do bloco secoes + pergunta_id composto =====
  // docs/ESPECIFICACAO_FORMATO1_SECOES.md (espelho V1.0): instrumento_versao +
  // instrumento_hash são declarados UMA vez no CABEÇALHO do bloco secoes ("um
  // fato, uma declaração"). São metadados, não seções: lidos aqui e NUNCA
  // tratados como seção. pergunta_id composto = setor.secao.item. Dossiê sem
  // cabeçalho/pergunta_id é LEGADO — marcado em tempo de leitura/compilação;
  // o dados_completos armazenado NUNCA é reescrito (Beatek legado/intocada,
  // idempotência 0→1 e chavesFormato1Presentes preservadas).
  const CHAVES_CABECALHO_REV2 = ['instrumento_versao', 'instrumento_hash']
  const PADRAO_PERGUNTA_ID_REV2 = /^[^.]+\.[^.]+\.[^.]+$/
  const cabecalhoRev2Core = {}
  for (let h = 0; h < CHAVES_CABECALHO_REV2.length; h++) {
    const chaveCab = CHAVES_CABECALHO_REV2[h]
    const valorCab = fcSecoes ? fcSecoes[chaveCab] : undefined
    if (typeof valorCab === 'string' && valorCab.trim() !== '') {
      cabecalhoRev2Core[chaveCab] = valorCab.trim()
    }
  }
  const cabecalhoRev2Presente =
    !!cabecalhoRev2Core.instrumento_versao && !!cabecalhoRev2Core.instrumento_hash

  // Seções (mesma canonicalização case-insensitive do POST /dossie/normalizar)
  const NOMES_CANONICOS_E3 = [
    'estrategia',
    'financas',
    'processos',
    'mercado',
    'pessoas',
    'tecnologia',
    'governanca',
    'inovacao',
    'sustentabilidade',
  ]
  const secoesNormalizadasE3 = []
  const chavesSecoesE3 = Object.keys(fcSecoes || {})
  for (let i = 0; i < chavesSecoesE3.length; i++) {
    const chave = chavesSecoesE3[i]
    // Rev.2: chaves do CABEÇALHO do bloco secoes são metadados — nunca seção.
    if (CHAVES_CABECALHO_REV2.indexOf(chave) !== -1) continue
    const conteudo = fcSecoes[chave]
    const chaveNorm = String(chave).trim().toLowerCase()
    let nomeCanonico = chaveNorm
    for (let j = 0; j < NOMES_CANONICOS_E3.length; j++) {
      if (chaveNorm.indexOf(NOMES_CANONICOS_E3[j]) !== -1) {
        nomeCanonico = NOMES_CANONICOS_E3[j]
        break
      }
    }
    let perguntas = null
    if (conteudo && typeof conteudo === 'object' && !Array.isArray(conteudo)) {
      if (conteudo.perguntas && typeof conteudo.perguntas === 'object') {
        perguntas = conteudo.perguntas
      } else if (conteudo.respostas && typeof conteudo.respostas === 'object') {
        perguntas = conteudo.respostas
      } else {
        perguntas = conteudo
      }
    } else if (Array.isArray(conteudo)) {
      perguntas = { _itens: conteudo }
    } else {
      perguntas = { _valor: conteudo }
    }
    // Rev.2: contagem declarativa de pergunta_id composto (setor.secao.item) —
    // na própria chave da seção ou nas respostas internas. Leitura apenas:
    // nunca reescreve o dados_completos armazenado.
    let totalPerguntaIdRev2 = PADRAO_PERGUNTA_ID_REV2.test(chave) ? 1 : 0
    if (totalPerguntaIdRev2 === 0 && perguntas && typeof perguntas === 'object') {
      const chavesPerg = Object.keys(perguntas)
      for (let p2 = 0; p2 < chavesPerg.length; p2++) {
        if (PADRAO_PERGUNTA_ID_REV2.test(chavesPerg[p2])) totalPerguntaIdRev2++
      }
    }
    secoesNormalizadasE3.push({
      chave_original: chave,
      nome: nomeCanonico,
      tipo_conteudo: Array.isArray(conteudo)
        ? 'array'
        : conteudo && typeof conteudo === 'object'
          ? 'objeto'
          : 'escalar',
      perguntas: perguntas,
      total_perguntas:
        perguntas && typeof perguntas === 'object' ? Object.keys(perguntas).length : 0,
      total_perguntas_com_pergunta_id: totalPerguntaIdRev2,
      legado: totalPerguntaIdRev2 === 0,
    })
  }
  // Rev.2 — marcação legado em tempo de leitura (verificação declarativa,
  // Tabela 5.1 server-side; o dados_completos armazenado permanece intocado).
  let secoesSemPerguntaIdRev2 = 0
  for (let s2 = 0; s2 < secoesNormalizadasE3.length; s2++) {
    if (secoesNormalizadasE3[s2].legado) secoesSemPerguntaIdRev2++
  }
  const formato1Rev2 = {
    cabecalho_presente: cabecalhoRev2Presente,
    instrumento_versao: cabecalhoRev2Core.instrumento_versao || null,
    instrumento_hash: cabecalhoRev2Core.instrumento_hash || null,
    secoes_sem_pergunta_id: secoesSemPerguntaIdRev2,
    legado: !cabecalhoRev2Presente || secoesSemPerguntaIdRev2 === secoesNormalizadasE3.length,
  }

  if (secoesNormalizadasE3.length === 0) {
    return {
      status: 422,
      payload: {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_VAZIAS',
        motivo: 'FORMATO 1 inválido — secoes presente mas sem nenhuma seção. Nada foi processado.',
      },
    }
  }

  const normalizado = {
    ok: true,
    lead_id: leadRec.getString('id'),
    identificacao: {
      id_dossie: fcDossie.id || fcDossie.dossie_id || fcMeta.dossie_id || recStrE3('site_lead_id'),
      protocolo: fcDossie.protocolo || fcMeta.protocolo || recStrE3('protocolo'),
      razao_social: fcCliente.razao_social || fcCliente.empresa || recStrE3('razao_social'),
      cnpj: fcCliente.cnpj || recStrE3('cnpj'),
      respondente:
        fcCliente.respondente ||
        fcCliente.nome_completo ||
        fcCliente.nome ||
        recStrE3('nome_completo') ||
        recStrE3('responsavel_envio'),
      cargo: fcCliente.cargo || recStrE3('cargo'),
      email: fcCliente.email || fcCliente.email_corporativo || recStrE3('email'),
      whatsapp: fcCliente.whatsapp || fcCliente.telefone || recStrE3('whatsapp'),
      setor: fcCliente.setor || recStrE3('setor'),
      segmento: fcCliente.segmento || recStrE3('segmento'),
      versao_questionario:
        fcCliente.versao_questionario ||
        fcMeta.versao_questionario ||
        recStrE3('versao_questionario') ||
        'V7.2',
    },
    nivel: nivelInfo,
    secoes: secoesNormalizadasE3,
    total_secoes: secoesNormalizadasE3.length,
    formato1_rev2: formato1Rev2,
    dados_completos: fc,
    avisos: [],
  }
  // Rev.2: aviso declarativo quando o dossiê é legado (sem cabeçalho ou sem
  // pergunta_id em todas as seções). Nunca reescreve dados_completos.
  if (formato1Rev2.legado) {
    normalizado.avisos.push(
      'FORMATO1_LEGADO: ' +
        (formato1Rev2.cabecalho_presente
          ? 'cabeçalho Rev.2 presente'
          : 'cabeçalho Rev.2 (instrumento_versao/instrumento_hash) ausente no bloco secoes') +
        ' e ' +
        formato1Rev2.secoes_sem_pergunta_id +
        '/' +
        secoesNormalizadasE3.length +
        ' seções sem pergunta_id composto — dossiê marcado legado em tempo de leitura; dados_completos armazenado permanece intocado.',
    )
  }

  const nivel = normalizado.nivel.nivel
  const respMontagem = montarPacoteV2E3A2(normalizado)
  if (!respMontagem.ok) {
    return {
      status: 422,
      payload: {
        ok: false,
        codigo_erro: respMontagem.codigo_erro,
        motivo: respMontagem.motivo,
        detalhe: respMontagem.detalhe || null,
      },
    }
  }
  const pacote = respMontagem.pacote
  const nivelE = pacote.raiz.nivel_profundidade

  // D30 sentido (ii) — MODO CTA: pacote CTA é emitido SEM Parte B. Nenhuma
  // chamada de IA de extração roda: os 6 arrays de Parte B não existem no
  // pacote CTA (projetos_e_planos nulo) e o prompt pede contagens zero.
  // Devolve a resposta consolidada do modo CTA (parte_b nula).
  if (pacote.raiz.tipo_pacote === 'cta') {
    console.log(
      '[E3-A-2][ETAPA4] pacote CTA montado lead=' +
        leadId +
        ' nivel=' +
        nivelE +
        ' execucao=' +
        pacote.raiz.execucao_id +
        ' fases=' +
        pacote.parte_a.conteudo_fases.length +
        ' parte_b=NAO_EMITIDA',
    )
    return {
      status: 200,
      payload: {
        ok: true,
        codigo: 'PACOTE_V2_MONTADO_CTA',
        modo: 'cta',
        lead_id: leadId,
        normalizacao: {
          nivel: nivelE,
          origem_nivel: normalizado.nivel.origem,
          fallback_nivel: normalizado.nivel.fallback,
        },
        raiz: pacote.raiz,
        contagens: pacote.contagens,
        integridade: pacote.integridade,
        artefatos_financeiros: pacote.parte_a.artefatos_financeiros,
        parte_a: pacote.parte_a,
        parte_b: null,
        blocos_ia: { bloco_cta: { preenchido: false, requer_verificacao: true } },
        avisos: normalizado.avisos || [],
        duracao_ms: Date.now() - T0,
      },
    }
  }

  // (E3-A-2 · Etapa 5) Referência de preço oficial do nível Bespoke P3 (BRL),
  // usada apenas na declaração de custo do bloco IA — sem alterar estrutura.
  const custoBRLBespokeP3 = 15750

  // Log da montagem — evidência de estrutura e contagens sem abrir o código.
  console.log(
    '[E3-A-2][ETAPA4] pacote montado lead=' +
      leadId +
      ' nivel=' +
      nivelE +
      ' execucao=' +
      pacote.raiz.execucao_id +
      ' fases=' +
      pacote.parte_a.conteudo_fases.length +
      ' objetivos=' +
      pacote.parte_b.objetivos_estrategicos.length +
      ' projetos=' +
      pacote.parte_b.projetos.length +
      ' planos=' +
      pacote.parte_b.planos_acao.length +
      ' okrs=' +
      pacote.parte_b.okrs.length +
      ' hoshin=' +
      pacote.parte_b.matriz_hoshin.length +
      ' rituais=' +
      pacote.parte_b.rituais_desdobramento.length +
      ' fk_orfas=' +
      pacote.integridade.fk_orfas.length +
      ' duracao_ms=' +
      (Date.now() - T0),
  )

  // --------------------- E3-A-2 · Etapa 5: IA (2 chamadas consolidadas) ---------------------
  // Preenche SOMENTE campos interpretativos já existentes no esqueleto (Etapa 4).
  // NÃO cria estrutura, NÃO muda contagens, NÃO recalcula financeiros, NÃO inventa
  // dado (ausência de dado => requer_verificacao).
  const slotsContexto = carregarSlotsContextoE3A2(leadRec)
  const custoIa = {
    chamadas: 0,
    tokens_prompt: 0,
    tokens_resposta: 0,
    custo_usd: 0,
    detalhe_chamadas: [],
  }

  function registrarCustoIa(resp) {
    custoIa.chamadas += 1
    if (resp && resp.usage) {
      custoIa.tokens_prompt += resp.usage.prompt_tokens || 0
      custoIa.tokens_resposta += resp.usage.completion_tokens || 0
      custoIa.custo_usd +=
        (resp.usage.prompt_tokens || 0) * 0.0000001 +
        (resp.usage.completion_tokens || 0) * 0.0000004
    }
  }

  // E3-A · CS-70: ponto 1 — acumulador de custo/tokens por EXECUCAO (nivel do
  // dossie). Paralelo ao custoIa — objetos distintos; ia_consumo segue intacto.
  const accIa = globalThis._novoAcumulado()

  // E3-A-2-FIX-C: o guia de agentes exige user_id REAL (id da collection users)
  // em toda chamada $ai.agent().chat — sem ele o gateway responde
  // "user_id and message are required".
  let idUsuarioServicoIa = null
  try {
    idUsuarioServicoIa = $app.findFirstRecordByFilter(
      'users',
      "email = 'svc-pipeline@vetormaster.com.br'",
    ).id
  } catch (_) {
    idUsuarioServicoIa = null
  }
  console.log('[E3-A-2][ETAPA5] user_id serviço IA=' + (idUsuarioServicoIa || '(AUSENTE)'))

  function extrairTextoRespostaIa(resp) {
    if (!resp) return ''
    if (resp.content) return String(resp.content)
    if (resp.choices && resp.choices[0] && resp.choices[0].message) {
      return String(resp.choices[0].message.content || '')
    }
    return ''
  }

  // viaRaciocinio=true  → agente nativo jbp-gestao-master (tier reasoning):
  //                       julgamento real (causa raiz). APENAS F1.
  // viaRaciocinio=false → $ai.chat alias 'fast' (menor custo): extração
  //                       estruturada (CTA/Estratégia/Desdobramento).
  function chatIaE3A2(rotulo, pergunta, fase, viaRaciocinio) {
    const tC = Date.now()
    try {
      // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (ordem da
      // cadeia: iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA
      // consome crédito; acima de 300 bloqueia antes da chamada.
      try {
        const LIM_ALERTA_1D_EVT = 100
        const LIM_FREIO_1D_EVT = 300
        let totalOrqEvt = 0
        try {
          const diaOrqEvt = new Date().toISOString().slice(0, 10)
          const regsOrqEvt = $app.findRecordsByFilter(
            'ia_consumo',
            "dia = '" + diaOrqEvt + "'",
            '',
            10000,
            0,
          )
          for (let iEvt = 0; iEvt < regsOrqEvt.length; iEvt++) {
            totalOrqEvt += Number(regsOrqEvt[iEvt].getFloat('peso')) || 0
          }
        } catch (errTotOrqEvt) {
          console.log(
            '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
              String((errTotOrqEvt && errTotOrqEvt.message) || errTotOrqEvt || ''),
          )
        }
        if (totalOrqEvt >= LIM_FREIO_1D_EVT) {
          try {
            const lgFEvt = new Record($app.findCollectionByNameOrId('logs_auditoria'))
            if (idUsuarioServicoIa) lgFEvt.set('user', idUsuarioServicoIa)
            lgFEvt.set('action', 'FREIO_E3A2_GUARD1D')
            lgFEvt.set('resource', 'dossie_montar_pacote_core')
            lgFEvt.set(
              'details',
              'tipo=' +
                (viaRaciocinio ? 'reasoning' : 'fast') +
                ' rotulo=' +
                rotulo +
                ' total_dia=' +
                totalOrqEvt,
            )
            $app.save(lgFEvt)
          } catch (_) {}
          custoIa.detalhe_chamadas.push({
            rotulo: rotulo,
            modelo: viaRaciocinio ? 'reasoning:jbp-gestao-master' : 'fast',
            ok: false,
            motivo:
              'FREIO_E3A2_GUARD1D: total do dia (' +
              totalOrqEvt +
              ') >= 300 — bloqueado antes da chamada, zero crédito consumido',
            duracao_ms: Date.now() - tC,
          })
          return null
        }
        if (totalOrqEvt > LIM_ALERTA_1D_EVT) {
          try {
            const lgAEvt = new Record($app.findCollectionByNameOrId('logs_auditoria'))
            if (idUsuarioServicoIa) lgAEvt.set('user', idUsuarioServicoIa)
            lgAEvt.set('action', 'ALERTA_E3A2_GUARD1D')
            lgAEvt.set('resource', 'dossie_montar_pacote_core')
            lgAEvt.set(
              'details',
              'tipo=' +
                (viaRaciocinio ? 'reasoning' : 'fast') +
                ' rotulo=' +
                rotulo +
                ' total_dia=' +
                totalOrqEvt,
            )
            $app.save(lgAEvt)
          } catch (_) {}
        }
      } catch (errOrqEvt) {
        console.log(
          '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
            String((errOrqEvt && errOrqEvt.message) || errOrqEvt || ''),
        )
      }
      // E3-A-2-GUARD-1c-R: gate INLINE dentro do callback (função de negócio
      // roda dentro do callback de evento — globalThis do boot não é confiável
      // na JSVM). Fail-closed: falha na consulta = bloqueia.
      let gMont = { bloqueado: false, motivo: '' }
      try {
        $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
        gMont = { bloqueado: true, motivo: 'ia_ativa=false (interruptor ia_config)' }
      } catch (gErrEvt) {
        const msgGE = String((gErrEvt && gErrEvt.message) || '')
        if (msgGE.indexOf('no rows') === -1) {
          gMont = { bloqueado: true, motivo: 'falha ia_config (fail-closed): ' + msgGE }
        }
      }
      if (gMont.bloqueado) {
        custoIa.detalhe_chamadas.push({
          rotulo: rotulo,
          modelo: viaRaciocinio ? 'reasoning:jbp-gestao-master' : 'fast',
          ok: false,
          motivo: 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gMont.motivo,
          duracao_ms: Date.now() - tC,
        })
        return null
      }
      // Sem user_id REAL a chamada falha no gateway — cai no fallback
      // requer_verificacao, sem inferência (nada de chamar sabendo que falha).
      if (!idUsuarioServicoIa) {
        custoIa.detalhe_chamadas.push({
          rotulo: rotulo,
          modelo: viaRaciocinio ? 'reasoning:jbp-gestao-master' : 'fast',
          ok: false,
          motivo: 'user_id de serviço ausente',
          duracao_ms: Date.now() - tC,
        })
        return null
      }
      const suporteIa = viaRaciocinio
        ? typeof $ai !== 'undefined' && $ai.agent
        : typeof $ai !== 'undefined' && $ai.chat
      if (suporteIa) {
        // Os 5 Slots viajam em TODA chamada (comando E3-A-2, Etapa 5 — contexto),
        // comprimidos por relevância à fase — NUNCA os 5 inteiros (teto de custo).
        const contextoCompacto = construirContextoCompactoE3A2(slotsContexto, fase || rotulo)
        const msg = (contextoCompacto ? contextoCompacto + '\n\n---\n\n' : '') + pergunta
        let resp = null
        if (viaRaciocinio) {
          resp = $ai.agent('jbp-gestao-master').chat({ user_id: idUsuarioServicoIa, message: msg })
        } else {
          resp = $ai.chat({
            model: 'fast',
            messages: [{ role: 'user', content: msg }],
          })
        }
        registrarCustoIa(resp)
        // E3-A · CS-70: ponto 2 — acumula o uso do gateway DE CADA retorno de
        // IA. Inserido aqui dentro porque o objeto resp (com usage) so existe
        // neste escopo — chatIaE3A2 retorna apenas o texto.
        globalThis._acumularUso(accIa, globalThis._lerUsoGateway(resp))
        // E3-A-2-GUARD-1c-R: contador INLINE após a chamada autorizada
        // (pesos: reasoning=15, fast=1). Falha do contador nunca bloqueia.
        try {
          const recCntEvt = new Record($app.findCollectionByNameOrId('ia_consumo'))
          const agoraE = new Date().toISOString()
          recCntEvt.set('dia', agoraE.substring(0, 10))
          recCntEvt.set('criado_em', agoraE)
          recCntEvt.set('tipo', viaRaciocinio ? 'reasoning' : 'fast')
          recCntEvt.set('peso', viaRaciocinio ? 15 : 1)
          recCntEvt.set('funcao', 'dossie_montar_pacote_core.' + rotulo)
          recCntEvt.set('lead_id', leadIdAtualE3A2 || '')
          $app.save(recCntEvt)
        } catch (errCntEvt) {
          console.log(
            'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntEvt && errCntEvt.message) || errCntEvt),
          )
        }
        const texto = extrairTextoRespostaIa(resp)
        custoIa.detalhe_chamadas.push({
          rotulo: rotulo,
          modelo: viaRaciocinio ? 'reasoning:jbp-gestao-master' : 'fast',
          ok: !!(texto && texto.trim()),
          duracao_ms: Date.now() - tC,
        })
        if (texto && texto.trim()) return texto.trim()
      } else {
        custoIa.detalhe_chamadas.push({
          rotulo: rotulo,
          modelo: viaRaciocinio ? 'reasoning:jbp-gestao-master' : 'fast',
          ok: false,
          motivo: 'gateway $ai indisponível',
          duracao_ms: Date.now() - tC,
        })
      }
      return null
    } catch (errIa) {
      console.log('[E3-A-2][ETAPA5] falha IA (' + rotulo + '): ' + (errIa && errIa.message))
      custoIa.detalhe_chamadas.push({
        rotulo: rotulo,
        modelo: viaRaciocinio ? 'reasoning:jbp-gestao-master' : 'fast',
        ok: false,
        motivo: (errIa && errIa.message) || String(errIa),
        duracao_ms: Date.now() - tC,
      })
      return null
    }
  }

  function limparTextoIa(txt) {
    let t = String(txt || '')
    t = t.replace(/```[a-zA-Z]*\n?/g, '').replace(/```/g, '')
    t = t.replace(/\*\*/g, '')
    t = t.replace(/^#+\s*/gm, '')
    return t.trim()
  }

  function jsonDeTextoIa(txt) {
    if (!txt) return null
    const ini = txt.indexOf('{')
    const fim = txt.lastIndexOf('}')
    if (ini === -1 || fim === -1 || fim <= ini) return null
    try {
      return JSON.parse(txt.substring(ini, fim + 1))
    } catch (_) {
      return null
    }
  }

  const blocosIa = {}

  // ============ CHAMADA 1 (reasoning, agente jbp-gestao-master): F1 + Bloco CTA ============
  const secaoEstrategia = (normalizado.secoes || []).filter(function (s) {
    return s.nome === 'estrategia'
  })[0]
  const respostasEstrategia = secaoEstrategia ? secaoEstrategia.perguntas || {} : {}
  const perguntasChave = Object.keys(respostasEstrategia)
    .slice(0, 12)
    .map(function (k) {
      return k + ': ' + JSON.stringify(respostasEstrategia[k])
    })
    .join('\n')
  let f1CausaRaiz = null
  let f1MicroEpifanias = null
  let ctaLeitura = null
  let ctaPonto = null
  const respF1Cta = chatIaE3A2(
    'F1+CTA',
    'Diagnóstico da empresa ' +
      (normalizado.identificacao.razao_social || '') +
      ' (setor: ' +
      (normalizado.identificacao.setor || '') +
      '). Nível: ' +
      nivelE +
      '.\n' +
      'Respostas da seção Estratégia:\n' +
      (perguntasChave || '(seção vazia)') +
      '\n\n' +
      'Produza, no padrão do Contexto Estratégico Global V7.2, voz direta e assertiva, sem adjetivação, sem citação acadêmica ou teórica:\n' +
      '1. CAUSA RAIZ — parágrafo único (3 a 5 linhas); fundamentação por Área e Subtema com no máximo um conceito em uma frase.\n' +
      '2. MICRO-EPIFANIAS — 3 itens, cada um uma frase de insight aplicável a esta empresa.\n' +
      '3. LEITURA EXECUTIVA (bloco CTA da devolutiva de 45 minutos) — 2 parágrafos curtos, apontando onde a estratégia da empresa trava hoje.\n' +
      '4. PONTO DE ATENÇÃO — 1 parágrafo curto com o risco mais concreto para os próximos 90 dias.\n' +
      'Responda em JSON: {"causa_raiz":"...","micro_epifanias":["...","...","..."],"leitura_executiva":"...","ponto_de_atencao":"..."}',
    'P3',
    true,
  )
  if (respF1Cta) {
    const jF1Cta = jsonDeTextoIa(limparTextoIa(respF1Cta))
    if (jF1Cta && jF1Cta.causa_raiz) {
      f1CausaRaiz = String(jF1Cta.causa_raiz).substring(0, 4000)
      if (Array.isArray(jF1Cta.micro_epifanias)) {
        f1MicroEpifanias = jF1Cta.micro_epifanias
          .map(function (x) {
            return String(x).substring(0, 800)
          })
          .slice(0, 5)
      }
    } else {
      f1CausaRaiz = limparTextoIa(respF1Cta).substring(0, 4000)
    }
    if (jF1Cta && jF1Cta.leitura_executiva) {
      ctaLeitura = String(jF1Cta.leitura_executiva).substring(0, 5000)
      if (jF1Cta.ponto_de_atencao) ctaPonto = String(jF1Cta.ponto_de_atencao).substring(0, 5000)
    }
  }
  blocosIa.f1_causa_raiz = f1CausaRaiz
    ? { preenchido: true, causa_raiz: f1CausaRaiz, micro_epifanias: f1MicroEpifanias }
    : {
        preenchido: false,
        requer_verificacao: true,
        motivo: 'IA indisponível — campo pendente, sem inferência.',
      }
  blocosIa.bloco_cta = ctaLeitura
    ? { preenchido: true, leitura_executiva: ctaLeitura, ponto_de_atencao: ctaPonto }
    : {
        preenchido: false,
        requer_verificacao: true,
        motivo: 'IA indisponível — campo pendente, sem inferência.',
      }

  // ===== CHAMADA 2 (fast, menor custo): Estratégia + Desdobramento (extração estruturada) =====
  const respExtr = chatIaE3A2(
    'Estrategia+Desdobramento',
    'Empresa ' +
      (normalizado.identificacao.razao_social || '') +
      ' (setor: ' +
      (normalizado.identificacao.setor || '') +
      '), nível ' +
      nivelE +
      '. Estrutura do pacote: ' +
      pacote.contagens.objetivos_estrategicos +
      ' objetivos BSC, ' +
      pacote.contagens.projetos +
      ' projetos, ' +
      pacote.contagens.planos_acao +
      ' planos de ação, ' +
      pacote.contagens.okrs +
      ' OKRs, ' +
      pacote.contagens.linhas_hoshin +
      ' linhas Hoshin.\n\n' +
      'Produza, voz direta e assertiva, sem adjetivação, sem citação acadêmica, ancorado no contexto do dossiê desta empresa:\n' +
      '1. TESE ESTRATÉGICA — 1 parágrafo (3 a 4 linhas).\n' +
      '2. FUNDAMENTOS — 3 itens de uma frase cada.\n' +
      '3. CURVA DE VALOR — 1 parágrafo curto: fatores a elevar, reduzir e eliminar.\n' +
      '4. CANVAS TO-BE — 1 parágrafo curto do modelo de negócio desejado.\n' +
      '5. AS-IS — 1 parágrafo curto do modelo de negócio atual.\n' +
      '6. TITULOS_BSC — exatamente ' +
      pacote.contagens.objetivos_estrategicos +
      ' títulos curtos (3 a 7 palavras) de objetivos estratégicos.\n' +
      '7. TITULOS_PROJETOS — exatamente ' +
      pacote.contagens.projetos +
      ' títulos curtos de projetos.\n' +
      '8. TITULOS_PLANOS — exatamente ' +
      pacote.contagens.planos_acao +
      ' títulos curtos de planos de ação.\n' +
      '9. OBJETIVOS_OKR — exatamente ' +
      pacote.contagens.okrs +
      ' objetivos de OKR (1 frase cada).\n' +
      '10. METAS_HOSHIN — exatamente ' +
      pacote.contagens.linhas_hoshin +
      ' metas mensuráveis.\n' +
      'Responda em JSON: {"tese_estrategica":"...","fundamentos":["..."],"curva_de_valor":"...","canvas_to_be":"...","as_is":"...","titulos_bsc":["..."],"titulos_projetos":["..."],"titulos_planos":["..."],"objetivos_okr":["..."],"metas_hoshin":["..."]}',
    'P4',
    false,
  )
  let estr = null
  let desd = null
  if (respExtr) {
    const jExtr = jsonDeTextoIa(limparTextoIa(respExtr))
    if (jExtr && jExtr.tese_estrategica) {
      estr = {
        tese_estrategica: String(jExtr.tese_estrategica).substring(0, 4000),
        fundamentos: Array.isArray(jExtr.fundamentos)
          ? jExtr.fundamentos
              .map(function (x) {
                return String(x).substring(0, 500)
              })
              .slice(0, 6)
          : null,
        curva_de_valor: jExtr.curva_de_valor
          ? String(jExtr.curva_de_valor).substring(0, 4000)
          : null,
        canvas_to_be: jExtr.canvas_to_be ? String(jExtr.canvas_to_be).substring(0, 4000) : null,
        as_is: jExtr.as_is ? String(jExtr.as_is).substring(0, 4000) : null,
      }
    }
    if (jExtr && Array.isArray(jExtr.titulos_bsc) && jExtr.titulos_bsc.length > 0) {
      const tit = jExtr.titulos_bsc
      for (let i = 0; i < pacote.parte_b.objetivos_estrategicos.length; i++) {
        const o = pacote.parte_b.objetivos_estrategicos[i]
        if (i < tit.length && String(tit[i]).trim()) {
          o.titulo = String(tit[i]).substring(0, 200)
        } else {
          o.titulo = 'Requer verificação: título BSC ' + (i + 1)
          o.requer_verificacao = true
        }
      }
    }
    if (jExtr && (jExtr.titulos_projetos || jExtr.titulos_planos)) {
      desd = { preenchido: true }
      const tp = Array.isArray(jExtr.titulos_projetos) ? jExtr.titulos_projetos : []
      for (let i = 0; i < pacote.parte_b.projetos.length; i++) {
        const p = pacote.parte_b.projetos[i]
        if (i < tp.length && String(tp[i]).trim()) {
          p.titulo = String(tp[i]).substring(0, 200)
        } else {
          p.titulo = 'Requer verificação: projeto ' + (i + 1)
          p.requer_verificacao = true
        }
      }
      const tl = Array.isArray(jExtr.titulos_planos) ? jExtr.titulos_planos : []
      for (let i = 0; i < pacote.parte_b.planos_acao.length; i++) {
        const p = pacote.parte_b.planos_acao[i]
        if (p) {
          if (i < tl.length && String(tl[i]).trim()) {
            p.titulo = String(tl[i]).substring(0, 200)
          } else {
            p.titulo = 'Requer verificação: plano ' + (i + 1)
            p.requer_verificacao = true
          }
        }
      }
      const oo = Array.isArray(jExtr.objetivos_okr) ? jExtr.objetivos_okr : []
      for (let i = 0; i < pacote.parte_b.okrs.length; i++) {
        const o = pacote.parte_b.okrs[i]
        if (i < oo.length && String(oo[i]).trim()) {
          o.objetivo = String(oo[i]).substring(0, 400)
        } else {
          o.objetivo = 'Requer verificação: OKR ' + (i + 1)
          o.requer_verificacao = true
        }
      }
      const mh = Array.isArray(jExtr.metas_hoshin) ? jExtr.metas_hoshin : []
      for (let i = 0; i < pacote.parte_b.matriz_hoshin.length; i++) {
        const m = pacote.parte_b.matriz_hoshin[i]
        if (i < mh.length && String(mh[i]).trim()) {
          m.meta = String(mh[i]).substring(0, 400)
        } else {
          m.meta = 'Requer verificação: meta Hoshin ' + (i + 1)
          m.requer_verificacao = true
        }
      }
    }
  }
  blocosIa.estrategia = estr
    ? { preenchido: true, conteudo: estr }
    : {
        preenchido: false,
        requer_verificacao: true,
        motivo: 'IA indisponível — campo pendente, sem inferência.',
      }
  blocosIa.desdobramento = desd || {
    preenchido: false,
    requer_verificacao: true,
    motivo: 'IA indisponível — campo pendente, sem inferência.',
  }

  // E3-A · CS-70: ponto 3 — UMA gravação por execução, depois da 2ª chamada de
  // IA e antes da persistência. metadados_execucao vive em parte_a (Etapa 4) —
  // alias para o nível do pacote, como o bloco CS-70 espera.
  try {
    pacote.metadados_execucao = pacote.parte_a.metadados_execucao
    globalThis._instrumentarCustoDossie(
      pacote.raiz.execucao_id,
      pacote.raiz.dossie_id,
      accIa,
      pacote,
    )
  } catch (eInstC70) {
    // Falha da instrumentação NUNCA derruba a montagem (padrão do projeto:
    // falha de contador/medição não bloqueia). diagnosticos.user é required —
    // a primeira gravação do destino (2) pode falhar; erro fica no log.
    console.log(
      '[E3-A][CS70] falha da instrumentação de custo (montagem segue): ' +
        ((eInstC70 && eInstC70.message) || eInstC70),
    )
  }

  console.log(
    '[E3-A-2][ETAPA5] IA lead=' +
      leadId +
      ' chamadas=' +
      custoIa.chamadas +
      ' tokens_in=' +
      custoIa.tokens_prompt +
      ' tokens_out=' +
      custoIa.tokens_resposta +
      ' custo_usd=' +
      custoIa.custo_usd.toFixed(4),
  )

  return {
    status: 200,
    payload: {
      ok: true,
      codigo: 'PACOTE_V2_MONTADO_E_PREENCHIDO',
      lead_id: leadId,
      normalizacao: {
        nivel: nivelE,
        origem_nivel: normalizado.nivel.origem,
        fallback_nivel: normalizado.nivel.fallback,
      },
      raiz: pacote.raiz,
      contagens: pacote.contagens,
      integridade: pacote.integridade,
      ia: {
        agente: 'jbp-gestao-master',
        via: 'gateway_skip_cloud',
        tier_reasoning: true,
        consolidacao: {
          chamadas_antes: 4,
          chamadas_depois: 2,
          razao_objetiva:
            'F1 exige modelo de raciocínio (julgamento real/causa raiz) e a extração estruturada exige modelo de menor custo — dois modelos distintos implicam duas chamadas; uma única chamada violaria uma das duas restrições de modelo do comando.',
        },
        chamadas: custoIa.chamadas,
        tokens_prompt: custoIa.tokens_prompt,
        tokens_resposta: custoIa.tokens_resposta,
        custo_usd: Number(custoIa.custo_usd.toFixed(4)),
        custo_brl_ref_bespoke_p3: custoBRLBespokeP3,
        dentro_orcamento: custoIa.custo_usd <= 0.25,
        detalhe_chamadas: custoIa.detalhe_chamadas,
      },
      blocos_ia: blocosIa,
      parte_a: pacote.parte_a,
      parte_b: pacote.parte_b,
      avisos: normalizado.avisos || [],
      duracao_ms: Date.now() - T0,
    },
  }
}

// ===========================================================================
// E3-A - INSTRUMENTACAO DE CUSTO POR EXECUCAO - CS-70 (rev.1)
// $app SINCRONO (JSVM). Nao usa o SDK pb - indisponivel em hook de servidor.
// Definido em globalThis - padrao validado na GUARD-1b/1c-R (Licao 1/13).
// Nivel do dossie. Sem gravacao por fase (diagnostico_fases nao existe - CS-60).
// Nao substitui ia_consumo: ia_consumo mede credito por TIPO de chamada;
// este bloco mede custo e tokens por EXECUCAO. Objetos distintos.
// (Definição idêntica à do dossie_montar_pacote_evento.js — a que carregar por
// último vence, com o mesmo comportamento; nada de lógica duplicada divergente.)
// ===========================================================================
globalThis.INSTRUMENTACAO_VERSAO = 'CS70-1.1'

// CS-70-FIX: usuario de servico de IA - dono do registro de custo (execucao
// automatica, sem intervencao humana). Confirmado na collection users
// (email svc-pipeline@vetormaster.com.br, name "Serviço Pipeline (E3-A-2)").
globalThis.INSTRUMENTACAO_USER_ID = '4ttxs3b1k4kmu8l'

globalThis._numOuNulo = function (v) {
  if (v === null || v === undefined || v === '') return null
  var n = Number(v)
  return isFinite(n) ? n : null
}

globalThis._lerUsoGateway = function (respostaIA) {
  var r = respostaIA || {}
  var u = r.usage || r.uso || r.usageMetadata || {}
  var tokIn = globalThis._numOuNulo(
    u.input_tokens !== undefined
      ? u.input_tokens
      : u.prompt_tokens !== undefined
        ? u.prompt_tokens
        : u.promptTokenCount,
  )
  var tokOut = globalThis._numOuNulo(
    u.output_tokens !== undefined
      ? u.output_tokens
      : u.completion_tokens !== undefined
        ? u.completion_tokens
        : u.candidatesTokenCount,
  )
  var custo = globalThis._numOuNulo(
    r.custo_gateway_usd !== undefined
      ? r.custo_gateway_usd
      : r.cost !== undefined
        ? r.cost
        : r.custo,
  )
  var mediu = custo !== null || tokIn !== null || tokOut !== null
  return {
    custo_gateway_usd: custo,
    tokens_entrada: tokIn,
    tokens_saida: tokOut,
    medicao_status: mediu ? 'medido' : 'ausente',
  }
}

globalThis._novoAcumulado = function () {
  return {
    custo_gateway_usd: null,
    tokens_entrada: null,
    tokens_saida: null,
    chamadas: 0,
    chamadas_medidas: 0,
  }
}

globalThis._acumularUso = function (acc, parcial) {
  acc.chamadas += 1
  if (!parcial) return acc
  if (parcial.custo_gateway_usd !== null) {
    acc.custo_gateway_usd =
      (acc.custo_gateway_usd === null ? 0 : acc.custo_gateway_usd) + parcial.custo_gateway_usd
  }
  if (parcial.tokens_entrada !== null) {
    acc.tokens_entrada =
      (acc.tokens_entrada === null ? 0 : acc.tokens_entrada) + parcial.tokens_entrada
  }
  if (parcial.tokens_saida !== null) {
    acc.tokens_saida = (acc.tokens_saida === null ? 0 : acc.tokens_saida) + parcial.tokens_saida
  }
  if (parcial.medicao_status === 'medido') acc.chamadas_medidas += 1
  return acc
}

globalThis._instrumentarCustoDossie = function (execucaoId, dossieId, acc, pacote) {
  var status = 'ausente'
  if (acc.chamadas > 0) {
    if (acc.chamadas_medidas === acc.chamadas) status = 'medido'
    else if (acc.chamadas_medidas > 0) status = 'parcial'
  }
  // Destino (1): metadados_execucao do Pacote V2.0 - secao 6.3 do Comando 0
  if (pacote && pacote.metadados_execucao) {
    pacote.metadados_execucao.custo_gateway_usd = acc.custo_gateway_usd
    pacote.metadados_execucao.tokens_entrada = acc.tokens_entrada
    pacote.metadados_execucao.tokens_saida = acc.tokens_saida
    pacote.metadados_execucao.medicao_status = status
  }
  // Destino (2): collection diagnosticos - idempotente por execucao_id, via $app
  var existente = null
  try {
    existente = $app.findFirstRecordByData('diagnosticos', 'execucao_id', execucaoId)
  } catch (e) {
    existente = null
  }
  var col = $app.findCollectionByNameOrId('diagnosticos')
  var rec = existente ? existente : new Record(col)
  rec.set('execucao_id', execucaoId)
  rec.set('dossie_id', dossieId)
  rec.set('custo_gateway_usd', acc.custo_gateway_usd)
  rec.set('tokens_entrada', acc.tokens_entrada)
  rec.set('tokens_saida', acc.tokens_saida)
  rec.set('medicao_status', status)
  rec.set('chamadas_ia', acc.chamadas)
  rec.set('chamadas_medidas', acc.chamadas_medidas)
  rec.set('instrumentacao_versao', globalThis.INSTRUMENTACAO_VERSAO)
  rec.set('medido_em', new Date().toISOString())
  rec.set('user', globalThis.INSTRUMENTACAO_USER_ID)
  $app.save(rec)
  return rec
}

// ---------------------- REGISTRO globalThis + module.exports ----------------------
// A JSVM do PocketBase executa callbacks em VM própria: declarações top-level
// viram ReferenceError dentro do callback. Padrão ia_gate.js (GUARD-1b): os
// helpers são registrados em globalThis AQUI no boot e o consumidor lê o canal
// globalThis. O dossie_formato1.js usa require(${__hooks}/...) como primeira
// via e globalThis.$e3a2MontarPacoteCore como via redundante.
;(function () {
  const hostCore = typeof globalThis !== 'undefined' ? globalThis : this
  hostCore.$e3a2MontarPacoteCore = {
    executarMontagemPacoteE3A2: executarMontagemPacoteE3A2,
  }
  console.log('[E3A2-CORE] núcleo de montagem registrado em globalThis.$e3a2MontarPacoteCore')
})()

module.exports = {
  executarMontagemPacoteE3A2: executarMontagemPacoteE3A2,
}
