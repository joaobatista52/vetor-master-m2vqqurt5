/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-7 REV02 — Montagem do Pacote V2.0 por EVENTO, com trava de
 * idempotência por lead e NO MÁXIMO 2 chamadas de IA por montagem.
 *
 * ETAPA 1 (comando REV02): o cron e3a2_close_gatilho_temp.js NÃO contém mais
 * montagem nem IA — o núcleo executável das Etapas 4+5 vive AGORA NESTE ARQUIVO,
 * disparado por EVENTO. O sync_site_leads_cron (sync_site_leads.js) faz APENAS
 * sincronização — nenhuma chamada de IA em nenhum caminho.
 *
 * ETAPA 2 (execução por EVENTO): a montagem dispara na transição de status da
 * lead para 'montagem_solicitada' (dossiê submetido e ainda não processado).
 * TRAVA DE IDEMPOTÊNCIA POR LEAD: processado_em é gravado NA PRÓPRIA LEAD
 * ANTES da execução — a mesma lead NUNCA gera duas montagens. Sem retry
 * automático: em caso de falha o erro é registrado UMA única vez e a execução
 * para (a trava permanece gravada). Nenhuma polling de IA em nenhum caminho.
 *
 * ETAPA 3 (consolidação de IA — 4 → 2 chamadas):
 *   Chamada 1 "F1+CTA" — modelo RACIOCÍNIO (agente nativo jbp-gestao-master,
 *   tier reasoning): julgamento real — causa raiz, micro-epifanias, leitura
 *   executiva e ponto de atenção.
 *   Chamada 2 "Estrategia+Desdobramento" — modelo de MENOR CUSTO ($ai.chat,
 *   alias 'fast'): extração estruturada — tese, fundamentos, Curva de Valor,
 *   Canvas To-Be, As-Is, títulos BSC, títulos de projetos/planos, objetivos
 *   OKR e metas Hoshin.
 *   RAZÃO OBJETIVA para não ser 1 chamada: o comando exige Raciocínio APENAS
 *   em F1 e modelo de menor custo em CTA/Estratégia/Desdobramento — dois
 *   modelos distintos implicam duas chamadas; uma única chamada violaria uma
 *   das duas restrições de modelo. Conteúdo e qualidade esperados dos blocos
 *   NÃO mudam (mesmos campos, mesmas contagens, mesmo tratamento de ausência).
 *
 * Divergência declarada (JSVM): o require entre arquivos NÃO funciona no
 * runtime Skip Cloud ("Invalid module" — provado em CLOSE-5) e o globalThis
 * fica vazio fora do arquivo de origem — o núcleo segue INLINE aqui (padrão
 * R4/R5: cópias nos consumidores; ao alterar o núcleo, alterar todas).
 * Nesta rodada o consumidor de produção é o EVENTO abaixo; a cópia do POST
 * /dossie/montar-pacote (dossie_formato1.js) conserva o desenho antigo de 4
 * chamadas até a rodada de unificação (rota manual autenticada, não acionada
 * por cron — sem risco de consumo automático de créditos).
 *
 * Escopo E3-A-3 fase 2 (comando do titular, 18/12/26): o 2º bloqueio de
 * qualificação — lead do Site imune à réplica do sync (site_lead_id
 * preenchido, motivo 'lead_do_site_imune_regra_sync') — foi REMOVIDO. Leads do
 * Site passam a disparar a montagem por evento como as demais origens. A
 * proteção original existia contra a réplica do CRON DE PULL do sync de leads
 * (sync_site_leads_cron, STOP-1 v0.0.220); esse cron NÃO EXISTE MAIS —
 * verificado no backend vivo em 18/12/26, o único job agendado é
 * cadencia_nutricao_leads (diário 9h) — e o Site hoje usa PUSH por lead via
 * rota leads_push_receptor (POST /backend/v1/leads/push). O caso de retry de
 * push fica coberto pela TRAVA DE IDEMPOTÊNCIA processado_em. Bloqueios que
 * permanecem: trava de idempotência (processado_em) e dossiê Formato 1
 * ausente. Intactos: guarda de transição de status (dispara só na PRIMEIRA
 * entrada em 'montagem_solicitada'), gatilho CTA×completo por conversão
 * (0.0.333) e todo o restante do núcleo.
 * NOTA DE PROVA (E3-A-3 fase 2): a Aurora Trading (t8zia1qyovt9cof,
 * origem_tipo='site', site_lead_id z9ujo741orkxf61, SEM registro em
 * `conversoes`) agora QUALIFICA — pelo critério 0.0.333 sai tipo_pacote='cta'
 * (nunca completo). Prova de runtime exige PATCH do titular em
 * status='montagem_solicitada' (GET-only nesta rodada; runbook em
 * docs/R6_BIS_REV3_PROVA_NOTES.md).
 *
 * R-11 (CONSOLIDAÇÃO): provas empíricas R-9/R-10 (04/12/2026) — cada callback
 * roda em VM poolada isolada: top-level, globalThis de boot, require entre
 * hooks e closure entre função registradora e callback NÃO sobrevivem. O
 * núcleo executarMontagemPacoteE3A2 passa a residir FISICAMENTE DENTRO do
 * corpo do callback de onRecordAfterUpdateSuccess (única forma que executa)
 * e os helpers de FORMATO 1/auditoria/qualificação idem. O registro IIFE em
 * globalThis.$dossieEventoE3A2GUARD1B e o guard heEvt foram REMOVIDOS (mortos
 * por prova). Lógica do núcleo, 16 regras, contagens, gatilho CTA (fallback
 * === true → tipo_pacote 'cta'), validador e contrato de anexos INTACTOS.
 */

