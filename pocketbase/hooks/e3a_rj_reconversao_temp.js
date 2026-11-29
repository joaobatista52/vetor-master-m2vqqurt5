/// <reference path="../pb_data/types.d.ts" />

/**
 * R-J — PROVA DE RECONVERSÃO CONTROLADA (ROTA TEMPORÁRIA — será apagada após a prova)
 * Rota: GET /backend/v1/e3a-rj-reconversao/{token}
 *
 * ESCOPO (comando do titular): UMA lead (6e8y7ju5owgfpsl, site 1i96jjru3fwzv2o), uma prova.
 *   1. SNAPSHOT ANTES: versão prévia em dossies_versoes (motivo 'pre_reconversao_rj'), id devolvido.
 *   2. RECONVERSÃO: push interno fiel ao espelho pré-conversão via $http.send ao receptor
 *      (POST /backend/v1/leads/push), com respostas SEM payload_original_site e
 *      dados_completos = payload original do site (preservado em respostas.payload_original_site.payload).
 *   3. LER DEPOIS: bloco dados_completos.anexos (3 slots) antes/depois + updated antes/depois.
 *   4. DIFF campo a campo entre snapshot e estado pós; nada além do bloco anexos → destaque.
 *   5. Se o receptor recusar (espelho_protegido=true), a recusa é REPORTADA — nada é forçado.
 *
 * NOTA JSVM (Fato 5 do Registro Operacional): TUDO dentro do callback (nenhuma declaração
 * de topo referenciada dentro do callback; sem require; métodos camelCase;
 * e.request.pathValue('token'); findRecordsByFilter/findRecordById; JSON de campo lido como
 * bytes → decodificação UTF-8 aqui inline).
 *
 * PROTEÇÕES: token LITERAL 'RJ-PROVA-2026' no próprio arquivo (R-J rev2; env removida);
 * lead id FIXA no código; vedações — só a Indústria, sem montagem, sem IA,
 * Aurora (t8zia1qyovt9cof) apenas lida. NÃO invocar com token nesta rodada.
 */

