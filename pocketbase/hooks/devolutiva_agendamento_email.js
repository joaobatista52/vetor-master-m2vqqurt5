/// <reference path="../pb_data/types.d.ts" />

/**
 * Fase 2-A — E-mail automático de devolutiva agendada / reagendada.
 *
 * Disparado quando a lead passa a status 'devolutiva_agendada' (criação ou
 * atualização). Se a lead JÁ estava nesse status e a data mudou, o e-mail diz
 * que a devolutiva foi REAGENDADA. Inclui data/hora em pt-BR (fuso
 * America/Sao_Paulo) e o link da reunião (leads.link_reuniao), se preenchido,
 * como link clicável.
 *
 * TOLERANTE A FALHA: qualquer erro do envio é apenas LOGADO (logs_auditoria +
 * log do hook) — NUNCA impede o agendamento de ser gravado. O e-mail parte
 * SEMPRE depois do save (onRecordAfter*Success), então o registro já está
 * persistido quando o disparo acontece.
 *
 * JSVM PocketBase (memória do projeto, provas R-9/R-10/R-11): TODO o código —
 * inclusive helpers — vai INLINE dentro de cada callback. Declaração top-level
 * não entra no callback (ReferenceError). Métodos camelCase; sem require.
 * $mails.send + MailerMessage = mesmo mecanismo da cadência de nutrição
 * (worker_leads_onda2.js).
 */

onRecordAfterCreateSuccess((e) => {
  try {
    var lead = e.record
    if (String(lead.getString('status') || '') !== 'devolutiva_agendada') return e.next()

    // ── Helpers inline (JSVM: nada de top-level) ──
    var formatarData = function (iso) {
      try {
        var d = new Date(iso)
        if (isNaN(d.getTime())) return String(iso || 'data a confirmar')
        var pad = function (n) {
          return n < 10 ? '0' + n : '' + n
        }
        var meses = [
          'janeiro',
          'fevereiro',
          'março',
          'abril',
          'maio',
          'junho',
          'julho',
          'agosto',
          'setembro',
          'outubro',
          'novembro',
          'dezembro',
        ]
        // Fuso America/Sao_Paulo (UTC-3, horário de Brasília).
        var utcMs = d.getTime() + d.getTimezoneOffset() * 60000
        var sp = new Date(utcMs - 3 * 3600 * 1000)
        var diasSemana = [
          'domingo',
          'segunda-feira',
          'terça-feira',
          'quarta-feira',
          'quinta-feira',
          'sexta-feira',
          'sábado',
        ]
        return (
          diasSemana[sp.getUTCDay()] +
          ', ' +
          sp.getUTCDate() +
          ' de ' +
          meses[sp.getUTCMonth()] +
          ' de ' +
          sp.getUTCFullYear() +
          ', às ' +
          pad(sp.getUTCHours()) +
          'h' +
          pad(sp.getUTCMinutes())
        )
      } catch (_) {
        return String(iso || 'data a confirmar')
      }
    }
    var linkHtml = function (rec) {
      var link = String(rec.getString('link_reuniao') || '').trim()
      if (!link) return ''
      var seguro = String(link)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
      return (
        '<p style="margin:16px 0;"><a href="' +
        seguro +
        '" style="display:inline-block; background:#0066CC; color:#ffffff; padding:10px 20px; border-radius:4px; text-decoration:none; font-weight:bold;">Entrar na reunião</a></p>' +
        '<p style="font-size:12px; color:#666;">Link da reunião: ' +
        seguro +
        '</p>'
      )
    }
    var logar = function (leadId, acao, detalhes) {
      try {
        var logsCol = $app.findCollectionByNameOrId('logs_auditoria')
        var logRec = new Record(logsCol)
        logRec.set('user', leadId)
        logRec.set('action', acao)
        logRec.set('resource', 'leads')
        logRec.set('details', detalhes)
        $app.save(logRec)
      } catch (_) {}
    }

    var nome = lead.getString('razao_social') || lead.getString('nome_completo') || ''
    var destino = lead.getString('email')
    if (!destino) return e.next()

    try {
      var msg = new MailerMessage()
      msg.setTo(destino)
      msg.setSubject('[Vetor Master] Devolutiva Estratégica agendada — ' + nome)
      msg.setHtml(
        '<div style="font-family: sans-serif; line-height: 1.6; color: #333;">' +
          '<h2 style="color:#1a2b4a;">Olá, ' +
          nome +
          '!</h2>' +
          '<p>Sua <strong>Devolutiva Estratégica</strong> com a equipe Vetor Master foi agendada para:</p>' +
          '<p style="font-size:18px; color:#1a2b4a;"><strong>' +
          formatarData(lead.getString('data_devolutiva')) +
          '</strong></p>' +
          linkHtml(lead) +
          '<p>Até lá, mantenha à mão os documentos financeiros (balanço, DRE e fluxo de caixa). Qualquer ajuste de horário, basta responder este e-mail.</p>' +
          '<p style="margin-top:24px;">Equipe <strong>Vetor Master</strong><br/>Diagnósticos estratégicos em 72h. Expertise de C-Level.</p>' +
          '</div>',
      )
      $mails.send(msg)
      logar(lead.id, 'FASE2A_EMAIL_AGENDAMENTO_ENVIADO', 'destino=' + destino)
    } catch (errMail) {
      // Tolerante a falha: erro de e-mail NUNCA impede o agendamento (já gravado).
      logar(
        lead.id,
        'FASE2A_EMAIL_AGENDAMENTO_FALHA',
        'erro=' + (errMail && errMail.message ? errMail.message : String(errMail)),
      )
      $app
        .logger()
        .error(
          'email agendamento devolutiva falhou (nao bloqueia)',
          'lead',
          lead.id,
          'error',
          errMail && errMail.message ? errMail.message : String(errMail),
        )
    }
  } catch (errHook) {
    $app
      .logger()
      .error(
        'hook email agendamento devolutiva erro',
        'error',
        errHook && errHook.message ? errHook.message : String(errHook),
      )
  }
  return e.next()
}, 'leads')

