/// <reference path="../pb_data/types.d.ts" />

/**
 * ROTA DE PROVA — Fase 2-A, Bloco 2, parte 2: GATE de conversão na devolutiva.
 * Padrão das rotas one-time do projeto (prova_cta_disparo_transicao.js):
 * guarda por token via env PROVA_RECONSTRUCAO_TOKEN (mesma das outras provas).
 *
 * Executa, em UMA chamada, a prova completa do gate fail-closed com dados
 * TRANSITÓRIOS (nenhuma lead real, Beatek e Aurora intocadas):
 *   1. Cria lead de teste (origem_tipo='teste', e-mail descartável da prova).
 *   2. Tenta criar conversão SEM sessão de devolutiva → gate DEVE RECUSAR
 *      (BadRequestError) + evidência em logs_auditoria.
 *   3. Grava sessão de devolutiva (origem_acesso='isento', fluxo real do botão
 *      Marcar isento) para a mesma lead.
 *   4. Tenta criar conversão de novo → DEVE PASSAR e gravar o vínculo
 *      devolutiva_sessao (migration 0216) apontando para a sessão.
 *   5. LIMPEZA: apaga conversão, sessão e lead da prova. A evidência de
 *      auditoria (logs_auditoria) permanece — é a trilha da prova.
 *
 * GET /backend/v1/prova/fase2a/gate   (sem escrita fora do escopo da prova)
 */