routerAdd('GET', '/backend/v1/e3a-rj-reconversao/{token}', (e) => {
  // ===== INICIO DO CALLBACK (autossuficiente) =====
  try {
    const LEAD_ID_FIXA = '6e8y7ju5owgfpsl'
    const SITE_LEAD_ID = '1i96jjru3fwzv2o'
    const HOST_INTERNO = 'https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev'

    // ---------- 0. TOKEN (LITERAL NO ARQUIVO — R-J rev2; dependência de env removida) ----------
    const TOKEN_LITERAL = 'RJ-PROVA-2026'
    const tokenRecebido = (e.request.pathValue('token') || '').toString().trim()
    if (!TOKEN_LITERAL || !tokenRecebido || tokenRecebido !== TOKEN_LITERAL) {
      return e.json(403, { sucesso: false, erro: 'token_invalido' })
    }

    // ---------- 1. LEITURA DA LEAD (ANTES) ----------
    let leadAntes = null
    try {
      leadAntes = $app.findRecordById('leads', LEAD_ID_FIXA)
    } catch (errLead) {
      return e.json(404, {
        sucesso: false,
        erro: 'lead_nao_encontrada',
        detalhe: (errLead && errLead.message) || String(errLead),
      })
    }

    // Leitura de campo JSON (string ou byte array — decodifica UTF-8). Inline.
    const ehBytesJson = (v) => {
      if (typeof v.length === 'number') return true
      const chaves = Object.keys(v)
      if (chaves.length === 0) return false
      for (let i = 0; i < chaves.length; i++) {
        if (chaves[i] !== String(i)) return false
        const x = v[chaves[i]]
        if (typeof x !== 'number' || Math.floor(x) !== x || x < 0 || x > 255) return false
      }
      return true
    }
    const decodificarBytesJson = (v) => {
      const n = typeof v.length === 'number' ? v.length : Object.keys(v).length
      if (n < 1) throw new Error('bytes_vazios')
      let hex = ''
      for (let i = 0; i < n; i++) {
        const b = v[i]
        if (typeof b !== 'number' || Math.floor(b) !== b || b < 0 || b > 255) {
          throw new Error('byte_invalido')
        }
        const h = b.toString(16)
        hex += h.length < 2 ? '0' + h : h
      }
      return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
    }
    const lerJsonCampo = (rec, nome) => {
      const v = rec.get(nome)
      if (v === null || v === undefined || v === '') return null
      if (typeof v === 'string') return JSON.parse(v)
      if (typeof v !== 'object') throw new Error('tipo_inesperado:' + typeof v)
      if (ehBytesJson(v)) return decodificarBytesJson(v)
      return v
    }

    const updatedAntes = String(leadAntes.get('updated') || '')
    const t0 = Date.now()

    // Espelho atual da lead (ANTES de qualquer escrita). OBRIGATÓRIO ter ambos:
    // sem espelho legível, NÃO reconverte (falha fechada — Fato 5: tudo inline no callback).
    let dadosAtuais = null
    let respostasAtuais = null
    try {
      dadosAtuais = lerJsonCampo(leadAntes, 'dados_completos')
    } catch (errDados) {
      return e.json(500, {
        sucesso: false,
        erro: 'falha_ler_dados_completos',
        detalhe: (errDados && errDados.message) || String(errDados),
      })
    }
    try {
      respostasAtuais = lerJsonCampo(leadAntes, 'respostas')
    } catch (errResp) {
      return e.json(500, {
        sucesso: false,
        erro: 'falha_ler_respostas',
        detalhe: (errResp && errResp.message) || String(errResp),
      })
    }
    let tSnapMs = 0
    let tPushMs = 0
    let tLeituraMs = 0

    // Slots ANTES (dados_completos.anexos — Formato 1 gravado).
    const extrairSlotsAnexos = (fc) => {
      const out = { balanco_patrimonial: null, dre: null, fluxo_de_caixa: null }
      try {
        const anexos = fc && fc.anexos ? fc.anexos : null
        if (anexos && typeof anexos === 'object') {
          out.balanco_patrimonial = anexos.balanco_patrimonial || null
          out.dre = anexos.dre || null
          out.fluxo_de_caixa = anexos.fluxo_de_caixa || null
        }
      } catch (_) {}
      return out
    }
    const slotsAntes = extrairSlotsAnexos(dadosAtuais)

    // ---------- 2. SNAPSHOT ANTES (dossies_versoes, motivo pre_reconversao_rj) ----------
    const tSnap0 = Date.now()
    const snapshotPush = {}
    if (respostasAtuais) snapshotPush.respostas = respostasAtuais
    if (dadosAtuais) snapshotPush.dados_completos = dadosAtuais
    let idDaVersao = null
    let numeroVersao = null
    try {
      let ultimaVersao = null
      try {
        const versoesAnteriores = $app.findRecordsByFilter(
          'dossies_versoes',
          'lead = {:lead}',
          '-versao',
          1,
          0,
          { lead: LEAD_ID_FIXA },
        )
        ultimaVersao =
          versoesAnteriores && versoesAnteriores.length > 0 ? versoesAnteriores[0] : null
      } catch (_) {}
      const proxima = ultimaVersao ? Number(ultimaVersao.getInt('versao') || 0) + 1 : 1
      const colVers = $app.findCollectionByNameOrId('dossies_versoes')
      const regVers = new Record(colVers)
      regVers.set('lead', LEAD_ID_FIXA)
      regVers.set('versao', proxima)
      regVers.set('dados_entrada', snapshotPush)
      regVers.set('motivo', 'pre_reconversao_rj')
      $app.save(regVers)
      idDaVersao = regVers.id
      numeroVersao = proxima
      tSnapMs = Date.now() - tSnap0
      console.log(
        '[E3A_RJ_TEMP] snapshot pre_reconversao_rj criado: id=' +
          idDaVersao +
          ' versao=' +
          numeroVersao +
          ' lead=' +
          LEAD_ID_FIXA,
      )
    } catch (errVers) {
      // Falha fechada: sem snapshot, NÃO reconverte.
      return e.json(500, {
        sucesso: false,
        erro: 'falha_ao_versionar',
        detalhe: (errVers && errVers.message) || String(errVers),
      })
    }

    // ---------- 3. MONTAR CORPO DO PUSH FIEL AO ESPELHO PRÉ-CONVERSÃO ----------
    const originalSite =
      respostasAtuais && respostasAtuais.payload_original_site
        ? respostasAtuais.payload_original_site
        : null
    const payloadOriginal =
      originalSite && originalSite.payload !== undefined
        ? originalSite.payload
        : originalSite && originalSite.respostas !== undefined
          ? originalSite
          : null

    // respostas originais SEM a chave payload_original_site.
    const respostasParaPush = {}
    const chavesResp = Object.keys(respostasAtuais || {})
    for (let i = 0; i < chavesResp.length; i++) {
      if (chavesResp[i] !== 'payload_original_site') {
        respostasParaPush[chavesResp[i]] = respostasAtuais[chavesResp[i]]
      }
    }

    if (!payloadOriginal || !respostasParaPush || Object.keys(respostasParaPush).length === 0) {
      return e.json(422, {
        sucesso: false,
        erro: 'payload_original_ausente',
        detalhe:
          'respostas.payload_original_site não contém o payload original do site — reconversão abortada, snapshot mantido (' +
          idDaVersao +
          ')',
      })
    }

    const protocoloGravado = String(leadAntes.get('protocolo') || '')
    const corpoPush = {
      id: SITE_LEAD_ID,
      site_lead_id: SITE_LEAD_ID,
      respostas: respostasParaPush,
      dados_completos: payloadOriginal,
      protocolo: protocoloGravado || '#VM-' + SITE_LEAD_ID,
      status: String(leadAntes.get('status') || 'novo'),
      setor: String(leadAntes.get('setor') || ''),
      razao_social: String(leadAntes.get('razao_social') || ''),
      nome_completo: String(leadAntes.get('nome_completo') || ''),
      cnpj: String(leadAntes.get('cnpj') || ''),
      email: String(leadAntes.get('email') || ''),
      whatsapp: String(leadAntes.get('whatsapp') || ''),
      origem: String(leadAntes.get('origem') || ''),
      origem_tipo: String(leadAntes.get('origem_tipo') || ''),
      origem_parceiro: String(leadAntes.get('origem_parceiro') || ''),
      parceiro_email: String(leadAntes.get('parceiro_email') || ''),
      autorizacao_devolutiva: String(leadAntes.get('autorizacao_devolutiva') || ''),
      formato_interesse: String(leadAntes.get('formato_interesse') || ''),
      criado_em: String(leadAntes.get('created') || ''),
    }

    // ---------- 4. PUSH INTERNO AO RECEPTOR ----------
    let statusHttp = 0
    let corpoLiteral = null
    let erroPush = null
    const tPush0 = Date.now()
    try {
      const resHttp = $http.send({
        url: HOST_INTERNO + '/backend/v1/leads/push',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization:
            'Bearer ' + ($os.getenv('SITE_PUSH_TOKEN') || $secrets.get('SITE_PUSH_TOKEN') || ''),
        },
        body: JSON.stringify(corpoPush),
        timeout: 10,
      })
      statusHttp = resHttp ? resHttp.statusCode : 0
      if (resHttp && resHttp.raw) {
        try {
          corpoLiteral = JSON.parse(resHttp.raw)
        } catch (_) {
          corpoLiteral = String(resHttp.raw)
        }
      }
    } catch (errHttp) {
      erroPush = (errHttp && errHttp.message) || String(errHttp)
      console.log('[E3A_RJ_TEMP] erro no push interno: ' + erroPush)
    }
    tPushMs = Date.now() - tPush0

    // ---------- 5. LER DEPOIS ----------
    const tLeitura0 = Date.now()
    let leadDepois = null
    try {
      leadDepois = $app.findRecordById('leads', LEAD_ID_FIXA)
    } catch (_) {
      leadDepois = null
    }
    const updatedDepois = leadDepois ? String(leadDepois.get('updated') || '') : null
    let dadosDepois = null
    try {
      dadosDepois = leadDepois ? lerJsonCampo(leadDepois, 'dados_completos') : null
    } catch (_) {
      dadosDepois = null
    }
    const slotsDepois = extrairSlotsAnexos(dadosDepois)
    tLeituraMs = Date.now() - tLeitura0

    const recusaDoReceptor = !!(corpoLiteral && corpoLiteral.espelho_protegido === true)

    // ---------- 6. DIFF CAMPO A CAMPO (estado pré-push vs pós-push) ----------
    const mudancas = []
    try {
      const respostasDepois = leadDepois ? lerJsonCampo(leadDepois, 'respostas') : null
      const camposTexto = [
        'status',
        'setor',
        'razao_social',
        'nome_completo',
        'cnpj',
        'email',
        'whatsapp',
        'origem',
        'origem_tipo',
        'origem_parceiro',
        'parceiro_email',
        'autorizacao_devolutiva',
        'formato_interesse',
        'protocolo',
        'synced_at',
        'site_created',
        'site_updated',
        'processado_em',
        'data_devolutiva',
      ]
      for (let c = 0; c < camposTexto.length; c++) {
        const campo = camposTexto[c]
        const va = String(leadAntes.get(campo) || '')
        const vd = leadDepois ? String(leadDepois.get(campo) || '') : ''
        if (va !== vd) mudancas.push({ campo: campo, antes: va, depois: vd })
      }
      const jsonStr = (v) => (v === null || v === undefined ? 'null' : JSON.stringify(v))
      if (jsonStr(respostasAtuais) !== jsonStr(respostasDepois)) {
        const chavesA = Object.keys(respostasAtuais || {})
        const chavesD = Object.keys(respostasDepois || {})
        const chavesMudadas = []
        const conjunto = {}
        for (let i = 0; i < chavesA.length; i++) conjunto[chavesA[i]] = true
        for (let i = 0; i < chavesD.length; i++) conjunto[chavesD[i]] = true
        const todas = Object.keys(conjunto)
        for (let i = 0; i < todas.length; i++) {
          const k = todas[i]
          if (jsonStr((respostasAtuais || {})[k]) !== jsonStr((respostasDepois || {})[k])) {
            chavesMudadas.push(k)
          }
        }
        mudancas.push({
          campo: 'respostas',
          detalhe:
            'campos mudados: ' + (chavesMudadas.length ? chavesMudadas.join(', ') : '(nenhum)'),
          antes: jsonStr(respostasAtuais).substring(0, 300),
          depois: jsonStr(respostasDepois).substring(0, 300),
        })
      }
      if (jsonStr(dadosAtuais) !== jsonStr(dadosDepois)) {
        const anexosA = dadosAtuais && dadosAtuais.anexos ? dadosAtuais.anexos : null
        const anexosD = dadosDepois && dadosDepois.anexos ? dadosDepois.anexos : null
        const semAnexosA = jsonStr(anexosA)
        const semAnexosD = jsonStr(anexosD)
        const semAnexosAmbos = semAnexosA !== semAnexosD
        const restoA = jsonStr(Object.assign({}, dadosAtuais || {}, { anexos: null }))
        const restoD = jsonStr(Object.assign({}, dadosDepois || {}, { anexos: null }))
        mudancas.push({
          campo: 'dados_completos',
          detalhe:
            'bloco_anexos_mudou=' +
            semAnexosAmbos +
            '; resto_do_espelho_mudou=' +
            (restoA !== restoD),
          antes: restoA.substring(0, 300),
          depois: restoD.substring(0, 300),
        })
        if (restoA !== restoD) {
          mudancas.push({
            campo: 'ALERTA_MUDANCA_FORA_DO_BLOCO_ANEXOS',
            detalhe: 'Espelho mudou além do bloco anexos — PARAR E REPORTAR (vedação do comando)',
          })
        }
      }
    } catch (errDiff) {
      mudancas.push({
        campo: 'erro_no_diff',
        detalhe: (errDiff && errDiff.message) || String(errDiff),
      })
    }

    // ---------- 7. MARCAS DE LOG COM A RESPOSTA CAPTURADA ----------
    console.log(
      '[E3A_RJ_TEMP] versao=' +
        numeroVersao +
        ' id_versao=' +
        idDaVersao +
        ' http_status=' +
        statusHttp +
        ' recusa=' +
        recusaDoReceptor +
        ' erro_push=' +
        (erroPush || '-') +
        ' resposta_literal=' +
        JSON.stringify(corpoLiteral),
    )

    return e.json(200, {
      sucesso: true,
      lead_id: LEAD_ID_FIXA,
      site_lead_id: SITE_LEAD_ID,
      id_da_versao: idDaVersao,
      numero_da_versao: numeroVersao,
      motivo_versao: 'pre_reconversao_rj',
      tempos_ms: {
        snapshot_pre: tSnapMs,
        push_interno_receptor: tPushMs,
        leitura_pos: tLeituraMs,
        total_callback: Date.now() - t0,
      },
      http_status: statusHttp,
      erro_push: erroPush,
      resposta_literal: corpoLiteral,
      recusa_do_receptor: recusaDoReceptor,
      slots_anexos_antes: slotsAntes,
      slots_anexos_depois: slotsDepois,
      updated_antes: updatedAntes,
      updated_depois: updatedDepois,
      diff: mudancas,
    })
  } catch (err) {
    console.log('[E3A_RJ_TEMP] falha geral: ' + ((err && err.message) || String(err)))
    return e.json(500, {
      sucesso: false,
      erro: 'falha_geral',
      detalhe: (err && err.message) || String(err),
    })
  }
  // ===== FIM DO CALLBACK =====
})
// ================= FIM DO ARQUIVO =================
