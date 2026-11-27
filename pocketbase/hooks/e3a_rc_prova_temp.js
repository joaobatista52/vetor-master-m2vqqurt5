/// <reference path="../pb_data/types.d.ts" />
/**
 * E3-A R-C — ROTA TEMPORÁRIA DE PROVA (REMOVER APÓS A RODADA — PARTES 1–5).
 * GET /backend/v1/e3a-rc-prova/{controle}
 *   - {controle} é parâmetro de controle aleatório gerado na criação e informado
 *     no relatório; divergente → 404 (caminho inexistente).
 *   - NÃO recebe payload/corpo/parâmetro de dados: lê a lead de Indústria
 *     (leads, id 6e8y7ju5owgfpsl) e monta os corpos internamente a partir do
 *     próprio registro.
 *   - Numa única chamada executa, EM SEQUÊNCIA, os 4 envios contra o HANDLER do
 *     receptor de push (leads_push_receptor.js rev.5, executarReceptorPush,
 *     globalThis.$leadsPushReceptorE3A) com objetos de request/response
 *     simulados (chamada interna não atravessa o roteador).
 *   - Devolve JSON com código + corpo + tempo_ms de cada envio, e o estado da
 *     lead antes/depois (prova central: os 4 campos restaurados sobrevivem à
 *     prova de corpo PARCIAL).
 *   - Marca de log própria: [E3A_RC_PROVA].
 *   - NÃO executa montagem, NÃO chama IA, NÃO consome crédito; NÃO toca na lead
 *     Aurora Trading (t8zia1qyovt9cof) — a rota lê SOMENTE a lead de Indústria.
 * PROVA 4 — leitura da coleção de versionamento dossies_versoes (campo lead,
 *   campo versao, findRecordsByFilter — R-A), com recuperabilidade da versão
 *   anterior ao reenvio (dados_entrada presente).
 */
