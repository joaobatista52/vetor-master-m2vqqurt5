/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A ITEM (iv) — PONTE SITE → FORMATO 1 POR HOOK DE REGISTRO (CS-65 / CS-62)
 * Data: 24/11/2026 · Estado de referência: v0.0.241 (c18fa58)
 * CORREÇÃO E3-A (24/11/2026, ref. v0.0.245): replicação INLINE VERDADEIRA —
 * callbacks de hook rodam em VM re-vinculada na JSVM e NÃO herdam referências
 * do carregamento do módulo (prova: 24/11 20:28:33.865 e 20:38:11.526, log
 * "[E3A2_PONTE_F1] helpers globalThis ausentes"). Os utilitários de conversão
 * foram movidos para DENTRO do corpo do callback (escopo local, ZERO leitura de
 * globalThis) e a guarda passou de FAIL-OPEN para FAIL-CLOSED: promoção para
 * 'novo' sem conversão ou sem as 4 chaves é ABORTADA com erro de API 400 (id da
 * lead + motivo) e registro em logs_auditoria (ação E3A2_PONTE_F1).
 *
 * CORREÇÃO E3-A rev.3 (26/11/2026, ref. v0.0.249 aeb3979) — ESTE ARQUIVO:
 *   Identificador sem definição detectado na Etapa 0 (leitura integral):
 *     chavesFormato1Presentes — referenciada em 4 pontos (linha 498, bloco
 *     espelho, executado NO CARREGAMENTO do módulo; e linhas 943, 968 e 1082,
 *     no callback do onRecordUpdateRequest) e NUNCA definida. A linha 498
 *     lança ReferenceError no boot → o arquivo inteiro falha ao carregar →
 *     onRecordUpdateRequest nunca registrado → hook morto desde o deploy da
 *     rev.2 (25/11). Prova da rodada anterior: PATCH 200 em 2,9 ms (hook não
 *     executou), nenhuma entrada E3A2_PONTE_F1, dados_completos bruto.
 *   Correção: função definida em DOIS pontos, como réplica inline das demais
 *     (mesma semântica da versão de dossie_montar_pacote_evento.js):
 *     (1) no bloco espelho, antes da linha do retorno do IIFE;
 *     (2) no bloco de utilitários inline do callback, junto das demais réplicas.
 *   Semântica: true quando o argumento for objeto, não for array, e contiver
 *     as quatro chaves canônicas previstas na constante CHAVES do próprio
 *     arquivo. Nenhuma leitura de globalThis acrescentada no callback.
 *   Varredura integral do arquivo: NENHUM outro identificador referenciado
 *     sem definição (todos os demais têm definição local no mesmo escopo).
 *   Falha fechada, validação de conteúdo, detetor de bytes e a rota 403
 *     permanecem exatamente como estão (nenhuma outra alteração).
 *
 * CORREÇÃO E3-A rev.2 (25/11/2026, ref. v0.0.247 cb6691e) — ESTE ARQUIVO:
 *   Etapa 1 — leitura do campo JSON com as TRÊS FORMAS da JSVM:
 *     (a) bytes/arranjo com propriedade length numérica;
 *     (b) objeto com chaves numéricas sequenciais a partir de zero e SEM length
 *         (TRÊS condições SIMULTÂNEAS: chaves sequenciais; valores inteiros;
 *         valores entre 0 e 255 — detecção por chave zero isolada é VEDADA);
 *     (c) objeto JSON já decodificado.
 *     Nas formas (a) e (b) o retorno é o objeto DECODIFICADO ou EXCEÇÃO com
 *     registro explícito (lead + forma) — VEDADO devolver objeto cru. Falha de
 *     leitura = falha FECHADA (abortarConversao), nunca continuidade silenciosa.
 *     Causa-raiz corrigida: o detector antigo exigia v.length; a forma (b) caía
 *     no retorno do objeto cru e a varredura transformava cada índice numérico
 *     em "seção" (contaminação provada na lead beatekteste2026 em 25/11 18:26).
 *   Etapa 2 — VALIDAÇÃO DE CONTEÚDO das seções (todas, qualquer fonte):
 *     rejeita chave puramente numérica; rejeita valor não-objeto; EXIGE ao menos
 *     uma seção no padrão de pergunta /_\d+_\d+/. Falha = erro 400 com código
 *     PRÓPRIO FORMATO1_SECOES_INVALIDAS (distinto de FORMATO1_SECOES_VAZIAS e
 *     FORMATO1_RESPOSTAS_SEM_SECOES) + logs_auditoria (E3A2_PONTE_F1) com
 *     lead_id, código e contagem de seções rejeitadas por cada regra.
 *     INTERPRETAÇÃO DECLARADA (consequência de desenho resolvida): as perguntas
 *     estão DENTRO do objeto respostas (aninhado no payload decodificado e/ou na
 *     coluna respostas da lead) — o conversor extrai as seções de pergunta de
 *     p.respostas (fallback: coluna respostas, estendendo o recorte da
 *     v0.0.247), e cada seção de pergunta é gravada como objeto
 *     { resposta: <valor original> } — satisfaz a regra (ii) sem inventar dados.
 *     CHAVES_NAO_SECAO ganhou 'respostas': consumida como FONTE, nunca é seção.
 *   Etapa 3 — dossie.id e dossie.criado_em NUNCA vazios quando houver dado:
 *     id = p.id_dossie || meta.dossie_id || p.site_lead_id || ctx.site_lead_id
 *     || ctx.lead_id (fallback: id da própria lead); criado_em = p.site_created
 *     || p.criado_em || p.created (payload decodificado) || ctx.site_created ||
 *     ctx.created_registro (created do registro). Vedado inventar: grava nulo
 *     com marca (log) e motivo declarado.
 *   Etapa 4 — anexos a partir do PAYLOAD DECODIFICADO, schema canônico: as três
 *     chaves balanco_patrimonial, dre e fluxo_de_caixa SEMPRE declaradas, com
 *     valor NULO quando o anexo não for identificado. Correspondência EXPLÍCITA
 *     pelo nome do arquivo (balanco/balancete/balan_o → balanco_patrimonial;
 *     dre → dre; fluxo → fluxo_de_caixa); recibos, empréstimos e demais NÃO têm
 *     slot canônico → ficam FORA, declarados no log de sucesso. Vedado inventar
 *     ou reclassificar por suposição.
 * POR QUÊ: a promoção de uma lead do site para status 'novo' é escrita direta de
 * SDK em quatro handlers de frontend (auditoria CLOSE-8F-12) e NÃO existe um
 * ponto único de promoção. O único ponto único que a arquitetura oferece é o
 * hook de REGISTRO onRecordUpdateRequest (PocketBase v0.23+; o antigo
 * onRecordBeforeUpdateRequest foi renomeado) — dispara para qualquer escrita
 * que passe pela API, venha de qual handler vier.
 *
 * O QUE FAZ (regras do comando, Etapa 1):
 *   (b) Disparo: escrita em leads cujo status é 'novo' E dados_completos não
 *       está em FORMATO 1 válido (4 chaves: dossie, cliente, secoes, anexos).
 *   (c) Idempotência: se dados_completos já tem as 4 chaves, NADA em
 *       dados_completos/respostas é alterado — a escrita segue intacta; grava
 *       apenas origem='ja_formato1' (rastreabilidade, regra (f)).
 *   (d) Preservação: antes de gravar o convertido, o payload bruto anterior é
 *       preservado em respostas.payload_original_site — SE respostas já tem
 *       conteúdo (questionário), o bruto é ADICIONADO como chave nova dentro de
 *       respostas, sem destruir o questionário (lição 8F-9).
 *   (e) Aborto: conversão falha, leitura de campo JSON falha ou não produz as 4
 *       chaves → erro de API 400 (a escrita da promoção é abortada), console.log
 *       com id da lead e motivo, registro em logs_auditoria (action E3A2_PONTE_F1).
 *       Vedado gravar Formato 1 incompleto ou contaminado. A lead NÃO recebe
 *       escrita extra no caminho de falha (evita reentrância do mesmo hook).
 *   (f) Rastreabilidade: campo origem da lead recebe 'convertido' ou
 *       'ja_formato1' (caminho de sucesso/idempotência apenas).
 *
 * Etapa 0(d) — DECISÃO DECLARADA: réplica inline da lógica provada (require()
 * entre hooks falha na JSVM; o canal global do boot não é herdado como
 * referência). Nada é herdado de formato1_conv.js.
 *
 * BLOCO DE ATRIBUIÇÃO INICIAL MANTIDO (Etapa 1c — declaratório): nenhum outro
 * arquivo lê $ponteFormato1E3A2 ou PONTE_FORMATO1_E3A2_VERSAO (grep em
 * pocketbase/ retorna apenas este arquivo), portanto o bloco NÃO tem
 * dependências externas — mantido apenas como espelho documental DA VERSÃO
 * CORRIGIDA rev.2 (mantido em sincronia com o callback), e NÃO é usado pelo
 * callback (que resolve por escopo local). Nenhuma dependência decorre dele.
 *
 * VEDAÇÕES: não chama IA, não executa montagem, não altera
 * dossie_montar_pacote_core.js nem qualquer lógica de montagem.
 *
 * NOTA: já existe outro hook na collection leads (dossie_montar_pacote_evento.js,
 * onRecordAfterUpdateSuccess — gatilho de montagem por evento). Este arquivo NÃO
 * o substitui: evento AFTER de modelo ≠ hook de requisição BEFORE — papéis
 * distintos, sem sobreposição.
 *
 * RODADA R-I (28/11/2026, ref. v0.0.272) — ESTE ARQUIVO (duas ações, nenhuma
 * alteração de dado, nenhuma reconversão, nenhuma rota):
 *   AÇÃO 1 — MARCA DE BOOT, PROVA DE DEPLOY: console.log em NÍVEL DE TOPO do
 *     arquivo (executa no boot da VM de carregamento, FORA de callback —
 *     permitido; callbacks rodam em VM re-vinculada e não leem o topo — Fato 5
 *     do Registro Operacional). A versão anterior NÃO tinha esta marca.
 *   AÇÃO 2 — ALINHAMENTO AO RECEPTOR (leads_push_receptor.js, bloco "R-H rev2"):
 *     a classificação de anexos do callback funde DUAS FONTES — grupos do
 *     payload PRIMEIRO e campos de arquivo do REGISTRO (contrato_social,
 *     certificacoes, documentacao_adicional) como segunda origem — com as
 *     MESMAS QUATRO REGRAS de titularidade (S1 nome↔razão social; S2 token de
 *     outra empresa → anexos.outras_empresas, nunca em slot da lead; S3
 *     co-presença no campo do registro; S4 payload da própria lead) e a mesma
 *     vedação de preencher slot vazio com documento análogo. FUSÃO ADITIVA: a
 *     rotina original por payload (`classificarAnexosDoPayload`, espelho e
 *     callback) PERMANECE definida e funciona para quem já a usa. Código novo
 *     escrito DENTRO do callback (inline = dentro do callback, Fato 5).
 */

