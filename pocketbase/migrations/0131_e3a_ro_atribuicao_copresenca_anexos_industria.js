/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A R-O (29/11/2026) — ATRIBUIÇÃO POR CO-PRESENÇA: PREENCHIMENTO DOS SLOTS
 * balanco_patrimonial E dre DO BLOCO anexos DA LEAD DE INDÚSTRIA (ESCRITA DIRETA).
 *
 * Lead alvo (ÚNICA): 6e8y7ju5owgfpsl — Beatek Indústria e Comércio de Eletro
 * Eletrônicos Ltda. Estado de partida (comprovado por leitura na R-O):
 * 59 seções (chaves de dados_completos.secoes), três slots do bloco anexos
 * nulos, synced_at VAZIO (estado da reversão R-N, migração 0130).
 *
 * O QUE É GRAVADO (exatamente o comando do titular):
 *   balanco_patrimonial ← balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf
 *   dre                 ← dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf
 *   fluxo_de_caixa      ← permanece null (não enviado pelo cliente)
 *
 * Em cada slot preenchido:
 *   nome_arquivo: <nome literal acima>
 *   origem: 'atribuicao_por_copresenca'
 *   nota: 'atribuído à Beatek por co-presença no campo contrato_social'
 *
 * Notas legíveis (dentro do próprio bloco anexos, chave anexos.notas_atribuicao):
 *   (i)  documentos da Teksoar (empresa do grupo, participação de sócio —
 *        confirmado pelo titular em 27/11/2026) PRESERVADOS FORA DOS SLOTS;
 *   (ii) fluxo_de_caixa AUSENTE por não ter sido enviado pelo cliente —
 *        registrado como incompletude de dossiê.
 * A chave anexos.notas_atribuicao é CRIADA por esta migração (o bloco anexos
 * da lead continha apenas as três chaves de slot). Se já existir, é
 * PRESERVADA (merge aditivo; nada apagado).
 *
 * REGRAS DE SEGURANÇA:
 *   - RESTRITA a essa lead (findRecordById do id fixo; nenhuma outra lead lida).
 *   - CONDIÇÃO POR SLOT: só grava o slot se ele ainda estiver null; se TODOS
 *     os slots-alvo já estiverem preenchidos com EXATAMENTE o valor esperado
 *     (nome_arquivo + origem + nota) e as notas legíveis estiverem gravadas,
 *     a migração é NO-OP (idempotente).
 *   - NADA além do bloco anexos muda: respostas, seções, synced_at (permanece
 *     VAZIO — o v4 não continha o campo), cliente, protocolo etc. intocados.
 *   - NENHUM snapshot novo (dossies_versoes intocado — o v4 9qwnqpughhkaaxe
 *     permanece o ponto de retorno, intacto).
 *   - Sem IA, sem montagem, sem receptor/ponte (nenhum hook tocado), sem rota.
 *
 * Escrita via $app.save em migração: NÃO dispara hooks de EVENTO de modelo nem
 * onRecordUpdateRequest (a migração não passa pela API; varredura da R-N: não
 * existe onRecordUpdate/onRecordCreate para leads). Re-leitura pós-save
 * (idempotência exigida pelo padrão comprovado da R-N). Em base vazia (sem a
 * lead): no-op.
 */

