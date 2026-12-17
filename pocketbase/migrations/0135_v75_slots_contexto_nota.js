// Migration 0135 — Atualiza a nota de slots_contexto da versão ativa V7.5 do
// agente jbp-gestao-master para refletir o kit V7.5 carregado na collection
// skills pela migration 0134. Data only, idempotente, no-op em banco vazio.
// O System Prompt do agente NÃO é alterado.

migrate(
  (app) => {
    try {
      const av = app.findFirstRecordByFilter(
        'agentes_versoes',
        'slug_agente = "jbp-gestao-master" && versao = "V7.5"',
      )
      let slots = av.get('slots_contexto')
      if (typeof slots === 'string') {
        try {
          slots = JSON.parse(slots)
        } catch (_) {
          slots = null
        }
      }
      if (slots && typeof slots === 'object') {
        slots.nota =
          'Kit V7.5 carregado na collection skills pela migration 0134 (16/12/2026). Skills ativas: roteiro-execucao-13-prompts-v24 (Roteiro de Execução V2.4, 11/12/26), master-framework-consolidado-v25 (Master Framework V2.5, 08/12/26), motor-financeiro-jbp-v41 (Motor Financeiro V4.1, 01/12/26), dre-trading-incentivos-comex (V7.2, permanece ativa) e realismo-radical-valuation-jbp-v21 (V2.1, permanece ativa). Versões anteriores (roteiro V7.2.3-A9 e Motor V4.0) preservadas com ativo:false.'
        av.set('slots_contexto', slots)
        app.save(av)
      }
    } catch (_) {
      // registro V7.5 ausente (banco vazio): no-op idempotente
    }
  },
  (app) => {
    try {
      const av = app.findFirstRecordByFilter(
        'agentes_versoes',
        'slug_agente = "jbp-gestao-master" && versao = "V7.5"',
      )
      let slots = av.get('slots_contexto')
      if (typeof slots === 'string') {
        try {
          slots = JSON.parse(slots)
        } catch (_) {
          slots = null
        }
      }
      if (slots && typeof slots === 'object') {
        slots.nota =
          'Núcleo V7.5 é a instrução ativa; kit detalhado entra pelos slots. Skills da collection `skills` permanecem V7.2.3 nesta rodada — atualização para V7.5 do kit (V2.5/V4.1) em rodada posterior.'
        av.set('slots_contexto', slots)
        app.save(av)
      }
    } catch (_) {}
  },
)
