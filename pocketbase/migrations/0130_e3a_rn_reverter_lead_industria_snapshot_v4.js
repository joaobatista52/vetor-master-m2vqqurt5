/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A R-N (29/11/2026) — ATO 1: REVERSÃO DA LEAD DE INDÚSTRIA AO SNAPSHOT v4.
 *
 * Estado a reverter (dano da rodada R-M): a conversão de teste (push interno com
 * token por query, rota temporária e3a_rj_reconversao_temp + exceção
 * liberarReconversaoRJ no receptor) regravou o espelho Formato 1
 * (dados_completos) da lead 6e8y7ju5owgfpsl — 52 seções e os três slots do
 * bloco anexos nulos.
 *
 * FONTE ÚNICA: snapshot v4 (id 9qwnqpughhkaaxe, collection dossies_versoes,
 * motivo 'pre_reconversao_rj', criado 2026-11-29 00:18:20.559Z) — espelho
 * Formato 1 da conversão rev5, capturado ANTES da conversão da R-M, com 59
 * seções. Nada é inventado. O snapshot NÃO é apagado (permanece como histórico).
 *
 * Campos restaurados: dados_completos e respostas (presentes no snapshot) e
 * synced_at. O snapshot NÃO contém synced_at (comprovado nesta rodada por
 * filtro de leitura — nenhum match de 'synced_at' em dados_entrada do v4):
 * o valor honesto da reversão é VAZIO (estado 'não sincronizado' — a última
 * sincronização era da conversão R-M e foi descartada). Campos fora do
 * snapshot (origem, site_created, site_updated, arquivos, ...) NÃO são
 * tocados (vedado inventar conteúdo).
 *
 * CONDIÇÕES DE SEGURANÇA (só escreve se TUDO valer):
 *   (i)   snapshot v4 existe, com versao=4 e dados_completos objeto;
 *   (ii)  a lead 6e8y7ju5owgfpsl existe;
 *   (iii) os três slots do bloco anexos do espelho ATUAL estão null
 *         (estado intermediário da R-M confirmado);
 *   (iv)  o espelho atual difere do snapshot — caso idêntico, já restaurado:
 *         no-op idempotente.
 * Qualquer condição falhando => no-op com motivo no log (nunca escreve).
 *
 * Escrita via $app.save em migração: NÃO dispara hooks de EVENTO de modelo
 * (varredura desta rodada: nenhum onRecordUpdate/onRecordCreate para leads —
 * só onRecordCreate(users) em on_user_create_role.js) nem o hook de REQUISIÇÃO
 * onRecordUpdateRequest (a migração não passa pela API). Verificação de
 * re-leitura logo após o save (idempotência exigida pelo comando: reler e
 * reportar). Em base vazia (sem snapshot, sem lead): no-op.
 */

