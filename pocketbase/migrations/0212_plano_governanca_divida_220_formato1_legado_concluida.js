migrate(
  (app) => {
    // DÍVIDA 220 — FORMATO1_LEGADO no dossiê reconstruído da Aurora.
    //
    // Código do formato V1.0 commitado em v0.0.371 (rev2_reconstruir_dossie.js,
    // conforme docs/ESPECIFICACAO_FORMATO1_SECOES.md). Esta rodada deployou o
    // backend, reexecutou a rota da Aurora e PROVOU em banco:
    //   dossies_versoes f0yy734dvzx2n8b, versao 11, motivo reconstrucao_rev2:
    //     formato1_rev2 com 9 blocos, 70 perguntas com pergunta_id
    //     setor.secao.item, versão+hash UMA vez no cabeçalho (instrumento_versao
    //     V7.5, instrumento_hash 8db4ad10), aviso FORMATO1_LEGADO AUSENTE.
    //   pacotes_v2 qnplpvcs106vffq e ia_consumo mdyyg15huviqg0g intocados
    //     (mesmos created 2026-12-21 18:26:44).
    //   Beatek 6e8y7ju5owgfpsl intocada (hash_dados 4be326c9, updated
    //     2026-12-04 19:37:30 — antes e depois idênticos na rota).
    //
    // Idempotente: só grava enquanto a dívida 220 estiver 'pendente'; no-op em
    // banco vazio. DOWN devolve estado anterior.
    const colecao = app.findCollectionByNameOrId('plano_governanca')
    const PROVA = {
      resumo:
        'Reexecução da rota rev2 da Aurora (host internal, ?r=3) após deploy_backend + apply_migrations: dossiê v11 (f0yy734dvzx2n8b) gravado no FORMATO 1 V1.0 — 9 blocos, 70 perguntas com pergunta_id setor.secao.item, cabeçalho único (instrumento_versao V7.5, instrumento_hash 8db4ad10), SEM o aviso FORMATO1_LEGADO. pacotes_v2 qnplpvcs106vffq (tipo_pacote=cta) e ia_consumo mdyyg15huviqg0g (custo 0) intocados. Beatek 6e8y7ju5owgfpsl intocada (hash_dados 4be326c9 igual antes/depois).',
      lead_id: 't8zia1qyovt9cof',
      dossies_versoes: { id: 'f0yy734dvzx2n8b', versao: 11, motivo: 'reconstrucao_rev2' },
      formato1_rev2: {
        blocos_secoes: 9,
        secoes_com_pergunta_id: 70,
        secoes_sem_pergunta_id: 7,
        cabecalho_unico: true,
        versao_formato: 'rev2',
        formato1_versao: '1.0',
        pergunta_id_padrao: 'setor.secao.item',
        instrumento_versao: 'V7.5',
        instrumento_hash: '8db4ad10',
        aviso_formato1_legado: null,
      },
      chaves_sem_origem: [
        'trade_cargo',
        'trade_cnpj',
        'trade_data',
        'trade_modalidade',
        'trade_razaoSocial',
        'trade_respondente',
        'trade_segmento',
      ],
      intocados: {
        pacotes_v2: {
          id: 'qnplpvcs106vffq',
          tipo_pacote: 'cta',
          created: '2026-12-21 18:26:44.060Z',
        },
        ia_consumo: { id: 'mdyyg15huviqg0g', custo_usd: 0, created: '2026-12-21 18:26:44.057Z' },
        beatek: {
          lead_id: '6e8y7ju5owgfpsl',
          hash_dados: '4be326c9',
          updated: '2026-12-04 19:37:30.286Z',
        },
      },
    }

    let rec = null
    try {
      rec = app.findFirstRecordByFilter(colecao, 'titulo = {:t} && ordem = 220', {
        t: 'Dívida: FORMATO1_LEGADO no dossiê da Aurora (falta pergunta_id por seção)',
      })
    } catch (err1) {
      rec = null
    }
    if (!rec) {
      try {
        rec = app.findFirstRecordByFilter(colecao, 'ordem = 220')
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
      const statusAtual = String(rec.get('status') || '')
      const jaComProva =
        det && det.prova && det.prova.resumo && det.prova.resumo.indexOf('f0yy734dvzx2n8b') !== -1
      // Idempotência: só grava quando ainda não tem esta prova (status pendente
      // ou prova antiga); reexecução com a prova já gravada é no-op.
      if (statusAtual !== 'concluida' || !jaComProva) {
        rec.set('status', 'concluida')
        if (!rec.get('data_evento')) {
          rec.set('data_evento', new Date().toISOString().replace('T', ' ').substring(0, 19) + 'Z')
        }
        rec.set(
          'descricao',
          'Dossiê reconstruído da Aurora em FORMATO1_LEGADO (sem pergunta_id). RESOLVIDA: reconstrução v11 gravou o formato V1.0 (pergunta_id setor.secao.item por item; versão+hash só no cabeçalho); sem aviso FORMATO1_LEGADO. pacotes_v2, ia_consumo e Beatek intocados. Prova em detalhes.prova.',
        )
        rec.set('detalhes', { tipo: 'divida', prova: PROVA })
        app.save(rec)
      }
    }
  },
  (app) => {
    // DOWN: devolve a dívida 220 ao estado anterior (pendente, sem prova).
    const colecao = app.findCollectionByNameOrId('plano_governanca')
    let rec = null
    try {
      rec = app.findFirstRecordByFilter(colecao, 'ordem = 220')
    } catch (err) {
      rec = null
    }
    if (rec) {
      rec.set('status', 'pendente')
      rec.set('data_evento', '')
      rec.set(
        'descricao',
        'Dossiê reconstruído da Aurora ainda sem pergunta_id por seção — tratado como legado pelo leitor do Formato 1.',
      )
      rec.set('detalhes', { tipo: 'divida' })
      app.save(rec)
    }
  },
)
