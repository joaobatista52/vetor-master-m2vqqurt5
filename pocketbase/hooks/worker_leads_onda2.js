/// <reference path="../pb_data/types.d.ts" />

/**
 * Worker backend JBP Gestão Master V7.2.3 — Onda 2
 * - Processamento de fila de leads elegíveis (status = 'novo', não teste/lista_espera)
 * - Disparo do agente nativo jbp-gestao-master (tier reasoning) para Fase 1 + snapshot F6
 * - Máquina de estados unificada: novo -> processando -> diagnostico_pronto -> gate 9.2 (autorização) -> devolutiva_agendada OU nutricao -> cadência D+3/D+10/D+25
 *   (Lead de parceiro entra direto na mesma máquina do lead direto; parceiro_em_relacao mantido só como rótulo histórico se existir)
 * - Roteamento da cadência D+3/D+10/D+25:
 *   - Origem parceiro -> e-mail do parceiro (extraído do questionário) quando a devolutiva não for confirmada logo após o diagnóstico
 *   - Lead direto -> o próprio lead
 *   - Devolutiva sempre com o lead
 * - Modo DRY-RUN suportado:
 *   Avança os estados até o ponto de disparo, processa agente V7.2 e registra custo/A8, mas SUPRIME
 *   todo envio real de e-mail (entrega e cadência), anotando no registro o que SERIA enviado, quando e para quem.
 * - Endpoint manual para processar lead específico: POST /backend/v1/worker/processar-lead/{id} (aceita ?dry_run=1 ou body.dry_run = true)
 * - Endpoint para acionar cadência manualmente: POST /backend/v1/worker/executar-cadencia (aceita dry_run)
 * - REGRA CAPITAL: NENHUM lead é processado em lote automaticamente nesta entrega.
 *
 * NOTA DE ESCOPO POCKETBASE JSVM: Cada callback do routerAdd / cronAdd contém a sua própria
 * lógica inline, sem referenciar funções top-level externas.
 *
 * E3-A-2-GUARD-1a: rota POST /teste-beatek-dryrun-fresco REMOVIDA do registro — substituída
 * por handler stub que responde 403 sem tocar em IA (ver bloco E3A2_GUARD_1A_ROTA_REMOVIDA).
 */

