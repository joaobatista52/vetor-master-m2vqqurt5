/**
 * BLOCO DE CONTROLE DO INSTRUMENTO — JBP Gestão Master V7.5 (11/12/2026)
 *
 * Fonte de Verdade: "Questionários_Consolidados_12_Setores_V7.5_11dez26-50455.docx".
 *
 * Este módulo é a única fonte do selo do instrumento em vigor no App. Ele:
 *  - declara a versão (V7.5), a data e a numeração oficial (seção.item; a
 *    numeração do setor Trading Company NÃO é sequencial — 1.1 a 9.4 é oficial);
 *  - calcula o instrumento_hash (FNV-1a 32 bits determinístico sobre o JSON do
 *    questionário + versão), de modo que alteração posterior do formulário seja
 *    detectável — mesmo algoritmo gravado no backend pela migration 0133;
 *  - expõe o pergunta_id de origem por resposta (o número oficial da pergunta,
 *    ex.: "1.1", "9.3", já usado como chave das respostas no desenho atual do
 *    questionário — o pipeline de execução não é alterado nesta rodada);
 *  - declara as regras vigentes de anexos do App (3 grupos — Financeiros dos
 *    últimos 3 anos, Gerenciais, Sociedade e Complementares —, RECOMENDADO,
 *    Word/PDF/Excel, sem imagens, 25 MB por arquivo, 1 arquivo por campo e sem
 *    bloqueio do fluxo: documento faltante é obtido na Devolutiva).
 *
 * Regra do titular (trava 5.12): resposta sem pergunta_id de origem é
 * requer_verificacao, nunca resposta válida.
 */

export const INSTRUMENTO_VERSAO = 'V7.5'
export const INSTRUMENTO_DATA_DOCUMENTO = '11/12/2026'
export const INSTRUMENTO_NOME = 'Questionários Consolidados — 12 Setores — JBP Gestão Master V7.5'
export const INSTRUMENTO_NUMERACAO = 'secao.item (1.1 a 9.4) — numeração oficial do instrumento'
export const INSTRUMENTO_NOTA_TRADING =
  'Comércio Internacional (Trading Company) NÃO segue numeração sequencial; a numeração seção.item é a oficial (perguntas de modalidade de importação, incentivo fiscal, funding, split payment).'

export const PERGUNTA_ID_REQUER_VERIFICACAO =
  'resposta sem pergunta_id correspondente é requer_verificacao, nunca resposta válida'

/** Formatos de interesse oficiais do instrumento V7.5 (Seção 9.3 de todos os setores). */
export const FORMATO_INTERESSE_OPCOES_V75 = [
  'SaaS Puro',
  'MaaS Híbrido',
  'CaaS Bespoke',
  'Ainda não sei',
] as const

export type FormatoInteresseV75 = (typeof FORMATO_INTERESSE_OPCOES_V75)[number]

/** Selo do instrumento, conforme o BLOCO DE CONTROLE DO INSTRUMENTO do documento. */
export interface InstrumentoSelo {
  instrumento_versao: string
  instrumento_hash: string
  data_documento: string
  nome: string
  numeracao: string
  nota_trading: string
  bloco_controle: {
    instrumento_versao: string
    instrumento_hash: string
    pergunta_id: string
    regra: string
  }
  anexos: {
    grupos: string[]
    status: string
    regras_vigentes: string
  }
}

/**
 * FNV-1a 32 bits — hash determinístico da revisão do instrumento.
 * Mesmo algoritmo usado pela migration 0133 no backend: aplicar sobre o mesmo
 * JSON produz o mesmo hash, permitindo auditar a revisão do instrumento que
 * produziu um dossiê.
 */
export function fnv1aHex(str: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0
  }
  return ('00000000' + h.toString(16)).slice(-8)
}

/** Base canônica do hash: versão + slug do setor + questionário serializado. */
function baseDoHash(slugSetor: string, questionario: unknown): string {
  return JSON.stringify({ v: INSTRUMENTO_VERSAO, s: slugSetor, q: questionario })
}

/** Hash FNV-1a do instrumento de um setor (idêntico ao gravado pela migration 0133). */
export function instrumentoHashDoSetor(slugSetor: string, questionario: unknown): string {
  return fnv1aHex(baseDoHash(slugSetor, questionario))
}

/** Selo completo do BLOCO DE CONTROLE DO INSTRUMENTO para um setor. */
export function seloInstrumento(slugSetor: string, questionario: unknown): InstrumentoSelo {
  return {
    instrumento_versao: INSTRUMENTO_VERSAO,
    instrumento_hash: instrumentoHashDoSetor(slugSetor, questionario),
    data_documento: INSTRUMENTO_DATA_DOCUMENTO,
    nome: INSTRUMENTO_NOME,
    numeracao: INSTRUMENTO_NUMERACAO,
    nota_trading: INSTRUMENTO_NOTA_TRADING,
    bloco_controle: {
      instrumento_versao: 'grava a versão exata do questionário aplicado',
      instrumento_hash: 'grava a revisão do texto do instrumento (alteração posterior detectável)',
      pergunta_id:
        'por resposta: identificador da pergunta de origem (número oficial, ex.: 1.1, 9.3)',
      regra: PERGUNTA_ID_REQUER_VERIFICACAO,
    },
    anexos: {
      grupos: ['Financeiros dos últimos 3 anos', 'Gerenciais', 'Sociedade e Complementares'],
      status:
        'RECOMENDADO (balanço, DRE e fluxo: se faltarem, o objetivo é obtê-los na devolutiva)',
      regras_vigentes:
        'Word/PDF/Excel, sem imagens, 25 MB por arquivo, 1 arquivo por campo, sem bloqueio do fluxo (documento faltante é obtido na Devolutiva)',
    },
  }
}

/**
 * Normaliza o pergunta_id de uma resposta para a numeração oficial
 * seção.item do instrumento V7.5 (ex.: "1.1", "9.3"). Uma resposta sem
 * pergunta_id de origem é requer_verificacao (trava 5.12) — nunca válida.
 */
export function normalizarPerguntaId(valor: unknown): string | null {
  if (valor == null) return null
  const s = String(valor).trim()
  if (!s) return null
  const m = s.match(/^(\d+)\.(\d+)$/)
  if (m) return `${m[1]}.${m[2]}`
  const m2 = s.match(/^(\d+)_(\d+)$/)
  if (m2) return `${m2[1]}.${m2[2]}`
  return s
}

/** Tipo de uma resposta com rastreabilidade ao instrumento (trava 5.12). */
export interface RespostaComOrigem {
  resposta: unknown
  pergunta_id: string | null
  instrumento_versao: string
  /** true quando a resposta não tem pergunta_id de origem (requer_verificacao). */
  requer_verificacao: boolean
}

/** Anexa a origem da resposta ao instrumento (trava 5.12 — sem tocar no pipeline). */
export function respostaComOrigem(resposta: unknown, perguntaId: unknown): RespostaComOrigem {
  const pid = normalizarPerguntaId(perguntaId)
  return {
    resposta,
    pergunta_id: pid,
    instrumento_versao: INSTRUMENTO_VERSAO,
    requer_verificacao: pid === null,
  }
}