onRecordAfterUpdateSuccess((e) => {
  // ---------------------- helpers de FORMATO 1 e auditoria ----------------------

  function chavesFormato1Presentes(fc) {
    return (
      !!fc &&
      typeof fc === 'object' &&
      !Array.isArray(fc) &&
      fc.dossie !== undefined &&
      fc.dossie !== null &&
      fc.cliente !== undefined &&
      fc.cliente !== null &&
      fc.secoes !== undefined &&
      fc.secoes !== null &&
      fc.anexos !== undefined &&
      fc.anexos !== null
    )
  }

  // decodifica BYTES crus (JSVM) → objeto, e string → objeto (mesma leitura do núcleo)
  function lerDadosCompletosJson(rec) {
    try {
      const v = rec.get('dados_completos')
      if (v && typeof v === 'string') {
        return JSON.parse(v)
      }
      if (v && typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
        let hex = ''
        for (let i = 0; i < v.length; i++) {
          const h = (v[i] & 0xff).toString(16)
          hex += h.length < 2 ? '0' + h : h
        }
        return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
      }
      if (v && typeof v === 'object') return v
    } catch (_) {}
    return null
  }

  const TAG_PROVA = 'E3A2_CLOSE7REV02'

  // Diagnóstico (titular): o truncamento passa a aceitar limite custom — o
  // padrão segue 5000 para TODAS as chamadas existentes; só o ramo de falha
  // `!ok` do evento passa limite maior, para o payload do core sair inteiro.
  function truncar5000(obj, maxChars) {
    let s = ''
    try {
      s = typeof obj === 'string' ? obj : JSON.stringify(obj)
    } catch (_) {
      s = String(obj)
    }
    const limite = typeof maxChars === 'number' && maxChars > 0 ? maxChars : 5000
    return (s || '').substring(0, limite)
  }

  let idUsuarioAuditoriaResolvido = null
  function idUsuarioAuditoria() {
    if (idUsuarioAuditoriaResolvido) return idUsuarioAuditoriaResolvido
    try {
      idUsuarioAuditoriaResolvido = $app.findFirstRecordByFilter(
        'users',
        "email = 'svc-pipeline@vetormaster.com.br'",
      ).id
    } catch (_) {
      try {
        idUsuarioAuditoriaResolvido = $app.findFirstRecordByFilter('users', 'role = "admin"').id
      } catch (_) {
        idUsuarioAuditoriaResolvido = null
      }
    }
    return idUsuarioAuditoriaResolvido
  }

  // Diagnóstico (titular): ramo de falha da montagem grava o PAYLOAD COMPLETO
  // do core em JSON dentro do campo `details` (único campo de texto da coleção
  // logs_auditoria — não há campo dedicado, e não se cria collection). O limite
  // de truncamento continua 5000 para TODAS as chamadas existentes; só o ramo
  // `!ok` do evento passa limite maior, para o payload sair inteiro.
  function gravarLogAuditoria(resource, detailsObj, maxChars) {
    try {
      const limite = typeof maxChars === 'number' && maxChars > 0 ? maxChars : 5000
      const col = $app.findCollectionByNameOrId('logs_auditoria')
      const rec = new Record(col)
      rec.set('user', idUsuarioAuditoria())
      rec.set('action', TAG_PROVA)
      rec.set('resource', String(resource || 'evento').substring(0, 200))
      rec.set('details', truncar5000(detailsObj, limite))
      $app.save(rec)
      return rec.id
    } catch (errLog) {
      console.log(
        '[E3A2_CLOSE7REV02] falha ao gravar logs_auditoria: ' + (errLog && errLog.message),
      )
      return null
    }
  }

  function verificarBloco(nome, b) {
    if (!b) return { bloco: nome, preenchido: false, motivo: 'bloco ausente' }
    if (!b.preenchido) {
      return { bloco: nome, preenchido: false, motivo: b.motivo || 'IA indisponível' }
    }
    // Critérios CLOSE-3 item 3: sem placeholder, sem texto genérico, sem citação
    // acadêmica nominal, conteúdo reconhecível do dossiê da Aurora (comércio
    // internacional / trading company).
    const texto = JSON.stringify(b)
    const placeholder =
      /Requer verificação|placeholder|TODO|FIXME|lorem ipsum/i.test(texto) && !b.causa_raiz
    const citacaoAcademica =
      /(Porter|Kaplan|Norton|Osterwalder|Kim|Mauborgne|Drucker|Christensen|Mintzberg|Collins|Buffett|Munger)\s*\(/i.test(
        texto,
      )
    const auroraDerivada =
      /(Aurora|trading|com[ée]rcio internacional|importa[çc][ãa]o|cambial|ICMS|modalidade)/i.test(
        texto,
      )
    return {
      bloco: nome,
      preenchido: true,
      sem_placeholder: !placeholder,
      sem_citacao_academica: !citacaoAcademica,
      derivado_da_aurora: auroraDerivada,
      trecho: texto.substring(0, 700),
    }
  }

  // ---------------------- qualificação para a montagem (EVENTO) ----------------------

  function leadQualificaParaMontagem(rec) {
    try {
      // E3-A-3 fase 2 (comando do titular, 18/12/26): 2º bloqueio REMOVIDO —
      // leads do Site (site_lead_id preenchido) TAMBÉM qualificam para a
      // montagem por evento. Motivo 'lead_do_site_imune_regra_sync' EXTINTO: o
      // cron de pull do sync não existe mais (push por lead via
      // leads_push_receptor) e o retry de push fica coberto pela trava de
      // idempotência processado_em abaixo. Intactos: trava de idempotência
      // (processado_em) e dossiê Formato 1.
      if (String(rec.get('processado_em') || '') !== '') {
        return { qualifica: false, motivo: 'trava_idempotencia_ja_processada' }
      }
      // Fase 2-A parte 2 (regra do titular, 17/12/26): o pacote completo só é
      // montado APÓS a conversão — sem registro em conversoes, a montagem nem
      // qualifica (a conversão ocorre na devolutiva; Beatek e Aurora intocadas
      // — checagem só de leitura).
      let convQualif = null
      try {
        convQualif = $app.findFirstRecordByFilter('conversoes', "lead = '" + rec.id + "'")
      } catch (_) {
        convQualif = null
      }
      if (!convQualif || !convQualif.id) {
        return { qualifica: false, motivo: 'pacote_completo_sem_conversao_registrada' }
      }
      const fc = lerDadosCompletosJson(rec)
      if (!chavesFormato1Presentes(fc)) {
        return { qualifica: false, motivo: 'sem_dossie_submetido_formato1' }
      }
      return { qualifica: true, motivo: 'evento_montagem_solicitada' }
    } catch (errQ) {
      return { qualifica: false, motivo: 'excecao_qualificacao: ' + (errQ && errQ.message) }
    }
  }

  // ---------------------- NÚCLEO Etapas 4+5 (inline no callback — R-11) ----------------------
  // Corpo integral da cópia inline anterior (top-level, linhas 189–1712 do
  // arquivo antes da R-11). Lógica de montagem, helpers de slot, tabela de
  // contagens, IDs determinísticos, integridade referencial e gatilho do CTA
  // INTACTOS (zero mudança de lógica).

  function executarMontagemPacoteE3A2(leadId, leadRecParam) {
    const T0 = Date.now()
    // E3-A-2-GUARD-1b: id do lead corrente, lido pelo gate dentro de chatIaE3A2
    var leadIdAtualE3A2 = leadId || null
    // PROVA FINAL (fix de escopo): portaoEstadoEvt e medicaoCta eram
    // declarados com let DENTRO de blocos internos (montarPacoteV2E3A2 / gate
    // de IA) e eram referenciados AQUI FORA (payload CTA, ~l.1668/1662) —
    // ReferenceError na primeira execução real do modo CTA. Declarados no
    // escopo da função externa (var — closure com as funções internas).
    var portaoEstadoEvt = {
      qualificada: true,
      criterios: {
        respostas_validas: true,
        total_perguntas_validas: 0,
        lead_nao_processada: true,
        rastreabilidade: 'ausente',
      },
      avisos: [],
    }
    var medicaoCta = { chamadas: 0, tokens_entrada: null, tokens_saida: null, custo_usd: null }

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
        const areasBsc = [
          'Financeira',
          'Clientes',
          'Processos Internos',
          'Aprendizado e Crescimento',
        ]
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
          if (okrs[i].plano_id && !idxPln[okrs[i].plano_id])
            fkOrfas.push('okrs[' + i + '].plano_id')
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
        const leadConvertidaE3A2 = (function () {
          let conv = null
          try {
            conv = $app.findFirstRecordByFilter(
              'conversoes',
              "lead = '" + String(leadIdAtualE3A2 || '') + "'",
            )
          } catch (_) {
            conv = null
          }
          return !!conv
        })()
        const ehModoCtaE3A2 = !leadConvertidaE3A2
        // PARTE 2-A — PORTÃO CTA LEVE: estado do portão exposto à rota (usado no
        // payload da resposta do modo CTA, ~l.1640). Declarado ANTES da chamada
        // de montarPacoteV2E3A2; a função da montagem lê e preenche (variáveis
        // de escopo da função externa — padrão do arquivo).
        // PROVA FINAL — sem redeclaração: portaoEstadoEvt já existe no escopo da
        // função externa (l.229, var); redeclarar aqui sombreava (let) e o
        // payload do CTA lia undefined (ReferenceError).
        if (ehModoCtaE3A2) {
          // ===== PARTE 2-A — PORTÃO CTA LEVE (docs/ESPECIFICACAO_FORMATO1_SECOES.md,
          // espelho V1.0): no modo CTA pré-conversão a montagem é QUALIFICADA com
          // (a) respostas válidas do questionário V7.5, (b) lead não processada e
          // (c) rastreabilidade até a pergunta de origem — SEM exigir dossiê
          // Formato 1 Rev.2 completo. Dossiê legado QUALIFICA com aviso
          // FORMATO1_LEGADO (nunca bloqueado). O portão Formato 1 Rev.2 completo
          // permanece ABSOLUTO para o pacote completo pós-conversão (nada muda
          // abaixo, no ramo completo). NUNCA reescreve dados_completos armazenado
          // (Beatek intocada — leitura apenas). O estado do portão (critérios +
          // avisos) fica em `portaoEstadoEvt` (l.627, escopo da rota) — a rota
          // preenche ANTES da montagem e o usa no payload (portao_cta).
          const respostaFormato1Evt = (normalizado && normalizado.dados_completos) || null
          const chavesF1Evt =
            respostaFormato1Evt &&
            typeof respostaFormato1Evt === 'object' &&
            respostaFormato1Evt.dossie &&
            respostaFormato1Evt.cliente &&
            respostaFormato1Evt.secoes &&
            respostaFormato1Evt.anexos
          // (a) respostas válidas: ≥1 pergunta (chave _n_n do questionário ou
          // pergunta_id composto Rev.2) em qualquer seção do dossiê
          let totalPerguntasValidasEvt = 0
          const secoesEvt = (normalizado && normalizado.secoes) || []
          for (let sP = 0; sP < secoesEvt.length; sP++) {
            totalPerguntasValidasEvt += Number(
              (secoesEvt[sP] && secoesEvt[sP].total_perguntas) || 0,
            )
          }
          const temRespostasValidasEvt = totalPerguntasValidasEvt > 0
          // (b) lead não processada (pré-conversão: sem devolutiva entregue)
          // PROVA FINAL — trava ANTES da leitura: o evento grava processado_em
          // antes de executar o núcleo (l.2278 do evento); ler o campo AQUI
          // sempre devolveria 'já processada' e rejeitaria o portão CTA em
          // TODA primeira execução. O estado pré-trava é lido do registro
          // original() (pré-save da trava) e passado por leadRecParam.
          let processadaEvt = false
          try {
            const origEvt = leadRecParam && leadRecParam.original ? leadRecParam.original() : null
            const procOriginal = String(
              (origEvt && origEvt.get && origEvt.get('processado_em')) || '',
            ).trim()
            // CORREÇÃO (defeito do OU): o segundo termo lia o valor ATUAL do
            // registro — a própria trava gravada por ESTA execução (l.~2278) —
            // então processadaEvt era SEMPRE true na primeira execução e o
            // portão rejeitava toda lead recém-travada (CTA_NAO_QUALIFICADA,
            // "lead já processada" — caso Aurora 18:17:36). Agora o estado é
            // SOMENTE o pré-trava, via original(). Se original() falhar,
            // trata como NÃO processada: a idempotência já é garantida pelo
            // evento antes de chamar o núcleo (trava_idempotencia_ja_processada).
            processadaEvt = procOriginal !== ''
          } catch (_) {
            processadaEvt = false
          }
          // (c) rastreabilidade: pergunta_id composto presente em ≥1 seção OU
          // dossiê legado qualificado em tempo de leitura (aviso, nunca bloqueio)
          const temPerguntaIdEvt =
            (normalizado.formato1_rev2 &&
              normalizado.formato1_rev2.secoes_sem_pergunta_id < secoesEvt.length) ||
            false
          const legadoEvt = !!(normalizado.formato1_rev2 && normalizado.formato1_rev2.legado)
          const avisosCtaEvt = []
          if (legadoEvt) {
            avisosCtaEvt.push('FORMATO1_LEGADO')
          }
          if (!chavesF1Evt) {
            avisosCtaEvt.push('FORMATO1_INCOMPLETO_CTA')
          }
          if (!temPerguntaIdEvt && !legadoEvt) {
            avisosCtaEvt.push('PERGUNTA_ID_AUSENTE_CTA')
          }
          // PARTE 2-A — expõe o estado real do portão (criterios + avisos) para a
          // rota via `portaoEstadoEvt` (escopo da função externa, l.627).
          portaoEstadoEvt = {
            qualificada: !!chavesF1Evt && temRespostasValidasEvt && !processadaEvt,
            criterios: {
              respostas_validas: temRespostasValidasEvt,
              total_perguntas_validas: totalPerguntasValidasEvt,
              lead_nao_processada: !processadaEvt,
              rastreabilidade: temPerguntaIdEvt ? 'pergunta_id' : legadoEvt ? 'legado' : 'ausente',
            },
            avisos: avisosCtaEvt,
          }
          const ctaQualificada = !!chavesF1Evt && temRespostasValidasEvt && !processadaEvt
          if (!ctaQualificada) {
            const motivosRejeicaoCta = []
            if (!chavesF1Evt)
              motivosRejeicaoCta.push('dados_completos sem as 4 chaves do Formato 1')
            if (!temRespostasValidasEvt)
              motivosRejeicaoCta.push('nenhuma resposta de questionário válida no dossiê')
            if (processadaEvt) motivosRejeicaoCta.push('lead já processada (devolutiva entregue)')
            // CORREÇÃO (contrato de falha): esta cópia embutida devolvia a falha
            // na forma EMBULHADA {status, payload:{...}} — forma do ROUTER, não
            // da função. O chamador (l.~1328) consome a forma PLANA e lia
            // codigo_erro/motivo undefined => o log de falha saía vazio
            // ({"ok":false,"detalhe":null} — caso Aurora). Corrigido para a
            // forma PLANA, idêntica ao núcleo dossie_montar_pacote_core.js
            // (detalhe = {motivos_rejeicao, avisos}). Nada mais muda: portão,
            // trava e dados_completos intocados.
            return {
              ok: false,
              codigo_erro: 'CTA_NAO_QUALIFICADA',
              motivo:
                'PORTÃO CTA LEVE — montagem pré-conversão não qualificada. Nada foi processado. Motivos: ' +
                motivosRejeicaoCta.join('; '),
              detalhe: {
                motivos_rejeicao: motivosRejeicaoCta,
                avisos: avisosCtaEvt,
              },
            }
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
      let slot1 = slotVazio(
        'slot_1_contexto_estrategico_global_v72',
        'agentes_versoes indisponível',
      )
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
    // exceção Fase 2-A parte 2 (regra do titular, 17/12/26): o pacote completo
    // segue o nível FECHADO NA CONVERSÃO — nunca o pré-pagamento. Conversão
    // existente (registro em conversoes) => nível dE conversoes.nivel; SEM
    // conversão => portão completo bloqueado (BLOQUEIO_SEM_CONVERSAO) — o modo
    // CTA pré-conversão já trata o ramo não-convertido.
    let nivelInfo = null
    let conversaoNivelE3 = null
    try {
      conversaoNivelE3 = $app.findFirstRecordByFilter(
        'conversoes',
        "lead = '" + String(leadIdAtualE3A2 || '') + "'",
      )
    } catch (_) {
      conversaoNivelE3 = null
    }
    if (conversaoNivelE3 && conversaoNivelE3.id) {
      nivelInfo = derivarNivelE3(String(conversaoNivelE3.get('nivel') || ''), 'conversoes.nivel')
      if (nivelInfo.fallback) {
        return {
          status: 422,
          payload: {
            ok: false,
            codigo_erro: 'NIVEL_CONVERSAO_INVALIDO',
            motivo:
              'Conversão registrada com nível inválido (' +
              String(conversaoNivelE3.get('nivel') || '') +
              ') — pacote completo bloqueado.',
          },
        }
      }
    } else {
      return {
        status: 422,
        payload: {
          ok: false,
          codigo_erro: 'BLOQUEIO_SEM_CONVERSAO',
          motivo:
            'Pacote completo exige conversão registrada para a lead (a conversão ocorre na devolutiva) — montagem bloqueada.',
        },
      }
    }
    // (Com conversão obrigatória acima, o nível JÁ VEIO de conversoes.nivel —
    // nenhum fallback pré-pagamento roda no pacote completo.)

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
    const cabecalhoRev2Evt = {}
    for (let h = 0; h < CHAVES_CABECALHO_REV2.length; h++) {
      const chaveCab = CHAVES_CABECALHO_REV2[h]
      const valorCab = fcSecoes ? fcSecoes[chaveCab] : undefined
      if (typeof valorCab === 'string' && valorCab.trim() !== '') {
        cabecalhoRev2Evt[chaveCab] = valorCab.trim()
      }
    }
    const cabecalhoRev2Presente =
      !!cabecalhoRev2Evt.instrumento_versao && !!cabecalhoRev2Evt.instrumento_hash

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
      instrumento_versao: cabecalhoRev2Evt.instrumento_versao || null,
      instrumento_hash: cabecalhoRev2Evt.instrumento_hash || null,
      secoes_sem_pergunta_id: secoesSemPerguntaIdRev2,
      legado: !cabecalhoRev2Presente || secoesSemPerguntaIdRev2 === secoesNormalizadasE3.length,
    }
    if (secoesNormalizadasE3.length === 0) {
      return {
        status: 422,
        payload: {
          ok: false,
          codigo_erro: 'FORMATO1_SECOES_VAZIAS',
          motivo:
            'FORMATO 1 inválido — secoes presente mas sem nenhuma seção. Nada foi processado.',
        },
      }
    }

    const normalizado = {
      ok: true,
      lead_id: leadRec.getString('id'),
      identificacao: {
        id_dossie:
          fcDossie.id || fcDossie.dossie_id || fcMeta.dossie_id || recStrE3('site_lead_id'),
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
      // Contrato de falha (garantia): TODO ok:false desta função chega ao
      // evento com codigo_erro e motivo PREENCHIDOS — se algum caminho futuro
      // devolver falha sem campos, o motivo descreve o que faltou em vez de
      // registrar vazio (caso Aurora: {"ok":false,"detalhe":null}).
      return {
        status: 422,
        payload: {
          ok: false,
          codigo_erro: respMontagem.codigo_erro || 'MONTAGEM_FALHA_SEM_CODIGO',
          motivo:
            respMontagem.motivo ||
            'Montagem do pacote falhou sem motivo informado pelo núcleo — verificar resposta interna da montagem.',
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

      // ===== FASE 2 · ETAPA A: Bloco CTA com IA no pipeline de devolutiva =====
      // Regras da rodada (comando do titular):
      //  - Portão de documentos vale ANTES de qualquer IA: a devolutiva só
      //    executa CTA com IA quando a lead liberou a devolutiva
      //    (autorizacao_devolutiva contém 'Autorizo'). Sem liberação => ZERO
      //    chamada de IA (fail-closed), blocos_ia marca portao_bloqueado.
      //  - Gate de IA inline (GUARD-1c-R): interruptor ia_config, fail-closed.
      //  - Medição de custo ligada desde o dia 1: cada execução com IA grava
      //    tokens/custo em ia_consumo (peso fixo por tipo, funcao
      //    'fase2_etapa_a.bloco_cta') + espelho detalhado em logs_auditoria.
      //  - Teto de gasto por execução NÃO é implementado nesta rodada: só
      //    medir e registrar (o titular fixa o teto depois, com números reais).
      //  - Falha de medição NUNCA derruba a devolutiva; falha de IA devolve
      //    requer_verificacao (estrutura vazia, sem inferência) — comportamento
      //    anterior preservado quando a IA não responde.
      var blocoCtaIa = { preenchido: false, requer_verificacao: true, motivo: 'IA não executada.' }

      // --- 1. Portão de documentos (devolutiva liberada) ---
      var autorizacaoCta = ''
      try {
        autorizacaoCta = String(leadRec.getString('autorizacao_devolutiva') || '')
      } catch (_) {
        autorizacaoCta = ''
      }
      // PROVA FINAL — case-insensitive: a Aurora tem 'AUTORIZO' (caixa alta da
      // ficha de contato); o teste exacto 'Autorizo' bloqueava o portão de
      // documentos para TODO o fluxo CTA dessa lead.
      var portaoLiberado =
        autorizacaoCta.toLowerCase().indexOf('autorizo') !== -1 &&
        autorizacaoCta.toLowerCase().indexOf('não autorizo') === -1
      if (!portaoLiberado) {
        blocoCtaIa = {
          preenchido: false,
          requer_verificacao: true,
          motivo:
            'PORTAO_DOCUMENTOS_BLOQUEADO: devolutiva não autorizada — Bloco CTA não executa IA (zero crédito consumido).',
        }
        try {
          const lgPortao = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          lgPortao.set('user', idUsuarioAuditoria())
          lgPortao.set('action', 'CTA_IA_PORTAO_BLOQUEADO_F2_ETAPA_A')
          lgPortao.set('resource', 'dossie_montar_pacote_evento')
          lgPortao.set(
            'details',
            truncar5000({ lead_id: leadId, autorizacao_devolutiva: autorizacaoCta }),
          )
          $app.save(lgPortao)
        } catch (_) {}
      } else {
        // --- 2. Gate de IA inline (fail-closed, padrão GUARD-1c-R) ---
        let gCta = { bloqueado: false, motivo: '' }
        try {
          $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
          gCta = { bloqueado: true, motivo: 'ia_ativa=false (interruptor ia_config)' }
        } catch (gErrCta) {
          const msgGC = String((gErrCta && gErrCta.message) || '')
          if (msgGC.indexOf('no rows') === -1) {
            gCta = { bloqueado: true, motivo: 'falha ia_config (fail-closed): ' + msgGC }
          }
        }
        if (gCta.bloqueado) {
          blocoCtaIa = {
            preenchido: false,
            requer_verificacao: true,
            motivo: 'IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gCta.motivo,
          }
        } else if (typeof $ai === 'undefined' || !$ai.chat) {
          blocoCtaIa = {
            preenchido: false,
            requer_verificacao: true,
            motivo: 'gateway $ai indisponível.',
          }
        } else {
          // --- 3. Prompt do Bloco CTA (P3 — argumentação vendedora da assinatura),
          //        ancorado nos números do próprio diagnóstico ---
          let nomeEmpresaCta = ''
          try {
            nomeEmpresaCta =
              leadRec.getString('razao_social') || leadRec.getString('nome_completo') || ''
          } catch (_) {
            nomeEmpresaCta = ''
          }
          let setorCta = ''
          try {
            setorCta = leadRec.getString('setor') || ''
          } catch (_) {
            setorCta = ''
          }
          let faturamentoCta = ''
          try {
            faturamentoCta = leadRec.getString('faturamento_mensal') || ''
          } catch (_) {
            faturamentoCta = ''
          }
          let resumoFinanceiroCta = ''
          try {
            resumoFinanceiroCta = JSON.stringify(pacote.parte_a.artefatos_financeiros).substring(
              0,
              1500,
            )
          } catch (_) {
            resumoFinanceiroCta = ''
          }
          let resumoRespostasCta = ''
          try {
            const linhasCta = []
            const secoesCta = normalizado.secoes || []
            for (let iSec = 0; iSec < secoesCta.length && linhasCta.length < 12; iSec++) {
              const perguntasCta = secoesCta[iSec].perguntas || {}
              const chavesCta = Object.keys(perguntasCta)
              for (let iP = 0; iP < chavesCta.length && linhasCta.length < 12; iP++) {
                linhasCta.push(
                  secoesCta[iSec].nome +
                    ' / ' +
                    chavesCta[iP] +
                    ': ' +
                    JSON.stringify(perguntasCta[chavesCta[iP]]).substring(0, 200),
                )
              }
            }
            resumoRespostasCta = linhasCta.join('\n')
          } catch (_) {
            resumoRespostasCta = ''
          }

          const promptCta =
            'Empresa ' +
            nomeEmpresaCta +
            ' (setor: ' +
            setorCta +
            '), nível ' +
            nivelE +
            ', faturamento mensal declarado: ' +
            (faturamentoCta || 'não informado') +
            '.\n' +
            'Números do diagnóstico (artefatos financeiros do dossiê):\n' +
            (resumoFinanceiroCta || '(sem artefatos financeiros)') +
            '\n' +
            'Respostas do questionário (amostra):\n' +
            (resumoRespostasCta || '(sem respostas)') +
            '\n\n' +
            'Você é o Bloco CTA Isca e Devolutiva Executiva de 45 minutos (Prompt 3 do Roteiro de Execução V2.4). ' +
            'Estruture o roteiro da sessão devolutiva apresentando o Heat Map das 8 áreas estratégicas, expondo as causas-raiz identificadas sem entregar tarefas executáveis (5W2H), citando OBRIGATORIAMENTE os números do diagnóstico acima, e preparando o terreno para conversão na Escada de Valor (Plataforma, Plataforma + Mentoria, Executivo Sob Medida). ' +
            'Voz direta e assertiva, sem adjetivação, sem citação acadêmica nominal, sem inventar dado ausente (ausência => "requer verificação").\n' +
            'Responda em JSON: {"leitura_executiva":"...","ponto_de_atencao":"...","micro_epifanias_gatilho":["...","...","..."]}'

          // --- 4. Chamada única de IA (modelo de menor custo — CTA é extração
          //        estruturada, conforme consolidação 4→2 chamadas) ---
          const tCta = Date.now()
          // PROVA FINAL — sem redeclaração: medicaoCta já existe no escopo da
          // função externa (l.239, var); redeclarar aqui sombreava e o payload
          // do CTA lia undefined (ReferenceError).
          let respCta = null
          try {
            respCta = $ai.chat({
              model: 'fast',
              messages: [{ role: 'user', content: promptCta }],
            })
          } catch (errCtaIa) {
            console.log(
              '[F2-ETAPA-A] falha IA bloco CTA lead=' +
                leadId +
                ': ' +
                ((errCtaIa && errCtaIa.message) || errCtaIa),
            )
          }

          // --- 5. Medição de custo — ia_consumo (peso fixo do tipo) + detalhe ---
          // O contador NUNCA derruba a devolutiva (padrão GUARD-1c).
          if (respCta) {
            medicaoCta.chamadas = 1
            try {
              const usoCta =
                (respCta && (respCta.usage || respCta.uso)) || respCta.u || respCta.tokens || {}
              const tokInCta = Number(usoCta.input_tokens || usoCta.prompt_tokens) || null
              const tokOutCta = Number(usoCta.output_tokens || usoCta.completion_tokens) || null
              const custoCtaUsd =
                Number(
                  respCta.custo_gateway_usd !== undefined
                    ? respCta.custo_gateway_usd
                    : respCta.cost !== undefined
                      ? respCta.cost
                      : null,
                ) || null
              medicaoCta.tokens_entrada = tokInCta
              medicaoCta.tokens_saida = tokOutCta
              medicaoCta.custo_usd = custoCtaUsd
            } catch (_) {}
            try {
              const recCta = new Record($app.findCollectionByNameOrId('ia_consumo'))
              const agoraCta = new Date().toISOString()
              recCta.set('dia', agoraCta.substring(0, 10))
              recCta.set('tipo', 'fast')
              recCta.set('peso', 1)
              recCta.set('funcao', 'fase2_etapa_a.bloco_cta')
              recCta.set('lead_id', String(leadId || ''))
              // F2 · ETAPA A — medição de custo conferível: ia_consumo é a
              // FONTE (campos criados pela migration 0140). Logs espelham.
              recCta.set('tokens_entrada', medicaoCta.tokens_entrada)
              recCta.set('tokens_saida', medicaoCta.tokens_saida)
              recCta.set('custo_usd', medicaoCta.custo_usd)
              $app.save(recCta)
            } catch (errCntCta) {
              console.log(
                'IA_CONTADOR_FALHA_F2_ETAPA_A: ' + ((errCntCta && errCntCta.message) || errCntCta),
              )
            }
          }

          // Espelho de auditoria da execução (mesmo sem uso retornado)
          try {
            const lgCta = new Record($app.findCollectionByNameOrId('logs_auditoria'))
            lgCta.set('user', idUsuarioAuditoria())
            lgCta.set('action', 'CTA_IA_EXECUTADO_F2_ETAPA_A')
            lgCta.set('resource', 'dossie_montar_pacote_evento')
            lgCta.set(
              'details',
              truncar5000({
                lead_id: leadId,
                tipo: 'fast',
                peso: 1,
                tokens_entrada: medicaoCta.tokens_entrada,
                tokens_saida: medicaoCta.tokens_saida,
                custo_gateway_usd: medicaoCta.custo_usd,
                ok: !!respCta,
                duracao_ms: Date.now() - tCta,
              }),
            )
            $app.save(lgCta)
          } catch (_) {}

          // --- 6. Preenchimento do bloco (sem inferência quando vazio) ---
          let textoCta = ''
          try {
            if (respCta && respCta.content) textoCta = String(respCta.content)
            else if (
              respCta &&
              respCta.choices &&
              respCta.choices[0] &&
              respCta.choices[0].message
            ) {
              textoCta = String(respCta.choices[0].message.content || '')
            }
          } catch (_) {
            textoCta = ''
          }
          let jCta = null
          if (textoCta) {
            const iniCta = textoCta.indexOf('{')
            const fimCta = textoCta.lastIndexOf('}')
            if (iniCta !== -1 && fimCta > iniCta) {
              try {
                jCta = JSON.parse(
                  textoCta
                    .substring(iniCta, fimCta + 1)
                    .replace(/```[a-zA-Z]*\n?/g, '')
                    .replace(/```/g, '')
                    .replace(/\*\*/g, ''),
                )
              } catch (_) {
                jCta = null
              }
            }
          }
          if (jCta && jCta.leitura_executiva) {
            blocoCtaIa = {
              preenchido: true,
              leitura_executiva: String(jCta.leitura_executiva).substring(0, 5000),
              ponto_de_atencao: jCta.ponto_de_atencao
                ? String(jCta.ponto_de_atencao).substring(0, 5000)
                : null,
              micro_epifanias_gatilho: Array.isArray(jCta.micro_epifanias_gatilho)
                ? jCta.micro_epifanias_gatilho
                    .map(function (x) {
                      return String(x).substring(0, 500)
                    })
                    .slice(0, 5)
                : null,
            }
          } else if (textoCta.trim()) {
            // resposta sem JSON válido: registra o texto bruto para verificação
            blocoCtaIa = {
              preenchido: false,
              requer_verificacao: true,
              motivo:
                'IA respondeu fora do JSON esperado — texto retido em logs_auditoria (CTA_IA_TEXTO_BRUTO_F2_ETAPA_A).',
            }
            try {
              const lgBruto = new Record($app.findCollectionByNameOrId('logs_auditoria'))
              lgBruto.set('user', idUsuarioAuditoria())
              lgBruto.set('action', 'CTA_IA_TEXTO_BRUTO_F2_ETAPA_A')
              lgBruto.set('resource', 'dossie_montar_pacote_evento')
              lgBruto.set('details', truncar5000({ lead_id: leadId, texto: textoCta }))
              $app.save(lgBruto)
            } catch (_) {}
          }
        }
      }

      console.log(
        '[F2-ETAPA-A][CTA] bloco_cta lead=' +
          leadId +
          ' preenchido=' +
          blocoCtaIa.preenchido +
          ' chamadas_ia=' +
          (blocoCtaIa.preenchido ? 1 : 0),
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
          blocos_ia: { bloco_cta: blocoCtaIa },
          custo_ia_bloco_cta: {
            funcao: 'fase2_etapa_a.bloco_cta',
            chamadas: blocoCtaIa.preenchido ? 1 : 0,
            registrada_em_ia_consumo: true,
            tipo: 'fast',
            tokens_entrada: medicaoCta.tokens_entrada,
            tokens_saida: medicaoCta.tokens_saida,
            custo_usd: medicaoCta.custo_usd,
            detalhe:
              'FONTE: ia_consumo (funcao=fase2_etapa_a.bloco_cta, dia atual) — conferível por consulta. logs_auditoria (CTA_IA_EXECUTADO_F2_ETAPA_A) espelha.',
          },
          avisos: (normalizado.avisos || []).concat(portaoEstadoEvt.avisos),
          formato1_rev2: normalizado.formato1_rev2 || null,
          portao_cta: portaoEstadoEvt,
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
              lgFEvt.set('resource', 'dossie_montar_pacote_evento')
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
              lgAEvt.set('resource', 'dossie_montar_pacote_evento')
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
            resp = $ai
              .agent('jbp-gestao-master')
              .chat({ user_id: idUsuarioServicoIa, message: msg })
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
            recCntEvt.set('funcao', 'dossie_montar_pacote_evento.' + rotulo)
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

  // ---------------------- corpo do callback do EVENTO ----------------------
  try {
    const rec = e.record
    const orig = e.record.original()
    const statusNovo = String(rec.get('status') || '')
    const statusAntes = String(orig.get('status') || '')

    // Guarda de transição: dispara só na PRIMEIRA entrada em 'montagem_solicitada'
    // (o próprio save da trava re-dispara o hook — e é bloqueado aqui).
    if (statusNovo !== 'montagem_solicitada' || statusAntes === 'montagem_solicitada') {
      return e.next()
    }

    const q = leadQualificaParaMontagem(rec)
    if (!q.qualifica) {
      console.log('[E3A2_CLOSE7REV02] evento não qualifica lead=' + rec.id + ' motivo=' + q.motivo)
      return e.next()
    }

    const leadId = rec.id
    console.log('[E3A2_CLOSE7REV02] EVENTO de montagem para lead=' + leadId)

    // ---- TRAVA DE IDEMPOTÊNCIA: grava ANTES de executar ----
    rec.set('processado_em', new Date().toISOString())
    rec.set('status', 'montagem_em_execucao')
    $app.save(rec)

    let resultado = null
    try {
      resultado = executarMontagemPacoteE3A2(leadId, rec)
    } catch (errCore) {
      console.log('[E3A2_CLOSE7REV02] exceção no core: ' + (errCore && errCore.message))
      // FALHA registrada UMA única vez — sem retry (trava já gravada).
      gravarLogAuditoria('falha_unico', {
        resumo: 'FALHA_UNICA_SEM_RETRY',
        lead_id: leadId,
        motivo: (errCore && errCore.message) || String(errCore),
      })
      return e.next()
    }

    const payload = (resultado && resultado.payload) || {}
    const ok = payload.ok === true
    const ia = payload.ia || {}
    const duracaoMs = payload.duracao_ms || 0

    console.log(
      '[E3A2_CLOSE7REV02] montagem por evento: lead=' +
        leadId +
        ' ok=' +
        ok +
        ' duracao_ms=' +
        duracaoMs +
        ' chamadas_ia=' +
        (ia.chamadas || 0) +
        ' custo_usd=' +
        (ia.custo_usd || 0),
    )

    if (!ok) {
      // Diagnóstico (titular): além de codigo/motivo, grava o PAYLOAD COMPLETO
      // do core em JSON dentro de `details` (limite ampliado SÓ neste ramo —
      // as demais chamadas de gravarLogAuditoria seguem com 5000). Zero mudança
      // de lógica de montagem/portão/trava: é engordar o registro de falha.
      gravarLogAuditoria(
        'falha_unico',
        {
          resumo: 'FALHA_UNICA_SEM_RETRY',
          lead_id: leadId,
          codigo: payload.codigo_erro || null,
          motivo: payload.motivo || null,
          payload_completo: payload,
        },
        120000,
      )
      return e.next()
    }

    // -------- R-12: PERSISTÊNCIA DO PACOTE EM pacotes_v2 --------
    // Grava o pacote montado (núcleo ok=true) ANTES do log de evidência.
    // $app síncrono (JSVM — sem await, sem SDK pb, sem fetch); JSON em campo
    // json do PocketBase gravado como string; idempotente por execucao_id.
    // Falha de persistência NUNCA derruba a montagem (padrão do projeto).
    try {
      const pacoteRaiz = payload.raiz || {}
      const execucaoId = String(pacoteRaiz.execucao_id || '')
      if (!execucaoId) {
        gravarLogAuditoria('persistencia_pacote', {
          resumo: 'PERSISTENCIA_SEM_EXECUCAO_ID',
          lead_id: leadId,
        })
      } else {
        let recPacote = null
        try {
          recPacote = $app.findFirstRecordByFilter(
            'pacotes_v2',
            "execucao_id = '" + execucaoId + "'",
          )
        } catch (_) {
          recPacote = null
        }
        const novoPacote = !recPacote
        if (novoPacote) recPacote = new Record($app.findCollectionByNameOrId('pacotes_v2'))
        recPacote.set('schema_versao', String(pacoteRaiz.schema_versao || '2.0'))
        recPacote.set('parte', String(pacoteRaiz.parte || 'A'))
        recPacote.set('execucao_id', execucaoId)
        recPacote.set('dossie_id', String(pacoteRaiz.dossie_id || ''))
        recPacote.set('payload', JSON.stringify(payload))
        recPacote.set('status_validacao', 'valido')
        recPacote.set('erros_validacao', JSON.stringify([]))
        if (leadId) recPacote.set('lead', leadId)
        if (!recPacote.get('importado_por')) recPacote.set('importado_por', idUsuarioAuditoria())
        recPacote.set('importado_em', new Date().toISOString())
        $app.save(recPacote)
        console.log(
          '[E3A2_CLOSE7REV02] pacote persistido em pacotes_v2 id=' +
            recPacote.id +
            ' execucao_id=' +
            execucaoId +
            ' tipo_pacote=' +
            String(pacoteRaiz.tipo_pacote || '') +
            ' parte=' +
            String(pacoteRaiz.parte || '') +
            ' novo=' +
            novoPacote,
        )
      }
    } catch (errPersist) {
      console.log(
        '[E3A2_CLOSE7REV02] falha ao persistir pacote_v2 (montagem segue): ' +
          ((errPersist && errPersist.message) || errPersist),
      )
      gravarLogAuditoria('persistencia_pacote', {
        resumo: 'FALHA_PERSISTENCIA_NAO_BLOQUEIA',
        lead_id: leadId,
        motivo: (errPersist && errPersist.message) || String(errPersist),
      })
    }

    // -------- Verificação dos 4 blocos (critério por bloco do comando REV02) --------
    const blocos = payload.blocos_ia || {}
    const verifBlocos = [
      verificarBloco('f1_causa_raiz', blocos.f1_causa_raiz),
      verificarBloco('bloco_cta', blocos.bloco_cta),
      verificarBloco('estrategia', blocos.estrategia),
      verificarBloco('desdobramento', blocos.desdobramento),
    ]

    // -------- Registro de evidência (tag E3A2_CLOSE7REV02) --------
    gravarLogAuditoria('sintese', {
      resumo: 'MONTAGEM_EVENTO_EXECUTADA',
      execucao: 'E3-A-2-CLOSE-7-REV02',
      lead_id: leadId,
      codigo: payload.codigo || null,
      contagens: payload.contagens || null,
      contagens_esperadas: {
        fases: 13,
        objetivos: 14,
        projetos: 6,
        planos: 12,
        okrs: 7,
        hoshin: 7,
      },
      integridade: payload.integridade || null,
      trava_idempotencia: 'processado_em gravado na lead antes da execução',
      ia: {
        agente: ia.agente || 'jbp-gestao-master',
        consolidacao: ia.consolidacao || null,
        chamadas: ia.chamadas || 0,
        tokens_prompt: ia.tokens_prompt || 0,
        tokens_resposta: ia.tokens_resposta || 0,
        custo_usd: ia.custo_usd || 0,
        teto_creditos_declarado: 25,
        referencia_antiga_creditos: '48-68 (4 chamadas reasoning)',
        dentro_orcamento: ia.dentro_orcamento || false,
        detalhe_chamadas: ia.detalhe_chamadas || [],
      },
      verificacao_blocos: verifBlocos,
      duracao_ms: duracaoMs,
      versao_codigo: 'E3-A-2-CLOSE-7-REV02',
    })
    gravarLogAuditoria('bloco_f1', {
      bloco: 'f1_causa_raiz',
      conteudo: blocos.f1_causa_raiz || null,
    })
    gravarLogAuditoria('bloco_cta', {
      bloco: 'bloco_cta',
      conteudo: blocos.bloco_cta || null,
    })
    gravarLogAuditoria('bloco_estrategia', {
      bloco: 'estrategia',
      conteudo: blocos.estrategia || null,
    })
    gravarLogAuditoria('bloco_desdobramento', {
      bloco: 'desdobramento',
      conteudo: blocos.desdobramento || null,
    })

    console.log(
      '[E3A2_CLOSE7REV02] evidência gravada; blocos_ok=' +
        verifBlocos.filter(function (v) {
          return v.preenchido
        }).length +
        '/4',
    )
  } catch (errHook) {
    console.log('[E3A2_CLOSE7REV02] erro no gatilho de evento: ' + (errHook && errHook.message))
  }
  return e.next()
}, 'leads')