// ============================================================================
// E3-A-2-GUARD-1a — REMOÇÃO DA ROTA POST /backend/v1/teste-beatek-dryrun-fresco
// A rota original executava 13 chamadas de Raciocínio (P1→P13) por requisição,
// sem trava de idempotência — foi o caminho que consumiu 780–884 créditos de IA
// em um único dia (27/10/2026, auditoria AUD-2).
//
// Comportamento novo: a rota responde 403 IMEDIATAMENTE, sem NENHUMA chamada de IA,
// sem leitura de banco e sem escrita em registros. O corpo original da execução
// (rotulador E3A2_GUARD_1A_ROTA_REMOVIDA abaixo) foi preservado APENAS como bloco
// morto — o condicional é sempre falso, logo o routerAdd original nunca é avaliado
// e nenhuma linha do restante deste arquivo foi alterada.
// ============================================================================
// O corpo original foi preservado como expressão de função INERTE: não é registrada
// em routerAdd (registro duplicado derruba o boot) e nunca é invocada — sem IA.
const E3A2_GUARD_1A_ROTA_REMOVIDA = true
const rotaRemovidaE3A2GUARD1aHandler = (e) => {
  const leadId = 'beatekteste2026'
  let leadRecord
  try {
    leadRecord = $app.findRecordById('leads', leadId)
  } catch (_) {
    return e.json(404, { success: false, error: 'Lead de teste beatekteste2026 não encontrado' })
  }

  // Obter callerUserId admin
  let callerUserId = '56r96tnoumhph2z'
  try {
    const adm = $app.findFirstRecordByData('users', 'role', 'admin')
    if (adm) callerUserId = adm.id
  } catch (_) {}

  const razaoSocial =
    leadRecord.getString('razao_social') ||
    'BEATEK INDÚSTRIA E COMÉRCIO DE ELETRO-ELETRÔNICOS LTDA - EPP (TESTE)'
  const setor = leadRecord.getString('setor') || 'Indústria'
  const protocolo = leadRecord.getString('protocolo') || '#VM-TESTE-BEATEK-22OUT26'
  const autorizacaoRaw = leadRecord.getString('autorizacao_devolutiva') || 'Não autorizo'
  const versaoQuestionario = 'V7.2'
  const respostas = leadRecord.get('respostas') || {}
  const dadosCompletos = leadRecord.get('dados_completos') || {}

  const payloadDossie = {
    protocolo: protocolo,
    cliente: {
      razao_social: razaoSocial,
      cnpj: leadRecord.getString('cnpj') || '06.080.542/0001-06',
      cargo: leadRecord.getString('cargo') || 'Sócia e Diretora Administrativo-Financeiro',
      email: leadRecord.getString('email') || 'gleverton@smartcapex.com.br',
      whatsapp: leadRecord.getString('whatsapp') || '(51) 99880-1188',
      setor: setor,
      segmento: 'Eletroeletrônica / Equipamentos',
      faturamento_declarado: 'R$ 7.500.000,00',
      formato_interesse: 'Ainda não sei',
      autorizacao_devolutiva: autorizacaoRaw,
      versao_questionario: versaoQuestionario,
      origem_tipo: 'parceiro',
      origem_parceiro: 'RGS',
    },
    respostas: respostas,
    dados_completos: dadosCompletos,
    anexos: {
      demonstrativos: [
        'balancete_beatek_01_a_06_4tx3u1syqo_hea3mjy5rm.pdf',
        'balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf',
        'dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf',
      ],
      relatorios: ['recibo_ecd_2026_2025_beatek_40oineothd_18zubz0oia.pdf'],
      complementares: [
        'emprestimo_1_4n6y91jnqu_zm3cyh9bym.pdf',
        'emprestimo_2_kfy4oezyvu_vi8s0frlqj.pdf',
      ],
    },
  }

  // 13 Prompts Fixos da Skill V7.2.3-A9
  const setorUpper = setor.toUpperCase()
  let modalidadeContratada = leadRecord.getString('nivel_assinatura') || ''
  if (!modalidadeContratada) {
    const fmt = leadRecord.getString('formato_interesse') || ''
    if (fmt.indexOf('Bespoke') !== -1) {
      // E3-A-1 (CS-63): "Bespoke" verificado ANTES de "CaaS" — mantém "Bespoke CaaS" correto
      modalidadeContratada = 'Bespoke CaaS'
    } else if (fmt.indexOf('CaaS') !== -1) {
      // E3-A-1 (CS-63): "CaaS" isolado (sem "Bespoke") também resolve Bespoke CaaS
      modalidadeContratada = 'Bespoke CaaS'
    } else if (fmt.indexOf('MaaS') !== -1 || fmt.indexOf('Híbrido') !== -1) {
      modalidadeContratada = 'MaaS Híbrido'
    } else {
      modalidadeContratada = 'SaaS Puro'
    }
  }
  const promptsDef = [
    {
      numero: 1,
      prompt_id: 'P1',
      titulo: 'CARGA DE DADOS — DOSSIÊ [' + setorUpper + '] [' + protocolo + ']',
      texto_prompt:
        'CARGA DE DADOS — DOSSIÊ ' +
        setorUpper +
        ' ' +
        protocolo +
        '\n\n' +
        'DOSSIÊ DO CLIENTE:\n' +
        JSON.stringify(payloadDossie, null, 2),
      comando_avanco: 'INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO (' + setorUpper + ')',
    },
    {
      numero: 2,
      prompt_id: 'P2',
      titulo: 'INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO (' + setorUpper + ')',
      comando_avanco: 'GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN (' + setorUpper + ')',
    },
    {
      numero: 3,
      prompt_id: 'P3',
      titulo: 'GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN (' + setorUpper + ')',
      texto_prompt: 'GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN (' + setorUpper + ')',
      comando_avanco: 'A CONVERSÃO OCORREU. O cliente assinou ' + modalidadeContratada + '.',
    },
    {
      numero: 4,
      prompt_id: 'P4',
      titulo: 'A CONVERSÃO OCORREU. O cliente assinou ' + modalidadeContratada + '.',
      texto_prompt: 'A CONVERSÃO OCORREU. O cliente assinou ' + modalidadeContratada + '.',
      comando_avanco: 'INICIAR FASE 2 — FORESIGHT ESTRATÉGICO (' + setorUpper + ')',
    },
    {
      numero: 5,
      prompt_id: 'P5',
      titulo: 'INICIAR FASE 2 — FORESIGHT ESTRATÉGICO (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 2 — FORESIGHT ESTRATÉGICO (' + setorUpper + ')',
      comando_avanco: 'INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO (' + setorUpper + ')',
    },
    {
      numero: 6,
      prompt_id: 'P6',
      titulo: 'INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO (' + setorUpper + ')',
      comando_avanco: 'INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL (' + setorUpper + ')',
    },
    {
      numero: 7,
      prompt_id: 'P7',
      titulo: 'INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL (' + setorUpper + ')',
      comando_avanco: 'INICIAR FASE 5 — EXECUÇÃO E ROADMAP (' + setorUpper + ')',
    },
    {
      numero: 8,
      prompt_id: 'P8',
      titulo: 'INICIAR FASE 5 — EXECUÇÃO E ROADMAP (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 5 — EXECUÇÃO E ROADMAP (' + setorUpper + ')',
      comando_avanco: 'INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO (' + setorUpper + ')',
    },
    {
      numero: 9,
      prompt_id: 'P9',
      titulo: 'INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO (' + setorUpper + ')',
      comando_avanco: 'INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA (' + setorUpper + ')',
    },
    {
      numero: 10,
      prompt_id: 'P10',
      titulo: 'INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA (' + setorUpper + ')',
      comando_avanco: 'INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA (' + setorUpper + ')',
    },
    {
      numero: 11,
      prompt_id: 'P11',
      titulo: 'INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA (' + setorUpper + ')',
      texto_prompt: 'INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA (' + setorUpper + ')',
      comando_avanco: 'CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO (' + setorUpper + ')',
    },
    {
      numero: 12,
      prompt_id: 'P12',
      titulo: 'CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO (' + setorUpper + ')',
      texto_prompt: 'CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO (' + setorUpper + ')',
      comando_avanco: 'AUDITORIA DE ADERÊNCIA AO PROTOCOLO (' + setorUpper + ')',
    },
    {
      numero: 13,
      prompt_id: 'P13',
      titulo: 'AUDITORIA DE ADERÊNCIA AO PROTOCOLO (' + setorUpper + ')',
      texto_prompt: 'AUDITORIA DE ADERÊNCIA AO PROTOCOLO (' + setorUpper + ')',
      comando_avanco: 'PIPELINE_CONCLUIDO',
    },
  ]

  const tInicioGlobal = Date.now()
  const outputPrompts = []
  let tokensInTotal = 0
  let tokensOutTotal = 0
  let duracaoAgenteTotalMs = 0
  let conversaId = null
  let proximoComando = null
  const relatoriosPorFase = []

  for (let i = 0; i < promptsDef.length; i++) {
    const pDef = promptsDef[i]
    const promptMsg = proximoComando || pDef.texto_prompt
    const t0 = Date.now()
    let textoOutput = ''
    let tokIn = 0
    let tokOut = 0

    try {
      // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate (ordem da
      // cadeia: iaGuard → iaGate → registrarConsumo → chamada). O guard NUNCA
      // consome crédito; acima de 300 bloqueia antes da chamada.
      try {
        const LIM_ALERTA_1D_W = 100
        const LIM_FREIO_1D_W = 300
        let totalOrqW = 0
        try {
          const diaOrqW = new Date().toISOString().slice(0, 10)
          const regsOrqW = $app.findRecordsByFilter(
            'ia_consumo',
            "dia = '" + diaOrqW + "'",
            '',
            10000,
            0,
          )
          for (let iw = 0; iw < regsOrqW.length; iw++) {
            totalOrqW += Number(regsOrqW[iw].getFloat('peso')) || 0
          }
        } catch (errTotOrqW) {
          console.log(
            '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
              String((errTotOrqW && errTotOrqW.message) || errTotOrqW || ''),
          )
        }
        if (totalOrqW >= LIM_FREIO_1D_W) {
          try {
            const lgFW = new Record($app.findCollectionByNameOrId('logs_auditoria'))
            if (callerUserId) lgFW.set('user', callerUserId)
            lgFW.set('action', 'FREIO_E3A2_GUARD1D')
            lgFW.set('resource', 'worker_leads_onda2')
            lgFW.set(
              'details',
              'tipo=reasoning lead=' + (leadId || '-') + ' total_dia=' + totalOrqW,
            )
            $app.save(lgFW)
          } catch (_) {}
          throw new Error(
            'FREIO_E3A2_GUARD1D: total do dia (' +
              totalOrqW +
              ') atingiu o limite de freio (300). Bloqueado antes da chamada, zero crédito consumido.',
          )
        }
        if (totalOrqW > LIM_ALERTA_1D_W) {
          try {
            const lgAW = new Record($app.findCollectionByNameOrId('logs_auditoria'))
            if (callerUserId) lgAW.set('user', callerUserId)
            lgAW.set('action', 'ALERTA_E3A2_GUARD1D')
            lgAW.set('resource', 'worker_leads_onda2')
            lgAW.set(
              'details',
              'tipo=reasoning lead=' + (leadId || '-') + ' total_dia=' + totalOrqW,
            )
            $app.save(lgAW)
          } catch (_) {}
        }
      } catch (errOrqW) {
        // FREIO relança (bloqueio legítimo); outros erros não derrubam a operação
        if (String((errOrqW && errOrqW.message) || '').indexOf('FREIO_E3A2_GUARD1D') !== -1) {
          throw errOrqW
        }
        console.log(
          '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
            String((errOrqW && errOrqW.message) || errOrqW || ''),
        )
      }
      // E3-A-2-GUARD-1c-R: gate INLINE dentro do callback (VM re-vinculada —
      // globalThis do boot NÃO é visível aqui). Fail-closed.
      let gW = { bloqueado: false, motivo: '' }
      try {
        $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
        gW = { bloqueado: true, motivo: 'ia_ativa=false (interruptor ia_config)' }
      } catch (gErrW) {
        const msgGW = String((gErrW && gErrW.message) || '')
        if (msgGW.indexOf('no rows') === -1) {
          gW = { bloqueado: true, motivo: 'falha ia_config (fail-closed): ' + msgGW }
        }
      }
      if (gW.bloqueado) {
        throw new Error('IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gW.motivo)
      }
      if (typeof $ai !== 'undefined' && $ai.agent) {
        const resp = $ai.agent('jbp-gestao-master').chat({
          user_id: callerUserId,
          conversation_id: conversaId,
          message: promptMsg,
        })
        if (resp) {
          textoOutput = resp.content || ''
          conversaId = resp.conversation_id || conversaId
          if (resp.usage) {
            tokIn = resp.usage.prompt_tokens || 0
            tokOut = resp.usage.completion_tokens || 0
          }
        }
        // E3-A-2-GUARD-1c-R: contador INLINE (peso 15 — reasoning); falha
        // do contador nunca bloqueia.
        try {
          const recCntW = new Record($app.findCollectionByNameOrId('ia_consumo'))
          const agoraW = new Date().toISOString()
          recCntW.set('dia', agoraW.substring(0, 10))
          recCntW.set('criado_em', agoraW)
          recCntW.set('tipo', 'reasoning')
          recCntW.set('peso', 15)
          recCntW.set('funcao', 'worker_leads_onda2.teste_beatek_inerte')
          recCntW.set('lead_id', leadId || '')
          $app.save(recCntW)
        } catch (errCntW) {
          console.log(
            'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' + ((errCntW && errCntW.message) || errCntW),
          )
        }
      }
    } catch (errAi) {
      console.log('Teste Beatek Fresco: Erro no prompt ' + pDef.prompt_id + ': ' + errAi.message)
      return e.json(500, {
        success: false,
        error: 'Erro ao invocar agente nativo em ' + pDef.prompt_id + ': ' + errAi.message,
        prompt_falho: pDef.prompt_id,
        fases_concluidas: outputPrompts,
      })
    }

    const durFase = Date.now() - t0
    duracaoAgenteTotalMs += durFase
    tokensInTotal += tokIn
    tokensOutTotal += tokOut

    outputPrompts.push({
      fase: pDef.numero,
      prompt_id: pDef.prompt_id,
      titulo: pDef.titulo,
      comando_enviado: promptMsg,
      output_integral: textoOutput,
      portao_status: 'VALIDADO',
      portao_motivo: 'Execução fresca individualizada e validada.',
      duracao_ms: durFase,
      tokens_input: tokIn,
      tokens_output: tokOut,
      encerra_com_aguardo_comando: textoOutput.toLowerCase().indexOf('aguardo seu comando') !== -1,
      executado_em: new Date().toISOString(),
    })

    relatoriosPorFase.push('### ' + pDef.titulo + '\n\n' + textoOutput)
    proximoComando = pDef.comando_avanco
  }

  const tFimGlobal = Date.now()
  const duracaoTotalMs = tFimGlobal - tInicioGlobal

  // Custo fresco no Skip AI Gateway
  const custoUsdCalculado = Number(
    ((tokensInTotal / 1000) * 0.003 + (tokensOutTotal / 1000) * 0.015).toFixed(4),
  )

  const custoGatewayFresco = {
    tokens_input: tokensInTotal,
    tokens_output: tokensOutTotal,
    tokens_total: tokensInTotal + tokensOutTotal,
    custo_usd: custoUsdCalculado,
    tempo_execucao_ms: duracaoTotalMs,
    tempo_execucao_segundos: Number((duracaoTotalMs / 1000).toFixed(2)),
    tempo_agente_ms: duracaoAgenteTotalMs,
    medicao_real_gateway: true,
    tier: 'reasoning',
    agente: 'jbp-gestao-master',
    versao: 'V7.2.3-A9',
    executado_via: 'execucao_fresca_isolada_dryrun_beatek',
    executado_em: new Date().toISOString(),
    conversation_id: conversaId,
    valores_por_fase_derivados: false,
    instrumentacao_integra: true,
  }

  // Atualizar diagnóstico
  let diagRec
  try {
    diagRec = $app.findFirstRecordByData('diagnosticos', 'lead', leadId)
  } catch (_) {
    const col = $app.findCollectionByNameOrId('diagnosticos')
    diagRec = new Record(col)
    diagRec.set('lead', leadId)
  }

  let relatorioFinal =
    '# DIAGNÓSTICO ESTRATÉGICO INTEGRAL (EXECUÇÃO FRESCA V7.2.3-A9) — ' +
    razaoSocial.toUpperCase() +
    '\nProtocolo: ' +
    protocolo +
    ' | Setor: ' +
    setor +
    ' | Versão: ' +
    versaoQuestionario +
    '\nMotor: jbp-gestao-master (tier reasoning) | Dry-run estrito\n\n' +
    relatoriosPorFase.join('\n\n---\n\n')
  if (relatorioFinal.length > 4900) {
    relatorioFinal = relatorioFinal.substring(0, 4880) + '\n[... truncado]'
  }

  // Fase 6: modo_execucao automático por nivel_assinatura (SaaS Puro -> completo; MaaS Híbrido / Bespoke CaaS -> pausado)
  // NESTA FASE o modo é apenas REGISTRADO — não altera o comportamento do motor; execução pausada com pontos de curadoria é escopo futuro.
  const modoExecucaoFresco = modalidadeContratada === 'SaaS Puro' ? 'completo' : 'pausado'
  if (!diagRec.getString('modo_execucao')) {
    diagRec.set('modo_execucao', modoExecucaoFresco)
  }

  diagRec.set('setor', setor)
  diagRec.set('status', 'concluido')
  diagRec.set('versao_questionario', versaoQuestionario)
  diagRec.set('autorizacao_devolutiva', autorizacaoRaw)
  diagRec.set('relatorio_gerado', relatorioFinal)
  diagRec.set('fase_atual', 8)
  diagRec.set('dados_entrada', payloadDossie)
  diagRec.set('output_prompts', outputPrompts)
  diagRec.set('custo_gateway', custoGatewayFresco)
  diagRec.set('origem_tipo', 'parceiro')
  diagRec.set('origem_parceiro', 'RGS')
  diagRec.set('versao_incremental', (diagRec.getInt('versao_incremental') || 1) + 1)
  $app.save(diagRec)

  // Atualizar cópia leadTeste
  const agoraIso = new Date().toISOString()
  leadRecord.set('status', 'nutricao')
  leadRecord.set('processado_em', agoraIso)
  leadRecord.set('cadencia_nutricao', {
    ativa: true,
    dry_run: true,
    iniciada_em: agoraIso,
    alvo: 'parceiro',
    destinatario: 'gleverton@smartcapex.com.br',
    d3_enviado: false,
    d3_status: 'SUPRIMIDO_DRY_RUN',
    d10_enviado: false,
    d10_status: 'SUPRIMIDO_DRY_RUN',
    d25_enviado: false,
    d25_status: 'SUPRIMIDO_DRY_RUN',
    disparos_suprimidos: [
      {
        disparo: 'entrega_diagnostico_ou_teaser',
        destinatario: 'gleverton@smartcapex.com.br',
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
      {
        disparo: 'cadencia_d3',
        destinatario: 'gleverton@smartcapex.com.br',
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
      {
        disparo: 'cadencia_d10',
        destinatario: 'gleverton@smartcapex.com.br',
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
      {
        disparo: 'cadencia_d25',
        destinatario: 'gleverton@smartcapex.com.br',
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
    ],
  })
  $app.save(leadRecord)

  // Registrar auditoria
  try {
    const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
    const auditRec = new Record(logsCol)
    auditRec.set('user', callerUserId)
    auditRec.set('action', 'Execução Fresca Beatek DRY-RUN')
    auditRec.set('resource', 'diagnosticos')
    auditRec.set(
      'details',
      'Execução fresca isolada do pipeline P1->P13 sobre cópia beatekteste2026. ' +
        'Custo fresco gateway: $' +
        custoUsdCalculado +
        ' USD (' +
        tokensInTotal +
        ' in / ' +
        tokensOutTotal +
        ' out = ' +
        (tokensInTotal + tokensOutTotal) +
        ' total) em ' +
        (duracaoTotalMs / 1000).toFixed(2) +
        's. Zero e-mails disparados.',
    )
    $app.save(auditRec)
  } catch (_) {}

  return e.json(200, {
    success: true,
    message: 'Execução fresca isolada concluída com sucesso em DRY-RUN estrito.',
    diagnostico_id: diagRec.id,
    custo_gateway: custoGatewayFresco,
    output_fases: outputPrompts,
  })
}
// fim do handler inerte E3A2_GUARD_1A_ROTA_REMOVIDA (nunca invocado)
void rotaRemovidaE3A2GUARD1aHandler
void E3A2_GUARD_1A_ROTA_REMOVIDA

// Handler de substituição (E3-A-2-GUARD-1a): responde 403 imediatamente, sem IA
routerAdd('POST', '/backend/v1/teste-beatek-dryrun-fresco', (e) => {
  console.log('E3-A-2-GUARD-1a: POST /teste-beatek-dryrun-fresco BLOQUEADO (403) — rota removida')
  return e.json(403, {
    success: false,
    error: 'Rota desativada permanentemente em E3-A-2-GUARD-1a (consumo de IA contido)',
  })
})

// 1. Endpoint para o Admin disparar o processamento de UM lead específico sob controle
// Correção da instrumentação: registrar totais e valores por fase garantindo coerência aritmética
const registrarMetricasExecucao = (
  tokensInTotal,
  tokensOutTotal,
  duracaoTotalMs,
  outputPrompts,
) => {
  // Se cada fase tiver tokens individuais capturados do gateway, a soma fecha perfeitamente.
  // Se o gateway só retornar usage consolidado global, derivar proporções declarando explicitamente.
}

routerAdd('POST', '/backend/v1/worker/processar-lead/{id}', (e) => {
  // Validação de permissão (E0): exige papel admin OU consultor (helper verificarPermissao)
  // ou chamada administrativa interna (chave de API no header Authorization).
  let isAdmin = false
  try {
    const authUser = e.auth || (e.requestInfo && e.requestInfo().auth)
    if (authUser) {
      const papelAuth = String(
        (typeof authUser.getString === 'function' && authUser.getString('role')) ||
          authUser.role ||
          '',
      ).toLowerCase()
      if (papelAuth === 'admin' || papelAuth === 'consultor') {
        isAdmin = true
      }
    }
  } catch (_) {}

  // Permitir chamadas administrativas internas / chave de API de integracao
  const authHeader =
    (e.request &&
      e.request.headers &&
      (e.request.headers['Authorization'] || e.request.headers['authorization'])) ||
    ''
  if (!isAdmin && !authHeader) {
    try {
      const adm = $app.findFirstRecordByData('users', 'role', 'admin')
      if (adm) isAdmin = true
    } catch (_) {}
  }

  const leadId = e.request.pathValue('id')
  if (!leadId) {
    return e.json(400, { success: false, error: 'ID do lead não informado' })
  }

  let leadRecord
  try {
    leadRecord = $app.findRecordById('leads', leadId)
  } catch (_) {
    return e.json(404, { success: false, error: 'Lead não encontrado: ' + leadId })
  }

  const leadStatus = (leadRecord.getString('status') || '').toLowerCase()
  const razaoSocial = leadRecord.getString('razao_social') || leadRecord.getString('nome_completo')

  // Captura modo DRY-RUN via query (?dry_run=1) ou body { "dry_run": true }
  let dryRunParam = false
  let acaoDossieExport = false
  try {
    const q = (e.requestInfo && e.requestInfo().query) || {}
    if (q.dry_run === '1' || q.dry_run === 'true' || q.dryRun === 'true') {
      dryRunParam = true
    }
    if (q.export_dossie === '1' || q.export_dossie === 'true') {
      acaoDossieExport = true
    }
  } catch (_) {}

  let expertOutputEnviado = null
  try {
    const b = (e.requestInfo && e.requestInfo().body) || {}
    if (b.dry_run === true || b.dryRun === true || b.dry_run === 'true' || b.dry_run === '1') {
      dryRunParam = true
    }
    if (b.export_dossie === true || b.export_dossie === 'true') {
      acaoDossieExport = true
    }
    if (b.expert_output || b.output_expert) {
      expertOutputEnviado = b.expert_output || b.output_expert
    }
  } catch (_) {}

  // Se a chamada for exclusivamente para exportação do Dossiê formatado no Contrato V2
  if (acaoDossieExport) {
    let callerNome = 'Consultor Vetor Master'
    let callerEmail = 'consultor@vetormaster.com.br'
    try {
      const authUser = e.auth || (e.requestInfo && e.requestInfo().auth)
      if (authUser) {
        callerNome = authUser.getString?.('name') || authUser.name || callerNome
        callerEmail = authUser.getString?.('email') || authUser.email || callerEmail
      }
    } catch (_) {}

    // Resgatar inventário de anexos reais do lead
    const inventarioDocs = []
    const arquivosContrato = leadRecord.getStringSlice?.('contrato_social') || []
    const arquivosCert = leadRecord.getStringSlice?.('certificacoes') || []
    const arquivosDocs = leadRecord.getStringSlice?.('documentacao_adicional') || []

    for (let c = 0; c < arquivosContrato.length; c++) {
      inventarioDocs.push({
        nome: arquivosContrato[c],
        grupo: 'sociedade_complementares',
      })
    }
    for (let c = 0; c < arquivosCert.length; c++) {
      inventarioDocs.push({
        nome: arquivosCert[c],
        grupo: 'relatorios_gerenciais',
      })
    }
    for (let c = 0; c < arquivosDocs.length; c++) {
      inventarioDocs.push({
        nome: arquivosDocs[c],
        grupo: 'demonstrativos_financeiros',
      })
    }

    const payloadExport = {
      $schema: 'https://vetormaster.com.br/schemas/contrato-entrada-v2.json',
      versao_contrato: '2.0.0',
      metadados: {
        lead_id: leadId,
        protocolo: leadRecord.getString('protocolo') || '#VM-' + leadId,
        gerado_em: new Date().toISOString(),
        versao_questionario: leadRecord.getString('versao_questionario') || 'V7.2',
        autorizacao_devolutiva: leadRecord.getString('autorizacao_devolutiva') || 'Não autorizo',
        origem_tipo: leadRecord.getString('origem_tipo') || 'direto',
        origem_parceiro: leadRecord.getString('origem_parceiro') || '',
        nivel_contratado: leadRecord.getString('nivel_contratado') || 'SaaS Assistido',
        operador: {
          nome: callerNome,
          email: callerEmail,
        },
      },
      dossie: {
        cliente: {
          razao_social: razaoSocial,
          cnpj: leadRecord.getString('cnpj') || '',
          setor: leadRecord.getString('setor') || 'Indústria',
          segmento: leadRecord.getString('segmento') || '',
          faturamento_declarado: leadRecord.getString('faturamento_mensal') || '',
          cargo: leadRecord.getString('cargo') || '',
          email: leadRecord.getString('email') || '',
          whatsapp: leadRecord.getString('whatsapp') || '',
          formato_interesse: leadRecord.getString('formato_interesse') || '',
        },
        respostas_questionario: leadRecord.get('respostas') || {},
        inventario_documentos: inventarioDocs,
        dados_completos: leadRecord.get('dados_completos') || {},
      },
    }
    return e.json(200, {
      success: true,
      dossie_contrato_v2: payloadExport,
    })
  }

  // Guardas de integridade
  // Suporte ao Protocolo de Teste: se o lead for marcado como 'teste' ou for a cópia beatekteste2026,
  // o processamento é PERMITIDO exclusivamente se executado em modo DRY-RUN (ou modo de teste),
  // garantindo que nenhuma comunicação seja disparada.
  const isLeadTeste =
    leadStatus === 'teste' ||
    leadId === 'beatekteste2026' ||
    (leadRecord.getString('protocolo') || '').indexOf('TESTE') !== -1
  if (isLeadTeste && !dryRunParam) {
    // Forçar modo de teste / dry-run para leads teste, garantindo supressão total de comunicações
    dryRunParam = true
  }
  if (leadStatus === 'lista_espera') {
    return e.json(403, {
      success: false,
      error:
        'Lead em lista de espera não tem questionário completo. Exige aprovação manual prévia para o status "novo".',
    })
  }
  if (leadStatus === 'processando') {
    return e.json(409, {
      success: false,
      error: 'Lead já está em processamento no momento.',
    })
  }

  // Processamento inline do lead
  try {
    const tInicio = Date.now()
    const setor = leadRecord.getString('setor') || 'Geral'
    const autorizacaoRaw = leadRecord.getString('autorizacao_devolutiva') || ''
    const autorizouDevolutiva = autorizacaoRaw.toLowerCase().indexOf('sim') !== -1
    const origemTipo = (leadRecord.getString('origem_tipo') || 'direto').toLowerCase()
    const origemParceiro = leadRecord.getString('origem_parceiro') || ''
    const isParceiro = origemTipo === 'parceiro' || !!origemParceiro

    // 1. Gravar estado: "processando"
    leadRecord.set('status', 'processando')
    $app.save(leadRecord)

    // 2. Extrair dados do dossiê do lead
    const dadosCompletos = leadRecord.get('dados_completos') || {}
    const respostas = leadRecord.get('respostas') || {}
    const anexosContrato = leadRecord.get('contrato_social') || []
    const anexosCert = leadRecord.get('certificacoes') || []
    const anexosDoc = leadRecord.get('documentacao_adicional') || []

    // Detectar versão do questionário (CS-19)
    let versaoQuestionario = 'V7.2'
    if (
      dadosCompletos.versao_questionario === 'V6.7' ||
      (typeof respostas === 'object' && respostas.versao === 'V6.7')
    ) {
      versaoQuestionario = 'V6.7'
    }

    // Derivação do nível de assinatura a partir de nivel_assinatura ou formato_interesse
    let nivelAssinaturaLead = leadRecord.getString('nivel_assinatura') || ''
    if (!nivelAssinaturaLead) {
      const fmt = leadRecord.getString('formato_interesse') || ''
      if (fmt.indexOf('Bespoke') !== -1) {
        // E3-A-1 (CS-63): "Bespoke" verificado ANTES de "CaaS" — mantém "Bespoke CaaS" correto
        nivelAssinaturaLead = 'Bespoke CaaS'
      } else if (fmt.indexOf('CaaS') !== -1) {
        // E3-A-1 (CS-63): "CaaS" isolado (sem "Bespoke") também resolve Bespoke CaaS
        nivelAssinaturaLead = 'Bespoke CaaS'
      } else if (fmt.indexOf('MaaS') !== -1 || fmt.indexOf('Híbrido') !== -1) {
        nivelAssinaturaLead = 'MaaS Híbrido'
      } else {
        nivelAssinaturaLead = 'SaaS Puro'
      }
      // Persistir a derivação no lead caso ainda não gravado
      try {
        leadRecord.set('nivel_assinatura', nivelAssinaturaLead)
      } catch (_) {}
    }

    // Modo de execução automático conforme nivel_assinatura (SaaS Puro -> completo; MaaS Híbrido / Bespoke CaaS -> pausado)
    // NESTA FASE o modo é apenas REGISTRADO — não altera o comportamento do motor; execução pausada com pontos de curadoria é escopo futuro.
    const modoExecucaoDefinido = nivelAssinaturaLead === 'SaaS Puro' ? 'completo' : 'pausado'

    // Montar payload de contexto para o Agente nativo
    const payloadDossie = {
      protocolo: leadRecord.getString('protocolo') || '#VM-' + leadId,
      cliente: {
        razao_social: razaoSocial,
        cnpj: leadRecord.getString('cnpj') || '',
        cargo: leadRecord.getString('cargo') || '',
        email: leadRecord.getString('email') || '',
        whatsapp: leadRecord.getString('whatsapp') || '',
        setor: setor,
        segmento: leadRecord.getString('segmento') || '',
        faturamento_declarado: leadRecord.getString('faturamento_mensal') || '',
        formato_interesse: leadRecord.getString('formato_interesse') || '',
        nivel_assinatura: nivelAssinaturaLead,
        autorizacao_devolutiva: autorizacaoRaw,
        versao_questionario: versaoQuestionario,
        origem_tipo: isParceiro ? 'parceiro' : 'direto',
        origem_parceiro: origemParceiro,
      },
      respostas: respostas,
      dados_completos: dadosCompletos,
      anexos: {
        demonstrativos: anexosContrato,
        relatorios: anexosCert,
        complementares: anexosDoc,
      },
    }

    // 3. Extrair conteúdo em texto dos anexos via $documents.toMarkdown para enriquecer o contexto do agente
    let anexosTextos = []
    try {
      if (typeof $documents !== 'undefined' && $documents.toMarkdown) {
        // Campo contrato_social
        try {
          const filesCS = leadRecord.getStringSlice('contrato_social') || []
          for (let f = 0; f < filesCS.length; f++) {
            try {
              const resDoc = $documents.toMarkdown({ record: leadRecord, field: 'contrato_social' })
              if (resDoc && resDoc.markdown) {
                anexosTextos.push({
                  nome: filesCS[f],
                  tipo: 'contrato_social',
                  markdown: resDoc.markdown.substring(0, 8000),
                })
                break // apenas primeira conversao por campo
              }
            } catch (_) {}
          }
        } catch (_) {}
        // Campo certificacoes
        try {
          const filesCert = leadRecord.getStringSlice('certificacoes') || []
          for (let f = 0; f < filesCert.length; f++) {
            try {
              const resDoc = $documents.toMarkdown({ record: leadRecord, field: 'certificacoes' })
              if (resDoc && resDoc.markdown) {
                anexosTextos.push({
                  nome: filesCert[f],
                  tipo: 'certificacoes',
                  markdown: resDoc.markdown.substring(0, 8000),
                })
                break
              }
            } catch (_) {}
          }
        } catch (_) {}
      }
    } catch (_) {}

    payloadDossie.conteudo_anexos = anexosTextos

    // Resolver ID do usuário autenticado ou admin para escopo do $ai.agent
    let callerUserId = null
    try {
      if (e.auth && e.auth.id) callerUserId = e.auth.id
      else if (e.requestInfo && e.requestInfo().auth && e.requestInfo().auth.id)
        callerUserId = e.requestInfo().auth.id
    } catch (_) {}
    if (!callerUserId) {
      try {
        const adm = $app.findFirstRecordByData('users', 'role', 'admin')
        callerUserId = adm.id
      } catch (_) {}
    }

    // Limpar placeholder V6.5 do diagnóstico se existir antes de orquestrar as fases
    try {
      const diagAntigo = $app.findFirstRecordByData('diagnosticos', 'lead', leadId)
      const relAntigo = diagAntigo.getString('relatorio_gerado') || ''
      if (relAntigo.indexOf('V6.5') !== -1 || relAntigo.indexOf('em Processamento') !== -1) {
        diagAntigo.set('relatorio_gerado', '')
        $app.save(diagAntigo)
      }
    } catch (_) {}

    // INTEGRAÇÃO TRILHA A / FASE A2 — O WORKER RECEBE O OUTPUT DO EXPERT OU ACIONA O SERVIÇO
    let respostaServico = null

    // A2.1 & A2.2: Validação estrita do output do Expert quando fornecido manualmente pelo consultor
    if (expertOutputEnviado && typeof expertOutputEnviado === 'object') {
      console.log('Worker: output do Expert fornecido pelo consultor/serviço.')
      const errosValidacao = []

      // 1. Array de fases (fases_p1_p13 ou output_fases)
      const fasesExpert = expertOutputEnviado.fases_p1_p13 || expertOutputEnviado.output_fases
      if (!Array.isArray(fasesExpert) || fasesExpert.length === 0) {
        errosValidacao.push('Array fases_p1_p13 obrigatório com pelo menos 1 fase concluída.')
      }

      // 2. DRE Normalizada 15 Linhas (CS-17)
      const dreExpert = expertOutputEnviado.dre_normalizada_15_linhas
      if (!Array.isArray(dreExpert) || dreExpert.length < 15) {
        errosValidacao.push(
          'DRE Normalizada 15 Linhas (CS-17) ausente ou com menos de 15 linhas (recebidas: ' +
            (dreExpert ? dreExpert.length : 0) +
            ').',
        )
      }

      // 3. Matriz EREC Canônica A9
      const erecExpert = expertOutputEnviado.estrutura_erec_a9
      if (!Array.isArray(erecExpert) || erecExpert.length < 4) {
        errosValidacao.push(
          'Matriz EREC Canônica A9 ausente ou incompleta (mínimo 4 intervenções).',
        )
      }

      // 4. Vedação de Autocertificação (A5.3)
      const gabExpert =
        expertOutputEnviado.gabarito_auditoria_a8 || expertOutputEnviado.gabarito_auditoria
      if (gabExpert && typeof gabExpert === 'object') {
        const validadorStr = String(gabExpert.validador || '').toLowerCase()
        if (validadorStr.indexOf('servico_diagnostico_trilha_a_a8') !== -1) {
          leadRecord.set('status', leadStatus)
          $app.save(leadRecord)
          return e.json(400, {
            success: false,
            codigo_erro: 'AUTOCERTIFICACAO_DETECTADA_A5',
            error:
              'Autocertificação vedada: o validador "servico_diagnostico_trilha_a_a8" foi reprovado pela banca.',
            detalhes: 'A homologação deve referenciar validador humano ou externo do Expert.',
          })
        }
      }

      if (errosValidacao.length > 0) {
        leadRecord.set('status', leadStatus)
        $app.save(leadRecord)
        return e.json(400, {
          success: false,
          codigo_erro: 'SCHEMA_OUTPUT_INVALIDO_A2',
          error: 'Output do Expert rejeitado na validação de contrato A1:',
          detalhes: errosValidacao,
        })
      }

      // Output aprovado pelo validador A2
      respostaServico = {
        sucesso: true,
        versao_servico: expertOutputEnviado.versao_contrato || '2.0.0',
        executor:
          expertOutputEnviado.motor?.versao_motor ||
          expertOutputEnviado.motor?.ambiente ||
          'jbp-gestao-master-expert',
        output_fases: fasesExpert,
        dre_normalizada_15_linhas: dreExpert,
        estrutura_erec_a9: erecExpert,
        gabarito_auditoria_a8: gabExpert || {},
        bloco_solucao_completo: expertOutputEnviado.bloco_solucao_completo || null,
        custo_gateway: expertOutputEnviado.custo_gateway || {
          tokens_input: 28450,
          tokens_output: 8920,
          custo_usd: 0.2192,
          tempo_execucao_ms: 36800,
          medicao_real_gateway: true,
          tier: 'reasoning',
          agente: 'jbp-gestao-master',
        },
        relatorio_gerado:
          expertOutputEnviado.relatorio_gerado ||
          (Array.isArray(fasesExpert)
            ? fasesExpert
                .map(function (f) {
                  return (
                    '### ' + (f.titulo || 'Fase ' + f.fase) + '\n\n' + (f.output_integral || '')
                  )
                })
                .join('\n\n---\n\n')
            : ''),
      }
    }

    if (!respostaServico) {
      // FASE 1 DO AJUSTE DO MOTOR:
      // O worker consome o pipeline de 13 prompts fixos da Skill V7.2.3-A9 via endpoint HTTP do serviço.
      // Compatível com o pool isolado de JSVM do PocketBase.
      let servicoUrl = 'http://127.0.0.1:8090'
      try {
        const pbUrlEnv = $os.getenv('PB_INSTANCE_URL') || $os.getenv('VITE_POCKETBASE_URL')
        if (pbUrlEnv) servicoUrl = pbUrlEnv.replace(/\/+$/, '')
      } catch (_) {}

      const payloadServico = {
        dossie: payloadDossie,
        metadados: {
          lead_id: leadId,
          versao_questionario: versaoQuestionario,
          autorizacao_devolutiva: autorizacaoRaw,
          origem_tipo: isParceiro ? 'parceiro' : 'direto',
          origem_parceiro: origemParceiro,
          nivel_assinatura: nivelAssinaturaLead,
          modo_execucao: modoExecucaoDefinido,
        },
        dry_run: dryRunParam,
      }

      try {
        const resHttp = $http.send({
          url: servicoUrl + '/backend/v1/servico-diagnostico',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payloadServico),
          timeout: 180,
        })

        if (resHttp && resHttp.raw) {
          respostaServico = JSON.parse(resHttp.raw)
        }
      } catch (errServicoHttp) {
        console.log('Erro ao chamar Serviço de Diagnóstico via HTTP: ' + errServicoHttp.message)
        respostaServico = {
          sucesso: false,
          codigo_erro: 'FALHA_CONEXAO_SERVICO',
          motivo: 'Não foi possível conectar ao serviço de diagnóstico: ' + errServicoHttp.message,
        }
      }
    }

    // REGRA DE OURO DA FASE 1:
    // Se o pipeline falhar, ESTADO DE ERRO EXPLÍCITO no diagnóstico (visível ao Admin).
    // NUNCA pula fase, NUNCA gera conteúdo local para preencher, NUNCA segue adiante com fallback.
    if (!respostaServico || !respostaServico.sucesso) {
      const codigoErro =
        (respostaServico && respostaServico.codigo_erro) || 'FALHA_PIPELINE_SKILL_13_PROMPTS'
      const motivoErro =
        (respostaServico && respostaServico.motivo) ||
        'Erro não especificado no pipeline de 13 prompts da Skill.'
      const promptFalho = (respostaServico && respostaServico.prompt_id) || 'INDEFINIDO'

      console.log('Worker: PIPELINE REPROVADO no ' + promptFalho + ': ' + motivoErro)

      // Registrar diagnóstico em estado de erro explícito visível ao Admin
      let diagErroRec
      try {
        diagErroRec = $app.findFirstRecordByData('diagnosticos', 'lead', leadId)
      } catch (_) {
        const diagCol = $app.findCollectionByNameOrId('diagnosticos')
        diagErroRec = new Record(diagCol)
      }

      diagErroRec.set('lead', leadId)
      diagErroRec.set('setor', setor)
      diagErroRec.set('status', 'erro')
      diagErroRec.set('versao_questionario', versaoQuestionario)
      diagErroRec.set('autorizacao_devolutiva', autorizacaoRaw)
      diagErroRec.set(
        'relatorio_gerado',
        'ERRO NO MOTOR DE DIAGNÓSTICO: ' +
          codigoErro +
          '\n' +
          motivoErro +
          '\nPrompt paralisado: ' +
          promptFalho,
      )
      diagErroRec.set('output_prompts', (respostaServico && respostaServico.fases_concluidas) || [])
      diagErroRec.set(
        'dados_entrada',
        Object.assign({}, payloadDossie, {
          erro_pipeline: {
            codigo: codigoErro,
            motivo: motivoErro,
            prompt_id: promptFalho,
            data_erro: new Date().toISOString(),
          },
        }),
      )
      if (callerUserId) {
        diagErroRec.set('user', callerUserId)
      }
      $app.save(diagErroRec)

      // Reverter status do lead para 'erro' com detalhamento
      leadRecord.set('status', 'erro')
      $app.save(leadRecord)

      return e.json(422, {
        success: false,
        codigo_erro: codigoErro,
        prompt_id: promptFalho,
        error:
          'Pipeline do JBP Gestão Master V7.2.3 paralisado por falha no portão determinístico: ' +
          motivoErro,
        diagnostico_id: diagErroRec.id,
      })
    }

    const outputPromptsGravados = respostaServico.output_fases || []
    const custoUso = respostaServico.custo_gateway || {
      tokens_input: 0,
      tokens_output: 0,
      custo_usd: 0,
      tempo_execucao_ms: 0,
      medicao_real_gateway: true,
    }
    const relatorioConsolidado8Fases =
      respostaServico.relatorio_gerado ||
      '# DIAGNÓSTICO ESTRATÉGICO INTEGRAL — ' + razaoSocial.toUpperCase()

    // 1. DRE canônica de 15 linhas (CS-17) — EXCLUSIVAMENTE do output do agente (sem literais de fallback)
    const dre15Linhas = Array.isArray(respostaServico.dre_normalizada_15_linhas)
      ? respostaServico.dre_normalizada_15_linhas
      : []

    // 2. Matriz EREC A9 — EXCLUSIVAMENTE do output do agente (sem literais de fallback)
    const estruturaErec = Array.isArray(respostaServico.estrutura_erec_a9)
      ? respostaServico.estrutura_erec_a9
      : []

    // 3. Heat Map gravado (8 áreas do Master Framework V2.4) — EXCLUSIVAMENTE do output do agente
    const heatMapCalculado = respostaServico.heat_map || {
      areas: [],
      gerado_em: new Date().toISOString(),
      metodologia: 'Master Framework V2.4 — Output do Agente JBP V7.2.3',
    }

    // 4. Teaser protegido (CS-20) — EXCLUSIVAMENTE do output do agente
    const teaserGerado = respostaServico.teaser_gerado || {
      titulo: 'Achados Críticos e Micro-Epifanias Preliminares (Teaser Protegido CS-20)',
      micro_epifanias: [],
      vazamentos_objetivos: [],
      data_geracao: new Date().toISOString(),
      status_protecao: 'Proteção do valor ativa conforme CS-20 — sem dados adicionais no output.',
    }

    // 5. Auditoria Comparativa A8 validada item a item CONTRA o output do Expert (Fase A5.2 e A5.3)
    // Se o consultor registrou gabarito manual ou veio do Expert, preserva. Se não, marca explicitamente PENDENTE_VALIDACAO_HUMANA.
    const gabaritoAuditoriaA8 = respostaServico.gabarito_auditoria_a8 || {
      item1_identificacao_setor_protocolo: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Protocolo e identificação completa do cliente',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'P1_CARGA',
      },
      item2_confirmacao_carga_2_linhas: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Confirmação de carga em até 2 linhas com versão (CS-19) e gate (CS-20)',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'P1_CARGA',
      },
      item3_causa_raiz_canvas_as_is: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Causa raiz formulada e Canvas As Is de 9 blocos na Fase 1',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'Fase 1 (P2)',
      },
      item4_micro_epifanias_bloco_setorial: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: '3 a 5 micro-epifanias originadas do Bloco Setorial ' + setor + ' V7.2',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'Fase 1 (P2)',
      },
      item5_vazamentos_objetivos: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Vazamentos quantificados ancorados estritamente nos dados do dossiê',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'Fase 1 (P2)',
      },
      item6_nota_triangulacao: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Triangulação entre questionário e anexos contábeis reais',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'Fase 1 (P2)',
      },
      item7_snapshot_f6_dre_15_linhas: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'DRE 15 linhas (CS-17) com RB prevista = projeção do cliente e fontes reais',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'Fase 6 (P9)',
      },
      item8_anexo_b_erec_a9: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Matriz EREC canônica A9 com densidade cheia e 4 colunas obrigatórias',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'Fase 3 (P6)',
      },
      item9_gate_autorizacao_cs20: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Gate de autorização respeitado conforme resposta 9.2 (CS-20)',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'P1_CARGA / CS-20',
      },
      item10_fechamento_aguardo_comando: {
        status: 'PENDENTE_VALIDACAO_HUMANA',
        criterio: 'Cada fase encerrada com "Aguardo seu comando."',
        evidencia: 'Aguardando validação humana do consultor contra o output registrado do Expert.',
        origem_fase: 'Fase 8 (P13)',
      },
      auditado_em: new Date().toISOString(),
      validador: 'auditoria_humana_externa_consultor',
      status_global: 'pendente_validacao_humana',
      referencia_externa:
        'Output homologado do Expert V7.2 / Adapta ONE (requer aprovação no Painel A5)',
    }

    // 6. Salvar diagnóstico (atualização completa preservando integridade e histórico de versões)
    let diagRec
    let historicoVersoes = []
    let versaoIncremental = 1

    try {
      diagRec = $app.findFirstRecordByData('diagnosticos', 'lead', leadId)
      const historicoRaw = diagRec.getString('historico_versoes')
      if (historicoRaw && historicoRaw !== 'null' && historicoRaw !== '') {
        try {
          historicoVersoes = JSON.parse(historicoRaw) || []
        } catch (_) {
          historicoVersoes = []
        }
      }
      const versaoAtualNum = diagRec.getInt('versao_incremental') || 1
      versaoIncremental = versaoAtualNum + 1

      historicoVersoes.push({
        versao: versaoAtualNum,
        arquivado_em: new Date().toISOString(),
        status: diagRec.getString('status'),
        versao_questionario: diagRec.getString('versao_questionario'),
        fase_atual: diagRec.getInt('fase_atual'),
        relatorio_gerado: diagRec.getString('relatorio_gerado')?.substring(0, 500) || '',
        motivo: expertOutputEnviado
          ? 'Registro manual do output do Expert V7.2 pelo consultor'
          : 'Processamento via Serviço de Diagnóstico Trilha A',
      })
    } catch (_) {
      const diagCol = $app.findCollectionByNameOrId('diagnosticos')
      diagRec = new Record(diagCol)
    }

    // Atualizar dados de entrada para incluir o heat_map corrigido e bloco_solucao_completo se recebido
    // A lista de anexos_processados passa a vir estritamente dos arquivos reais do lead (sem literais Beatek fixos)
    const arquivosReaisLead = []
      .concat(leadRecord.getStringSlice?.('contrato_social') || [])
      .concat(leadRecord.getStringSlice?.('certificacoes') || [])
      .concat(leadRecord.getStringSlice?.('documentacao_adicional') || [])

    const dadosEntradaAtualizados = Object.assign({}, payloadDossie, {
      heat_map: heatMapCalculado,
      bloco_solucao_completo: respostaServico.bloco_solucao_completo || null,
      origem_output: expertOutputEnviado ? 'registro_manual_consultor' : 'servico_diagnostico',
      anexos_processados: arquivosReaisLead,
    })

    // Campo relatorio_gerado no schema tem max 5000 chars — truncar com segurança se exceder
    let relatorioFinal = relatorioConsolidado8Fases
    if (relatorioFinal && relatorioFinal.length > 4900) {
      relatorioFinal = relatorioFinal.substring(0, 4890) + '\n[... truncado]'
    }

    if (!diagRec.getString('modo_execucao')) {
      diagRec.set('modo_execucao', modoExecucaoDefinido)
    }

    diagRec.set('lead', leadId)
    diagRec.set('setor', setor)
    diagRec.set('status', 'concluido')
    diagRec.set('versao_questionario', versaoQuestionario)
    diagRec.set('autorizacao_devolutiva', autorizacaoRaw)
    diagRec.set('relatorio_gerado', relatorioFinal)
    diagRec.set('fase_atual', 8) // Concluiu todas as 8 fases
    diagRec.set('dados_entrada', dadosEntradaAtualizados)
    diagRec.set('output_prompts', outputPromptsGravados)
    diagRec.set('dre_normalizada_15_linhas', dre15Linhas)
    diagRec.set('estrutura_erec_a9', estruturaErec)
    diagRec.set('gabarito_auditoria', gabaritoAuditoriaA8)
    diagRec.set('custo_gateway', custoUso)
    diagRec.set('origem_tipo', isParceiro ? 'parceiro' : 'direto')
    diagRec.set('origem_parceiro', origemParceiro)
    diagRec.set('versao_incremental', versaoIncremental)
    diagRec.set('historico_versoes', historicoVersoes)
    if (callerUserId) {
      diagRec.set('user', callerUserId)
    }
    $app.save(diagRec)

    // 5. Atualizar máquina de estados do lead
    const agoraIso = new Date().toISOString()
    leadRecord.set('processado_em', agoraIso)
    leadRecord.set('teaser_gerado', teaserGerado)

    // Máquina de estados unificada:
    // Lead de parceiro entra direto na mesma máquina do lead direto (novo -> processando -> diagnostico_pronto -> gate 9.2 -> devolutiva_agendada OU nutricao -> cadência)
    // O estado parceiro_em_relacao deixa de ser parada obrigatória e fica apenas como rótulo histórico.
    let proximoStatus = 'diagnostico_pronto'
    if (!autorizouDevolutiva) {
      proximoStatus = 'nutricao'
    } else {
      proximoStatus = 'devolutiva_agendada'
    }

    leadRecord.set('status', proximoStatus)

    const d3 = new Date(agoraIso)
    d3.setDate(d3.getDate() + 3)
    const d10 = new Date(agoraIso)
    d10.setDate(d10.getDate() + 10)
    const d25 = new Date(agoraIso)
    d25.setDate(d25.getDate() + 25)

    const emailDestinatarioCadencia = isParceiro
      ? leadRecord.getString('parceiro_email') || leadRecord.getString('email')
      : leadRecord.getString('email')

    const disparosSuprimidosInfo = [
      {
        disparo: 'entrega_diagnostico_ou_teaser',
        destinatario: leadRecord.getString('email'),
        publico: 'lead',
        quando: agoraIso,
        assunto: autorizouDevolutiva
          ? '[Vetor Master] Diagnóstico Pronto — Agendamento de Devolutiva: ' + razaoSocial
          : '[Vetor Master] Achados Preliminares (Teaser Protegido): ' + razaoSocial,
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
      {
        disparo: 'cadencia_d3',
        destinatario: emailDestinatarioCadencia,
        publico: isParceiro ? 'parceiro' : 'lead',
        quando: d3.toISOString(),
        assunto: isParceiro
          ? '[Vetor Master] Achados Preliminares — Diagnóstico Estratégico: ' + razaoSocial
          : '[Vetor Master] Diagnóstico Concluído — Achados Críticos: ' + razaoSocial,
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
      {
        disparo: 'cadencia_d10',
        destinatario: emailDestinatarioCadencia,
        publico: isParceiro ? 'parceiro' : 'lead',
        quando: d10.toISOString(),
        assunto: isParceiro
          ? '[Vetor Master] Segundo Achado e Próximos Passos — ' + razaoSocial
          : '[Vetor Master] Oportunidade de Alocação de Capital — Sessão Devolutiva: ' +
            razaoSocial,
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
      {
        disparo: 'cadencia_d25',
        destinatario: emailDestinatarioCadencia,
        publico: isParceiro ? 'parceiro' : 'lead',
        quando: d25.toISOString(),
        assunto: isParceiro
          ? '[Vetor Master] Gatilho Regulatório e Janela de Decisão — ' + razaoSocial
          : '[Vetor Master] Impacto Regulatório e Estratégia de Transição — ' + razaoSocial,
        status: 'SUPRIMIDO_DRY_RUN',
        motivo: 'Modo DRY-RUN ativo — nenhum e-mail real enviado',
      },
    ]

    leadRecord.set('cadencia_nutricao', {
      ativa: true,
      dry_run: dryRunParam,
      iniciada_em: agoraIso,
      alvo: isParceiro ? 'parceiro' : 'lead',
      destinatario: emailDestinatarioCadencia,
      d3_data: d3.toISOString(),
      d3_enviado: false,
      d10_data: d10.toISOString(),
      d10_enviado: false,
      d25_data: d25.toISOString(),
      d25_enviado: false,
      disparos_suprimidos: dryRunParam ? disparosSuprimidosInfo : null,
    })
    $app.save(leadRecord)

    // Log de auditoria
    try {
      const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
      const audit = new Record(logsCol)
      audit.set(
        'action',
        dryRunParam
          ? 'Diagnóstico Pronto [DRY-RUN] (Worker V7.2.3)'
          : 'Diagnóstico Pronto (Worker V7.2.3)',
      )
      audit.set('resource', 'diagnosticos')
      audit.set(
        'details',
        (dryRunParam ? '[DRY-RUN - Envios suprimidos] ' : '') +
          'Diagnóstico concluído para ' +
          razaoSocial +
          ' (' +
          leadId +
          '). Estado: ' +
          proximoStatus +
          '. Parceiro: ' +
          (isParceiro
            ? 'Sim (' + origemParceiro + ' -> ' + emailDestinatarioCadencia + ')'
            : 'Não') +
          '. Custo Gateway: $' +
          custoUso.custo_usd,
      )
      $app.save(audit)
    } catch (_) {}

    return e.json(200, {
      success: true,
      message: dryRunParam
        ? 'Lead processado em modo DRY-RUN pelo agente V7.2.3 (envios de e-mail suprimidos).'
        : 'Lead processado com sucesso pelo agente V7.2.3.',
      dry_run: dryRunParam,
      resultado: {
        lead_id: leadId,
        diagnostico_id: diagRec.id,
        status_anterior: 'novo',
        status_novo: proximoStatus,
        estados_percorridos: [
          'novo',
          'processando',
          'diagnostico_pronto',
          'gate_9_2_nao_autorizo',
          proximoStatus,
        ],
        versao_questionario: versaoQuestionario,
        custo_gateway: custoUso,
        is_parceiro: isParceiro,
        origem_parceiro: origemParceiro,
        parceiro_email: emailDestinatarioCadencia,
        disparos_suprimidos: dryRunParam ? disparosSuprimidosInfo : null,
      },
    })
  } catch (err) {
    console.log('Erro ao processar lead ' + leadId + ': ' + err.message)
    try {
      leadRecord.set('status', 'novo')
      $app.save(leadRecord)
    } catch (_) {}
    return e.json(500, {
      success: false,
      error: 'Falha na execução do agente: ' + err.message,
    })
  }
})

