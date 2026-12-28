/// <reference lib="dom" />
/**
 * 0217 — PORTAL DA LEAD: regras de API da coleção `leads` (Fase 2-A).
 *
 * BUG: o redirecionamento pós-login nunca achava a lead porque listRule só
 * admitia admin/consultor — a busca por e-mail de um usuário comum levava 403
 * (catch em src/lib/pos-auth.ts → null → /app). A viewRule estava vazia
 * ('' = pública, resquício da 0062), o que também era um furo de leitura.
 *
 * Nova matriz de regras:
 *  - list/view: admin OU consultor (integral, como já era) OU usuário
 *    autenticado cujo e-mail de autenticação é IGUAL ao campo `email` da lead.
 *  - update: admin (integral, como já era) OU usuário-lead restrito aos campos
 *    de pagamento do comprovante — todos os outros 45 campos ficam travados
 *    via @request.body.X:changed = false (anexarComprovante envia apenas
 *    pagamento_comprovante, pagamento_status, pagamento_anexado_em e
 *    pagamento_motivo_recusa — src/services/pagamento.ts).
 *  - create/delete: inalterados (admin).
 *  - Coleções Beatek e Aurora (dossiês) NÃO são tocadas.
 *
 * Idempotente: só muta regras da coleção `leads`; em banco vazio a coleção
 * existe (criada na 0041) e não há registros para afetar.
 */
migrate(
  (app) => {
    // Campos que o usuário-lead NÃO pode alterar: todo o resto da coleção
    // (inclui os campos de pagamento exclusivos do admin: valor_pago_diagnostico,
    // data_pagamento, pagamento_origem_credito, pagamento_estado_anterior,
    // pagamento_confirmado_em).
    const CAMPOS_BLOQUEADOS_LEAD = [
      'protocolo',
      'origem',
      'origem_tipo',
      'status',
      'autorizacao_devolutiva',
      'formato_interesse',
      'nome_completo',
      'razao_social',
      'cnpj',
      'cargo',
      'email',
      'whatsapp',
      'setor',
      'segmento',
      'faturamento_mensal',
      'plano_interesse',
      'responsavel_envio',
      'dados_completos',
      'site_lead_id',
      'site_created',
      'site_updated',
      'synced_at',
      'respostas',
      'membro_fundador',
      'checkpoint_valido_ate',
      'origem_parceiro',
      'parceiro_confirmou',
      'parceiro_confirmou_em',
      'parceiro_email',
      'processado_em',
      'data_devolutiva',
      'teaser_gerado',
      'cadencia_nutricao',
      'consentimento_lgpd',
      'nivel_assinatura',
      'valor_contratado',
      'data_conversao',
      'valor_pago_diagnostico',
      'data_pagamento',
      'pagamento_origem_credito',
      'pagamento_estado_anterior',
      'pagamento_confirmado_em',
    ]

    const regraDonoLeitura =
      "(@request.auth.id != '' && @request.auth.email != '' && email = @request.auth.email)"

    // Trava de valor: o usuário-lead só pode mover pagamento_status para
    // 'aguardando_confirmacao' (nunca auto-promover a confirmado/isento).
    // NOTA: campos file NÃO fazem parte do @request.body (uploads são avaliados
    // separadamente pelo PocketBase) — por isso contrato_social/certificacoes/
    // documentacao_adicional não podem ser travados por regra (:changed/:isset
    // sobre campo file invalida a expressão inteira). Ressalva documentada no
    // relatório: o usuário-lead poderia teoricamente anexar esses 3 arquivos na
    // PRÓPRIA lead (dados dele); campos de pagamento sensíveis seguem travados.
    const travaStatus =
      "(@request.body.pagamento_status:isset = false || @request.body.pagamento_status = 'aguardando_confirmacao')"

    const regraDonoUpdate =
      "(@request.auth.id != '' && @request.auth.email != '' && email = @request.auth.email" +
      ' && ' +
      travaStatus +
      ' && ' +
      CAMPOS_BLOQUEADOS_LEAD.map((c) => '@request.body.' + c + ':changed = false').join(' && ') +
      ')'

    const col = app.findCollectionByNameOrId('leads')
    col.listRule =
      "@request.auth.role = 'admin' || @request.auth.role = 'consultor' || " + regraDonoLeitura
    col.viewRule =
      "@request.auth.role = 'admin' || @request.auth.role = 'consultor' || " + regraDonoLeitura
    col.updateRule = "@request.auth.role = 'admin' || " + regraDonoUpdate
    // create/delete e createRule permanecem como estão (admin) — nada a fazer.
    app.save(col)

    const depois = app.findCollectionByNameOrId('leads')
    console.log('[0217] leads.listRule   =', depois.listRule)
    console.log('[0217] leads.viewRule   =', depois.viewRule)
    console.log('[0217] leads.updateRule =', depois.updateRule)
  },
  (app) => {
    // Reverte para o estado anterior (0104/0062): list admin||consultor,
    // view pública, update admin.
    const col = app.findCollectionByNameOrId('leads')
    col.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'consultor'"
    col.viewRule = ''
    col.updateRule = "@request.auth.role = 'admin'"
    app.save(col)
  },
)