// ---------- Bloco de atribuição inicial MANTIDO (ver cabeçalho, Etapa 1c): ----------
// espelho documental da versão rev.2; o callback abaixo não o usa.

// R-I (28/11/2026) — MARCA DE BOOT, PROVA DE DEPLOY (instrumentação de prova,
// não lógica de negócio). Ver cabeçalho, AÇÃO 1.
console.log('[LEADS_PONTE_FORMATO1] carregado - versao R-I v0.0.272')

globalThis.PONTE_FORMATO1_E3A2_VERSAO = 'E3A2-PONTE-1.1-REV2'

globalThis.$ponteFormato1E3A2 = (function () {
  const CHAVES = ['dossie', 'cliente', 'secoes', 'anexos']
  const CHAVES_NAO_SECAO = [
    'autorizacao_devolutiva',
    'cadastro',
    'dossie',
    'cliente',
    'secoes',
    'anexos',
    'metadados',
    'meta',
    'consentimento_lgpd',
    'membro_fundador',
    'respostas',
  ]
  const PADRAO_PERGUNTA = /_\d+_\d+/
  const PADRAO_CHAVE_NUMERICA = /^\d+$/
  // FORMATO 1 Rev.2: cabeçalho do bloco secoes = metadados, nunca seção; a
  // validação continua aceitando ambos os formatos (dossiê sem cabeçalho é
  // LEGADO — marcado a jusante em tempo de leitura, nunca reescrito aqui).
  const CHAVES_CABECALHO_REV2 = ['instrumento_versao', 'instrumento_hash']
  const PADRAO_PERGUNTA_ID_REV2 = /^[^.]+\.[^.]+\.[^.]+$/

  // ---------- DETETOR DE BYTES — TRÊS FORMAS DO CAMPO JSON NA JSVM ----------
  // (a) bytes/arranjo com propriedade length numérica (todos os índices
  //     0..length-1 inteiros entre 0 e 255);
  // (b) objeto com chaves numéricas sequenciais a partir de zero e SEM length;
  // (c) objeto JSON já decodificado.

  // Forma (a): TODOS os índices 0..length-1 são inteiros entre 0 e 255.
  function ehArranjoBytes(v) {
    if (
      !v ||
      typeof v !== 'object' ||
      typeof v.length !== 'number' ||
      !isFinite(v.length) ||
      v.length < 1
    )
      return false
    for (let i = 0; i < v.length; i++) {
      const val = v[i]
      if (
        typeof val !== 'number' ||
        !isFinite(val) ||
        Math.floor(val) !== val ||
        val < 0 ||
        val > 255
      )
        return false
    }
    return true
  }

  // Forma (b): SÓ afirmar com as TRÊS condições SIMULTÂNEAS (E3-A rev.2):
  //   1) chaves numéricas e sequenciais a partir de zero;
  //   2) todos os valores inteiros;
  //   3) todos os valores entre 0 e 255.
  // Detecção por chave zero isolada é VEDADA.
  function ehObjetoChavesNumericas0a255(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return false
    if (typeof v.length === 'number') return false // forma (a) tem caminho próprio
    const chaves = Object.keys(v)
    if (chaves.length === 0) return false
    for (let i = 0; i < chaves.length; i++) {
      if (chaves[i] !== String(i)) return false // condição 1: sequencial desde zero
      const val = v[chaves[i]]
      if (typeof val !== 'number' || !isFinite(val) || Math.floor(val) !== val) return false // condição 2: inteiros
      if (val < 0 || val > 255) return false // condição 3: 0..255
    }
    return true
  }

  function decodificarJsonBytes(v) {
    try {
      if (!v || typeof v !== 'object') return null
      let n = -1
      if (typeof v.length === 'number' && isFinite(v.length)) n = v.length
      else if (ehObjetoChavesNumericas0a255(v)) n = Object.keys(v).length
      if (n < 1) return null
      let hex = ''
      for (let i = 0; i < n; i++) {
        const val = v[i]
        if (
          typeof val !== 'number' ||
          !isFinite(val) ||
          Math.floor(val) !== val ||
          val < 0 ||
          val > 255
        )
          return null
        const h = (val & 0xff).toString(16)
        hex += h.length < 2 ? '0' + h : h
      }
      if (hex.length < 2) return null
      return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
    } catch (errDec) {
      console.log(
        '[E3A2_PONTE_F1] decodificarJsonBytes: falha de decodificação: ' +
          ((errDec && errDec.message) || String(errDec)),
      )
      return null
    }
  }

  // Falha de leitura/decodificação é SEMPRE registrada e RELANÇADA (falha
  // fechada) — vedado devolver objeto cru ou continuar silenciosamente.
  function falhaLeitura(idLead, nome, forma, detalhe) {
    const msg =
      'lerJsonCampo: falha de decodificação do campo JSON — lead=' +
      idLead +
      ' campo=' +
      nome +
      ' forma=' +
      forma +
      (detalhe ? ' — ' + detalhe : '')
    console.log('[E3A2_PONTE_F1] ' + msg)
    throw new Error(msg)
  }

  function lerJsonCampo(rec, nome) {
    const idLead = (rec && rec.id) || '(sem id)'
    let v = null
    try {
      v = rec.get(nome)
    } catch (errGet) {
      return falhaLeitura(
        idLead,
        nome,
        'leitura_do_campo',
        (errGet && errGet.message) || String(errGet),
      )
    }
    if (v === null || v === undefined || v === '') return null
    if (typeof v === 'string') {
      try {
        return JSON.parse(v)
      } catch (errStr) {
        return falhaLeitura(
          idLead,
          nome,
          'string_nao_json',
          (errStr && errStr.message) || String(errStr),
        )
      }
    }
    if (typeof v !== 'object') {
      return falhaLeitura(idLead, nome, 'tipo_inesperado', typeof v)
    }
    // (a) bytes/arranjo com length numérica
    if (typeof v.length === 'number') {
      if (ehArranjoBytes(v)) {
        const decA = decodificarJsonBytes(v)
        if (decA === null)
          return falhaLeitura(idLead, nome, 'a_bytes_com_length', 'decodificação falhou')
        return decA // objeto DECODIFICADO — nunca o cru
      }
      console.log(
        '[E3A2_PONTE_F1] objeto com length fora do padrão de bytes (0..255) — lead=' +
          idLead +
          ' campo=' +
          nome +
          ' — segue para formas (b)/(c).',
      )
    }
    // (b) chaves numéricas sequenciais 0..255 sem length
    if (ehObjetoChavesNumericas0a255(v)) {
      const decB = decodificarJsonBytes(v)
      if (decB === null)
        return falhaLeitura(idLead, nome, 'b_chaves_numericas_0_255', 'decodificação falhou')
      return decB // objeto DECODIFICADO — nunca o cru
    }
    // (c) objeto JSON já decodificado
    return v
  }

  // ---------- ETAPA 2 — VALIDAÇÃO DE CONTEÚDO DAS SEÇÕES ----------
  // Aplicada a TODAS as seções (dados_completos OU fallback respostas):
  //   (i)   rejeita chave puramente numérica;
  //   (ii)  rejeita seção cujo valor não é objeto (escalar ou array);
  //   (iii) EXIGE ao menos uma seção no padrão de pergunta /_\d+_\d+/.
  // Seções rejeitadas são REMOVIDAS (com contagem); a conversão só falha com
  // FORMATO1_SECOES_INVALIDAS quando nenhuma seção válida de pergunta restar.
  function validarEFiltrarSecoes(secoes) {
    const rejeitadas = { chave_puramente_numerica: [], valor_nao_objeto: [] }
    const chaves = Object.keys(secoes)
    let validasPergunta = 0
    for (let i = 0; i < chaves.length; i++) {
      const chave = chaves[i]
      if (PADRAO_CHAVE_NUMERICA.test(chave)) {
        rejeitadas.chave_puramente_numerica.push(chave)
        delete secoes[chave]
        continue
      }
      const val = secoes[chave]
      if (val === null || val === undefined || typeof val !== 'object' || Array.isArray(val)) {
        rejeitadas.valor_nao_objeto.push(chave)
        delete secoes[chave]
        continue
      }
      if (PADRAO_PERGUNTA.test(chave) || PADRAO_PERGUNTA_ID_REV2.test(chave)) validasPergunta++
    }
    return { validasPergunta: validasPergunta, rejeitadas: rejeitadas }
  }

  // Extrai seções de pergunta de um mapa de respostas (aninhado no payload ou
  // da coluna respostas). INTERPRETAÇÃO DECLARADA (E3-A rev.2): cada seção de
  // pergunta é gravada como objeto { resposta: <valor original> } — satisfaz a
  // regra (ii) sem inventar dados. Rev.2: chaves de pergunta_id composto
  // (setor.secao.item) e de cabeçalho também são reconhecidas.
  function extrairSecoesDeRespostas(mapaRespostas) {
    const secoes = {}
    if (!mapaRespostas || typeof mapaRespostas !== 'object' || Array.isArray(mapaRespostas))
      return secoes
    const chaves = Object.keys(mapaRespostas)
    for (let i = 0; i < chaves.length; i++) {
      const chave = chaves[i]
      if (CHAVES_CABECALHO_REV2.indexOf(chave) !== -1) continue // Rev.2: metadados de cabeçalho, nunca seção
      if (typeof chave !== 'string') continue
      if (!PADRAO_PERGUNTA.test(chave) && !PADRAO_PERGUNTA_ID_REV2.test(chave)) continue
      if (mapaRespostas[chave] === undefined || mapaRespostas[chave] === null) continue
      secoes[chave] = { resposta: mapaRespostas[chave] }
    }
    return secoes
  }

  // ---------- ETAPA 4 — ANEXOS A PARTIR DO PAYLOAD DECODIFICADO ----------
  // Schema canônico: as TRÊS chaves SEMPRE declaradas; valor NULO quando o
  // anexo não for identificado. Correspondência EXPLÍCITA pelo nome do arquivo;
  // recibos, empréstimos e demais NÃO têm slot canônico → FORA, declarados.
  function classificarAnexosDoPayload(p) {
    const anexos = { balanco_patrimonial: null, dre: null, fluxo_de_caixa: null }
    const fora = []
    const grupos = [
      'certificacoes',
      'contrato_social',
      'documentacao_adicional',
      'demonstrativos',
      'relatorios',
      'complementares',
    ]
    for (let g = 0; g < grupos.length; g++) {
      const arr = p[grupos[g]]
      if (!Array.isArray(arr)) continue
      for (let k = 0; k < arr.length; k++) {
        const nome = arr[k]
        if (typeof nome !== 'string' || !nome) continue
        if (/balanco|balancete|balan_o/i.test(nome)) {
          if (!anexos.balanco_patrimonial) anexos.balanco_patrimonial = []
          anexos.balanco_patrimonial.push(nome)
        } else if (/dre/i.test(nome)) {
          if (!anexos.dre) anexos.dre = []
          anexos.dre.push(nome)
        } else if (/fluxo/i.test(nome)) {
          if (!anexos.fluxo_de_caixa) anexos.fluxo_de_caixa = []
          anexos.fluxo_de_caixa.push(nome)
        } else {
          fora.push(nome)
        }
      }
    }
    return { anexos: anexos, fora: fora }
  }

  // RÉPLICA INLINE da converterSiteParaFormato1E3A2 da migration 0123
  // (base v0.0.247 + correções rev.2: Etapas 1-4).
  function converterSiteParaFormato1(payload, contexto) {
    const ctx = contexto || {}
    const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}

    function str(v) {
      return v === undefined || v === null || typeof v === 'object' ? '' : String(v)
    }
    function obj(v) {
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
    }

    const cadastro = obj(p.cadastro)
    const meta = obj(p.metadados || p.meta)

    // ETAPA 3 — dossie.id / dossie.criado_em NUNCA vazios quando houver dado:
    // id cai para o id da própria lead; criado_em para o created do registro.
    // Vedado inventar: grava NULO com marca (log) e motivo.
    let dossieId = str(
      p.id_dossie || meta.dossie_id || p.site_lead_id || ctx.site_lead_id || ctx.lead_id,
    )
    let dossieCriadoEm = str(
      p.site_created || p.criado_em || p.created || ctx.site_created || ctx.created_registro,
    )
    if (!dossieId) {
      console.log(
        '[E3A2_PONTE_F1] dossie.id NULO — nenhuma fonte disponível (site_lead_id da coluna e id da lead ausentes) — lead=' +
          (ctx.lead_id || '(sem id)') +
          ' — gravado nulo (vedado inventar identificador).',
      )
      dossieId = null
    }
    if (!dossieCriadoEm) {
      console.log(
        '[E3A2_PONTE_F1] dossie.criado_em NULO — nenhuma fonte disponível (payload.created/site_created e created do registro ausentes) — lead=' +
          (ctx.lead_id || '(sem id)') +
          ' — gravado nulo (vedado inventar data).',
      )
      dossieCriadoEm = null
    }

    const dossie = {
      id: dossieId,
      protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
      criado_em: dossieCriadoEm,
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
    }

    const cliente = {
      razao_social: str(cadastro.empresa || p.razao_social || ctx.razao_social),
      cnpj: str(cadastro.cnpj || p.cnpj || ctx.cnpj),
      respondente: str(
        cadastro.nome || p.nome_completo || p.responsavel_envio || ctx.nome_completo,
      ),
      cargo: str(cadastro.cargo || p.cargo || ctx.cargo),
      email: str(cadastro.email || p.email || ctx.email),
      whatsapp: str(cadastro.whatsapp || p.whatsapp || ctx.whatsapp),
      setor: str(p.setor || ctx.setor),
      segmento: str(p.segmento || ctx.segmento),
      autorizacao_devolutiva: str(p.autorizacao_devolutiva || ctx.autorizacao_devolutiva),
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
      versao_questionario: str(p.versao_questionario || meta.versao_questionario || 'V7.2'),
    }

    const secoes = {}
    const chavesPayload = Object.keys(p)
    for (let i = 0; i < chavesPayload.length; i++) {
      const chave = chavesPayload[i]
      if (CHAVES_NAO_SECAO.indexOf(chave) !== -1) continue
      const conteudo = p[chave]
      if (conteudo === undefined || conteudo === null) continue
      if (
        typeof conteudo === 'object' &&
        !Array.isArray(conteudo) &&
        Object.keys(conteudo).length === 0
      )
        continue
      if (CHAVES_CABECALHO_REV2.indexOf(chave) !== -1) continue // Rev.2: metadados de cabeçalho, nunca seção
      secoes[chave] = conteudo
    }
    if (p.secoes && typeof p.secoes === 'object' && !Array.isArray(p.secoes)) {
      const chavesS = Object.keys(p.secoes)
      for (let j = 0; j < chavesS.length; j++) {
        // Rev.2: chaves de cabeçalho dentro de secoes são metadados — nunca seção.
        if (CHAVES_CABECALHO_REV2.indexOf(chavesS[j]) !== -1) continue
        secoes[chavesS[j]] = p.secoes[chavesS[j]]
      }
    }
    // ETAPA 2 (consequência de desenho): as perguntas estão DENTRO do objeto
    // respostas (aninhado no payload decodificado); respostas NÃO é seção — é
    // FONTE. O fallback à coluna respostas da lead é feito no callback quando
    // a conversão retorna FORMATO1_SECOES_VAZIAS (recorte da v0.0.247, agora
    // com o mesmo empacotamento { resposta: valor }).
    const secoesAninhadas = extrairSecoesDeRespostas(p.respostas)
    const chavesAninhadas = Object.keys(secoesAninhadas)
    for (let n = 0; n < chavesAninhadas.length; n++) {
      secoes[chavesAninhadas[n]] = secoesAninhadas[chavesAninhadas[n]]
    }

    if (Object.keys(secoes).length === 0) {
      return {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_VAZIAS',
        motivo: 'Payload do site sem nenhuma seção de questionário reconhecível.',
      }
    }

    // ETAPA 2 — VALIDAÇÃO DE CONTEÚDO (após a conversão, antes de gravar):
    const validacao = validarEFiltrarSecoes(secoes)
    if (validacao.validasPergunta === 0) {
      return {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_INVALIDAS',
        motivo:
          'Validação de conteúdo das seções falhou — nenhuma seção válida no padrão de pergunta (_n_n). Rejeitadas por chave puramente numérica: ' +
          validacao.rejeitadas.chave_puramente_numerica.length +
          ' [' +
          validacao.rejeitadas.chave_puramente_numerica.join(', ') +
          ']; por valor não-objeto: ' +
          validacao.rejeitadas.valor_nao_objeto.length +
          ' [' +
          validacao.rejeitadas.valor_nao_objeto.join(', ') +
          '].',
        rejeitadas: validacao.rejeitadas,
      }
    }

    // ETAPA 4 — anexos a partir do PAYLOAD DECODIFICADO (schema canônico).
    // NOTA R-I (28/11/2026): este espelho documental NÃO é usado por nenhum
    // callback (grep: nada lê $ponteFormato1E3A2 — cabeçalho, Etapa 1c) e NÃO
    // recebe a fusão R-I: a rotina classificarAnexosFusionadoRI vive DENTRO do
    // callback (abaixo, bloco R-I l.774-1105), porque callback roda em VM
    // re-vinculada e não lê este escopo (Fato 5). Referência sem definição aqui
    // reproduziria o defeito da rev.3 (ReferenceError). A cópia OPERANTE do
    // conversor, dentro do callback, chama classificarAnexosFusionadoRI(p, ctx)
    // — réplica do receptor (l.583-588), com as mesmas 4 regras S1-S4.
    const classificacao = classificarAnexosDoPayload(p)

    return {
      ok: true,
      formato1: { dossie: dossie, cliente: cliente, secoes: secoes, anexos: classificacao.anexos },
      anexos_fora: classificacao.fora,
    }
  }

  // ---------- E3-A rev.3 — IDENTIFICADOR SEM DEFINIÇÃO CORRIGIDO ----------
  // chavesFormato1Presentes era REFERENCIADA na linha 518 (este retorno do bloco
  // espelho, executado NO CARREGAMENTO do módulo) e NUNCA definida →
  // ReferenceError no boot, arquivo inteiro falha ao carregar, hook morto
  // (prova 26/11: PATCH 200 em 2,9 ms, nenhuma entrada E3A2_PONTE_F1).
  // Semântica (réplica de dossie_montar_pacote_evento.js): true quando o
  // argumento for objeto, não for array, e contiver as QUATRO chaves canônicas
  // previstas na constante CHAVES deste arquivo.
  function chavesFormato1Presentes(dados) {
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return false
    const chaves = CHAVES
    for (let c = 0; c < chaves.length; c++) {
      if (!(chaves[c] in dados)) return false
    }
    return true
  }

  return {
    CHAVES: CHAVES,
    lerJsonCampo: lerJsonCampo,
    chavesFormato1Presentes: chavesFormato1Presentes,
    converterSiteParaFormato1: converterSiteParaFormato1,
  }
})()

