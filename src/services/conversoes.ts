import pb from '@/lib/pocketbase/client'
import { updateLeadStatus, type LeadRecord } from '@/services/site-leads-sync'

/**
 * FASE 1 — Conversão, Pagamento Manual e Devolutiva Humana.
 * Zero IA, zero gateway: PIX/boleto/link emitidos FORA do App; o App registra
 * e o hook backend (conversao_fase1.js) libera o nível automaticamente por
 * EVENTO ao gravar o pagamento. Devolutiva humana exige os 3 documentos
 * financeiros e só gera a proposta executiva quando marcada realizada.
 */

export const NIVEIS_FASE1 = [
  { id: 'SaaS Puro', valor: 1190, label: 'Plataforma (SaaS Puro) — R$ 1.190' },
  { id: 'MaaS Híbrido', valor: 3290, label: 'Plataforma + Mentoria (MaaS Híbrido) — R$ 3.290' },
  { id: 'Bespoke CaaS', valor: 15750, label: 'Executivo Sob Medida (Bespoke CaaS) — R$ 15.750' },
] as const

export type NivelFase1 = (typeof NIVEIS_FASE1)[number]['id']

export type FaseOrigem = 'lista_espera' | 'pos_devolutiva'

/**
 * Regra do titular (14/12/26): a fase de origem segue o NÍVEL, nunca o status.
 * - Fase Fundadora (Lista de Prioridade / 'lista_espera') vale SÓ para leads
 *   interessadas no SaaS Puro enquanto o SaaS executado não está liberado.
 * - MaaS Híbrido e Bespoke CaaS são tentados como conversão pelo SDR
 *   (pós-devolutiva) — funil normal, sem ação de teste.
 */
export function faseOrigemPorNivel(nivel: string): FaseOrigem {
  return nivel === 'SaaS Puro' ? 'lista_espera' : 'pos_devolutiva'
}

export const ROTULO_FASE_ORIGEM: Record<string, string> = {
  lista_espera: 'Fase Fundadora (SaaS Puro)',
  pos_devolutiva: 'Pós-devolutiva (SDR)',
}

/**
 * Nomenclatura oficial dos 3 níveis (decisão do titular, 15/12/26): título
 * comercial em PT primeiro + termo técnico entre parênteses — o público são
 * PMEs que demandam simplicidade e clareza:
 * 1) Plataforma (SaaS Puro) 2) Plataforma + Mentoria (MaaS Híbrido)
 * 3) Executivo Sob Medida (Bespoke CaaS).
 * Os ids gravados em conversoes/pagamentos ('Bespoke CaaS'), as opções V7.5 do
 * instrumento (Seção 9.3: 'SaaS Puro', 'MaaS Híbrido', 'CaaS Bespoke',
 * 'Ainda não sei') e as variações antigas do banco ('SaaS', 'MaaS', 'Híbrido',
 * 'Bespoke', 'Bespoke CaaS', 'MaaS Híbrido', 'CaaS') são normalizados SÓ NA
 * EXIBIÇÃO — nunca reescritos. 'Ainda não sei' passa sem rótulo comercial
 * (é a escolha neutra do instrumento).
 */
/**
 * Mapa de normalização de typos conhecidos (decisão do titular 17/12/26):
 * corrige NA LEITURA (exibição), nunca regrava o registro no banco.
 * Hoje: "Híblido" (falta o r) gravado em respostas.plano_escolhido da lead
 * Grupo Vida Clínica → tratado como "Híbrido" na cadeia de interesse.
 */
const NORMALIZACAO_TYPOS: Array<[RegExp, string]> = [
  [/h[ií]blido/gi, 'híbrido'],
  [/hibl[ií]do/gi, 'híbrido'],
]

export function normalizarTyposNivel(v?: string): string {
  let s = (v || '').toString().trim()
  for (const [rx, fix] of NORMALIZACAO_TYPOS) s = s.replace(rx, fix)
  return s
}

export function rotuloNivel(v?: string): string {
  const s = normalizarTyposNivel(v).trim()
  if (!s) return '—'
  const low = s.toLowerCase()
  if (low.includes('saas')) return 'Plataforma (SaaS Puro)'
  if (low.includes('maas') || low.includes('híbrido') || low.includes('hibrido'))
    return 'Plataforma + Mentoria (MaaS Híbrido)'
  if (low.includes('caas') || low.includes('bespoke')) return 'Executivo Sob Medida (Bespoke CaaS)'
  return s
}