migrate(
  (app) => {
    const ID_LEAD = '6e8y7ju5owgfpsl'
    const ID_SNAPSHOT = '9qwnqpughhkaaxe'
    const SLOTS_ANEXOS = ['balanco_patrimonial', 'dre', 'fluxo_de_caixa']

    // JSVM: campo JSON pode voltar como byte array UTF-8 cru — decodificar
    // (mesmo padrão da backfill 0123 e do dossie_formato1.js).
    function decodificarJsonBytes0130(v) {
      try {
        if (v && typeof v === 'object' && typeof v.length === 'number' && v.length > 1) {
          let hex = ''
          for (let i = 0; i < v.length; i++) {
            const h = (v[i] & 0xff).toString(16)
            hex += h.length < 2 ? '0' + h : h
          }
          return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
        }
      } catch (_) {}
      return null
    }

    function lerJsonCampo0130(rec, nome) {
      try {
        const v = rec.get(nome)
        if (v && typeof v === 'string') {
          try {
            return JSON.parse(v)
          } catch (_) {
            return null
          }
        }
        if (v && typeof v === 'object') {
          if (typeof v.length === 'number') return decodificarJsonBytes0130(v)
          return v
        }
      } catch (_) {}
      return null
    }

    // Definição da contagem reportada: chaves de dados_completos.secoes.
    function contagemSecoes0130(dc) {
      if (!dc || typeof dc !== 'object' || Array.isArray(dc)) return 0
      if (!dc.secoes || typeof dc.secoes !== 'object' || Array.isArray(dc.secoes)) return 0
      return Object.keys(dc.secoes).length
    }

    function slotsAnexos0130(dc) {
      const anexos =
        dc && typeof dc === 'object' && dc.anexos && typeof dc.anexos === 'object'
          ? dc.anexos
          : null
      const slots = {}
      for (let i = 0; i < SLOTS_ANEXOS.length; i++) {
        slots[SLOTS_ANEXOS[i]] = anexos
          ? anexos[SLOTS_ANEXOS[i]] === undefined
            ? null
            : anexos[SLOTS_ANEXOS[i]]
          : null
      }
      return slots
    }

    function slotsTodosNulos0130(dc) {
      const slots = slotsAnexos0130(dc)
      for (let i = 0; i < SLOTS_ANEXOS.length; i++) {
        if (slots[SLOTS_ANEXOS[i]] !== null) return false
      }
      return true
    }

    const retorno = { migracao: '0130_e3a_rn_reverter_lead_industria_snapshot_v4' }

    // (i) snapshot v4
    let snap = null
    try {
      snap = app.findRecordById('dossies_versoes', ID_SNAPSHOT)
    } catch (_) {
      snap = null
    }
    if (!snap || Number(snap.getInt('versao')) !== 4) {
      retorno.acao = 'no_op'
      retorno.motivo = 'snapshot_v4_ausente'
      console.log('[E3A_RN] ' + JSON.stringify(retorno))
      return
    }
    const snapEntrada = lerJsonCampo0130(snap, 'dados_entrada')
    const snapDc =
      snapEntrada &&
      typeof snapEntrada === 'object' &&
      snapEntrada.dados_completos &&
      typeof snapEntrada.dados_completos === 'object' &&
      !Array.isArray(snapEntrada.dados_completos)
        ? snapEntrada.dados_completos
        : null
    if (!snapDc) {
      retorno.acao = 'no_op'
      retorno.motivo = 'snapshot_sem_dados_completos_valido'
      console.log('[E3A_RN] ' + JSON.stringify(retorno))
      return
    }
    const snapRespostas =
      snapEntrada && snapEntrada.respostas !== undefined && snapEntrada.respostas !== null
        ? snapEntrada.respostas
        : null

    // (ii) lead
    let lead = null
    try {
      lead = app.findRecordById('leads', ID_LEAD)
    } catch (_) {
      lead = null
    }
    if (!lead) {
      retorno.acao = 'no_op'
      retorno.motivo = 'lead_ausente'
      console.log('[E3A_RN] ' + JSON.stringify(retorno))
      return
    }

    const dcAtual = lerJsonCampo0130(lead, 'dados_completos')
    retorno.antes = {
      // 52 esperado: espelho regravado pela conversão da R-M (payload bruto).
      secoes: contagemSecoes0130(dcAtual),
      secoes_definicao: 'Object.keys(dados_completos.secoes)',
      synced_at: String(lead.get('synced_at') || ''),
      anexos: slotsAnexos0130(dcAtual),
    }

    // (iv) já restaurado? (idempotência — reexecução é no-op)
    const jaRestaurado = dcAtual !== null && JSON.stringify(dcAtual) === JSON.stringify(snapDc)
    if (jaRestaurado) {
      retorno.acao = 'ja_restaurado'
      retorno.motivo = 'espelho_atual_identico_ao_snapshot_v4'
      retorno.releitura = { secoes: contagemSecoes0130(dcAtual), anexos: slotsAnexos0130(dcAtual) }
      console.log('[E3A_RN] ' + JSON.stringify(retorno))
      return
    }

    // (iii) estado intermediário da R-M: três slots null (senão, estado
    // inesperado — não escreve).
    if (!slotsTodosNulos0130(dcAtual)) {
      retorno.acao = 'no_op'
      retorno.motivo = 'slots_anexos_nao_nulos_estado_inesperado'
      console.log('[E3A_RN] ' + JSON.stringify(retorno))
      return
    }

    // Escrita: estado do snapshot v4.
    lead.set('dados_completos', JSON.stringify(snapDc))
    lead.set('respostas', snapRespostas !== null ? JSON.stringify(snapRespostas) : '')
    // synced_at: o snapshot NÃO contém synced_at (comprovado) — valor vazio.
    lead.set('synced_at', '')
    app.save(lead)

    // Re-leitura (idempotência exigida pelo comando): garantir estado final = snapshot.
    let lead2 = null
    try {
      lead2 = app.findRecordById('leads', ID_LEAD)
    } catch (_) {
      lead2 = null
    }
    const dc2 = lead2 ? lerJsonCampo0130(lead2, 'dados_completos') : null
    const secoesDepois = contagemSecoes0130(dc2)
    retorno.depois = {
      // 59 esperado: espelho Formato 1 original da conversão rev5 (capturado no v4).
      secoes: secoesDepois,
      secoes_definicao: 'Object.keys(dados_completos.secoes)',
      synced_at: lead2 ? String(lead2.get('synced_at') || '') : null,
      anexos: slotsAnexos0130(dc2),
    }
    retorno.releitura_ok =
      secoesDepois === contagemSecoes0130(snapDc) &&
      slotsTodosNulos0130(dc2) === true &&
      JSON.stringify(dc2) === JSON.stringify(snapDc)
    retorno.acao = retorno.releitura_ok ? 'restaurado' : 'restaurado_com_divergencia_releitura'
    console.log('[E3A_RN] ' + JSON.stringify(retorno))
  },
  (app) => {
    // Down: no-op deliberado — reversão para o snapshot é unidirecional; o
    // estado intermediário da R-M (52 seções) não é restaurável (não há
    // snapshot dele) e restaurá-lo reproduziria o dano.
  },
)