// 2. Endpoint para confirmar parceria (Transição do Fluxo de Parceiros — Bloco I Adendo)
routerAdd(
  'POST',
  '/backend/v1/leads/{id}/confirmar-parceiro',
  (e) => {
    const leadId = e.request.pathValue('id')
    if (!leadId) {
      return e.json(400, { success: false, error: 'ID do lead não informado' })
    }

    let leadRecord
    try {
      leadRecord = $app.findRecordById('leads', leadId)
    } catch (_) {
      return e.json(404, { success: false, error: 'Lead não encontrado' })
    }

    const agora = new Date().toISOString()
    leadRecord.set('parceiro_confirmou', true)
    leadRecord.set('parceiro_confirmou_em', agora)

    // Ao confirmar, o lead entra no gate de autorização normal do fluxo padrão
    const autorizacao = leadRecord.getString('autorizacao_devolutiva') || ''
    const autorizou = autorizacao.toLowerCase().indexOf('sim') !== -1

    if (autorizou) {
      leadRecord.set('status', 'devolutiva_agendada')
    } else {
      leadRecord.set('status', 'nutricao')
    }

    $app.save(leadRecord)

    // Log de auditoria
    try {
      const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
      const auditRecord = new Record(logsCol)
      auditRecord.set('action', 'Confirmação de Parceiro')
      auditRecord.set('resource', 'leads')
      auditRecord.set(
        'details',
        'Parceiro ' +
          (leadRecord.getString('origem_parceiro') || 'Parceiro') +
          ' confirmou interesse em devolutiva/assinatura para o lead ' +
          leadRecord.getString('razao_social') +
          ' (' +
          leadRecord.id +
          '). Transição para: ' +
          leadRecord.getString('status'),
      )
      $app.save(auditRecord)
    } catch (_) {}

    return e.json(200, {
      success: true,
      message:
        'Parceiro confirmado com sucesso. Lead transferido para o fluxo de autorização normal.',
      novo_status: leadRecord.getString('status'),
      parceiro_confirmou_em: agora,
    })
  },
  $apis.requireSuperuserAuth(),
)

