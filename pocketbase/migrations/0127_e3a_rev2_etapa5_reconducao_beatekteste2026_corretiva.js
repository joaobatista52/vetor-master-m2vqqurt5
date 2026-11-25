/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A rev.2 — ETAPA 5 (CORRETIVA 0127): RECONDUÇÃO DA LEAD DE TESTE.
 * Lead: beatekteste2026 (ÚNICA lead tocada por esta migration).
 *
 * A 0126 foi registrada como aplicada sem produzir a restauração (a leitura de
 * `respostas` na JSVM pode vir como StaticMap — `lead.get('respostas')` não é
 * string e o acesso por propriedade a `payload_original_site` falha em silêncio,
 * caindo no caminho PARADA sem escrita). Esta corretiva lê `respostas` nas
 * TRÊS formas (string JSON, StaticMap com .get, objeto decodificado) e
 * normaliza a fonte para ARRAY DE BYTES (inteiros 0–255) antes de gravar,
 * preservando a forma de bytes provada na Etapa 0.
 *
 * IDEMPOTENTE: só escreve quando dados_completos ainda está no estado
 * contaminado (objeto DECODIFICADO com a chave dossie); caso contrário, no-op.
 *
 * NÃO altera status, NÃO transiciona, NÃO dispara a ponte (escrita direta via
 * $app — não atravessa a fase de requisição), NÃO chama IA, NÃO passa por rota.
 * Fonte: respostas.payload_original_site (íntegro, forma (a) — bytes).
 * Vedado inventar payload ou usar o Formato 1 contaminado como fonte.
 */

function e3aRev2FormaDe(v) {
  if (v === null || v === undefined || v === '') return 'vazio'
  if (typeof v === 'string') return 'string(' + v.length + ')'
  if (typeof v !== 'object') return typeof v
  if (typeof v.length === 'number') return 'a_bytes_ou_arranjo_com_length(' + v.length + ')'
  let chaves = []
  try {
    chaves = Object.keys(v)
  } catch (eKeys) {
    chaves = []
  }
  let soNumericas = chaves.length > 0
  for (let i = 0; i < chaves.length; i++) {
    if (!/^\d+$/.test(String(chaves[i]))) {
      soNumericas = false
      break
    }
  }
  return soNumericas
    ? 'b_objeto_chaves_numericas(' + chaves.length + ')'
    : 'c_objeto_decodificado(' +
        chaves.length +
        ' chaves: ' +
        chaves.join(',').slice(0, 120) +
        ')'
}

// Lê `respostas` nas três formas da JSVM e devolve o valor de
// payload_original_site, ou null.
function e3aRev2LerPayloadOriginalSite(lead) {
  let raw = null
  try {
    raw = lead.get('respostas')
  } catch (errGet) {
    console.log('[E3A-REV2-ETAPA5-0127] lead.get(respostas) lançou: ' + String(errGet))
    return null
  }
  if (raw === null || raw === undefined || raw === '') return null

  // Forma 1: string JSON.
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed.payload_original_site || null
    } catch (errParse) {
      console.log(
        '[E3A-REV2-ETAPA5-0127] respostas string não decodifica (forma=string): ' +
          String(errParse),
      )
    }
    return null
  }

  // Forma 2: StaticMap/Map da JSVM (tem .get).
  if (typeof raw.get === 'function') {
    try {
      const v = raw.get('payload_original_site')
      if (v !== undefined && v !== null && v !== '') return v
    } catch (errMap) {
      console.log(
        '[E3A-REV2-ETAPA5-0127] respostas StaticMap sem payload_original_site (forma=staticmap): ' +
          String(errMap),
      )
    }
    return null
  }

  // Forma 3: objeto decodificado.
  if (typeof raw === 'object') {
    if (raw.payload_original_site !== undefined) return raw.payload_original_site
    console.log(
      '[E3A-REV2-ETAPA5-0127] respostas objeto sem payload_original_site (forma=objeto, chaves=' +
        (function () {
          try {
            return Object.keys(raw).join(',').slice(0, 120)
          } catch (eK) {
            return '(ilegíveis)'
          }
        })() +
        ')',
    )
  }
  return null
}

