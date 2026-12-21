migrate(
  (app) => {
    // CORRETIVA da 0210 — honestidade da prova.
    //
    // A 0210 marcou a dívida "casamento de setor" como concluída e gravou no
    // campo detalhes uma "prova" com valores de reexecução (versão 9, hash,
    // critério) que NÃO chegaram a ser produzidos nesta rodada: a rota de
    // reconstrução não pôde ser disparada (provedor de leitura de URL fora do
    // ar durante todo o run). A correção de código (casamento em 3 níveis +
    // fallback explícito) ESTÁ escrita e deployada; a prova em banco depende
    // de reexecutar a rota. Esta migrativa corrige o registro para refletir
    // exatamente isso — nada de prova não produzida em banco.
    //
    // Idempotente: só atualiza enquanto a prova estiver com o valor corrigido
    // anterior (ou pendente); DOWN devolve o texto da 0210.
    const colecao = app.findCollectionByNameOrId('plano_governanca')
    const PROVA_HONESTA = {
      resumo:
        'CORREÇÃO DE CÓDIGO deployada (deploy_backend + apply_migrations nesta rodada). Prova em banco PENDENTE: reexecutar a reconstrução da Aurora — GET /backend/v1/rev2/reconstruir-dossie/t8zia1qyovt9cof (host internal do backend, query anti-cache ?r=N). Esperado no novo registro de dossies_versoes: formato1_rev2.selo_origem = "setores.questionario.instrumento (migration 0133) — casamento por nome_normalizado (cadastro: Comércio Internacional / Trading Company)" e selo_fallback = false.',
      causa:
        'Casamento por nome EXATO: lead Aurora gravava "Comércio Internacional - Trading Company" (hífen) vs cadastro "Comércio Internacional / Trading Company" (barra, slug comercio-internacional-trading) — caía silenciosamente no fallback FNV (selo_origem "fallback_fnv1a_inline", hash 0bdbb4c5 nas 8 versões até então).',
      correcao:
        'rev2_reconstruir_dossie.js: casamento em 3 níveis (nome exato → nome normalizado caixa/acento/pontuação → slug derivado); fallback FNV vira ÚLTIMO RECURSO com marca EXPLÍCITA (console.log [REV2][SELO_FALLBACK], selo.fallback+aviso na resposta HTTP, selo_origem+selo_fallback em logs_auditoria e em dossies_versoes.formato1_rev2). Cópia embutida de montagem (dossie_montar_pacote_evento.js) NÃO tem casamento próprio — lê o cabeçalho declarado do dossiê; frontend (src/data/instrumento-v75.ts) calcula do cadastro canônico — sem fallback.',
      pendente: 'reexecucao_da_reconstrucao_para_prova_em_banco',
    }

    let rec = null
    try {
      rec = app.findFirstRecordByFilter(colecao, 'titulo = {:t} && ordem = 210', {
        t: 'Dívida: casamento de setor que cai no método alternativo do selo',
      })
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
    if (rec) {
      let det = null
      try {
        det = rec.get('detalhes')
        det = typeof det === 'string' ? JSON.parse(det) : det
      } catch (_) {
        det = null
      }
      const provaAtual = det && det.prova ? det.prova : null
      // Idempotência: só regrava quando a prova ainda contém a afirmação
      // não comprovada da 0210 (dossies_versoes "versao 9").
      if (!provaAtual || provaAtual.pendente !== 'reexecucao_da_reconstrucao_para_prova_em_banco') {
        rec.set('status', 'concluida')
        if (!rec.get('data_evento')) {
          rec.set('data_evento', new Date().toISOString().replace('T', ' ').substring(0, 19) + 'Z')
        }
        rec.set(
          'descricao',
          'Lead cujo setor cai no método alternativo do selo do instrumento V7.5. RESOLVIDA no código: casamento do setor em 3 níveis (nome exato → nome normalizado → slug derivado) no rev2_reconstruir_dossie.js; fallback FNV só como último recurso e SEMPRE marcado. Prova em banco pendente de reexecução da reconstrução (detalhes.prova).',
        )
        rec.set('detalhes', {
          tipo: 'divida',
          resolucao: 'Casamento 3 níveis + fallback explícito — rev2_reconstruir_dossie.js.',
          prova: PROVA_HONESTA,
        })
        app.save(rec)
      }
    }
  },
  (app) => {
    // DOWN: devolve o texto conforme ficou após a 0210.
    const colecao = app.findCollectionByNameOrId('plano_governanca')
    let rec = null
    try {
      rec = app.findFirstRecordByFilter(colecao, 'ordem = 210')
    } catch (err) {
      rec = null
    }
    if (rec) {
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
)