routerAdd('GET', '/backend/v1/prova/fase2a/gate', (e) => {
  // ---------- guarda por token (padrão das rotas one-time) ----------
  try {
    const esperado = $os.getenv('PROVA_RECONSTRUCAO_TOKEN') || ''
    const recebido = e.request.url.query().get('token') || ''
    if (esperado && recebido !== esperado) {
      return e.json(403, { ok: false, erro: 'TOKEN_INVALIDO' })
    }
  } catch (errGuard) {
    return e.json(403, { ok: false, erro: 'GUARDA_FALHOU', detalhe: String(errGuard) })
  }

  const stamp = new Date()
    .toISOString()
    .replace(/[^0-9]/g, '')
    .slice(0, 14)
  let leadProva = null
  let sessaoProva = null
  let convProva = null
  const limpeza = { lead: false, sessao: false, conversao: false, erro: '' }
  const resultado = {
    ok: false,
    recusada_sem_sessao: { esperado: true, obtido: false, mensagem: '' },
    liberada_com_sessao: {
      esperado: true,
      obtido: false,
      conversao_id: '',
      vinculo_gravado: false,
      sessao_id_vinculo: '',
    },
    evidencia_logs: [],
    limpeza: limpeza,
  }

  function usuarioAuditoria() {
    try {
      return $app.findFirstRecordByFilter('users', "email = 'svc-pipeline@vetormaster.com.br'").id
    } catch (_) {
      try {
        return $app.findFirstRecordByFilter('users', 'role = "admin"').id
      } catch (__) {
        return null
      }
    }
  }

  function logsDaProva(leadId) {
    const saida = []
    try {
      const lgs = $app.findRecordsByFilter(
        'logs_auditoria',
        "resource = '" + leadId + "'",
        '-created',
        10,
        0,
      )
      for (let i = 0; i < lgs.length; i++) {
        saida.push({
          action: String(lgs[i].get('action') || ''),
          details: String(lgs[i].get('details') || '').substring(0, 300),
          created: String(lgs[i].get('created') || ''),
        })
      }
    } catch (_) {}
    return saida
  }

  try {
    // ---------- 1. lead de teste transitória ----------
    const colLeads = $app.findCollectionByNameOrId('leads')
    leadProva = new Record(colLeads)
    leadProva.set('protocolo', '#VM-PROVA-GATE-' + stamp)
    leadProva.set('origem', 'Prova Fase 2-A (transitória)')
    leadProva.set('origem_tipo', 'teste')
    leadProva.set('status', 'novo')
    leadProva.set('email', 'prova-gate-' + stamp + '@vetormaster-teste.local')
    leadProva.set('nome_completo', 'Lead de prova do gate (transitória)')
    leadProva.set('razao_social', 'Empresa de prova do gate')
    leadProva.set('setor', 'Serviços Profissionais')
    leadProva.set('consentimento_lgpd', false)
    $app.save(leadProva)

    // ---------- 2. conversão SEM sessão → gate DEVE RECUSAR ----------
    try {
      const colConv = $app.findCollectionByNameOrId('conversoes')
      const convSemSessao = new Record(colConv)
      convSemSessao.set('lead', leadProva.id)
      convSemSessao.set('nivel', 'SaaS Puro')
      convSemSessao.set('valor', 0)
      convSemSessao.set('fase_origem', 'pos_devolutiva')
      $app.save(convSemSessao)
      // Se chegou aqui, o gate FALHOU (não recusou): apaga o registro e marca.
      try {
        $app.delete(convSemSessao)
      } catch (_) {}
      resultado.recusada_sem_sessao.obtido = false
      resultado.recusada_sem_sessao.mensagem =
        'FALHA DO GATE: conversão foi gravada sem sessão de devolutiva.'
    } catch (errRecusa) {
      resultado.recusada_sem_sessao.obtido = true
      resultado.recusada_sem_sessao.mensagem = String(
        (errRecusa && errRecusa.message) || errRecusa || '',
      ).substring(0, 400)
    }

    // ---------- 3. sessão de devolutiva (fluxo real do botão Marcar isento) ----------
    const colSess = $app.findCollectionByNameOrId('devolutiva_sessoes')
    sessaoProva = new Record(colSess)
    sessaoProva.set('lead', leadProva.id)
    sessaoProva.set('setor', 'Serviços Profissionais')
    sessaoProva.set('origem_acesso', 'isento')
    sessaoProva.set('iniciada_em', new Date().toISOString())
    sessaoProva.set('status', 'em_andamento')
    $app.save(sessaoProva)

    // ---------- 4. conversão COM sessão entregue → DEVE PASSAR com vínculo ----------
    try {
      const colConv2 = $app.findCollectionByNameOrId('conversoes')
      convProva = new Record(colConv2)
      convProva.set('lead', leadProva.id)
      convProva.set('nivel', 'SaaS Puro')
      convProva.set('valor', 0)
      convProva.set('fase_origem', 'pos_devolutiva')
      $app.save(convProva)

      let convRelida = null
      try {
        convRelida = $app.findRecordById('conversoes', convProva.id)
      } catch (_) {
        convRelida = convProva
      }
      const vinculo = String(convRelida.get('devolutiva_sessao') || '')
      resultado.liberada_com_sessao.obtido = true
      resultado.liberada_com_sessao.conversao_id = convProva.id
      resultado.liberada_com_sessao.vinculo_gravado =
        vinculo !== '' && vinculo === String(sessaoProva.id)
      resultado.liberada_com_sessao.sessao_id_vinculo = vinculo
    } catch (errLiberada) {
      resultado.liberada_com_sessao.obtido = false
      resultado.liberada_com_sessao.mensagem_erro = String(
        (errLiberada && errLiberada.message) || errLiberada || '',
      ).substring(0, 400)
    }

    resultado.evidencia_logs = logsDaProva(leadProva.id)
    resultado.ok =
      resultado.recusada_sem_sessao.obtido === true &&
      resultado.liberada_com_sessao.obtido === true &&
      resultado.liberada_com_sessao.vinculo_gravado === true
  } catch (errGeral) {
    resultado.erro_geral = String((errGeral && errGeral.message) || errGeral || '').substring(
      0,
      400,
    )
  }

  // ---------- 5. LIMPEZA (sempre): conversão → sessão → lead ----------
  try {
    if (convProva && convProva.id) {
      $app.delete($app.findRecordById('conversoes', convProva.id))
      limpeza.conversao = true
    }
  } catch (errC1) {
    limpeza.erro += 'conv:' + String((errC1 && errC1.message) || errC1 || '') + '; '
  }
  try {
    if (sessaoProva && sessaoProva.id) {
      $app.delete($app.findRecordById('devolutiva_sessoes', sessaoProva.id))
      limpeza.sessao = true
    }
  } catch (errC2) {
    limpeza.erro += 'sessao:' + String((errC2 && errC2.message) || errC2 || '') + '; '
  }
  try {
    if (leadProva && leadProva.id) {
      $app.delete($app.findRecordById('leads', leadProva.id))
      limpeza.lead = true
    }
  } catch (errC3) {
    limpeza.erro += 'lead:' + String((errC3 && errC3.message) || errC3 || '') + '; '
  }
  resultado.limpeza = limpeza

  return e.json(200, resultado)
})