// Normaliza o payload para ARRAY DE BYTES (inteiros 0–255) — as formas
// observadas: array direto; objeto com chaves numéricas sem length; Map/objeto
// JSVM com .get; string JSON do array. Retorna null quando não recuperável.
function e3aRev2NormalizarParaBytes(payload) {
  if (payload === null || payload === undefined) return null
  if (typeof payload === 'string') {
    try {
      return e3aRev2NormalizarParaBytes(JSON.parse(payload))
    } catch (errS) {
      console.log(
        '[E3A-REV2-ETAPA5-0127] payload string não decodifica (forma=string): ' + String(errS),
      )
      return null
    }
  }
  if (Array.isArray(payload)) return payload
  if (typeof payload === 'object') {
    // Map/StaticMap da JSVM: extrai por .get com chaves candidatas.
    if (typeof payload.get === 'function') {
      // tentativa: o Map pode ser o próprio payload de bytes indexado
      let n = 0
      const viaGet = []
      while (true) {
        let v
        try {
          v = payload.get(String(n))
        } catch (errG) {
          break
        }
        if (v === undefined || v === null) break
        viaGet.push(v)
        n++
        if (n > 1000000) break
      }
      if (viaGet.length > 0) return viaGet
      console.log(
        '[E3A-REV2-ETAPA5-0127] payload Map sem índices numéricos legíveis (forma=map) — não recuperável.',
      )
      return null
    }
    // Objeto com chaves numéricas sequenciais sem length (forma (b)).
    let chaves = []
    try {
      chaves = Object.keys(payload)
    } catch (eKeys2) {
      return null
    }
    if (chaves.length === 0) return null
    const arr = []
    for (let i = 0; i < chaves.length; i++) {
      if (!/^\d+$/.test(String(chaves[i])) || Number(chaves[i]) !== i) return null
      arr.push(payload[chaves[i]])
    }
    return arr
  }
  return null
}

function e3aRev2EhArrayDeBytesValido(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return false
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i]
    if (typeof v !== 'number' || !isFinite(v) || Math.floor(v) !== v || v < 0 || v > 255) {
      console.log(
        '[E3A-REV2-ETAPA5-0127] payload não é array de bytes válido: índice ' +
          i +
          ' valor=' +
          String(v),
      )
      return false
    }
  }
  return true
}

migrate(
  (app) => {
    let lead = null
    try {
      lead = app.findFirstRecordByFilter('leads', "id = 'beatekteste2026'")
    } catch (errFind) {
      console.log('[E3A-REV2-ETAPA5-0127] lead beatekteste2026 não encontrada: ' + String(errFind))
      return
    }
    if (!lead) {
      console.log('[E3A-REV2-ETAPA5-0127] lead beatekteste2026 não encontrada — no-op.')
      return
    }

    // ---------- ANTES (registro com tamanho e forma) ----------
    const antesBruto = lead.get('dados_completos')
    const antesStr = antesBruto === null || antesBruto === undefined ? '' : String(antesBruto)
    const antesForma = e3aRev2FormaDe(antesBruto)
    let antesDecodificado = null
    try {
      antesDecodificado =
        typeof antesBruto === 'string' ? JSON.parse(antesBruto) : JSON.parse(JSON.stringify(antesBruto))
    } catch (_) {
      antesDecodificado = null
    }
    const contaminado =
      antesDecodificado &&
      typeof antesDecodificado === 'object' &&
      !Array.isArray(antesDecodificado) &&
      antesDecodificado.dossie !== undefined &&
      antesDecodificado.dossie !== null
    if (!contaminado) {
      console.log(
        '[E3A-REV2-ETAPA5-0127] dados_completos NÃO está no estado contaminado (forma=' +
          antesForma +
          ') — no-op, nenhuma escrita executada.',
      )
      return
    }

    // ---------- FONTE: respostas.payload_original_site ----------
    const payloadBruto = e3aRev2LerPayloadOriginalSite(lead)
    if (!payloadBruto) {
      console.log(
        '[E3A-REV2-ETAPA5-0127] PARADA: respostas.payload_original_site ausente/ilegível — lead não é reconduzível por este caminho; decisão necessária antes de prosseguir. NADA foi escrito.',
      )
      return
    }
    const bytes = e3aRev2NormalizarParaBytes(payloadBruto)
    if (!e3aRev2EhArrayDeBytesValido(bytes)) {
      console.log(
        '[E3A-REV2-ETAPA5-0127] PARADA: payload_original_site não é array de bytes válido (forma=' +
          e3aRev2FormaDe(payloadBruto) +
          ') — lead não é reconduzível por este caminho; decisão necessária antes de prosseguir. NADA foi escrito.',
      )
      return
    }

    // ---------- DEPOIS: restauração byte a byte (forma de bytes preservada) ----------
    lead.set('dados_completos', bytes)
    app.save(lead)

    const depoisBruto = lead.get('dados_completos')
    console.log(
      '[E3A-REV2-ETAPA5-0127] restaurado. ANTES: forma=' +
        antesForma +
        ' tamanho=' +
        antesStr.length +
        ' chars' +
        (antesDecodificado && typeof antesDecodificado === 'object'
          ? ' chaves=' + Object.keys(antesDecodificado).join(',')
          : '') +
        ' | DEPOIS: forma=' +
        e3aRev2FormaDe(depoisBruto) +
        ' | bytes=' +
        bytes.length +
        ' | status inalterado=' +
        lead.getString('status'),
    )
  },
  (app) => {
    // Revert: no-op deliberado — restauração não destrutiva (a fonte única da
    // verdade é o payload bruto; o Formato 1 contaminado prévio NÃO é
    // reconstituído).
  },
)