onRecordAfterUpdateSuccess((e) => {
  try {
    var lead = e.record
    if (String(lead.getString('status') || '') !== 'devolutiva_agendada') return e.next()

    // Reagendamento: lead JÁ estava agendada e a data mudou.
    var jaEraAgendada = false
    var dataMudou = false
    try {
      var original = lead.original()
      jaEraAgendada = String(original.getString('status') || '') === 'devolutiva_agendada'
      dataMudou =
        String(original.getString('data_devolutiva') || '') !==
        String(lead.getString('data_devolutiva') || '')
    } catch (_) {
      jaEraAgendada = false
    }
    if (!jaEraAgendada || !dataMudou) return e.next()

    // ── Helpers inline (JSVM: nada de top-level) ──
    var formatarData2 = function (iso) {
      try {
        var d = new Date(iso)
        if (isNaN(d.getTime())) return String(iso || 'data a confirmar')
        var pad = function (n) {
          return n < 10 ? '0' + n : '' + n
        }
        var meses = [
          'janeiro',
          'fevereiro',
          'março',
          'abril',
          'maio',
          'junho',
          'julho',
          'agosto',
          'setembro',
          'outubro',
          'novembro',
          'dezembro',
        ]
        var utcMs = d.getTime() + d.getTimezoneOffset() * 60000
        var sp = new Date(utcMs - 3 * 3600 * 1000)
        var diasSemana = [
          'domingo',
          'segunda-feira',
          'terça-feira',
          'quarta-feira',
          'quinta-feira',
          'sexta-feira',
          'sábado',
        ]
        return (
          diasSemana[sp.getUTCDay()] +
          ', ' +
          sp.getUTCDate() +
          ' de ' +
          meses[sp.getUTCMonth()] +
          ' de ' +
          sp.getUTCFullYear() +
          ', às ' +
          pad(sp.getUTCHours()) +
          'h' +
          pad(sp.getUTCMinutes())
        )
      } catch (_) {
        return String(iso || 'data a confirmar')
      }
    }
    var linkHtml2 = function (rec) {
      var link = String(rec.getString('link_reuniao') || '').trim()
      if (!link) return ''
      var seguro = String(link)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
      return (
        '<p style="margin:16px 0;"><a href="' +
        seguro +
        '" style="display:inline-block; background:#0066CC; color:#ffffff; padding:10px 20px; border-radius:4px; text-decoration:none; font-weight:bold;">Entrar na reunião</a></p>' +
        '<p style="font-size:12px; color:#666;">Link da reunião: ' +
        seguro +
        '</p>'
      )
    }
    var logar2 = function (leadId, acao, detalhes) {
      try {
        var logsCol = $app.findCollectionByNameOrId('logs_auditoria')
        var logRec = new Record(logsCol)
        logRec.set('user', leadId)
        logRec.set('action', acao)
        logRec.set('resource', 'leads')
        logRec.set('details', detalhes)
        $app.save(logRec)
      } catch (_) {}
    }

    var nome2 = lead.getString('razao_social') || lead.getString('nome_completo') || ''
    var destino2 = lead.getString('email')
    if (!destino2) return e.next()

    try {
      var msg2 = new MailerMessage()
      msg2.setTo(destino2)
      msg2.setSubject('[Vetor Master] Devolutiva Estratégica REAGENDADA — ' + nome2)
      msg2.setHtml(
        '<div style="font-family: sans-serif; line-height: 1.6; color: #333;">' +
          '<h2 style="color:#1a2b4a;">Olá, ' +
          nome2 +
          '!</h2>' +
          '<p>Sua <strong>Devolutiva Estratégica</strong> foi <strong>REAGENDADA</strong>. A nova data e hora são:</p>' +
          '<p style="font-size:18px; color:#1a2b4a;"><strong>' +
          formatarData2(lead.getString('data_devolutiva')) +
          '</strong></p>' +
          linkHtml2(lead) +
          '<p>Até lá, mantenha à mão os documentos financeiros (balanço, DRE e fluxo de caixa). Qualquer ajuste de horário, basta responder este e-mail.</p>' +
          '<p style="margin-top:24px;">Equipe <strong>Vetor Master</strong><br/>Diagnósticos estratégicos em 72h. Expertise de C-Level.</p>' +
          '</div>',
      )
      $mails.send(msg2)
      logar2(lead.id, 'FASE2A_EMAIL_REAGENDAMENTO_ENVIADO', 'destino=' + destino2)
    } catch (errMail2) {
      // Tolerante a falha: erro de e-mail NUNCA impede o reagendamento (já gravado).
      logar2(
        lead.id,
        'FASE2A_EMAIL_REAGENDAMENTO_FALHA',
        'erro=' + (errMail2 && errMail2.message ? errMail2.message : String(errMail2)),
      )
      $app
        .logger()
        .error(
          'email reagendamento devolutiva falhou (nao bloqueia)',
          'lead',
          lead.id,
          'error',
          errMail2 && errMail2.message ? errMail2.message : String(errMail2),
        )
    }
  } catch (errHook2) {
    $app
      .logger()
      .error(
        'hook email reagendamento devolutiva erro',
        'error',
        errHook2 && errHook2.message ? errHook2.message : String(errHook2),
      )
  }
  return e.next()
}, 'leads')
