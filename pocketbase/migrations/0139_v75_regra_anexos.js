// Migration 0139 — Alinhamento V7.5, parte 3 (fechamento): regra nova de anexos.
//
// Fonte de verdade: regra do titular (17/12/2026), alinhada ao documento V7.5:
//   - 3 grupos de anexos: 1. Financeiros dos últimos 3 anos; 2. Gerenciais;
//     3. Sociedade e Complementares;
//   - formatos aceitos Word, PDF e Excel (sem imagens);
//   - limite de 25 MB por ARQUIVO;
//   - 1 ARQUIVO por campo;
//   - SEM bloqueio do fluxo quando o lead não anexa (documentos faltantes
//     são obtidos na Devolutiva).
//
// Dois ajustes estruturais no backend (idempotentes):
//   1) Collection `leads`: os 3 campos de arquivo (contrato_social,
//      certificacoes, documentacao_adicional — grupos Sociedade/Complementares,
//      Gerenciais e Financeiros, respectivamente) vão de maxSelect 15/100MB
//      (migration 0061, regra antiga) para maxSelect 1/25MB.
//   2) Selo do instrumento em `setores.questionario.instrumento.anexos`
//      (gravado pela migration 0133 com a regra antiga de 100MB/15 arquivos)
//      reescrito com a regra nova — os textos de tela do App
//      (src/data/setores-questionario.ts, BLOCO_DOCUMENTACAO_FINAL) já foram
//      alinhados a esta mesma regra nesta rodada.
//
// down: restaura maxSelect 15/100MB nos 3 campos e o selo anterior.

migrate(
  (app) => {
    // --- 1) Collection `leads`: 3 campos de anexo → maxSelect 1, maxSize 25MB
    const col = app.findCollectionByNameOrId('leads')
    const camposAnexo = ['contrato_social', 'certificacoes', 'documentacao_adicional']
    let alterou = false
    for (let i = 0; i < camposAnexo.length; i++) {
      const f = col.fields.getByName(camposAnexo[i])
      if (f && f.type === 'file') {
        if (f.maxSelect !== 1) {
          f.maxSelect = 1
          alterou = true
        }
        if (f.maxSize !== 26214400) {
          f.maxSize = 26214400 // 25MB
          alterou = true
        }
      }
    }
    if (alterou) app.save(col)

    // --- 2) Selo do instrumento: `setores.questionario.instrumento.anexos`
    const regraNova =
      'Word/PDF/Excel, sem imagens, 25 MB por arquivo, 1 arquivo por campo, sem bloqueio do fluxo (documento faltante é obtido na Devolutiva)'
    let listaSetores = []
    try {
      listaSetores = app.findRecordsByFilter('setores', '', 'ordem', 50, 0)
    } catch (_) {}

    for (let i = 0; i < listaSetores.length; i++) {
      try {
        const rec = listaSetores[i]
        let q = rec.get('questionario')
        if (!q) continue
        let qObj = q
        if (typeof q === 'string') {
          try {
            qObj = JSON.parse(q)
          } catch (_) {
            continue
          }
        }
        if (!qObj || typeof qObj !== 'object' || !qObj.instrumento || !qObj.instrumento.anexos)
          continue

        qObj.instrumento.anexos = {
          grupos: ['Financeiros dos últimos 3 anos', 'Gerenciais', 'Sociedade e Complementares'],
          status:
            'RECOMENDADO (balanço, DRE e fluxo: se faltarem, o objetivo é obtê-los na devolutiva)',
          regras_vigentes: regraNova,
        }
        rec.set('questionario', qObj)
        app.save(rec)
      } catch (e) {
        console.log('Erro ao alinhar selo de anexos V7.5 no setor: ' + e.message)
      }
    }
  },
  (app) => {
    // Rollback: regra antiga (100MB / 15 arquivos — migration 0061 e selo 0133)
    try {
      const col = app.findCollectionByNameOrId('leads')
      const camposAnexo = ['contrato_social', 'certificacoes', 'documentacao_adicional']
      let alterou = false
      for (let i = 0; i < camposAnexo.length; i++) {
        const f = col.fields.getByName(camposAnexo[i])
        if (f && f.type === 'file') {
          if (f.maxSelect !== 15) {
            f.maxSelect = 15
            alterou = true
          }
          if (f.maxSize !== 104857600) {
            f.maxSize = 104857600 // 100MB
            alterou = true
          }
        }
      }
      if (alterou) app.save(col)
    } catch (_) {}

    try {
      const regraAntiga =
        'Word/PDF/Excel, sem imagens, 100MB, até 15 arquivos por campo (regras do App prevalecem sobre limites do documento)'
      const setores = app.findRecordsByFilter('setores', '', 'ordem', 50, 0)
      for (let i = 0; i < setores.length; i++) {
        try {
          const rec = setores[i]
          let qObj = rec.get('questionario')
          if (typeof qObj === 'string') {
            try {
              qObj = JSON.parse(qObj)
            } catch (_) {
              continue
            }
          }
          if (!qObj || typeof qObj !== 'object' || !qObj.instrumento || !qObj.instrumento.anexos)
            continue
          qObj.instrumento.anexos.regras_vigentes = regraAntiga
          rec.set('questionario', qObj)
          app.save(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
