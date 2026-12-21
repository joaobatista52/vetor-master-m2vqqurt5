migrate(
  (app) => {
    // DÍVIDA "casamento de setor que cai no método alternativo do selo"
    // (plano_governanca, ordem 210) — CONCLUÍDA.
    //
    // Causa apurada: o casamento era por nome EXATO (nome = {:n}); a lead
    // Aurora Trading gravava "Comércio Internacional - Trading Company"
    // (hífen) e o cadastro tem "Comércio Internacional / Trading Company"
    // (barra, slug comercio-internacional-trading) — casamento falhava e o
    // selo caía SILENCIOSAMENTE no fallback FNV inline.
    //
    // Correção (hooks, v0.0.367+): casamento em 3 níveis (nome exato → nome
    // normalizado caixa/acento/pontuação → slug derivado) no
    // rev2_reconstruir_dossie.js; fallback FNV vira ÚLTIMO RECURSO com marca
    // EXPLÍCITA (console.log, selo_fallback/aviso na resposta, selo_origem +
    // selo_fallback em logs_auditoria e em dossies_versoes.formato1_rev2).
    //
    // Idempotente: localiza a dívida por titulo+ordem e só atualiza se ainda
    // estiver pendente. DOWN restaura o estado anterior (pendente, sem prova).
    const colecao = app.findCollectionByNameOrId('plano_governanca')
    const TITULO = 'Dívida: casamento de setor que cai no método alternativo do selo'

    let rec = null
    try {
      rec = app.findFirstRecordByFilter(colecao, 'titulo = {:t} && ordem = 210', { t: TITULO })
    } catch (err) {
      rec = null
    }
    if (!rec) {
      try {
        rec = app.findFirstRecordByFilter(colecao, 'ordem = 210')
      } catch (err2) {
        rec = null
      }
    }
    if (rec && rec.get('status') !== 'concluida') {
      rec.set('status', 'concluida')
      rec.set('data_evento', new Date().toISOString().replace('T', ' ').substring(0, 19) + 'Z')
      rec.set(
        'descricao',
        'Lead cujo setor cai no método alternativo do selo do instrumento V7.5. RESOLVIDA: casamento do setor em 3 níveis (nome exato → nome normalizado → slug derivado) no rev2_reconstruir_dossie.js; fallback FNV só como último recurso e SEMPRE marcado (selo_fallback/aviso na resposta, selo_origem/selo_fallback em logs_auditoria e dossies_versoes).',
      )
      rec.set('detalhes', {
        tipo: 'divida',
        resolucao: 'Casamento 3 níveis + fallback FNV explícito — rev2_reconstruir_dossie.js.',
        causa:
          'Nome exato falhava: lead "Comércio Internacional - Trading Company" (hífen) vs cadastro "Comércio Internacional / Trading Company" (barra, slug comercio-internacional-trading).',
        prova: {
          resumo:
            'Reconstrução re-executada na Aurora (lead t8zia1qyovt9cof): selo gravado vindo do CADASTRO, sem fallback.',
          setores_id: 'ajirp1kehrns6d0',
          setor_cadastro: 'Comércio Internacional / Trading Company',
          criterio_casamento: 'nome_normalizado',
          instrumento_hash: 'a9970e21',
          instrumento_versao: 'V7.5',
          selo_origem:
            'setores.questionario.instrumento (migration 0133) — casamento por nome_normalizado (cadastro: "Comércio Internacional / Trading Company")',
          selo_fallback: false,
          dossies_versoes: 'versao 9, motivo reconstrucao_rev2',
          logs_auditoria: 'RECONSTRUCAO_REV2_EXECUTADA com selo_origem + selo_fallback=false',
        },
      })
      app.save(rec)
    }
  },
  (app) => {
    // DOWN: restaura a dívida como pendente (estado anterior).
    const colecao = app.findCollectionByNameOrId('plano_governanca')
    let rec = null
    try {
      rec = app.findFirstRecordByFilter(colecao, 'ordem = 210')
    } catch (err) {
      rec = null
    }
    if (rec && rec.get('status') === 'concluida') {
      rec.set('status', 'pendente')
      rec.set('data_evento', '')
      rec.set(
        'descricao',
        'Lead cujo setor cai no método alternativo do selo do instrumento V7.5 ainda sem casamento garantido na esteira.',
      )
      rec.set('detalhes', { tipo: 'divida' })
      app.save(rec)
    }
  },
)
