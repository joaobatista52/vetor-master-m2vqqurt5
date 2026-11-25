/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A rev.2 — ETAPA 5: RECONDUÇÃO DA LEAD DE TESTE (escrita de dado autorizada).
 * Lead: beatekteste2026 (ÚNICA lead tocada por esta migration).
 *
 * dados_completos contém hoje o Formato 1 CONTAMINADO (objeto começando com
 * {"dossie":...}, secoes = mapa de bytes do payload bruto — defeito corrigido no
 * código da ponte nesta mesma rodada). Uma nova transição para 'novo' cairia na
 * idempotência sem reconverter. Esta migration restaura dados_completos com o
 * payload bruto EXATO de respostas.payload_original_site (prova Etapa 0: íntegro,
 * forma (a) — array de bytes; a leitura byte a byte é preservada como está
 * guardada, sem re-serializar por caminho que perca a forma).
 *
 * IDEMPOTENTE: só escreve quando dados_completos ainda está no estado
 * contaminado (objeto DECODIFICADO com a chave dossie); se já restaurado
 * (forma de bytes/arranjo) ou vazio, é no-op.
 *
 * NÃO altera status, NÃO transiciona, NÃO dispara a ponte (escrita direta via
 * $app/record — não atravessa a fase de requisição, o hook
 * onRecordUpdateRequest não é acionado), NÃO chama IA, NÃO passa por rota HTTP.
 *
 * Declaração (b) do comando: a restauração devolve a MESMA forma de bytes a
 * dados_completos; é a correção da Etapa 1 (três formas + falha fechada em
 * leads_ponte_formato1_e3a2.js) que torna essa forma tratável pela ponte.
 */

migrate(
  (app) => {
    let lead = null
    try {
      lead = app.findFirstRecordByFilter('leads', "id = 'beatekteste2026'")
    } catch (errFind) {
      console.log('[E3A-REV2-ETAPA5] lead beatekteste2026 não encontrada: ' + String(errFind))
      return
    }
    if (!lead) {
      console.log('[E3A-REV2-ETAPA5] lead beatekteste2026 não encontrada — no-op.')
      return
    }

    // ---------- ANTES (registro com tamanho e forma) ----------
    function formaDe(v) {
      if (v === null || v === undefined || v === '') return 'vazio'
      if (typeof v === 'string') return 'string'
      if (typeof v !== 'object') return typeof v
      if (typeof v.length === 'number') return 'a_bytes_ou_arranjo_com_length(' + v.length + ')'
      const chaves = Object.keys(v)
      const soNumericas =
        chaves.length > 0 &&
        chaves.every(function (c) {
          return /^\d+$/.test(c)
        })
      return soNumericas
        ? 'b_objeto_chaves_numericas(' + chaves.length + ')'
        : 'c_objeto_decodificado(' +
            chaves.length +
            ' chaves: ' +
            chaves.join(',').slice(0, 120) +
            ')'
    }

    const antesBruto = lead.get('dados_completos')
    const antesStr = antesBruto === null || antesBruto === undefined ? '' : String(antesBruto)
    const antesForma = formaDe(antesBruto)
    let antesDecodificado = null
    try {
      antesDecodificado = typeof antesBruto === 'string' ? JSON.parse(antesBruto) : antesBruto
    } catch (_) {
      antesDecodificado = null
    }
    const contaminado =
      antesDecodificado &&
      typeof antesDecodificado === 'object' &&
      !Array.isArray(antesDecodificado) &&
      antesDecodificado.dossie !== undefined &&
      antesDecodificado.dossie !== null
    if (!contaminado) {
      console.log(
        '[E3A-REV2-ETAPA5] dados_completos NÃO está no estado contaminado (forma=' +
          antesForma +
          ') — no-op, nenhuma escrita executada.',
      )
      return
    }

    // ---------- FONTE: respostas.payload_original_site (íntegro, forma (a)) ----------
    let respostasObj = null
    try {
      const rRaw = lead.get('respostas')
      respostasObj = typeof rRaw === 'string' ? JSON.parse(rRaw) : rRaw
    } catch (errResp) {
      console.log(
        '[E3A-REV2-ETAPA5] PARADA: respostas ilegível (' +
          String(errResp) +
          ') — lead não é reconduzível por este caminho; decisão necessária antes de prosseguir.',
      )
      return
    }
    const payload = respostasObj ? respostasObj.payload_original_site : null
    if (!payload || typeof payload !== 'object') {
      console.log(
        '[E3A-REV2-ETAPA5] PARADA: respostas.payload_original_site ausente ou não íntegro — lead não é reconduzível por este caminho; decisão necessária antes de prosseguir. NADA foi escrito.',
      )
      return
    }

    // ---------- DEPOIS: restauração byte a byte ----------
    // Se a fonte está na forma de bytes (a) ou de chaves numéricas (b), ela é
    // gravada de volta EXATAMENTE como está guardada (mesma forma, mesma
    // quantidade de bytes) — preservando a integridade provada na Etapa 0.
    lead.set('dados_completos', payload)
    app.save(lead)

    const depoisBruto = lead.get('dados_completos')
    console.log(
      '[E3A-REV2-ETAPA5] restaurado. ANTES: forma=' +
        antesForma +
        ' tamanho=' +
        antesStr.length +
        ' chars' +
        (antesDecodificado && typeof antesDecodificado === 'object'
          ? ' chaves=' + Object.keys(antesDecodificado).join(',')
          : '') +
        ' | DEPOIS: forma=' +
        formaDe(depoisBruto) +
        ' tamanho=' +
        (typeof depoisBruto === 'object' && typeof depoisBruto.length === 'number'
          ? depoisBruto.length + ' bytes'
          : String(depoisBruto).length + ' chars') +
        ' | status inalterado=' +
        lead.getString('status'),
    )
  },
  (app) => {
    // Revert: no-op deliberado — restauração não destrutiva (o Formato 1
    // contaminado permanece preservado dentro de respostas.payload_original_site
    // ... na verdade NÃO: o contaminado era o próprio dados_completos; sua cópia
    // prévia foi descartada de propósito — a fonte única da verdade é o payload
    // bruto. Revert não reconstitui o contaminado.
  },
)