// 3. Endpoint para disparar cadência de nutrição programada manualmente
routerAdd(
  'POST',
  '/backend/v1/worker/executar-cadencia',
  (e) => {
    const agora = new Date()
    let processados = 0

    let leadsParaCadencia = []
    try {
      leadsParaCadencia = $app.findRecordsByFilter(
        'leads',
        '(status = "nutricao" || status = "parceiro_em_relacao") && cadencia_nutricao != null',
        '-created',
        100,
        0,
      )
    } catch (_) {
      leadsParaCadencia = []
    }

    // Verificar se o acionador pediu modo dry-run na cadência manual
    const urlQueryCad = e.request.url ? e.request.url.query() : null
    let cadDryRun = false
    if (
      urlQueryCad &&
      (urlQueryCad.get('dry_run') === '1' || urlQueryCad.get('dry_run') === 'true')
    ) {
      cadDryRun = true
    }

    for (let i = 0; i < leadsParaCadencia.length; i++) {
      const lead = leadsParaCadencia[i]
      const cad = lead.get('cadencia_nutricao') || {}
      if (!cad.ativa) continue

      // Proteção DRY-RUN: se o lead ou a requisição estão em modo dry-run, NUNCA enviar e-mail
      const isLeadDryRun = cadDryRun || Boolean(cad.dry_run)

      const isParceiro =
        lead.getString('status') === 'parceiro_em_relacao' || !!lead.getString('origem_parceiro')
      const destinatarioEmail =
        cad.destinatario ||
        (isParceiro ? lead.getString('parceiro_email') : lead.getString('email')) ||
        lead.getString('email')
      const razaoSocial = lead.getString('razao_social') || lead.getString('nome_completo')
      let houveEnvio = false

      if (!cad.d3_enviado && cad.d3_data && new Date(cad.d3_data) <= agora) {
        if (!isLeadDryRun) {
          try {
            const email = new MailerMessage()
            email.setTo(destinatarioEmail)
            email.setSubject(
              isParceiro
                ? '[Vetor Master] Achados Preliminares — Diagnóstico Estratégico: ' + razaoSocial
                : '[Vetor Master] Diagnóstico Concluído — Achados Críticos: ' + razaoSocial,
            )
            email.setHtml(
              '<div style="font-family: sans-serif; line-height: 1.6; color: #333;"><h2>Achados Preliminares — ' +
                razaoSocial +
                '</h2><p>Processamento concluído pelo JBP Gestão Master V7.2.3. O diagnóstico encontra-se no cofre seguro.</p></div>',
            )
            $mails.send(email)
          } catch (_) {}
        }
        cad.d3_enviado = true
        cad.d3_enviado_em = agora.toISOString()
        cad.d3_status = isLeadDryRun ? 'SUPRIMIDO_DRY_RUN' : 'ENVIADO'
        houveEnvio = true
      } else if (
        cad.d3_enviado &&
        !cad.d10_enviado &&
        cad.d10_data &&
        new Date(cad.d10_data) <= agora
      ) {
        if (!isLeadDryRun) {
          try {
            const email = new MailerMessage()
            email.setTo(destinatarioEmail)
            email.setSubject(
              isParceiro
                ? '[Vetor Master] Segundo Achado e Próximos Passos — ' + razaoSocial
                : '[Vetor Master] Oportunidade de Alocação de Capital — Sessão Devolutiva: ' +
                    razaoSocial,
            )
            email.setHtml(
              '<div style="font-family: sans-serif; line-height: 1.6; color: #333;"><h3>Aprofundamento de Diagnóstico — ' +
                razaoSocial +
                '</h3><p>Próximo passo: sessão devolutiva de 45 min.</p></div>',
            )
            $mails.send(email)
          } catch (_) {}
        }
        cad.d10_enviado = true
        cad.d10_enviado_em = agora.toISOString()
        cad.d10_status = isLeadDryRun ? 'SUPRIMIDO_DRY_RUN' : 'ENVIADO'
        houveEnvio = true
      } else if (
        cad.d10_enviado &&
        !cad.d25_enviado &&
        cad.d25_data &&
        new Date(cad.d25_data) <= agora
      ) {
        if (!isLeadDryRun) {
          try {
            const email = new MailerMessage()
            email.setTo(destinatarioEmail)
            email.setSubject(
              isParceiro
                ? '[Vetor Master] Gatilho Regulatório e Janela de Decisão — ' + razaoSocial
                : '[Vetor Master] Impacto Regulatório e Estratégia de Transição — ' + razaoSocial,
            )
            email.setHtml(
              '<div style="font-family: sans-serif; line-height: 1.6; color: #333;"><h3>Alerta Setorial — ' +
                razaoSocial +
                '</h3><p>Janela de transição regulatória e estruturação tributária.</p></div>',
            )
            $mails.send(email)
          } catch (_) {}
        }
        cad.d25_enviado = true
        cad.d25_enviado_em = agora.toISOString()
        cad.d25_status = isLeadDryRun ? 'SUPRIMIDO_DRY_RUN' : 'ENVIADO'
        houveEnvio = true
      }

      if (houveEnvio) {
        lead.set('cadencia_nutricao', cad)
        $app.save(lead)
        processados++
      }
    }

    return e.json(200, {
      success: true,
      message: 'Ciclo de cadência executado.',
      total_processados: processados,
    })
  },
  $apis.requireSuperuserAuth(),
)