const textoDe = (v: any): string =>
  v === undefined || v === null || typeof v === 'object' ? '' : String(v).trim().toLowerCase()

function objetoDe(v: any): Record<string, any> | null {
  if (!v) return null
  if (typeof v === 'string') {
    try {
      const parsed = JSON.parse(v)
      return parsed && typeof parsed === 'object' ? parsed : null
    } catch (_) {
      return null
    }
  }
  return typeof v === 'object' ? v : null
}

/**
 * Lê a resposta do questionário da lead: campo `respostas` (JSON) e, como
 * reserva, `dados_completos` (direto ou em .respostas). Devolve o objeto que
 * contém `plano_escolhido` e `origem`, quando existir.
 */
export function respostasDaLead(lead: {
  respostas?: Record<string, any> | string | null
  dados_completos?: Record<string, any> | string | null
}): Record<string, any> {
  const direto = objetoDe(lead.respostas)
  if (direto && ('plano_escolhido' in direto || 'origem' in direto)) return direto
  const completos = objetoDe(lead.dados_completos)
  if (completos) {
    if ('plano_escolhido' in completos || 'origem' in completos) return completos
    const aninhado = objetoDe(completos.respostas)
    if (aninhado && ('plano_escolhido' in aninhado || 'origem' in aninhado)) return aninhado
  }
  return direto || completos || {}
}

/**
 * Deriva a fase de origem a partir da lead (interesse/contratado), não do status.
 * Prioridade: nivel_assinatura > plano_interesse > resposta do questionário
 * (plano_escolhido/origem em respostas) > formato_interesse.
 * Quem escolheu SaaS na Lista de Prioridade é Fase Fundadora (SaaS Puro) mesmo
 * com formato_interesse antigo ("MaaS"/"Híbrido"); MaaS Híbrido e CaaS Bespoke
 * declarados no questionário permanecem Pós-devolutiva (SDR).
 * Regra do titular (15/12/26, revoga a anterior): MaaS Híbrido/Bespoke CaaS
 * NÃO convertidos NUNCA viram teste do SaaS Puro — só quem JÁ optou por SaaS
 * Puro na Lista de Prioridade pode ser marcado como teste real.
 */
export function faseOrigemDaLead(lead: {
  formato_interesse?: string
  plano_interesse?: string
  nivel_assinatura?: string
  respostas?: Record<string, any> | string | null
  dados_completos?: Record<string, any> | string | null
}): FaseOrigem {
  // 1) Contratado e 2) interesse direto na lead
  for (const c of [lead.nivel_assinatura, lead.plano_interesse]) {
    const v = textoDe(c)
    if (!v) continue
    if (v.includes('saas') && !v.includes('não')) return 'lista_espera'
    if (v.includes('maas') || v.includes('bespoke') || v.includes('caas')) return 'pos_devolutiva'
  }
  // 3) Resposta do questionário (Lista de Prioridade)
  const resp = respostasDaLead(lead)
  const planoEscolhido = textoDe(resp.plano_escolhido)
  if (planoEscolhido) {
    if (planoEscolhido.includes('saas')) return 'lista_espera'
    if (
      planoEscolhido.includes('maas') ||
      planoEscolhido.includes('caas') ||
      planoEscolhido.includes('bespoke')
    )
      return 'pos_devolutiva'
  }
  const origemResp = textoDe(resp.origem)
  if (origemResp.includes('lista de prioridade')) {
    if (origemResp.includes('saas')) return 'lista_espera'
    if (origemResp.includes('maas') || origemResp.includes('caas')) return 'pos_devolutiva'
  }
  // 4) Formato de interesse (nomenclatura antiga do Site)
  const fi = textoDe(lead.formato_interesse)
  if (fi) {
    if (fi.includes('saas') && !fi.includes('não')) return 'lista_espera'
    if (
      fi.includes('maas') ||
      fi.includes('híbrido') ||
      fi.includes('hibrido') ||
      fi.includes('bespoke') ||
      fi.includes('caas')
    )
      return 'pos_devolutiva'
  }
  // Sem interesse declarado: lista de prioridade só se inscreve quem quer SaaS.
  return 'pos_devolutiva'
}