migrate(
  (app) => {
    const ID_LEAD = '6e8y7ju5owgfpsl'
    const SLOTS_ALVO = ['balanco_patrimonial', 'dre']
    const SLOTS_ANEXOS = ['balanco_patrimonial', 'dre', 'fluxo_de_caixa']

    const ARQUIVOS_ESPERADOS = {
      balanco_patrimonial: 'balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf',
      dre: 'dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf',
      fluxo_de_caixa: null,
    }
    const ORIGEM_ATRIBUICAO = 'atribuicao_por_copresenca'
    const NOTA_ATRIBUICAO = 'atribuído à Beatek por co-presença no campo contrato_social'

    function valorSlotEsperadoRO(nomeSlot) {
      if (ARQUIVOS_ESPERADOS[nomeSlot] === null) return null
      return {
        nome_arquivo: ARQUIVOS_ESPERADOS[nomeSlot],
        origem: ORIGEM_ATRIBUICAO,
        nota: NOTA_ATRIBUICAO,
      }
    }

    function notasAtribuicaoEsperadasRO() {
      return [
        'Documentos da Teksoar (empresa do grupo, participação de sócio — confirmado pelo titular em 27/11/2026) preservados FORA dos slots do dossiê da Beatek.',
        'fluxo_de_caixa ausente: não enviado pelo cliente — registrado como INCOMPLETUDE DE DOSSIÊ (regra permanente R-G: vedado preencher slot vazio com documento análogo ou substituto).',
      ]
    }

    // JSVM: campo JSON pode voltar como byte array UTF-8 cru — decodificar
    // (mesmo padrão da migração 0130 / R-N, backfill 0123 e dossie_formato1.js).
    function decodificarJsonBytes0131(v) {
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

    function lerJsonCampo0131(rec, nome) {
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
          if (typeof v.length === 'number') return decodificarJsonBytes0131(v)
          return v
        }
      } catch (_) {}
      return null
    }

    // Definição da contagem reportada: chaves de dados_completos.secoes.
    function contagemSecoes0131(dc) {
      if (!dc || typeof dc !== 'object' || Array.isArray(dc)) return 0
      if (!dc.secoes || typeof dc.secoes !== 'object' || Array.isArray(dc.secoes)) return 0
      return Object.keys(dc.secoes).length
    }

    function slotsAnexos0131(dc) {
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

    function slotGravadoEhVazio0131(slots, nomeSlot) {
      const v = slots[nomeSlot]
      return v === null || v === undefined || v === ''
    }

    function slotPreenchidoExatamenteComoEsperado0131(slots, nomeSlot) {
      const esperado = valorSlotEsperadoRO(nomeSlot)
      const atual = slots[nomeSlot]
      if (esperado === null) return atual === null || atual === undefined
      if (!atual || typeof atual !== 'object' || Array.isArray(atual)) return false
      return (
        atual.nome_arquivo === esperado.nome_arquivo &&
        atual.origem === esperado.origem &&
        atual.nota === esperado.nota
      )
    }

    function notasAtribuicaoGravadas0131(dc) {
      const anexos =
        dc && typeof dc === 'object' && dc.anexos && typeof dc.anexos === 'object'
          ? dc.anexos
          : null
      return anexos && Array.isArray(anexos.notas_atribuicao) ? anexos.notas_atribuicao : null
    }

    function notasAtribuicaoExatamenteComoEsperado0131(dc) {
      const gravadas = notasAtribuicaoGravadas0131(dc)
      if (!gravadas) return false
      const esperadas = notasAtribuicaoEsperadasRO()
      if (gravadas.length !== esperadas.length) return false
      for (let i = 0; i < esperadas.length; i++) {
        if (gravadas[i] !== esperadas[i]) return false
      }
      return true
    }

    const retorno = { migracao: '0131_e3a_ro_atribuicao_copresenca_anexos_industria' }

    // Lead alvo (única escrita; se a base estiver vazia, no-op).
    let lead = null
    try {
      lead = app.findRecordById('leads', ID_LEAD)
    } catch (_) {
      lead = null
    }
    if (!lead) {
      retorno.acao = 'no_op'
      retorno.motivo = 'lead_ausente'
      console.log('[E3A_RO] ' + JSON.stringify(retorno))
      return
    }

    const dcAtual = lerJsonCampo0131(lead, 'dados_completos')
    if (!dcAtual || typeof dcAtual !== 'object' || Array.isArray(dcAtual)) {
      retorno.acao = 'no_op'
      retorno.motivo = 'dados_completos_invalido'
      console.log('[E3A_RO] ' + JSON.stringify(retorno))
      return
    }

    const slotsAtuais = slotsAnexos0131(dcAtual)
    retorno.antes = {
      secoes: contagemSecoes0131(dcAtual),
      secoes_definicao: 'Object.keys(dados_completos.secoes)',
      synced_at: String(lead.get('synced_at') || ''),
      anexos: slotsAtuais,
      notas_atribuicao_presentes: Array.isArray(notasAtribuicaoGravadas0131(dcAtual)),
    }

    // Idempotência: TODOS os slots-alvo já preenchidos exatamente como esperado
    // (e fluxo_de_caixa permanecendo null) + notas legíveis gravadas => no-op.
    const todosGravados = (function () {
      for (let i = 0; i < SLOTS_ANEXOS.length; i++) {
        const s = SLOTS_ANEXOS[i]
        if (!slotPreenchidoExatamenteComoEsperado0131(slotsAtuais, s)) return false
      }
      return true
    })()
    const notasOk = notasAtribuicaoExatamenteComoEsperado0131(dcAtual)
    if (todosGravados && notasOk) {
      retorno.acao = 'ja_aplicado'
      retorno.motivo = 'slots_e_notas_ja_exatamente_como_esperado'
      retorno.releitura = {
        secoes: contagemSecoes0131(dcAtual),
        anexos: slotsAtuais,
        notas_atribuicao: notasAtribuicaoGravadas0131(dcAtual),
      }
      console.log('[E3A_RO] ' + JSON.stringify(retorno))
      return
    }

    // Condição de segurança POR SLOT: só grava o slot que ainda está null.
    // Um slot preenchido com valor DIFERENTE do esperado = estado inesperado
    // (não sobrescreve, não escreve nada).
    const slotsGravar = {}
    let temEstadoInesperado = false
    let haAlgoAGravar = false
    for (let i = 0; i < SLOTS_ALVO.length; i++) {
      const s = SLOTS_ALVO[i]
      if (slotGravadoEhVazio0131(slotsAtuais, s)) {
        slotsGravar[s] = valorSlotEsperadoRO(s)
        haAlgoAGravar = true
      } else if (!slotPreenchidoExatamenteComoEsperado0131(slotsAtuais, s)) {
        temEstadoInesperado = true
      }
    }
    if (!slotGravadoEhVazio0131(slotsAtuais, 'fluxo_de_caixa')) {
      // fluxo_de_caixa preenchido com algo != null: estado inesperado.
      temEstadoInesperado = true
    }
    if (temEstadoInesperado) {
      retorno.acao = 'no_op'
      retorno.motivo = 'slot_com_valor_diferente_do_esperado_estado_inesperado'
      retorno.slots_gravados = slotsGravar
      console.log('[E3A_RO] ' + JSON.stringify(retorno))
      return
    }
    if (!haAlgoAGravar && !notasOk) {
      // Slots já corretos mas notas ausentes/divergentes: grava só as notas.
      haAlgoAGravar = true
    }

    // Merge aditivo do bloco anexos: preserva qualquer chave extra existente
    // (nada é apagado); grava apenas slots-alvo vazios e as notas legíveis.
    const anexosNovos = {}
    const anexosAtuais =
      dcAtual.anexos && typeof dcAtual.anexos === 'object' && !Array.isArray(dcAtual.anexos)
        ? dcAtual.anexos
        : {}
    for (const k in anexosAtuais) {
      if (Object.prototype.hasOwnProperty.call(anexosAtuais, k)) anexosNovos[k] = anexosAtuais[k]
    }
    for (const s in slotsGravar) {
      if (Object.prototype.hasOwnProperty.call(slotsGravar, s)) anexosNovos[s] = slotsGravar[s]
    }
    if (notasAtribuicaoGravadas0131(dcAtual) === null) {
      anexosNovos.notas_atribuicao = notasAtribuicaoEsperadasRO()
    } else if (!notasOk) {
      anexosNovos.notas_atribuicao = notasAtribuicaoEsperadasRO()
    }

    const dcNovo = {}
    for (const k in dcAtual) {
      if (Object.prototype.hasOwnProperty.call(dcAtual, k)) dcNovo[k] = dcAtual[k]
    }
    dcNovo.anexos = anexosNovos

    // synced_at NÃO é tocado (permanece VAZIO — estado da R-N, v4 não continha
    // o campo); respostas/seções/cliente/etc. idem.
    lead.set('dados_completos', JSON.stringify(dcNovo))
    app.save(lead)

    // Re-leitura (idempotência exigida pelo padrão comprovado da R-N).
    let lead2 = null
    try {
      lead2 = app.findRecordById('leads', ID_LEAD)
    } catch (_) {
      lead2 = null
    }
    const dc2 = lead2 ? lerJsonCampo0131(lead2, 'dados_completos') : null
    const slots2 = slotsAnexos0131(dc2)
    const secoesDepois = contagemSecoes0131(dc2)
    const todos2 = (function () {
      for (let i = 0; i < SLOTS_ANEXOS.length; i++) {
        if (!slotPreenchidoExatamenteComoEsperado0131(slots2, SLOTS_ANEXOS[i])) return false
      }
      return true
    })()
    retorno.depois = {
      secoes: secoesDepois,
      secoes_definicao: 'Object.keys(dados_completos.secoes)',
      synced_at: lead2 ? String(lead2.get('synced_at') || '') : null,
      anexos: slots2,
      notas_atribuicao: notasAtribuicaoGravadas0131(dc2),
    }
    retorno.releitura_ok =
      secoesDepois === contagemSecoes0131(dcAtual) &&
      todos2 &&
      notasAtribuicaoExatamenteComoEsperado0131(dc2)
    retorno.acao = retorno.releitura_ok ? 'aplicado' : 'aplicado_com_divergencia_releitura'
    console.log('[E3A_RO] ' + JSON.stringify(retorno))
  },
  (app) => {
    // Down: no-op deliberado — a atribuição por co-presença (decisão do titular)
    // é unidirecional; o estado anterior (três slots nulos) é recuperável pelo
    // snapshot v4 (9qwnqpughhkaaxe), que permanece intocado.
  },
)