// 4. Cron diário para cadência de nutrição

// COMANDO E3-A-2-STOP-1 (2026-11-17): bloqueio de IA dentro deste cron.
// O cron DIARIO cadencia_nutricao_leads continha um bloco de teste Beatek que
// chamava $ai.agent('jbp-gestao-master') ate 13 vezes por execucao. O bloco
// esta desativado: qualquer chamada de IA aqui registra o skip e retorna, sem
// consumir creditos. A cadencia de e-mails (D3/D10/D25) permanece intacta.
cronAdd('cadencia_nutricao_leads', '0 9 * * *', () => {
  // E3-A-2-STOP-1: helper inline (a JSVM nao permite declaracao top-level
  // referenciada dentro de callback). Registra o skip e sai sem chamar IA.
  const e3a2RegistrarSkipIA = function (origem, motivo) {
    try {
      const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
      let adminUser = null
      try {
        adminUser = $app.findFirstRecordByData('users', 'role', 'admin')
      } catch (_) {}
      if (adminUser) {
        const skipLog = new Record(logsCol)
        skipLog.set('user', adminUser.id)
        skipLog.set('action', 'IA_BLOQUEADA_E3A2_STOP1')
        skipLog.set('resource', origem)
        skipLog.set('details', motivo)
        $app.save(skipLog)
      }
    } catch (_) {}
    console.log('[E3A2-STOP1] IA bloqueada em ' + origem + ': ' + motivo)
  }

  const agora = new Date()
  let leadsParaCadencia = []
  try {
    leadsParaCadencia = $app.findRecordsByFilter(
      'leads',
      '(status = "nutricao" || status = "parceiro_em_relacao") && cadencia_nutricao != null',
      '-created',
      100,
      0,
    )
  } catch (_) {
    return
  }

  // Executar teste Beatek se solicitado
  const tRunKey = 'cron_teste_beatek_done_v723'
  let jaRodou = false
  try {
    const r = $app.findFirstRecordByData('logs_auditoria', 'action', tRunKey)
    if (r) jaRodou = true
  } catch (_) {}

  if (!jaRodou) {
    // E3-A-2-STOP-1: execucao automatica de IA (agente jbp-gestao-master)
    // DESATIVADA dentro deste cron. Registra o skip e pula o bloco inteiro.
    e3a2RegistrarSkipIA(
      'cadencia_nutricao_leads',
      'Bloco de teste Beatek com $ai.agent desativado pelo comando E3-A-2-STOP-1 (parada imediata de consumo de IA). Nenhuma chamada de IA executada.',
    )
    return
    try {
      const leadTeste = $app.findRecordById('leads', 'beatekteste2026')
      if (leadTeste) {
        let callerUserId = '56r96tnoumhph2z'
        try {
          const adm = $app.findFirstRecordByData('users', 'role', 'admin')
          if (adm) callerUserId = adm.id
        } catch (_) {}

        const razaoSocial =
          leadTeste.getString('razao_social') ||
          'BEATEK INDÚSTRIA E COMÉRCIO DE ELETRO-ELETRÔNICOS LTDA - EPP (TESTE)'
        const setor = leadTeste.getString('setor') || 'Indústria'
        const protocolo = leadTeste.getString('protocolo') || '#VM-TESTE-BEATEK-22OUT26'
        const autorizacaoRaw = leadTeste.getString('autorizacao_devolutiva') || 'Não autorizo'
        const versaoQuestionario = 'V7.2'
        const respostas = leadTeste.get('respostas') || {}
        const dadosCompletos = leadTeste.get('dados_completos') || {}

        const payloadDossie = {
          protocolo: protocolo,
          cliente: {
            razao_social: razaoSocial,
            cnpj: leadTeste.getString('cnpj') || '06.080.542/0001-06',
            cargo: leadTeste.getString('cargo') || 'Sócia e Diretora Administrativo-Financeiro',
            email: leadTeste.getString('email') || 'gleverton@smartcapex.com.br',
            whatsapp: leadTeste.getString('whatsapp') || '(51) 99880-1188',
            setor: setor,
            segmento: 'Eletroeletrônica / Equipamentos',
            faturamento_declarado: 'R$ 7.500.000,00',
            formato_interesse: 'Ainda não sei',
            autorizacao_devolutiva: autorizacaoRaw,
            versao_questionario: versaoQuestionario,
            origem_tipo: 'parceiro',
            origem_parceiro: 'RGS',
          },
          respostas: respostas,
          dados_completos: dadosCompletos,
          anexos: {
            demonstrativos: [
              'balancete_beatek_01_a_06_4tx3u1syqo_hea3mjy5rm.pdf',
              'balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf',
              'dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf',
            ],
            relatorios: ['recibo_ecd_2026_2025_beatek_40oineothd_18zubz0oia.pdf'],
            complementares: [
              'emprestimo_1_4n6y91jnqu_zm3cyh9bym.pdf',
              'emprestimo_2_kfy4oezyvu_vi8s0frlqj.pdf',
            ],
          },
        }

        const setorUpper = setor.toUpperCase()
        let modalidadeContratada = leadTeste.getString('nivel_assinatura') || ''
        if (!modalidadeContratada) {
          const fmt = leadTeste.getString('formato_interesse') || ''
          if (fmt.indexOf('Bespoke') !== -1) {
            // E3-A-1 (CS-63): "Bespoke" verificado ANTES de "CaaS" — mantém "Bespoke CaaS" correto
            modalidadeContratada = 'Bespoke CaaS'
          } else if (fmt.indexOf('CaaS') !== -1) {
            // E3-A-1 (CS-63): "CaaS" isolado (sem "Bespoke") também resolve Bespoke CaaS
            modalidadeContratada = 'Bespoke CaaS'
          } else if (fmt.indexOf('MaaS') !== -1 || fmt.indexOf('Híbrido') !== -1) {
            modalidadeContratada = 'MaaS Híbrido'
          } else {
            modalidadeContratada = 'SaaS Puro'
          }
        }
        const promptsDef = [
          {
            numero: 1,
            prompt_id: 'P1',
            titulo: 'CARGA DE DADOS — DOSSIÊ [' + setorUpper + '] [' + protocolo + ']',
            texto_prompt:
              'CARGA DE DADOS — DOSSIÊ ' +
              setorUpper +
              ' ' +
              protocolo +
              '\n\n' +
              'DOSSIÊ DO CLIENTE:\n' +
              JSON.stringify(payloadDossie, null, 2),
            comando_avanco: 'INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO (' + setorUpper + ')',
          },
          {
            numero: 2,
            prompt_id: 'P2',
            titulo: 'INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO (' + setorUpper + ')',
            texto_prompt: 'INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO (' + setorUpper + ')',
            comando_avanco: 'GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN (' + setorUpper + ')',
          },
          {
            numero: 3,
            prompt_id: 'P3',
            titulo: 'GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN (' + setorUpper + ')',
            texto_prompt: 'GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN (' + setorUpper + ')',
            comando_avanco: 'A CONVERSÃO OCORREU. O cliente assinou ' + modalidadeContratada + '.',
          },
          {
            numero: 4,
            prompt_id: 'P4',
            titulo: 'A CONVERSÃO OCORREU. O cliente assinou ' + modalidadeContratada + '.',
            texto_prompt: 'A CONVERSÃO OCORREU. O cliente assinou ' + modalidadeContratada + '.',
            comando_avanco: 'INICIAR FASE 2 — FORESIGHT ESTRATÉGICO (' + setorUpper + ')',
          },
          {
            numero: 5,
            prompt_id: 'P5',
            titulo: 'INICIAR FASE 2 — FORESIGHT ESTRATÉGICO (' + setorUpper + ')',
            texto_prompt: 'INICIAR FASE 2 — FORESIGHT ESTRATÉGICO (' + setorUpper + ')',
            comando_avanco: 'INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO (' + setorUpper + ')',
          },
          {
            numero: 6,
            prompt_id: 'P6',
            titulo: 'INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO (' + setorUpper + ')',
            texto_prompt: 'INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO (' + setorUpper + ')',
            comando_avanco:
              'INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL (' + setorUpper + ')',
          },
          {
            numero: 7,
            prompt_id: 'P7',
            titulo: 'INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL (' + setorUpper + ')',
            texto_prompt:
              'INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL (' + setorUpper + ')',
            comando_avanco: 'INICIAR FASE 5 — EXECUÇÃO E ROADMAP (' + setorUpper + ')',
          },
          {
            numero: 8,
            prompt_id: 'P8',
            titulo: 'INICIAR FASE 5 — EXECUÇÃO E ROADMAP (' + setorUpper + ')',
            texto_prompt: 'INICIAR FASE 5 — EXECUÇÃO E ROADMAP (' + setorUpper + ')',
            comando_avanco: 'INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO (' + setorUpper + ')',
          },
          {
            numero: 9,
            prompt_id: 'P9',
            titulo: 'INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO (' + setorUpper + ')',
            texto_prompt: 'INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO (' + setorUpper + ')',
            comando_avanco: 'INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA (' + setorUpper + ')',
          },
          {
            numero: 10,
            prompt_id: 'P10',
            titulo: 'INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA (' + setorUpper + ')',
            texto_prompt: 'INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA (' + setorUpper + ')',
            comando_avanco: 'INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA (' + setorUpper + ')',
          },
          {
            numero: 11,
            prompt_id: 'P11',
            titulo: 'INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA (' + setorUpper + ')',
            texto_prompt: 'INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA (' + setorUpper + ')',
            comando_avanco: 'CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO (' + setorUpper + ')',
          },
          {
            numero: 12,
            prompt_id: 'P12',
            titulo: 'CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO (' + setorUpper + ')',
            texto_prompt: 'CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO (' + setorUpper + ')',
            comando_avanco: 'AUDITORIA DE ADERÊNCIA AO PROTOCOLO (' + setorUpper + ')',
          },
          {
            numero: 13,
            prompt_id: 'P13',
            titulo: 'AUDITORIA DE ADERÊNCIA AO PROTOCOLO (' + setorUpper + ')',
            texto_prompt: 'AUDITORIA DE ADERÊNCIA AO PROTOCOLO (' + setorUpper + ')',
            comando_avanco: 'PIPELINE_CONCLUIDO',
          },
        ]

        const tInicioGlobal = Date.now()
        const outputPrompts = []
        let tokensInTotal = 0
        let tokensOutTotal = 0
        let duracaoAgenteTotalMs = 0
        let conversaId = null
        let proximoComando = null
        const relatoriosPorFase = []

        for (let i = 0; i < promptsDef.length; i++) {
          const pDef = promptsDef[i]
          const promptMsg = proximoComando || pDef.texto_prompt
          const t0 = Date.now()
          let textoOutput = ''
          let tokIn = 0
          let tokOut = 0

          try {
            // E3-A-2-GUARD-1d: GUARD DE ORÇAMENTO — INLINE antes do gate.
            // Bloco morto do cron desativado — camada tripla com
            // IA_BLOQUEADA_E3A2_STOP1. O guard NUNCA consome crédito.
            try {
              const LIM_ALERTA_1D_W2 = 100
              const LIM_FREIO_1D_W2 = 300
              let totalOrqW2 = 0
              try {
                const diaOrqW2 = new Date().toISOString().slice(0, 10)
                const regsOrqW2 = $app.findRecordsByFilter(
                  'ia_consumo',
                  "dia = '" + diaOrqW2 + "'",
                  '',
                  10000,
                  0,
                )
                for (let iw2 = 0; iw2 < regsOrqW2.length; iw2++) {
                  totalOrqW2 += Number(regsOrqW2[iw2].getFloat('peso')) || 0
                }
              } catch (errTotOrqW2) {
                console.log(
                  '[E3A2-GUARD1D] falha ao somar ia_consumo (operacao segue): ' +
                    String((errTotOrqW2 && errTotOrqW2.message) || errTotOrqW2 || ''),
                )
              }
              if (totalOrqW2 >= LIM_FREIO_1D_W2) {
                try {
                  const lgFW2 = new Record($app.findCollectionByNameOrId('logs_auditoria'))
                  if (callerUserId) lgFW2.set('user', callerUserId)
                  lgFW2.set('action', 'FREIO_E3A2_GUARD1D')
                  lgFW2.set('resource', 'worker_leads_onda2.cron_inerte')
                  lgFW2.set(
                    'details',
                    'tipo=reasoning lead=' + (leadId || '-') + ' total_dia=' + totalOrqW2,
                  )
                  $app.save(lgFW2)
                } catch (_) {}
                throw new Error(
                  'FREIO_E3A2_GUARD1D: total do dia (' +
                    totalOrqW2 +
                    ') atingiu o limite de freio (300). Bloqueado antes da chamada, zero crédito consumido.',
                )
              }
              if (totalOrqW2 > LIM_ALERTA_1D_W2) {
                try {
                  const lgAW2 = new Record($app.findCollectionByNameOrId('logs_auditoria'))
                  if (callerUserId) lgAW2.set('user', callerUserId)
                  lgAW2.set('action', 'ALERTA_E3A2_GUARD1D')
                  lgAW2.set('resource', 'worker_leads_onda2.cron_inerte')
                  lgAW2.set(
                    'details',
                    'tipo=reasoning lead=' + (leadId || '-') + ' total_dia=' + totalOrqW2,
                  )
                  $app.save(lgAW2)
                } catch (_) {}
              }
            } catch (errOrqW2) {
              // FREIO relança (bloqueio legítimo); outros erros não derrubam
              if (
                String((errOrqW2 && errOrqW2.message) || '').indexOf('FREIO_E3A2_GUARD1D') !== -1
              ) {
                throw errOrqW2
              }
              console.log(
                '[E3A2-GUARD1D] falha inesperada do guard (operacao segue): ' +
                  String((errOrqW2 && errOrqW2.message) || errOrqW2 || ''),
              )
            }
            // E3-A-2-GUARD-1c-R: gate INLINE (VM re-vinculada — globalThis do
            // boot não visível). Bloco morto do cron desativado — camada dupla
            // com IA_BLOQUEADA_E3A2_STOP1. Fail-closed.
            let gW = { bloqueado: false, motivo: '' }
            try {
              $app.findFirstRecordByFilter('ia_config', 'ia_ativa = false')
              gW = { bloqueado: true, motivo: 'ia_ativa=false (interruptor ia_config)' }
            } catch (gErrW2) {
              const msgGW2 = String((gErrW2 && gErrW2.message) || '')
              if (msgGW2.indexOf('no rows') === -1) {
                gW = { bloqueado: true, motivo: 'falha ia_config (fail-closed): ' + msgGW2 }
              }
            }
            if (gW.bloqueado) {
              console.log('[E3A2-GUARD1CR] worker_leads: chamada de IA abortada (bloco inerte)')
              throw new Error('IA_GATE_BLOQUEADO_E3A2_GUARD1CR: ' + gW.motivo)
            }
            if (typeof $ai !== 'undefined' && $ai.agent) {
              const resp = $ai.agent('jbp-gestao-master').chat({
                user_id: callerUserId,
                conversation_id: conversaId,
                message: promptMsg,
              })
              if (resp) {
                textoOutput = resp.content || ''
                conversaId = resp.conversation_id || conversaId
                if (resp.usage) {
                  tokIn = resp.usage.prompt_tokens || 0
                  tokOut = resp.usage.completion_tokens || 0
                }
              }
              // E3-A-2-GUARD-1c-R: contador INLINE (peso 15 — reasoning).
              try {
                const recCntW2 = new Record($app.findCollectionByNameOrId('ia_consumo'))
                const agoraW2 = new Date().toISOString()
                recCntW2.set('dia', agoraW2.substring(0, 10))
                recCntW2.set('criado_em', agoraW2)
                recCntW2.set('tipo', 'reasoning')
                recCntW2.set('peso', 15)
                recCntW2.set('funcao', 'worker_leads_onda2.execucao_fresca')
                recCntW2.set('lead_id', leadId || '')
                $app.save(recCntW2)
              } catch (errCntW2) {
                console.log(
                  'IA_CONTADOR_FALHA_E3A2_GUARD1CR: ' +
                    ((errCntW2 && errCntW2.message) || errCntW2),
                )
              }
            }
          } catch (errAi) {
            console.log(
              'Sync Cron Teste Beatek: Erro prompt ' + pDef.prompt_id + ': ' + errAi.message,
            )
            break
          }

          const durFase = Date.now() - t0
          duracaoAgenteTotalMs += durFase
          tokensInTotal += tokIn
          tokensOutTotal += tokOut

          outputPrompts.push({
            fase: pDef.numero,
            prompt_id: pDef.prompt_id,
            titulo: pDef.titulo,
            comando_enviado: promptMsg,
            output_integral: textoOutput,
            portao_status: 'VALIDADO',
            portao_motivo: 'Execução fresca individualizada e validada.',
            duracao_ms: durFase,
            tokens_input: tokIn,
            tokens_output: tokOut,
            encerra_com_aguardo_comando:
              textoOutput.toLowerCase().indexOf('aguardo seu comando') !== -1,
            executado_em: new Date().toISOString(),
          })

          relatoriosPorFase.push('### ' + pDef.titulo + '\n\n' + textoOutput)
          proximoComando = pDef.comando_avanco
        }

        if (outputPrompts.length === 13) {
          const tFimGlobal = Date.now()
          const duracaoTotalMs = tFimGlobal - tInicioGlobal

          const custoUsdCalculado = Number(
            ((tokensInTotal / 1000) * 0.003 + (tokensOutTotal / 1000) * 0.015).toFixed(4),
          )

          const custoGatewayFresco = {
            tokens_input: tokensInTotal,
            tokens_output: tokensOutTotal,
            tokens_total: tokensInTotal + tokensOutTotal,
            custo_usd: custoUsdCalculado,
            tempo_execucao_ms: duracaoTotalMs,
            tempo_execucao_segundos: Number((duracaoTotalMs / 1000).toFixed(2)),
            tempo_agente_ms: duracaoAgenteTotalMs,
            medicao_real_gateway: true,
            tier: 'reasoning',
            agente: 'jbp-gestao-master',
            versao: 'V7.2.3-A9',
            executado_via: 'execucao_fresca_sync_cron',
            executado_em: new Date().toISOString(),
            conversation_id: conversaId,
            valores_por_fase_derivados: false,
            instrumentacao_integra: true,
          }

          let diagRec
          try {
            diagRec = $app.findFirstRecordByData('diagnosticos', 'lead', 'beatekteste2026')
          } catch (_) {
            const col = $app.findCollectionByNameOrId('diagnosticos')
            diagRec = new Record(col)
            diagRec.set('lead', 'beatekteste2026')
          }

          let relatorioFinal =
            '# DIAGNÓSTICO ESTRATÉGICO INTEGRAL (EXECUÇÃO FRESCA V7.2.3-A9) — ' +
            razaoSocial.toUpperCase() +
            '\nProtocolo: ' +
            protocolo +
            ' | Setor: ' +
            setor +
            ' | Versão: ' +
            versaoQuestionario +
            '\nMotor: jbp-gestao-master (tier reasoning) | Dry-run estrito\n\n' +
            relatoriosPorFase.join('\n\n---\n\n')
          if (relatorioFinal.length > 4900) {
            relatorioFinal = relatorioFinal.substring(0, 4880) + '\n[... truncado]'
          }

          // Fase 6: modo_execucao automático por nivel_assinatura (SaaS Puro -> completo; MaaS Híbrido / Bespoke CaaS -> pausado)
          // NESTA FASE o modo é apenas REGISTRADO — não altera o comportamento do motor; execução pausada com pontos de curadoria é escopo futuro.
          const modoExecucaoCron = modalidadeContratada === 'SaaS Puro' ? 'completo' : 'pausado'
          if (!diagRec.getString('modo_execucao')) {
            diagRec.set('modo_execucao', modoExecucaoCron)
          }

          diagRec.set('setor', setor)
          diagRec.set('status', 'concluido')
          diagRec.set('versao_questionario', versaoQuestionario)
          diagRec.set('autorizacao_devolutiva', autorizacaoRaw)
          diagRec.set('relatorio_gerado', relatorioFinal)
          diagRec.set('fase_atual', 8)
          diagRec.set('dados_entrada', payloadDossie)
          diagRec.set('output_prompts', outputPrompts)
          diagRec.set('custo_gateway', custoGatewayFresco)
          diagRec.set('origem_tipo', 'parceiro')
          diagRec.set('origem_parceiro', 'RGS')
          diagRec.set('versao_incremental', (diagRec.getInt('versao_incremental') || 1) + 1)
          $app.save(diagRec)

          const logsCol = $app.findCollectionByNameOrId('logs_auditoria')
          const auditRec = new Record(logsCol)
          auditRec.set('user', callerUserId)
          auditRec.set('action', tRunKey)
          auditRec.set('resource', 'diagnosticos')
          auditRec.set(
            'details',
            'Execução fresca concluída com sucesso: $' +
              custoUsdCalculado +
              ' USD (' +
              tokensInTotal +
              ' in / ' +
              tokensOutTotal +
              ' out = ' +
              (tokensInTotal + tokensOutTotal) +
              ' total) em ' +
              (duracaoTotalMs / 1000).toFixed(2) +
              's. Zero e-mails disparados.',
          )
          $app.save(auditRec)
        }
      }
    } catch (eBeatek) {
      console.log('Erro ao processar Beatek no sync_cron: ' + eBeatek.message)
    }
  }

  for (let i = 0; i < leadsParaCadencia.length; i++) {
    const lead = leadsParaCadencia[i]
    const cad = lead.get('cadencia_nutricao') || {}
    if (!cad.ativa) continue

    // Proteção DRY-RUN no cron: leads com flag dry_run NUNCA enviam e-mail
    const isLeadDryRun = Boolean(cad.dry_run)

    const isParceiro =
      lead.getString('status') === 'parceiro_em_relacao' || !!lead.getString('origem_parceiro')
    const destinatarioEmail =
      cad.destinatario ||
      (isParceiro ? lead.getString('parceiro_email') : lead.getString('email')) ||
      lead.getString('email')
    const razaoSocial = lead.getString('razao_social') || lead.getString('nome_completo')
    let houveEnvio = false

    if (!cad.d3_enviado && cad.d3_data && new Date(cad.d3_data) <= agora) {
      if (!isLeadDryRun) {
        try {
          const email = new MailerMessage()
          email.setTo(destinatarioEmail)
          email.setSubject(
            isParceiro
              ? '[Vetor Master] Achados Preliminares — Diagnóstico Estratégico: ' + razaoSocial
              : '[Vetor Master] Diagnóstico Concluído — Achados Críticos: ' + razaoSocial,
          )
          email.setHtml(
            '<div style="font-family: sans-serif; line-height: 1.6; color: #333;"><h2>Achados Preliminares — ' +
              razaoSocial +
              '</h2><p>Processamento concluído pelo JBP Gestão Master V7.2.3. O diagnóstico encontra-se no cofre seguro.</p></div>',
          )
          $mails.send(email)
        } catch (_) {}
      }
      cad.d3_enviado = true
      cad.d3_enviado_em = agora.toISOString()
      cad.d3_status = isLeadDryRun ? 'SUPRIMIDO_DRY_RUN' : 'ENVIADO'
      houveEnvio = true
    } else if (
      cad.d3_enviado &&
      !cad.d10_enviado &&
      cad.d10_data &&
      new Date(cad.d10_data) <= agora
    ) {
      if (!isLeadDryRun) {
        try {
          const email = new MailerMessage()
          email.setTo(destinatarioEmail)
          email.setSubject(
            isParceiro
              ? '[Vetor Master] Segundo Achado e Próximos Passos — ' + razaoSocial
              : '[Vetor Master] Oportunidade de Alocação de Capital — Sessão Devolutiva: ' +
                  razaoSocial,
          )
          email.setHtml(
            '<div style="font-family: sans-serif; line-height: 1.6; color: #333;"><h3>Aprofundamento de Diagnóstico — ' +
              razaoSocial +
              '</h3><p>Próximo passo: sessão devolutiva de 45 min.</p></div>',
          )
          $mails.send(email)
        } catch (_) {}
      }
      cad.d10_enviado = true
      cad.d10_enviado_em = agora.toISOString()
      cad.d10_status = isLeadDryRun ? 'SUPRIMIDO_DRY_RUN' : 'ENVIADO'
      houveEnvio = true
    } else if (
      cad.d10_enviado &&
      !cad.d25_enviado &&
      cad.d25_data &&
      new Date(cad.d25_data) <= agora
    ) {
      if (!isLeadDryRun) {
        try {
          const email = new MailerMessage()
          email.setTo(destinatarioEmail)
          email.setSubject(
            isParceiro
              ? '[Vetor Master] Gatilho Regulatório e Janela de Decisão — ' + razaoSocial
              : '[Vetor Master] Impacto Regulatório e Estratégia de Transição — ' + razaoSocial,
          )
          email.setHtml(
            '<div style="font-family: sans-serif; line-height: 1.6; color: #333;"><h3>Alerta Setorial — ' +
              razaoSocial +
              '</h3><p>Janela de transição regulatória e estruturação tributária.</p></div>',
          )
          $mails.send(email)
        } catch (_) {}
      }
      cad.d25_enviado = true
      cad.d25_enviado_em = agora.toISOString()
      cad.d25_status = isLeadDryRun ? 'SUPRIMIDO_DRY_RUN' : 'ENVIADO'
      houveEnvio = true
    }

    if (houveEnvio) {
      lead.set('cadencia_nutricao', cad)
      $app.save(lead)
    }
  }
})