// ---------------------- HOOK DE REGISTRO (BEFORE update, leads) ----------------------
// PocketBase v0.23+: onRecordBeforeUpdateRequest foi renomeado para
// onRecordUpdateRequest — dispara APÓS o carregamento dos dados da requisição e
// ANTES da validação/persistência do registro (mesma semântica do BEFORE).
onRecordUpdateRequest((e) => {
  // ---------- UTILITÁRIOS INLINE (réplica EXATA do espelho acima, rev.2) ----------
  const CHAVES = ['dossie', 'cliente', 'secoes', 'anexos']
  const CHAVES_NAO_SECAO = [
    'autorizacao_devolutiva',
    'cadastro',
    'dossie',
    'cliente',
    'secoes',
    'anexos',
    'metadados',
    'meta',
    'consentimento_lgpd',
    'membro_fundador',
    'respostas',
  ]
  const PADRAO_PERGUNTA = /_\d+_\d+/
  const PADRAO_CHAVE_NUMERICA = /^\d+$/
  // FORMATO 1 Rev.2: cabeçalho do bloco secoes = metadados, nunca seção; a
  // validação continua aceitando ambos os formatos (dossiê sem cabeçalho é
  // LEGADO — marcado a jusante em tempo de leitura, nunca reescrito aqui).
  const CHAVES_CABECALHO_REV2 = ['instrumento_versao', 'instrumento_hash']
  const PADRAO_PERGUNTA_ID_REV2 = /^[^.]+\.[^.]+\.[^.]+$/

  // ---------- DETETOR DE BYTES — TRÊS FORMAS DO CAMPO JSON NA JSVM ----------
  // (a) bytes/arranjo com propriedade length numérica (todos os índices
  //     0..length-1 inteiros entre 0 e 255);
  // (b) objeto com chaves numéricas sequenciais a partir de zero e SEM length;
  // (c) objeto JSON já decodificado.

  // Forma (a): TODOS os índices 0..length-1 são inteiros entre 0 e 255.
  function ehArranjoBytes(v) {
    if (
      !v ||
      typeof v !== 'object' ||
      typeof v.length !== 'number' ||
      !isFinite(v.length) ||
      v.length < 1
    )
      return false
    for (let i = 0; i < v.length; i++) {
      const val = v[i]
      if (
        typeof val !== 'number' ||
        !isFinite(val) ||
        Math.floor(val) !== val ||
        val < 0 ||
        val > 255
      )
        return false
    }
    return true
  }

  // Forma (b): SÓ afirmar com as TRÊS condições SIMULTÂNEAS (E3-A rev.2):
  //   1) chaves numéricas e sequenciais a partir de zero;
  //   2) todos os valores inteiros;
  //   3) todos os valores entre 0 e 255.
  // Detecção por chave zero isolada é VEDADA.
  function ehObjetoChavesNumericas0a255(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return false
    if (typeof v.length === 'number') return false // forma (a) tem caminho próprio
    const chaves = Object.keys(v)
    if (chaves.length === 0) return false
    for (let i = 0; i < chaves.length; i++) {
      if (chaves[i] !== String(i)) return false // condição 1: sequencial desde zero
      const val = v[chaves[i]]
      if (typeof val !== 'number' || !isFinite(val) || Math.floor(val) !== val) return false // condição 2: inteiros
      if (val < 0 || val > 255) return false // condição 3: 0..255
    }
    return true
  }

  function decodificarJsonBytes(v) {
    try {
      if (!v || typeof v !== 'object') return null
      let n = -1
      if (typeof v.length === 'number' && isFinite(v.length)) n = v.length
      else if (ehObjetoChavesNumericas0a255(v)) n = Object.keys(v).length
      if (n < 1) return null
      let hex = ''
      for (let i = 0; i < n; i++) {
        const val = v[i]
        if (
          typeof val !== 'number' ||
          !isFinite(val) ||
          Math.floor(val) !== val ||
          val < 0 ||
          val > 255
        )
          return null
        const h = (val & 0xff).toString(16)
        hex += h.length < 2 ? '0' + h : h
      }
      if (hex.length < 2) return null
      return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
    } catch (errDec) {
      console.log(
        '[E3A2_PONTE_F1] decodificarJsonBytes: falha de decodificação: ' +
          ((errDec && errDec.message) || String(errDec)),
      )
      return null
    }
  }

  // Falha de leitura/decodificação é SEMPRE registrada e RELANÇADA (falha
  // fechada) — vedado devolver objeto cru ou continuar silenciosamente.
  function falhaLeitura(idLead, nome, forma, detalhe) {
    const msg =
      'lerJsonCampo: falha de decodificação do campo JSON — lead=' +
      idLead +
      ' campo=' +
      nome +
      ' forma=' +
      forma +
      (detalhe ? ' — ' + detalhe : '')
    console.log('[E3A2_PONTE_F1] ' + msg)
    throw new Error(msg)
  }

  function lerJsonCampo(rec, nome) {
    const idLead = (rec && rec.id) || '(sem id)'
    let v = null
    try {
      v = rec.get(nome)
    } catch (errGet) {
      return falhaLeitura(
        idLead,
        nome,
        'leitura_do_campo',
        (errGet && errGet.message) || String(errGet),
      )
    }
    if (v === null || v === undefined || v === '') return null
    if (typeof v === 'string') {
      try {
        return JSON.parse(v)
      } catch (errStr) {
        return falhaLeitura(
          idLead,
          nome,
          'string_nao_json',
          (errStr && errStr.message) || String(errStr),
        )
      }
    }
    if (typeof v !== 'object') {
      return falhaLeitura(idLead, nome, 'tipo_inesperado', typeof v)
    }
    // (a) bytes/arranjo com length numérica
    if (typeof v.length === 'number') {
      if (ehArranjoBytes(v)) {
        const decA = decodificarJsonBytes(v)
        if (decA === null)
          return falhaLeitura(idLead, nome, 'a_bytes_com_length', 'decodificação falhou')
        return decA // objeto DECODIFICADO — nunca o cru
      }
      console.log(
        '[E3A2_PONTE_F1] objeto com length fora do padrão de bytes (0..255) — lead=' +
          idLead +
          ' campo=' +
          nome +
          ' — segue para formas (b)/(c).',
      )
    }
    // (b) chaves numéricas sequenciais 0..255 sem length
    if (ehObjetoChavesNumericas0a255(v)) {
      const decB = decodificarJsonBytes(v)
      if (decB === null)
        return falhaLeitura(idLead, nome, 'b_chaves_numericas_0_255', 'decodificação falhou')
      return decB // objeto DECODIFICADO — nunca o cru
    }
    // (c) objeto JSON já decodificado
    return v
  }

  // ---------- ETAPA 2 — VALIDAÇÃO DE CONTEÚDO DAS SEÇÕES ----------
  function validarEFiltrarSecoes(secoes) {
    const rejeitadas = { chave_puramente_numerica: [], valor_nao_objeto: [] }
    const chaves = Object.keys(secoes)
    let validasPergunta = 0
    for (let i = 0; i < chaves.length; i++) {
      const chave = chaves[i]
      if (PADRAO_CHAVE_NUMERICA.test(chave)) {
        rejeitadas.chave_puramente_numerica.push(chave)
        delete secoes[chave]
        continue
      }
      const val = secoes[chave]
      if (val === null || val === undefined || typeof val !== 'object' || Array.isArray(val)) {
        rejeitadas.valor_nao_objeto.push(chave)
        delete secoes[chave]
        continue
      }
      if (PADRAO_PERGUNTA.test(chave) || PADRAO_PERGUNTA_ID_REV2.test(chave)) validasPergunta++
    }
    return { validasPergunta: validasPergunta, rejeitadas: rejeitadas }
  }

  function extrairSecoesDeRespostas(mapaRespostas) {
    const secoes = {}
    if (!mapaRespostas || typeof mapaRespostas !== 'object' || Array.isArray(mapaRespostas))
      return secoes
    const chaves = Object.keys(mapaRespostas)
    for (let i = 0; i < chaves.length; i++) {
      const chave = chaves[i]
      if (CHAVES_CABECALHO_REV2.indexOf(chave) !== -1) continue // Rev.2: metadados de cabeçalho, nunca seção
      if (typeof chave !== 'string') continue
      if (!PADRAO_PERGUNTA.test(chave) && !PADRAO_PERGUNTA_ID_REV2.test(chave)) continue
      if (mapaRespostas[chave] === undefined || mapaRespostas[chave] === null) continue
      secoes[chave] = { resposta: mapaRespostas[chave] }
    }
    return secoes
  }

  // ===================== R-I (28/11/2026) — FUSÃO DE FONTES + ATRIBUIÇÃO S1-S4 (INLINE NO CALLBACK) =====================
  // MARCA DE ORIGEM: lógica replicada do RECEPTOR (pocketbase/hooks/leads_push_receptor.js),
  // bloco "R-H rev2 (27/11/2026)" — o receptor é a FONTE DA VERDADE deste comportamento.
  // Correspondência de trechos (ponte → receptor):
  //   TERMOS_CONTABEIS_SOCIETARIOS_RI ........... receptor l.174-340 (TERMOS_CONTABEIS_SOCIETARIOS_RH)
  //   tokensDeTextoRI / tokenSignificativoRI .... receptor l.341-347 (tokensDeTextoRH / tokenSignificativoRH)
  //   listaNomesArquivoRI ....................... receptor l.348-370 (listaNomesArquivoRH)
  //   classificarAnexosFusionadoRI .............. receptor l.371-477 (classificarAnexosFusionadoRH)
  //   chamada na conversão ...................... receptor l.583-588 (converterPushParaFormato1, ETAPA 4)
  // FUSÃO ADITIVA: classificarAnexosDoPayload (ABAIXO) permanece definida e funcionando
  // para quem já a usa; a conversão (converterSiteParaFormato1, abaixo) passa a usar a
  // rotina fundida — grupos do payload PRIMEIRO e campos de arquivo do REGISTRO
  // (contrato_social, certificacoes, documentacao_adicional) como segunda origem — com as
  // MESMAS QUATRO REGRAS de titularidade do receptor e o MESMO destino de documento de
  // empresa do grupo (anexos.outras_empresas, JAMAIS em slot da lead). Arquivo sem nenhum
  // sinal (sem token no nome e sem âncora de co-presença no campo) fica NÃO IDENTIFICADO,
  // fora de slot (criterio S4/sem_slot).
  const TERMOS_CONTABEIS_SOCIETARIOS_RI = [
    'ltda',
    'limitada',
    'eireli',
    'epps',
    'sociedade',
    'anonima',
    'companhia',
    'empresa',
    'balanco',
    'balancos',
    'balancete',
    'balancetes',
    'balan',
    'dre',
    'ecd',
    'ecf',
    'efd',
    'sped',
    'dctf',
    'demonstracao',
    'demonstracoes',
    'demonstrativo',
    'demonstrativos',
    'financeiro',
    'financeira',
    'financeiros',
    'financeiras',
    'contabil',
    'contabeis',
    'contabilidade',
    'contrato',
    'contratual',
    'social',
    'consolidado',
    'consolidada',
    'consolidados',
    'consolidadas',
    'condensado',
    'condensada',
    'condensados',
    'condensadas',
    'certificacao',
    'certificacoes',
    'certificado',
    'certificados',
    'digital',
    'digitais',
    'documentacao',
    'adicional',
    'complementar',
    'complementares',
    'societario',
    'societaria',
    'alteracao',
    'alteracoes',
    'registro',
    'junta',
    'comercial',
    'receita',
    'federal',
    'anual',
    'exercicio',
    'relatorio',
    'relatorios',
    'gerencial',
    'gerenciais',
    'gestao',
    'tributario',
    'tributarios',
    'guia',
    'guias',
    'darf',
    'simples',
    'nacional',
    'nota',
    'notas',
    'fiscal',
    'fiscais',
    'faturamento',
    'folha',
    'pagamento',
    'ponto',
    'atestado',
    'capacidade',
    'tecnica',
    'tecnicas',
    'socio',
    'socios',
    'participacao',
    'participacoes',
    'cotas',
    'acoes',
    'capital',
    'subscricao',
    'pessoa',
    'juridica',
    'cnae',
    'inscricao',
    'estadual',
    'municipal',
    'ficha',
    'cadastral',
    'modelo',
    'mensal',
    'mensais',
    'trimestral',
    'patrimonial',
    'patrimonio',
    'resultado',
    'atos',
    'assembleia',
    'diretoria',
    'procuracao',
    'qualificacao',
    'responsabilidade',
    'administrador',
    'administradores',
    'consultoria',
    'assessoria',
    'engenharia',
    'servicos',
    'comercio',
    'industria',
    'distribuidora',
    'transportes',
    'construtora',
    'fluxo',
    'caixa',
    'conciliacao',
    'bancaria',
    'bancarias',
    'extrato',
    'extratos',
    'banco',
    'cnpj',
    'cpf',
    'comprovante',
    'declaracao',
    'declaracoes',
    'irpj',
    'irpf',
    'resumo',
    'planilha',
    'controle',
    'lancamento',
    'lancamentos',
    'lev levantamento',
    'levantamento',
    'encerramento',
    'pdf',
    'xlsx',
    'xls',
    'docx',
    'doc',
    'odt',
    'txt',
    'csv',
    'ods',
    'zip',
    'rar',
    'ofx',
    'xml',
    'jpg',
    'jpeg',
    'png',
  ]
  const tokensDeTextoRI = (texto) =>
    String(texto || '')
      .toLowerCase()
      .replace(/\.[a-z0-9]{2,5}$/, '')
      .split(/[^a-zà-ú0-9]+/)
  const tokenSignificativoRI = (t) =>
    t && t.length >= 4 && !/^[0-9]+$/.test(t) && TERMOS_CONTABEIS_SOCIETARIOS_RI.indexOf(t) === -1
  const listaNomesArquivoRI = (v) => {
    if (v === null || v === undefined || v === '') return []
    if (Array.isArray(v)) {
      const out = []
      for (let i = 0; i < v.length; i++) {
        const s = v[i]
        if (typeof s === 'string' && s.trim()) out.push(s.trim())
      }
      return out
    }
    if (typeof v === 'string') {
      const t = v.trim()
      if (!t) return []
      if (t.charAt(0) === '[') {
        try {
          const j = JSON.parse(t)
          if (Array.isArray(j)) return listaNomesArquivoRI(j)
        } catch (_) {}
      }
      return [t]
    }
    return []
  }
  const classificarAnexosFusionadoRI = (p, ctx) => {
    const anexos = {
      balanco_patrimonial: null,
      dre: null,
      fluxo_de_caixa: null,
      outras_empresas: null,
      titularidade: {},
    }
    const fora = []
    const vistos = {}
    const ctxObj = ctx && typeof ctx === 'object' ? ctx : {}
    const razaoTokens = []
    const toksRazao = tokensDeTextoRI(ctxObj.razao_social)
    for (let i = 0; i < toksRazao.length; i++) {
      const t = toksRazao[i]
      if (tokenSignificativoRI(t) && razaoTokens.indexOf(t) === -1) razaoTokens.push(t)
    }
    const atribuir = (nome, campoFonte) => {
      if (typeof nome !== 'string' || !nome || vistos[nome]) return
      vistos[nome] = true
      const toksNome = tokensDeTextoRI(nome)
      let outroToken = null
      let tokenProprio = false
      for (let i = 0; i < toksNome.length; i++) {
        const t = toksNome[i]
        if (!tokenSignificativoRI(t)) continue
        if (razaoTokens.indexOf(t) !== -1) {
          tokenProprio = true
          continue
        }
        outroToken = t
        break
      }
      const sinal =
        'arquivo="' +
        nome +
        '"; campo=' +
        campoFonte +
        '; tokens_razao_social=[' +
        razaoTokens.join(', ') +
        ']'
      if (outroToken) {
        anexos.titularidade[nome] = {
          titular: outroToken,
          outra_empresa: true,
          criterio: 'S2_nome_contem_token_de_outra_empresa',
          sinal: sinal + '; token_nao_vinculado="' + outroToken + '"',
          slot: null,
          vinculo:
            'empresa do mesmo grupo — participação de sócio (declarado pelo titular, 27/11/2026); arquivo PRESERVADO em área própria (anexos.outras_empresas); vedado usar em slot do dossiê da lead',
        }
        if (!anexos.outras_empresas) anexos.outras_empresas = []
        anexos.outras_empresas.push({
          arquivo: nome,
          empresa: outroToken,
          campo_fonte: campoFonte,
          criterio: 'S2_nome_contem_token_de_outra_empresa',
          sinal: sinal + '; token_nao_vinculado="' + outroToken + '"',
          vinculo: 'mesmo grupo — participação de sócio (declarado pelo titular)',
        })
        return
      }
      const criterio =
        campoFonte.indexOf('registro:') === 0
          ? tokenProprio
            ? 'S1_nome_contem_token_da_razao_social'
            : 'S3_copresenca_no_campo_do_registro'
          : tokenProprio
            ? 'S1_nome_contem_token_da_razao_social'
            : 'S4_payload_da_propria_lead'
      let slot = null
      if (/balanco|balancete|balan_o/i.test(nome)) slot = 'balanco_patrimonial'
      else if (/dre/i.test(nome)) slot = 'dre'
      else if (/fluxo/i.test(nome)) slot = 'fluxo_de_caixa'
      anexos.titularidade[nome] = {
        titular: 'lead',
        outra_empresa: false,
        criterio: criterio,
        sinal: sinal,
        slot: slot || 'sem_slot_canonico',
      }
      if (slot) {
        if (!anexos[slot]) anexos[slot] = []
        anexos[slot].push(nome)
      } else {
        fora.push(nome)
      }
    }
    const grupos = [
      'certificacoes',
      'contrato_social',
      'documentacao_adicional',
      'demonstrativos',
      'relatorios',
      'complementares',
    ]
    for (let g = 0; g < grupos.length; g++) {
      const arr = Array.isArray(p[grupos[g]]) ? p[grupos[g]] : []
      for (let k = 0; k < arr.length; k++) atribuir(arr[k], 'payload:' + grupos[g])
    }
    const camposArquivo = ['contrato_social', 'certificacoes', 'documentacao_adicional']
    for (let c = 0; c < camposArquivo.length; c++) {
      const nomes = listaNomesArquivoRI(ctxObj[camposArquivo[c]])
      for (let k = 0; k < nomes.length; k++) atribuir(nomes[k], 'registro:' + camposArquivo[c])
    }
    return { anexos: anexos, fora: fora }
  }
  // ===================== FIM DO BLOCO R-I — FUSÃO DE FONTES + ATRIBUIÇÃO S1-S4 =====================

  // ---------- ETAPA 4 — ANEXOS A PARTIR DO PAYLOAD DECODIFICADO ----------
  function classificarAnexosDoPayload(p) {
    const anexos = { balanco_patrimonial: null, dre: null, fluxo_de_caixa: null }
    const fora = []
    const grupos = [
      'certificacoes',
      'contrato_social',
      'documentacao_adicional',
      'demonstrativos',
      'relatorios',
      'complementares',
    ]
    for (let g = 0; g < grupos.length; g++) {
      const arr = p[grupos[g]]
      if (!Array.isArray(arr)) continue
      for (let k = 0; k < arr.length; k++) {
        const nome = arr[k]
        if (typeof nome !== 'string' || !nome) continue
        if (/balanco|balancete|balan_o/i.test(nome)) {
          if (!anexos.balanco_patrimonial) anexos.balanco_patrimonial = []
          anexos.balanco_patrimonial.push(nome)
        } else if (/dre/i.test(nome)) {
          if (!anexos.dre) anexos.dre = []
          anexos.dre.push(nome)
        } else if (/fluxo/i.test(nome)) {
          if (!anexos.fluxo_de_caixa) anexos.fluxo_de_caixa = []
          anexos.fluxo_de_caixa.push(nome)
        } else {
          fora.push(nome)
        }
      }
    }
    return { anexos: anexos, fora: fora }
  }

  // RÉPLICA INLINE da converterSiteParaFormato1E3A2 da migration 0123
  // (base v0.0.247 + correções rev.2: Etapas 1-4).
  function converterSiteParaFormato1(payload, contexto) {
    const ctx = contexto || {}
    const p = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {}

    function str(v) {
      return v === undefined || v === null || typeof v === 'object' ? '' : String(v)
    }
    function obj(v) {
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
    }

    const cadastro = obj(p.cadastro)
    const meta = obj(p.metadados || p.meta)

    // ETAPA 3 — dossie.id / dossie.criado_em NUNCA vazios quando houver dado:
    // id cai para o id da própria lead; criado_em para o created do registro.
    // Vedado inventar: grava NULO com marca (log) e motivo.
    let dossieId = str(
      p.id_dossie || meta.dossie_id || p.site_lead_id || ctx.site_lead_id || ctx.lead_id,
    )
    let dossieCriadoEm = str(
      p.site_created || p.criado_em || p.created || ctx.site_created || ctx.created_registro,
    )
    if (!dossieId) {
      console.log(
        '[E3A2_PONTE_F1] dossie.id NULO — nenhuma fonte disponível (site_lead_id da coluna e id da lead ausentes) — lead=' +
          (ctx.lead_id || '(sem id)') +
          ' — gravado nulo (vedado inventar identificador).',
      )
      dossieId = null
    }
    if (!dossieCriadoEm) {
      console.log(
        '[E3A2_PONTE_F1] dossie.criado_em NULO — nenhuma fonte disponível (payload.created/site_created e created do registro ausentes) — lead=' +
          (ctx.lead_id || '(sem id)') +
          ' — gravado nulo (vedado inventar data).',
      )
      dossieCriadoEm = null
    }

    const dossie = {
      id: dossieId,
      protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
      criado_em: dossieCriadoEm,
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
    }

    const cliente = {
      razao_social: str(cadastro.empresa || p.razao_social || ctx.razao_social),
      cnpj: str(cadastro.cnpj || p.cnpj || ctx.cnpj),
      respondente: str(
        cadastro.nome || p.nome_completo || p.responsavel_envio || ctx.nome_completo,
      ),
      cargo: str(cadastro.cargo || p.cargo || ctx.cargo),
      email: str(cadastro.email || p.email || ctx.email),
      whatsapp: str(cadastro.whatsapp || p.whatsapp || ctx.whatsapp),
      setor: str(p.setor || ctx.setor),
      segmento: str(p.segmento || ctx.segmento),
      autorizacao_devolutiva: str(p.autorizacao_devolutiva || ctx.autorizacao_devolutiva),
      formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
      versao_questionario: str(p.versao_questionario || meta.versao_questionario || 'V7.2'),
    }

    const secoes = {}
    const chavesPayload = Object.keys(p)
    for (let i = 0; i < chavesPayload.length; i++) {
      const chave = chavesPayload[i]
      if (CHAVES_NAO_SECAO.indexOf(chave) !== -1) continue
      // Rev.2: chaves de cabeçalho do bloco secoes são metadados — nunca seção.
      if (CHAVES_CABECALHO_REV2.indexOf(chave) !== -1) continue
      const conteudo = p[chave]
      if (conteudo === undefined || conteudo === null) continue
      if (
        typeof conteudo === 'object' &&
        !Array.isArray(conteudo) &&
        Object.keys(conteudo).length === 0
      )
        continue
      secoes[chave] = conteudo
    }
    if (p.secoes && typeof p.secoes === 'object' && !Array.isArray(p.secoes)) {
      const chavesS = Object.keys(p.secoes)
      for (let j = 0; j < chavesS.length; j++) {
        // Rev.2: chaves de cabeçalho dentro de secoes são metadados — nunca seção.
        if (CHAVES_CABECALHO_REV2.indexOf(chavesS[j]) !== -1) continue
        secoes[chavesS[j]] = p.secoes[chavesS[j]]
      }
    }
    // ETAPA 2 (consequência de desenho): as perguntas estão DENTRO do objeto
    // respostas (aninhado no payload decodificado); respostas NÃO é seção — é
    // FONTE. O fallback à coluna respostas da lead é feito no callback quando
    // a conversão retorna FORMATO1_SECOES_VAZIAS (recorte da v0.0.247, agora
    // com o mesmo empacotamento { resposta: valor }).
    const secoesAninhadas = extrairSecoesDeRespostas(p.respostas)
    const chavesAninhadas = Object.keys(secoesAninhadas)
    for (let n = 0; n < chavesAninhadas.length; n++) {
      secoes[chavesAninhadas[n]] = secoesAninhadas[chavesAninhadas[n]]
    }

    if (Object.keys(secoes).length === 0) {
      return {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_VAZIAS',
        motivo: 'Payload do site sem nenhuma seção de questionário reconhecível.',
      }
    }

    // ETAPA 2 — VALIDAÇÃO DE CONTEÚDO (após a conversão, antes de gravar):
    const validacao = validarEFiltrarSecoes(secoes)
    if (validacao.validasPergunta === 0) {
      return {
        ok: false,
        codigo_erro: 'FORMATO1_SECOES_INVALIDAS',
        motivo:
          'Validação de conteúdo das seções falhou — nenhuma seção válida no padrão de pergunta (_n_n). Rejeitadas por chave puramente numérica: ' +
          validacao.rejeitadas.chave_puramente_numerica.length +
          ' [' +
          validacao.rejeitadas.chave_puramente_numerica.join(', ') +
          ']; por valor não-objeto: ' +
          validacao.rejeitadas.valor_nao_objeto.length +
          ' [' +
          validacao.rejeitadas.valor_nao_objeto.join(', ') +
          '].',
        rejeitadas: validacao.rejeitadas,
      }
    }

    // ETAPA 4 — anexos FUSÃO R-I (28/11/2026): payload PRIMEIRO + campos de
    // arquivo do REGISTRO como segunda origem. MARCA DE ORIGEM: réplica do
    // RECEPTOR pocketbase/hooks/leads_push_receptor.js, l.583-588
    // (converterPushParaFormato1: `const classificacaoRH =
    // classificarAnexosFusionadoRH(p, ctx)`), com a rotina
    // classificarAnexosFusionadoRI deste arquivo (acima, l.774-1095)
    // correspondendo ao classificarAnexosFusionadoRH do receptor (l.371-477).
    // Mesmas 4 regras (S1/S2/S3/S4), mesmo destino anexos.outras_empresas,
    // mesma vedação de slot da lead para documento de outra empresa.
    // FUSÃO ADITIVA: classificarAnexosDoPayload (abaixo) segue definida e
    // funcionando para quem já a usa — apenas o ponto de chamada muda.
    const classificacao = classificarAnexosFusionadoRI(p, ctx)

    // FORMATO 1 Rev.2: o cabeçalho (instrumento_versao + instrumento_hash) é
    // transportado UMA vez, no nível do objeto formato1 — nunca como seção e
    // nunca injetado nas respostas. Fonte: chaves de topo do payload ou dentro
    // do bloco secoes do payload. Sua ausência é permitida (dossiê LEGADO).
    const cabecalhoRev2 = {}
    const fontesCabecalho = [p, p.secoes && typeof p.secoes === 'object' ? p.secoes : {}]
    for (let f = 0; f < fontesCabecalho.length; f++) {
      const fonteCab = fontesCabecalho[f] || {}
      for (let c = 0; c < CHAVES_CABECALHO_REV2.length; c++) {
        const chaveCab = CHAVES_CABECALHO_REV2[c]
        const valorCab = fonteCab[chaveCab]
        if (
          cabecalhoRev2[chaveCab] === undefined &&
          typeof valorCab === 'string' &&
          valorCab.trim() !== ''
        ) {
          cabecalhoRev2[chaveCab] = valorCab.trim()
        }
      }
    }
    if (cabecalhoRev2.instrumento_versao || cabecalhoRev2.instrumento_hash) {
      // anexado apenas quando presente — legado segue sem cabeçalho, intocado.
      return {
        ok: true,
        formato1: {
          dossie: dossie,
          cliente: cliente,
          secoes: secoes,
          anexos: classificacao.anexos,
          instrumento_versao: cabecalhoRev2.instrumento_versao || null,
          instrumento_hash: cabecalhoRev2.instrumento_hash || null,
        },
        anexos_fora: classificacao.fora,
      }
    }

    return {
      ok: true,
      formato1: {
        dossie: dossie,
        cliente: cliente,
        secoes: secoes,
        anexos: classificacao.anexos,
      },
      anexos_fora: classificacao.fora,
    }
  }

  // ---------- E3-A rev.3 — RÉPLICA INLINE no callback (junto das demais) ----------
  // chavesFormato1Presentes — mesma semântica do bloco espelho, definida aqui
  // por escopo local (requisito rev.2: ZERO leitura de globalThis no callback).
  function chavesFormato1Presentes(dados) {
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return false
    for (let c = 0; c < CHAVES.length; c++) {
      if (!(CHAVES[c] in dados)) return false
    }
    return true
  }

  // ---------- FALHA FECHADA (Etapa 2): critérios de saída do callback ----------
  // ÚNICAS saídas silenciosas permitidas: (1) escrita que não promove para
  // 'novo' (verificada logo abaixo); (2) lead já com as 4 chaves (idempotência).
  // Se a rotina de conversão não estiver disponível, ou a leitura do campo JSON
  // falhar em qualquer forma, ou a conversão não produzir as 4 chaves, ou
  // levantar exceção em qualquer ponto, a escrita de promoção é ABORTADA com
  // erro de API 400 contendo o id da lead e o motivo, com registro em
  // logs_auditoria (ação E3A2_PONTE_F1). VEDADO seguir sem conversão.

  function abortarConversao(leadId, codigo, motivo, extras) {
    // (e) Aborto com rastreabilidade: log + logs_auditoria + origem + erro 400.
    console.log(
      '[E3A2_PONTE_F1] ABORTO DA ESCRITA: lead=' +
        leadId +
        ' codigo=' +
        codigo +
        ' motivo=' +
        motivo,
    )
    try {
      const col = $app.findCollectionByNameOrId('logs_auditoria')
      const lg = new Record(col)
      // Etapa 1: resolução por escopo local — id do usuário de serviço fixo do
      // projeto (mesmo valor do fallback anterior, sem leitura do canal do boot).
      lg.set('user', '4ttxs3b1k4kmu8l')
      lg.set('action', 'E3A2_PONTE_F1')
      lg.set('resource', 'falha_conversao')
      const detalhes = { lead_id: leadId, codigo_erro: codigo, motivo: motivo }
      if (extras && typeof extras === 'object') {
        const chavesExtras = Object.keys(extras)
        for (let x = 0; x < chavesExtras.length; x++) {
          detalhes[chavesExtras[x]] = extras[chavesExtras[x]]
        }
      }
      lg.set('details', JSON.stringify(detalhes))
      $app.save(lg)
    } catch (errLogF) {
      console.log('[E3A2_PONTE_F1] falha ao gravar logs_auditoria: ' + (errLogF && errLogF.message))
    }
    throw new BadRequestError(
      'FORMATO1_CONVERSAO_FALHOU_E3A2 — lead=' + leadId + ' — ' + codigo + ': ' + motivo,
    )
  }

  try {
    const rec = e.record
    const statusNovo = String(rec.get('status') || '')
    if (statusNovo !== 'novo') return e.next()

    const leadId = rec.id

    // FALHA FECHADA — disponibilidade da rotina de conversão verificada DENTRO
    // do fluxo de promoção (só escritas para 'novo' chegam aqui): se qualquer
    // utilitário não estiver disponível, ABORTO com erro 400 e rastreabilidade
    // (nunca seguir sem conversão — guarda antiga era fail-open).
    if (
      typeof converterSiteParaFormato1 !== 'function' ||
      typeof lerJsonCampo !== 'function' ||
      typeof chavesFormato1Presentes !== 'function'
    ) {
      abortarConversao(
        leadId,
        'CONVERSAO_INDISPONIVEL',
        'Rotina de conversão site→Formato 1 indisponível dentro do hook — promoção para status novo abortada (falha fechada). Nenhuma lead atravessa sem Formato 1.',
      )
    }

    // ETAPA 1 — leitura com as três formas; falha de decodificação é EXCEÇÃO
    // capturada logo abaixo → falha fechada (nunca continuidade silenciosa).
    let dc = null
    try {
      dc = lerJsonCampo(rec, 'dados_completos')
    } catch (errLeituraDC) {
      abortarConversao(
        leadId,
        'LEITURA_DADOS_COMPLETOS_FALHOU',
        'Falha de leitura/decodificação do campo JSON dados_completos (falha fechada): ' +
          ((errLeituraDC && errLeituraDC.message) || String(errLeituraDC)),
      )
    }

    // (c) IDEMPOTÊNCIA — Formato 1 válido não é reconversível (saída silenciosa
    // permitida pela falha fechada: lead já com as 4 chaves).
    if (dc && chavesFormato1Presentes(dc)) {
      if (String(rec.get('origem') || '') !== 'ja_formato1') {
        rec.set('origem', 'ja_formato1')
      }
      return e.next()
    }

    // (b) Promoção para 'novo' com payload bruto → converter.
    const bruto = dc || {}
    const contexto = {
      lead_id: leadId,
      created_registro: String(rec.get('created') || ''),
      site_lead_id: String(rec.get('site_lead_id') || ''),
      protocolo: String(rec.get('protocolo') || ''),
      site_created: String(rec.get('site_created') || ''),
      formato_interesse: String(rec.get('formato_interesse') || ''),
      razao_social: String(rec.get('razao_social') || ''),
      cnpj: String(rec.get('cnpj') || ''),
      nome_completo: String(rec.get('nome_completo') || ''),
      cargo: String(rec.get('cargo') || ''),
      email: String(rec.get('email') || ''),
      whatsapp: String(rec.get('whatsapp') || ''),
      setor: String(rec.get('setor') || ''),
      segmento: String(rec.get('segmento') || ''),
      autorizacao_devolutiva: String(rec.get('autorizacao_devolutiva') || ''),
      documentacao_adicional: rec.get('documentacao_adicional'),
      certificacoes: rec.get('certificacoes'),
      contrato_social: rec.get('contrato_social'),
    }

    // E3-A CORREÇÃO DA FONTE (25/11/2026, ref. v0.0.246; estendida na rev.2) —
    // campo 'respostas' como FONTE ADICIONAL de seções, acionada SOMENTE quando
    // a conversão de dados_completos retorna FORMATO1_SECOES_VAZIAS
    // (dados_completos permanece fonte primária; o conversor agora extrai por
    // conta própria as seções do objeto respostas ANINHADO no payload).
    // Recorte EXPLÍCITO por PADRÃO DE NOME (prova Etapa 1: beatekteste2026 59 chaves
    // e Aurora Trading t8zia1qyovt9cof 71 chaves — mesma fronteira em ambas):
    // chave de questionário = contém DOIS grupos numéricos separados por underscore
    // (/_\d+_\d+/ → ex. industria_1_1); caso contrário é chave de controle
    // (industria_cargo, industria_cnpj, industria_data, industria_razaoSocial,
    // industria_respondente, industria_segmento, industria_segmentoOutro).
    // VEDADO exclusão negativa pura sobre respostas (chaves de formulário virariam
    // seções falsas sem erro).
    let res = converterSiteParaFormato1(bruto, contexto)
    if (!res.ok && res.codigo_erro === 'FORMATO1_SECOES_VAZIAS') {
      let respostasFonte = null
      try {
        respostasFonte = lerJsonCampo(rec, 'respostas')
      } catch (errLeituraResp) {
        abortarConversao(
          leadId,
          'LEITURA_RESPOSTAS_FALHOU',
          'Falha de leitura/decodificação do campo JSON respostas no fallback (falha fechada): ' +
            ((errLeituraResp && errLeituraResp.message) || String(errLeituraResp)),
        )
      }
      const respObj =
        respostasFonte &&
        typeof respostasFonte === 'object' &&
        !Array.isArray(respostasFonte) &&
        Object.keys(respostasFonte).length > 0
          ? respostasFonte
          : null
      if (respObj) {
        // Recorte: somente chaves de questionário (padrão _\d+_\d+) viram seções.
        // INTERPRETAÇÃO DECLARADA (rev.2): cada seção é gravada como objeto
        // { resposta: <valor original> } — regra (ii) sem inventar dados.
        const secoesRecorte = {}
        const chavesResp = Object.keys(respObj)
        for (let r = 0; r < chavesResp.length; r++) {
          const chaveR = chavesResp[r]
          if (typeof chaveR !== 'string' || !PADRAO_PERGUNTA.test(chaveR)) continue
          if (respObj[chaveR] === undefined || respObj[chaveR] === null) continue
          secoesRecorte[chaveR] = { resposta: respObj[chaveR] }
        }
        if (Object.keys(secoesRecorte).length === 0) {
          // Fallback acionado, campo presente e preenchido, NENHUMA chave passou no
          // recorte → código próprio, pela mesma rotina de falha fechada.
          abortarConversao(
            leadId,
            'FORMATO1_RESPOSTAS_SEM_SECOES',
            'Fallback ao campo respostas acionado (dados_completos sem seções): campo presente e preenchido, mas nenhuma chave passou no recorte de questionário (padrão _n_n) — promoção abortada (falha fechada).',
          )
        }
        // ≥1 seção do recorte → refazer a conversão com as seções substituídas
        // pelas do recorte, a partir do bruto (dc || {}), mantendo dossie/cliente/
        // anexos exatamente como a função já produz. CÓPIA do bruto: sem mutação
        // do objeto preservado em respostas.payload_original_site.
        const brutoComSecoes = Object.assign({}, bruto)
        brutoComSecoes.secoes = secoesRecorte
        const res2 = converterSiteParaFormato1(brutoComSecoes, contexto)
        if (res2.ok) {
          res = res2
        } else {
          // Falha fechada: aborta com o código PRÓPRIO da reconversão (pode ser
          // FORMATO1_SECOES_INVALIDAS ou outro), nunca continuidade silenciosa.
          abortarConversao(
            leadId,
            res2.codigo_erro || 'CONVERSAO_FALHOU',
            res2.motivo || 'sem motivo',
            res2.rejeitadas ? { secoes_rejeitadas: res2.rejeitadas } : undefined,
          )
        }
      }
      // respostas vazio/ausente → mantém o aborto atual FORMATO1_SECOES_VAZIAS.
    }
    if (!res.ok) {
      abortarConversao(
        leadId,
        res.codigo_erro || 'CONVERSAO_FALHOU',
        res.motivo || 'sem motivo',
        res.rejeitadas ? { secoes_rejeitadas: res.rejeitadas } : undefined,
      )
    }
    if (!res.formato1 || !chavesFormato1Presentes(res.formato1)) {
      abortarConversao(
        leadId,
        'FORMATO1_INCOMPLETO_POS_CONVERSAO',
        'Conversão produziu objeto sem as quatro chaves obrigatórias — vedado gravar parcial.',
      )
    }

    // (d) PRESERVAÇÃO DO BRUTO: se respostas já tem conteúdo (questionário), o
    // bruto é adicionado como chave payload_original_site DENTRO de respostas,
    // sem destruir o questionário (lição 8F-9). Se respostas está vazio, recebe
    // { payload_original_site: bruto } — mesmo destino da migration 0123.
    let respostasObj = null
    try {
      respostasObj = lerJsonCampo(rec, 'respostas')
    } catch (errLeituraResp2) {
      abortarConversao(
        leadId,
        'LEITURA_RESPOSTAS_FALHOU',
        'Falha de leitura/decodificação do campo JSON respostas na preservação do bruto (falha fechada): ' +
          ((errLeituraResp2 && errLeituraResp2.message) || String(errLeituraResp2)),
      )
    }
    if (!respostasObj || typeof respostasObj !== 'object' || Array.isArray(respostasObj)) {
      respostasObj = {}
    }
    if (respostasObj.payload_original_site === undefined) {
      respostasObj.payload_original_site = bruto
    }

    // ===== PARTE 2-A — PORTÃO CTA LEVE (docs/ESPECIFICACAO_FORMATO1_SECOES.md,
    // espelho V1.0): rastreabilidade do dossiê declarada em tempo de conversão —
    // AVISO, NUNCA BLOQUEIO. Dossiê sem cabeçalho Rev.2 (instrumento_versao/
    // instrumento_hash) OU sem nenhuma pergunta_id composto (setor.secao.item)
    // é LEGADO (FORMATO1_LEGADO) e qualifica para montagem CTA pré-conversão a
    // jusante (núcleo/evento). A conversão NUNCA é abortada por isso.
    let totalPerguntaIdPonte = 0
    const secoesF1Ponte = (res.formato1 && res.formato1.secoes) || {}
    const chavesF1Ponte = Object.keys(secoesF1Ponte)
    for (let kP = 0; kP < chavesF1Ponte.length; kP++) {
      if (PADRAO_PERGUNTA_ID_REV2.test(chavesF1Ponte[kP])) {
        totalPerguntaIdPonte++
      } else {
        const conteudoSecPonte = secoesF1Ponte[chavesF1Ponte[kP]]
        if (
          conteudoSecPonte &&
          typeof conteudoSecPonte === 'object' &&
          !Array.isArray(conteudoSecPonte)
        ) {
          const chavesPergPonte = Object.keys(conteudoSecPonte)
          for (let qP = 0; qP < chavesPergPonte.length; qP++) {
            if (PADRAO_PERGUNTA_ID_REV2.test(chavesPergPonte[qP])) totalPerguntaIdPonte++
          }
        }
      }
    }
    const cabecalhoPontePresente = !!(
      res.formato1.instrumento_versao && res.formato1.instrumento_hash
    )
    const legadoPonte = !cabecalhoPontePresente || totalPerguntaIdPonte === 0
    if (legadoPonte) {
      console.log(
        '[E3A2_PONTE_F1] FORMATO1_LEGADO lead=' +
          leadId +
          ' cabecalho=' +
          cabecalhoPontePresente +
          ' secoes_com_pergunta_id=' +
          totalPerguntaIdPonte +
          '/' +
          chavesF1Ponte.length +
          ' — aviso apenas; conversão segue (qualifica para CTA, nunca bloqueada)',
      )
      try {
        const colLgPonte = $app.findCollectionByNameOrId('logs_auditoria')
        const lgPonte = new Record(colLgPonte)
        lgPonte.set('user', '4ttxs3b1k4kmu8l')
        lgPonte.set('action', 'FORMATO1_LEGADO')
        lgPonte.set('resource', 'leads_ponte_formato1_e3a2')
        lgPonte.set(
          'details',
          JSON.stringify({
            lead_id: leadId,
            cabecalho_presente: cabecalhoPontePresente,
            secoes_com_pergunta_id: totalPerguntaIdPonte,
            total_secoes: chavesF1Ponte.length,
            portao: 'cta_qualifica_com_aviso',
          }),
        )
        $app.save(lgPonte)
      } catch (_) {}
    }

    rec.set('dados_completos', JSON.stringify(res.formato1))
    rec.set('respostas', JSON.stringify(respostasObj))
    rec.set('origem', 'convertido')
    console.log(
      '[E3A2_PONTE_F1] convertido para FORMATO 1: lead=' +
        leadId +
        ' secoes=' +
        Object.keys(res.formato1.secoes).length +
        ' anexos_fora=' +
        (res.anexos_fora ? res.anexos_fora.length : 0) +
        ' [' +
        (res.anexos_fora ? res.anexos_fora.join(', ') : '') +
        ']' +
        ' bruto preservado em respostas.payload_original_site',
    )
  } catch (errPonte) {
    // (e) FALHA FECHADA: qualquer exceção capturada em qualquer ponto da rotina
    // de conversão ABORTA a escrita — nunca continuidade (vedado seguir com
    // promoção não convertida). BadRequestError do aborto passa íntegro (já
    // registrou logs_auditoria); exceção NÃO prevista também é registrada em
    // logs_auditoria antes do relançamento, com o id da lead e o motivo.
    if (!errPonte || typeof errPonte.status !== 'number') {
      const motivoExcecao = (errPonte && errPonte.message) || String(errPonte)
      const leadIdExcecao = (typeof e !== 'undefined' && e.record && e.record.id) || '(sem id)'
      console.log('[E3A2_PONTE_F1] exceção no hook: ' + motivoExcecao)
      try {
        const colX = $app.findCollectionByNameOrId('logs_auditoria')
        const lgX = new Record(colX)
        lgX.set('user', '4ttxs3b1k4kmu8l')
        lgX.set('action', 'E3A2_PONTE_F1')
        lgX.set('resource', 'falha_conversao')
        lgX.set(
          'details',
          JSON.stringify({
            lead_id: leadIdExcecao,
            codigo_erro: 'EXCECAO_CONVERSAO',
            motivo: motivoExcecao,
          }),
        )
        $app.save(lgX)
      } catch (errLogX) {
        // E3-A rev.2 Etapa 1: catch que antes engolia a falha agora REGISTRA a
        // ocorrência (lead + forma/contexto) — vedado silêncio.
        console.log(
          '[E3A2_PONTE_F1] falha ao gravar logs_auditoria da exceção (lead=' +
            leadIdExcecao +
            ' forma=excecao_nao_prevista): ' +
            ((errLogX && errLogX.message) || String(errLogX)),
        )
      }
    }
    throw errPonte
  }
  return e.next()
}, 'leads')
