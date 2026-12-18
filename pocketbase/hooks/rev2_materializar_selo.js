/// <reference path="../pb_data/types.d.ts" />

/**
 * PLANO B — MATERIALIZAÇÃO DO SELO Rev.2 EM dossies_versoes (one-time)
 * (App Vetor Master — PARTE 2-A, Formato 1 Rev.2)
 *
 * O runner de migrations marca 0200–0207 como applied, mas o UP nunca executou
 * nesta instância: db_describe_object('dossies_versoes') NÃO lista os campos do
 * selo (formato1_rev2 / versao_formato / legado) e a sonda MIGRATION_0207_
 * EXECUTADA não existe em logs_auditoria. A exclusão manual de registros na
 * _migrations (via painel Skip Cloud) foi RECUSADA pelo titular — por isso este
 * gatilho de código: uma rota one-time que aplica o MESMO padrão provado das
 * migrations 0015/0061/0124/0207 (fields.getByName → fields.add, app.save
 * SEMPRE, re-fetch pós-save que FALHA se não persistir), mais backfill legado
 * idempotente (Seção 8.2 da espec. — nunca atribui pergunta_id) e sonda
 * MIGRACAO_REVK2_EXECUTADA em logs_auditoria.
 *
 * IDEMPOTÊNCIA: a rota é segura para chamadas repetidas —
 *   1. campos já presentes → nenhum add (getByName decide);
 *   2. backfill só regrava registro que MUDOU;
 *   3. a sonda só é gravada quando o trabalho realmente acontece (marca
 *      executada=1); chamadas posteriores retornam executada=0 sem gravar log.
 *   (2ª execução não duplica campo, nem log, nem backfill.)
 *
 * NÃO ALTERA: nenhum hook, nenhuma outra coleção, nenhum dados_completos
 * (Beatek beatekteste2026 e Aurora t8zia1qyovt9cof preservadas — leitura apenas).
 * ZERO IA em todo o arquivo.
 *
 * JSVM (provas R-4/R-5/R-9/R-10): código literal DENTRO do callback; métodos
 * camelCase; leitura sem rows lança (try/catch sempre). Rotas de prova desta
 * família (Fase 1) respondem por GET e são executadas com ?r=N p/ evitar cache.
 *
 * Rota (somente leitura + efeito de schema one-time):
 *   GET /backend/v1/dossie/rev2-materializar   — materializa, backfilla, sonda
 */

routerAdd('GET', '/backend/v1/dossie/rev2-materializar', (e) => {
  const NOMES_SELO = ['formato1_rev2', 'versao_formato', 'legado']
  const out = {
    ok: true,
    marca: 'MIGRACAO_REVK2_PLANO_B',
    colecao: 'dossies_versoes',
    zero_ia: true,
    agora: new Date().toISOString(),
    campos_solicitados: NOMES_SELO.join(', '),
    adicionados: [],
    ja_presentes: [],
    re_fetch_ok: [],
    backfill: 0,
    executada: 0,
    idempotente: true,
  }

  try {
    const col = $app.findCollectionByNameOrId('dossies_versoes')

    // 1) ADD — getByName decide; só adiciona o que falta (padrão 0124/0207).
    for (let i = 0; i < NOMES_SELO.length; i++) {
      const nome = NOMES_SELO[i]
      let presente = false
      try {
        col.fields.getByName(nome)
        presente = true
      } catch (_) {
        presente = false
      }
      if (presente) {
        out.ja_presentes.push(nome)
        continue
      }
      if (nome === 'formato1_rev2' || nome === 'legado') {
        col.fields.add(new BoolField({ name: nome }))
      } else {
        // versao_formato: vazio/ausente = Rev.1 (regra de transição, Seção 8.1)
        col.fields.add(new TextField({ name: nome }))
      }
      out.adicionados.push(nome)
    }

    // 2) save SEMPRE — materializa a coleção no schema vivo mesmo sem adds.
    $app.save(col)

    // 3) PROVA DE PERSISTÊNCIA (re-fetch do banco): se qualquer campo do selo
    //    não persistiu, a rota FALHA AQUI (500) — nunca falha silenciosa.
    const colRe = $app.findCollectionByNameOrId('dossies_versoes')
    const faltando = []
    for (let r = 0; r < NOMES_SELO.length; r++) {
      try {
        colRe.fields.getByName(NOMES_SELO[r])
        out.re_fetch_ok.push(NOMES_SELO[r])
      } catch (_) {
        faltando.push(NOMES_SELO[r])
      }
    }
    if (faltando.length > 0) {
      out.ok = false
      out.erro =
        'RE_FETCH_FALHOU: campos não persistiram em dossies_versoes — ' + faltando.join(', ')
      return e.json(500, out)
    }

    // 4) BACKFILL LEGADO (Seção 8.2), idempotente — nunca atribui pergunta_id;
    //    só regrava registro que mudou (2ª execução: zero regravações).
    try {
      const recs = $app.findRecordsByFilter('dossies_versoes', '', '-created', 500, 0)
      for (let b = 0; b < recs.length; b++) {
        const rec = recs[b]
        let mudou = false
        if (!rec.get('legado')) {
          rec.set('legado', true)
          mudou = true
        }
        if (!rec.get('versao_formato')) {
          rec.set('versao_formato', 'formato1_rev1')
          mudou = true
        }
        if (rec.get('formato1_rev2') === undefined || rec.get('formato1_rev2') === null) {
          rec.set('formato1_rev2', false)
          mudou = true
        }
        if (mudou) {
          $app.save(rec)
          out.backfill++
        }
      }
    } catch (errBf) {
      console.log('[REVK2] backfill: ' + (errBf && errBf.message))
    }

    // 5) SONDA em logs_auditoria — só na execução que realmente trabalhou
    //    (campos adicionados OU backfill > 0). Chamadas repetidas NÃO gravam
    //    log novo (idempotência da sonda).
    if (out.adicionados.length > 0 || out.backfill > 0) {
      out.executada = 1
      try {
        const colLog = $app.findCollectionByNameOrId('logs_auditoria')
        let adminUser = null
        try {
          adminUser = $app.findFirstRecordByData('users', 'role', 'admin')
        } catch (_) {}
        if (adminUser) {
          const logRec = new Record(colLog)
          logRec.set('user', adminUser.id)
          logRec.set('action', 'MIGRACAO_REVK2_EXECUTADA')
          logRec.set('resource', 'dossies_versoes')
          logRec.set(
            'details',
            'Plano B executado em ' +
              out.agora +
              ' — adicionados: ' +
              (out.adicionados.length > 0 ? out.adicionados.join(', ') : '(nenhum)') +
              ' | já presentes: ' +
              (out.ja_presentes.length > 0 ? out.ja_presentes.join(', ') : '(nenhum)') +
              ' | backfill: ' +
              out.backfill +
              ' | re-fetch OK: ' +
              out.re_fetch_ok.join(','),
          )
          $app.save(logRec)
        }
      } catch (_) {
        // sonda nunca bloqueia a rota
      }
    }

    return e.json(200, out)
  } catch (errHook) {
    out.ok = false
    out.erro = String(errHook && errHook.message)
    console.log('[REVK2] erro na rota: ' + out.erro)
    return e.json(500, out)
  }
})