routerAdd('GET', '/backend/v1/e3a-rc-prova/{controle}', (e) => {
  const MARK = '[E3A_RC_PROVA]'
  const LEAD_ID = '6e8y7ju5owgfpsl'
  const CONTROLE = 'Rc7k2mQx9vT4wZ8p'

  // (b) proteção por parâmetro de controle
  let controleRecebido = ''
  try {
    controleRecebido = e.request.pathValue('controle') || ''
  } catch (_) {
    controleRecebido = ''
  }
  if (controleRecebido !== CONTROLE) {
    return e.json(404, { success: false, message: 'nao_encontrado' })
  }

  const out = { prova: 'E3A_RC', lead_id: LEAD_ID, criado_em: new Date().toISOString() }

  // ---------- leitura de campo JSON (string, bytes ou objeto) — réplica inline ----------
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
  const strSeguro = (fn) => {
    try {
      return String(fn() || '')
    } catch (_) {
      return ''
    }
  }

  const CHAVES_FORMATO1 = ['dossie', 'cliente', 'secoes', 'anexos']
  const PADRAO_PERGUNTA = /_\d+_\d+/

  const resumoLead = (rec) => {
    let respostas = null
    try {
      respostas = lerJsonCampo(rec, 'respostas')
    } catch (errR) {
      respostas = { __erro_leitura: (errR && errR.message) || String(errR) }
    }
    let dc = null
    try {
      dc = lerJsonCampo(rec, 'dados_completos')
    } catch (errD) {
      dc = { __erro_leitura: (errD && errD.message) || String(errD) }
    }
    const ehFormato1 =
      dc && typeof dc === 'object' && !Array.isArray(dc) && CHAVES_FORMATO1.every((c) => c in dc)
    let secoesNn = 0
    let primeirasSecoes = []
    if (ehFormato1 && dc.secoes && typeof dc.secoes === 'object') {
      const cs = Object.keys(dc.secoes)
      for (let i = 0; i < cs.length; i++) {
        if (PADRAO_PERGUNTA.test(cs[i])) secoesNn++
      }
      primeirasSecoes = cs.slice(0, 5)
    }
    return {
      status: strSeguro(() => rec.get('status')),
      setor: strSeguro(() => rec.get('setor')),
      razao_social: strSeguro(() => rec.get('razao_social')),
      cnpj: strSeguro(() => rec.get('cnpj')),
      email: strSeguro(() => rec.get('email')),
      origem: strSeguro(() => rec.get('origem')),
      protocolo: strSeguro(() => rec.get('protocolo')),
      respostas_chaves:
        respostas && !respostas.__erro_leitura ? Object.keys(respostas).length : null,
      respostas_tem_payload_original_site:
        respostas && !respostas.__erro_leitura ? 'payload_original_site' in respostas : null,
      dados_completos_formato1: !!ehFormato1,
      dados_completos_chaves:
        dc && !dc.__erro_leitura && typeof dc === 'object' && !Array.isArray(dc)
          ? Object.keys(dc)
          : null,
      secoes_padrao_n_n: secoesNn,
      primeiras_secoes: primeirasSecoes,
    }
  }

  // ---------- ESTADO DE PARTIDA ----------
  let lead = null
  try {
    lead = $app.findRecordById('leads', LEAD_ID)
  } catch (errLead) {
    return e.json(500, {
      success: false,
      message: 'lead_nao_encontrada',
      detalhe: (errLead && errLead.message) || String(errLead),
    })
  }
  out.estado_inicial = resumoLead(lead)

  // marco zero da prova de idempotência (Prova 4)
  const lerVersoes = () => {
    try {
      return $app.findRecordsByFilter('dossies_versoes', 'lead = {:lead}', '-versao', 100, 0, {
        lead: LEAD_ID,
      })
    } catch (errV) {
      console.log(
        MARK + ' falha ao ler dossies_versoes: ' + ((errV && errV.message) || String(errV)),
      )
      return null
    }
  }
  const resumoVersoes = (arr) => {
    if (arr === null) return { erro: 'falha_leitura_dossies_versoes' }
    const lista = []
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i]
      let temEntrada = false
      try {
        const de = lerJsonCampo(v, 'dados_entrada')
        temEntrada = !!(de && typeof de === 'object')
      } catch (_) {
        temEntrada = false
      }
      lista.push({
        id: v.id,
        versao: Number(v.getInt ? v.getInt('versao') || 0 : 0),
        motivo: strSeguro(() => v.get('motivo')),
        dados_entrada_presente: temEntrada,
      })
    }
    return { total: lista.length, versoes: lista }
  }
  out.versoes_marco_zero = resumoVersoes(lerVersoes())

  // ---------- CORPOS INTERNOS (montados SOMENTE a partir do registro) ----------
  let respostasObj = null
  try {
    respostasObj = lerJsonCampo(lead, 'respostas')
  } catch (errResp) {
    return e.json(500, {
      success: false,
      message: 'respostas_ilegiveis',
      detalhe: (errResp && errResp.message) || String(errResp),
    })
  }
  if (!respostasObj || typeof respostasObj !== 'object' || Array.isArray(respostasObj)) {
    return e.json(500, { success: false, message: 'respostas_vazias_no_registro' })
  }

  const siteId = strSeguro(() => lead.get('site_lead_id')) || LEAD_ID
  const protocolo = strSeguro(() => lead.get('protocolo')) || '#VM-' + siteId

  // Prova 1 — corpo PARCIAL (id, protocolo, respostas idêntico ao gravado)
  const corpoProva1 = {
    id: siteId,
    protocolo: protocolo,
    respostas: respostasObj,
  }

  // Prova 2 — corpo COMPLETO: os campos de cadastro que o Site real envia,
  // presentes no registro (conforme existam; vazios ficam de fora, como o Site faz).
  const corpoProva2 = { id: siteId, protocolo: protocolo, respostas: respostasObj }
  const mapaCadastro = [
    ['nome_completo', 'nome_completo'],
    ['razao_social', 'razao_social'],
    ['cnpj', 'cnpj'],
    ['email', 'email'],
    ['whatsapp', 'whatsapp'],
    ['cargo', 'cargo'],
    ['setor', 'setor'],
    ['segmento', 'segmento'],
    ['autorizacao_devolutiva', 'autorizacao_devolutiva'],
    ['formato_interesse', 'formato_interesse'],
    ['faturamento_mensal', 'faturamento_mensal'],
    ['plano_interesse', 'plano_interesse'],
    ['responsavel_envio', 'responsavel_envio'],
  ]
  for (let i = 0; i < mapaCadastro.length; i++) {
    const valor = strSeguro(() => lead.get(mapaCadastro[i][1]))
    if (valor) corpoProva2[mapaCadastro[i][0]] = valor
  }
  const gruposAnexos = ['certificacoes', 'contrato_social', 'documentacao_adicional']
  for (let g = 0; g < gruposAnexos.length; g++) {
    try {
      const arr = lead.get(gruposAnexos[g])
      if (Array.isArray(arr) && arr.length > 0) corpoProva2[gruposAnexos[g]] = arr.slice()
    } catch (_) {}
  }

  // ---------- HANDLER DO RECEPTOR via globalThis (padrão GUARD-1b) ----------
  const host = typeof globalThis !== 'undefined' ? globalThis : this
  if (!host || !host.$leadsPushReceptorE3A || !host.$leadsPushReceptorE3A.executar) {
    return e.json(500, { success: false, message: 'receptor_indisponivel_no_canal_global' })
  }

  // token: lido do MESMO canal do receptor (nunca devolvido na resposta)
  let token = ''
  try {
    token = $os.getenv('SITE_PUSH_TOKEN') || ''
  } catch (_) {}
  if (!token) {
    try {
      token = $secrets.get('SITE_PUSH_TOKEN') || ''
    } catch (_) {}
  }

  const fakeE = (corpo) => {
    const req = {
      body: '',
      headers: { Authorization: 'Bearer ' + token },
      pathValue: function (nome) {
        return nome === 'controle' ? controleRecebido : ''
      },
    }
    return {
      request: req,
      requestInfo: function () {
        return { query: {}, body: corpo }
      },
      json: function (status, obj) {
        return { __status: status, __body: obj }
      },
    }
  }

  const enviar = (nome, corpo) => {
    const t0 = new Date().getTime()
    let resultado = null
    let erro = null
    try {
      resultado = host.$leadsPushReceptorE3A.executar(fakeE(corpo))
    } catch (errEx) {
      erro = (errEx && errEx.message) || String(errEx)
    }
    const tempoMs = new Date().getTime() - t0
    console.log(
      MARK +
        ' ' +
        nome +
        ' status=' +
        (resultado ? resultado.__status : 'excecao') +
        ' tempo_ms=' +
        tempoMs +
        (erro ? ' erro=' + erro : ''),
    )
    return {
      prova: nome,
      status: resultado ? resultado.__status : null,
      corpo: resultado ? resultado.__body : null,
      tempo_ms: tempoMs,
      excecao: erro,
    }
  }

  // ---------- OS 4 ENVIOS, NESTA ORDEM ----------
  out.envios = []

  out.envios.push(enviar('prova1_corpo_parcial', corpoProva1))

  // estado APÓS a prova central (os 4 campos restaurados precisam sobreviver)
  let leadPos1 = null
  try {
    leadPos1 = $app.findRecordById('leads', LEAD_ID)
  } catch (_) {
    leadPos1 = null
  }
  out.estado_apos_prova1 = leadPos1 ? resumoLead(leadPos1) : { erro: 'falha_releitura' }

  out.envios.push(enviar('prova2_corpo_completo', corpoProva2))
  out.envios.push(enviar('prova3_corpo_completo_repetido', corpoProva2))

  // ---------- PROVA 4 — histórico de versões ----------
  out.versoes_apos_provas = resumoVersoes(lerVersoes())
  try {
    const vz = out.versoes_marco_zero.total || 0
    const vf = out.versoes_apos_provas.total || 0
    out.versoes_apos_provas.versoes_novas_desde_marco_zero = vf - vz
    const anterior =
      out.versoes_apos_provas.versoes && out.versoes_apos_provas.versoes.length
        ? out.versoes_apos_provas.versoes[out.versoes_apos_provas.versoes.length - 1]
        : null
    out.versoes_apos_provas.versao_anterior_recuperavel = !!(
      anterior && anterior.dados_entrada_presente
    )
    if (anterior) out.versoes_apos_provas.versao_anterior = anterior
  } catch (_) {}

  // estado final consolidado
  let leadFinal = null
  try {
    leadFinal = $app.findRecordById('leads', LEAD_ID)
  } catch (_) {
    leadFinal = null
  }
  out.estado_final = leadFinal ? resumoLead(leadFinal) : { erro: 'falha_releitura' }

  return e.json(200, out)
})
