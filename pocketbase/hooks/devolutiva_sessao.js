/// <reference path="../pb_data/types.d.ts" />

/**
 * Fase 2-A — BLOCO 2, PARTE 1: acesso do lead à devolutiva.
 *
 * Rota autenticada que condiciona a devolutiva ao pagamento do Diagnóstico
 * Estratégico e grava a sessão de devolutiva vinculada ao lead:
 *   POST /backend/v1/devolutiva/sessao
 *     body: { lead_id?: string }  — sem lead_id, resolve o lead pelo e-mail
 *     do usuário autenticado (mesma regra da tela pós-portão).
 *
 * Regra de acesso (fail-closed):
 *   pagamento_status = 'confirmado' → origem_acesso = 'pagamento_confirmado'
 *   pagamento_status = 'isento'     → origem_acesso = 'isento'
 *   qualquer outro estado (aguardando_comprovante, aguardando_confirmacao,
 *   recusado, vazio) → 403, devolve o status de pagamento para a tela exibir,
 *   e NÃO grava sessão.
 *
 * A conversa em si usa o agente nativo existente via consultor_digital_onda2.js
 * (rota /backend/v1/consultor/chat) — nada de endpoint de chat artesanal novo.
 * A sessão de devolutiva é o registro de apoio para as partes 2 (conversão na
 * devolutiva) e 3 (pacote completo pós-conversão).
 *
 * Beatek e Aurora (avô honrado): nenhum registro delas é lido/alterado aqui
 * além da leitura do status de pagamento — pendente não gera sessão.
 */

routerAdd(
  'POST',
  '/backend/v1/devolutiva/sessao',
  (e) => {
    // Auth resolve em qualquer versão do PocketBase (e.authRecord não existe aqui).
    const authUser = e.auth || (e.requestInfo && e.requestInfo().auth) || null
    if (!authUser) {
      return e.json(401, { success: false, error: 'Faça login para acessar sua devolutiva.' })
    }

    let body = {}
    try {
      body = e.requestInfo().body || {}
    } catch (_) {
      body = {}
    }

    const leadIdInformado = (body.lead_id || '').toString().trim()

    // ── Resolve o lead: informado (valida dono) ou pelo e-mail do usuário ──
    let lead = null
    try {
      if (leadIdInformado) {
        lead = $app.findRecordById('leads', leadIdInformado)
        // Só aceita lead cujo e-mail corresponde ao usuário autenticado.
        if (
          String(lead.getString('email') || '').toLowerCase() !==
          String(authUser.email() || '').toLowerCase()
        ) {
          return e.json(403, {
            success: false,
            error: 'Esta devolutiva pertence a outro acesso.',
          })
        }
      } else {
        lead = $app.findFirstRecordByFilter(
          'leads',
          "email = '" + String(authUser.email() || '').replace(/'/g, "\\'") + "'",
          '-created',
        )
      }
    } catch (errLead) {
      return e.json(404, {
        success: false,
        error: 'Não encontramos um diagnóstico vinculado a este acesso.',
      })
    }

    if (!lead) {
      return e.json(404, {
        success: false,
        error: 'Não encontramos um diagnóstico vinculado a este acesso.',
      })
    }

    // ── Gate de pagamento: apenas 'confirmado' ou 'isento' liberam ──
    const statusPagamento = String(lead.getString('pagamento_status') || '')
    const liberado = statusPagamento === 'confirmado' || statusPagamento === 'isento'

    if (!liberado) {
      // NÃO grava sessão — o lead vê o status do pagamento no lugar.
      return e.json(403, {
        success: false,
        acesso: 'pendente',
        pagamento_status: statusPagamento,
        error:
          statusPagamento === 'recusado'
            ? 'O comprovante enviado foi recusado. Reenvie o arquivo correto para liberar sua devolutiva.'
            : statusPagamento === 'aguardando_confirmacao'
              ? 'Comprovante recebido — em análise pela nossa equipe. Sua devolutiva abre assim que o pagamento for confirmado.'
              : 'Pagamento pendente. Anexe o comprovante para que nossa equipe confirme e libere sua devolutiva.',
      })
    }

    const origemAcesso = statusPagamento === 'confirmado' ? 'pagamento_confirmado' : 'isento'
    const setorLead = String(lead.getString('setor') || '')

    // ── Grava/garante a sessão de devolutiva (um registro por lead) ──
    let sessao = null
    try {
      sessao = $app.findFirstRecordByFilter('devolutiva_sessoes', "lead = '" + lead.id + "'")
    } catch (_) {
      sessao = null
    }

    let criada = false
    if (!sessao) {
      try {
        const colSessao = $app.findCollectionByNameOrId('devolutiva_sessoes')
        sessao = new Record(colSessao)
        sessao.set('lead', lead.id)
        sessao.set('setor', setorLead)
        sessao.set('origem_acesso', origemAcesso)
        sessao.set('iniciada_em', new Date().toISOString())
        sessao.set('status', 'em_andamento')
        $app.save(sessao)
        criada = true
        try {
          const lg = new Record($app.findCollectionByNameOrId('logs_auditoria'))
          lg.set('user', authUser.id)
          lg.set('action', 'DEVOLUTIVA_SESSAO_INICIADA')
          lg.set('resource', 'devolutiva_sessao')
          lg.set('details', 'lead=' + lead.id + ' setor=' + setorLead + ' origem=' + origemAcesso)
          $app.save(lg)
        } catch (_) {}
      } catch (errSessao) {
        console.log(
          '[devolutiva/sessao] falha ao gravar sessão (lead segue liberado): ' +
            String((errSessao && errSessao.message) || errSessao || ''),
        )
      }
    }

    return e.json(200, {
      success: true,
      acesso: 'liberado',
      origem_acesso: origemAcesso,
      pagamento_status: statusPagamento,
      sessao_criada: criada,
      sessao_id: sessao ? sessao.id : '',
      sessao_status: sessao ? sessao.getString('status') : '',
      lead_id: lead.id,
      setor: setorLead,
      // Nome do agente nativo do setor para o front iniciar a conversa
      // (agente único já existente — nenhum endpoint novo de chat).
      agente: 'jbp-gestao-master',
    })
  },
  $apis.requireAuth(),
)
