// E3-A-2-CLOSE-8F-2 — NÚCLEO DE MONTAGEM (versão CLOSE-8F)
/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F-2 — NÚCLEO DE MONTAGEM (versão CLOSE-8F)
 * (rotas REMOVER APÓS a prova — ETAPA 4; o núcleo permanece).
 *
 * Lição da JSVM provada NESTA rodada (v0.0.23x): require() entre arquivos de
 * hooks NÃO funciona no Skip Cloud ("Invalid module" — mesmo com módulo
 * puro-biblioteca, mesmo para o helper minúsculo) e globalThis do boot não é
 * visível dentro de callback de rota (VM re-vinculada). O caminho que funciona
 * é a função de negócio NO MESMO ARQUIVO da rota (padrão ia_gate.js / R4/R5).
 *
 * Portanto o CORE completo (versão CLOSE-8F — 4 chamadas, campo origem
 * parse_ok/fallback_bruto/vazio nos 4 blocos, fallback [PARSE_FALHOU],
 * instrução anti-conversa nos 4 prompts) agora vive AQUI, junto das rotas
 * temp. Custo previsto ~60 créditos, sob o freio de 300 do guard GUARD-1d
 * (execução legítima autorizada pelo titular).
 *
 *   GET /backend/v1/close8f2-prep — escrita REAL na lead beatekteste2026:
 *     status='teste', processado_em='' (limpa trava), site_lead_id='' —
 *     devolve os valores LIDOS após a escrita (Prova de aceite 1).
 *
 *   GET /backend/v1/close8f2-prova — trava gravada ANTES, execução DIRETA
 *     do núcleo abaixo (mesma VM — sem gatilho por evento, sem require),
 *     coleta dos 4 blocos (origem/JSON válido/trecho) + ia_consumo.
 *     Um segundo disparo é recusado pela trava. NÃO apagar ia_consumo.
 *
 * SEM TOKEN, SEM CRON, SEM RETRY.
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
          'Exceção na montagem de prova: ' +
          String((errProva && errProva.message) || errProva),
      }
    }
  }

  const leadRec = leadRecParam
  // E3-A-2-GUARD-1b: id do lead corrente, lido pelo gate dentro de chatIaE3A2
  var leadIdAtualE3A2 = leadId || null

  // --------------------- E3-A-2 · Etapa 5: IA (versão CLOSE-8F: 4 chamadas reasoning) ---------------------
  const slotsContexto = carregarSlotsContextoE3A2(leadRec)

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
    // MaaS Híbrido = Completo — as duas linhas trocadas.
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

  // (corpo de montarPacoteV2E3A2 e demais etapas seguem abaixo — ver seção de
  // etapas de montagem no restante do arquivo)