/**
 * Cadeia de interesse/contratado da lead (coluna "Interesse/contratado" e
 * afins): nivel_assinatura > plano_interesse > RESPOSTA DO QUESTIONÁRIO
 * (plano_escolhido/origem em respostas, via respostasDaLead) >
 * formato_interesse antigo (nomenclatura antiga do Site).
 * Correção pedida pelo titular: leads da Lista de Prioridade com
 * plano_escolhido/origem SaaS e formato_interesse antigo "MaaS" mostram
 * "Plataforma (SaaS Puro)" — o formato antigo só entra por último.
 * Sempre normalizar o retorno com rotuloNivel() na exibição.
 */
export function interesseDaLead(lead: {
  formato_interesse?: string
  plano_interesse?: string
  nivel_assinatura?: string
  respostas?: Record<string, any> | string | null
  dados_completos?: Record<string, any> | string | null
}): string {
  const resp = respostasDaLead(lead)
  const peloQuestionario = textoDe(resp.plano_escolhido) || textoDe(resp.origem)
  return (
    textoDe(lead.nivel_assinatura) ||
    textoDe(lead.plano_interesse) ||
    peloQuestionario ||
    textoDe(lead.formato_interesse)
  )
}

export interface ConversaoRecord {
  id: string
  lead: string
  nivel: NivelFase1 | ''
  valor: number
  fase_origem: FaseOrigem | ''
  registrado_por: string
  observacao?: string
  nivel_liberado: boolean
  nivel_liberado_em?: string
  pagamento_id?: string
  devolutiva_realizada: boolean
  devolutiva_em?: string
  devolutiva_registrada_por?: string
  doc_balanco: string
  doc_dre: string
  doc_fluxo_caixa: string
  proposta_gerada: boolean
  proposta_gerada_em?: string
  proposta_documento?: Record<string, any> | string | null
  created?: string
  updated?: string
}

export interface PagamentoRecord {
  id: string
  conversao: string
  valor: number
  meio: 'pix' | 'boleto' | 'link' | 'transferencia' | ''
  comprovante?: string
  data_pagamento?: string
  registrado_por?: string
  liberou_nivel: boolean
  liberado_em?: string
  created?: string
  updated?: string
}

const str = (v: any): string =>
  v === undefined || v === null || typeof v === 'object' ? '' : String(v)

export async function getConversoes(): Promise<ConversaoRecord[]> {
  try {
    const recs = await pb.collection('conversoes').getFullList({ sort: '-created' })
    return recs.map((r: any) => ({
      ...r,
      valor: Number(r.valor) || 0,
      nivel_liberado: !!r.nivel_liberado,
      devolutiva_realizada: !!r.devolutiva_realizada,
      proposta_gerada: !!r.proposta_gerada,
      proposta_documento: r.proposta_documento || null,
    })) as ConversaoRecord[]
  } catch (err) {
    console.error('Falha ao listar conversões:', err)
    return []
  }
}

export async function getPagamentosPorConversao(conversaoId: string): Promise<PagamentoRecord[]> {
  try {
    const recs = await pb
      .collection('pagamentos')
      .getFullList({ filter: `conversao = '${conversaoId}'`, sort: '-created' })
    return recs.map((r: any) => ({
      ...r,
      valor: Number(r.valor) || 0,
      liberou_nivel: !!r.liberou_nivel,
    })) as PagamentoRecord[]
  } catch (err) {
    console.error('Falha ao listar pagamentos da conversão:', err)
    return []
  }
}

export interface RegistrarConversaoParams {
  lead: string
  nivel: NivelFase1
  valor: number
  fase_origem: FaseOrigem
  registrado_por: string
  observacao?: string
  devolutiva_realizada?: boolean
  doc_balanco?: string
  doc_dre?: string
  doc_fluxo_caixa?: string
}

export async function registrarConversao(
  params: RegistrarConversaoParams,
): Promise<ConversaoRecord | null> {
  try {
    // Regra do titular (Fase 2-A): a conversão só ocorre NA devolutiva — a
    // sessão da lead (devolutiva_sessoes, gravada pelo hook backend ao liberar
    // o acesso) é o comprovante. Sem sessão, nada é gravado (gate fail-closed
    // também no backend).
    let sessaoId = ''
    try {
      const sess = await pb
        .collection('devolutiva_sessoes')
        .getFirstListItem(`lead = '${params.lead}'`)
      sessaoId = sess?.id || ''
    } catch (_) {
      sessaoId = ''
    }
    if (!sessaoId) {
      console.error(
        'Conversão bloqueada: não existe sessão de devolutiva gravada para esta lead. ' +
          'Realize a devolutiva antes de registrar a conversão.',
      )
      return null
    }
    const body: Record<string, any> = {
      lead: params.lead,
      nivel: params.nivel,
      valor: params.valor,
      fase_origem: params.fase_origem,
      registrado_por: params.registrado_por,
      observacao: params.observacao || '',
      devolutiva_realizada: !!params.devolutiva_realizada,
      devolutiva_sessao: sessaoId,
    }
    if (params.doc_balanco) body.doc_balanco = params.doc_balanco
    if (params.doc_dre) body.doc_dre = params.doc_dre
    if (params.doc_fluxo_caixa) body.doc_fluxo_caixa = params.doc_fluxo_caixa
    const rec = await pb.collection('conversoes').create(body)
    return {
      ...rec,
      valor: Number(rec.valor) || 0,
      nivel_liberado: !!rec.nivel_liberado,
      devolutiva_realizada: !!rec.devolutiva_realizada,
      proposta_gerada: !!rec.proposta_gerada,
    } as unknown as ConversaoRecord
  } catch (err: any) {
    console.error('Falha ao registrar conversão:', err?.response?.data || err)
    return null
  }
}

export async function registrarPagamentoManual(params: {
  conversao: string
  valor: number
  meio: 'pix' | 'boleto' | 'link' | 'transferencia'
  comprovante?: string
  data_pagamento?: string
  registrado_por: string
}): Promise<PagamentoRecord | null> {
  try {
    const rec = await pb.collection('pagamentos').create({
      conversao: params.conversao,
      valor: params.valor,
      meio: params.meio,
      comprovante: params.comprovante || '',
      data_pagamento: params.data_pagamento || new Date().toISOString(),
      registrado_por: params.registrado_por,
    })
    return {
      ...rec,
      valor: Number(rec.valor) || 0,
      liberou_nivel: !!rec.liberou_nivel,
    } as unknown as PagamentoRecord
  } catch (err) {
    console.error('Falha ao registrar pagamento manual:', err)
    return null
  }
}

/**
 * Ação de marcação (com diálogo de confirmação na tela): grava
 * membro_fundador=true e status 'lista_espera' — o lead passa a teste REAL do
 * SaaS Puro e entra na Fase Fundadora. A tela só oferece esta ação para leads
 * que JÁ optaram por SaaS Puro na Lista de Prioridade (regra do titular,
 * 15/12/26); leads de MaaS Híbrido/Bespoke CaaS NÃO convertidas seguem o
 * funil normal do SDR, sem esta ação.
 */
export function marcarNegativaSdrComoTesteSaaS(leadId: string): Promise<LeadRecord | null> {
  return updateLeadStatus(leadId, 'lista_espera', {
    membro_fundador: true,
  })
}

export interface MarcarDevolutivaParams {
  conversaoId: string
  doc_balanco: string
  doc_dre: string
  doc_fluxo_caixa: string
  registrado_por: string
}

/**
 * Marca a devolutiva como REALIZADA (evento humano). Exige os 3 documentos
 * financeiros — sem eles o hook rejeita e a proposta executiva NÃO é gerada.
 */
export async function marcarDevolutivaRealizada(
  params: MarcarDevolutivaParams,
): Promise<ConversaoRecord | null> {
  if (!params.doc_balanco.trim() || !params.doc_dre.trim() || !params.doc_fluxo_caixa.trim()) {
    console.error('Devolutiva exige os 3 documentos financeiros (balanço, DRE, fluxo de caixa)')
    return null
  }
  try {
    const rec = await pb.collection('conversoes').update(params.conversaoId, {
      devolutiva_realizada: true,
      devolutiva_em: new Date().toISOString(),
      devolutiva_registrada_por: params.registrado_por,
      doc_balanco: params.doc_balanco.trim(),
      doc_dre: params.doc_dre.trim(),
      doc_fluxo_caixa: params.doc_fluxo_caixa.trim(),
    })
    return { ...rec, proposta_gerada: !!rec.proposta_gerada } as unknown as ConversaoRecord
  } catch (err) {
    console.error('Falha ao marcar devolutiva:', err)
    return null
  }
}

export function propostaExecutivaResumo(conv: ConversaoRecord): string {
  let doc: any = conv.proposta_documento
  if (typeof doc === 'string') {
    try {
      doc = JSON.parse(doc)
    } catch (_) {
      doc = null
    }
  }
  if (!doc) return ''
  return str(doc.observacao || '')
}
