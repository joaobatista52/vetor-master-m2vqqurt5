import pb from '@/lib/pocketbase/client'
import type { LeadRecord } from '@/services/site-leads-sync'

/**
 * Fluxo de cobrança manual do Diagnóstico Estratégico (Fase 1, sem gateway).
 * Estados do lead.pagamento_status:
 *   aguardando_comprovante → aguardando_confirmacao → confirmado | recusado | isento
 * Regra comercial: R$ 290, creditados na 1ª mensalidade se o lead converter.
 */
export const VALOR_DIAGNOSTICO = 290
export const ROTULO_VALOR_DIAGNOSTICO = 'R$ 290'
export const NOTA_CREDITO = 'Valor creditado na 1ª mensalidade se converter'

/**
 * Dados de Pix da cobrança manual (Fase 1, sem gateway) — dados REAIS do titular.
 * Fonte única: qualquer ajuste futuro acontece aqui, em um só lugar.
 */
export const DADOS_PIX = {
  chave: '39474772000109',
  titular: 'MMPP - Serviço de Apoio a Empresas Ltda.',
  cnpj: '39.474772/0001-09',
  banco: 'Caixa Econômica Federal',
}

export type PagamentoStatus =
  | 'aguardando_comprovante'
  | 'aguardando_confirmacao'
  | 'confirmado'
  | 'recusado'
  | 'isento'

export const ROTULO_PAGAMENTO_STATUS: Record<PagamentoStatus, string> = {
  aguardando_comprovante: 'Aguardando comprovante',
  aguardando_confirmacao: 'Aguardando confirmação',
  confirmado: 'Pagamento confirmado',
  recusado: 'Comprovante recusado',
  isento: 'Isento do pagamento',
}

const MB = 1024 * 1024
export const TAMANHO_MAX_COMPROVANTE_MB = 25
export const ACCEPT_COMPROVANTE =
  '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/jpeg,image/png,image/webp,image/heic'

/** URL pública do comprovante (abre em nova aba / renderiza em <img>). */
export function urlComprovante(lead: LeadRecord): string {
  const filename = Array.isArray(lead.pagamento_comprovante)
    ? lead.pagamento_comprovante[0]
    : lead.pagamento_comprovante
  if (!filename) return ''
  try {
    // Mesmo padrão dos demais anexos do lead (lead-details-dialog): URL via SDK,
    // com token de autenticação para coleções com regra de visualização.
    const url = pb.files.getUrl(lead as any, filename)
    const token = pb.authStore.token
    if (token && !url.includes('token=')) {
      return `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
    }
    return url
  } catch (_) {
    const base = `${pb.baseUrl}/api/files/leads/${lead.id}/${encodeURIComponent(filename)}`
    const token = pb.authStore.token
    return token ? `${base}?token=${encodeURIComponent(token)}` : base
  }
}

/** É imagem? Permite pré-visualização inline no painel. */
export function comprovanteEhImagem(lead: LeadRecord): boolean {
  const filename = Array.isArray(lead.pagamento_comprovante)
    ? lead.pagamento_comprovante[0]
    : lead.pagamento_comprovante
  if (!filename) return false
  return /\.(jpe?g|png|webp|heic)$/i.test(filename)
}

/** O lead tem arquivo de comprovante anexado? (fila e badges do painel) */
export function comprovanteTemArquivo(lead: LeadRecord): boolean {
  return Boolean(
    Array.isArray(lead.pagamento_comprovante)
      ? lead.pagamento_comprovante.length
      : lead.pagamento_comprovante,
  )
}

/** Busca o lead mais recente associado ao e-mail informado (tela do lead). */
export async function buscarLeadPorEmail(email: string): Promise<LeadRecord | null> {
  try {
    return await pb
      .collection('leads')
      .getFirstListItem<LeadRecord>(`email="${email.replace(/"/g, '')}"`, {
        sort: '-created',
      })
  } catch {
    return null
  }
}

/**
 * Lead anexa o comprovante: grava o arquivo, marca data do anexo e passa a
 * aguardar confirmação manual. Em caso de recusa anterior, limpa o motivo e
 * volta ao fluxo normal de confirmação.
 */
export async function anexarComprovante(
  leadId: string,
  arquivo: File,
): Promise<{ success: boolean; error?: string }> {
  if (arquivo.size > TAMANHO_MAX_COMPROVANTE_MB * MB) {
    return {
      success: false,
      error: `Arquivo acima do limite de ${TAMANHO_MAX_COMPROVANTE_MB} MB.`,
    }
  }
  try {
    const formData = new FormData()
    formData.append('pagamento_comprovante', arquivo)
    formData.append('pagamento_status', 'aguardando_confirmacao')
    formData.append('pagamento_anexado_em', new Date().toISOString())
    formData.append('pagamento_motivo_recusa', '')
    await pb.collection('leads').update(leadId, formData)
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao anexar o comprovante.' }
  }
}

/** Admin confirma o pagamento em 1 clique: grava valor, data e crédito. */
export async function confirmarPagamento(
  leadId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const agora = new Date().toISOString()
    await pb.collection('leads').update(leadId, {
      pagamento_status: 'confirmado',
      valor_pago_diagnostico: VALOR_DIAGNOSTICO,
      data_pagamento: agora,
      pagamento_confirmado_em: agora,
      pagamento_origem_credito: 'diagnostico_estrategico',
      pagamento_motivo_recusa: '',
    })
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao confirmar o pagamento.' }
  }
}

/**
 * Admin recusa o comprovante com motivo: devolve o lead ao estado anterior
 * (status de fluxo gravado em pagamento_estado_anterior) para reenvio.
 */
export async function recusarPagamento(
  lead: LeadRecord,
  motivo: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await pb.collection('leads').update(lead.id, {
      pagamento_status: 'recusado',
      pagamento_motivo_recusa: motivo,
      pagamento_estado_anterior: lead.status || 'aguardando_comprovante',
    })
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao recusar o comprovante.' }
  }
}

/** Marca isenção (ex.: campanha/avô honrado) — nunca aplicada retroativamente. */
export async function marcarIsento(leadId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await pb.collection('leads').update(leadId, {
      pagamento_status: 'isento',
      valor_pago_diagnostico: 0,
      pagamento_origem_credito: 'isencao_manual',
    })
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao marcar isenção.' }
  }
}

/** Fila de pagamentos pendentes de confirmação (com comprovante anexado). */
export function filaPagamentosPendentes(leads: LeadRecord[]): LeadRecord[] {
  return leads
    .filter((l) => l.pagamento_status === 'aguardando_confirmacao')
    .filter((l) =>
      Boolean(
        Array.isArray(l.pagamento_comprovante)
          ? l.pagamento_comprovante.length
          : l.pagamento_comprovante,
      ),
    )
}

/** Pagamento liberado (confirmado ou isento)? Habilita o agendamento da devolutiva. */
export function pagamentoLiberado(lead: LeadRecord): boolean {
  const s = (lead.pagamento_status || '').toString().trim().toLowerCase()
  return s === 'confirmado' || s === 'isento'
}

/**
 * Admin agenda a devolutiva (cobrança manual confirmada): grava o status
 * 'devolutiva_agendada' + data_devolutiva (ISO) + link_reuniao (opcional) e
 * exibe o badge na fila. O e-mail de confirmação/reconfirmação parte do hook
 * de backend (disparo tolerante a falha — nunca impede o agendamento).
 */
export async function agendarDevolutiva(
  leadId: string,
  dataDevolutiva: Date,
  linkReuniao?: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await pb.collection('leads').update(leadId, {
      status: 'devolutiva_agendada',
      data_devolutiva: dataDevolutiva.toISOString(),
      link_reuniao: (linkReuniao || '').trim(),
    })
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao agendar a devolutiva.' }
  }
}

/** Admin marca a devolutiva como realizada (só a partir de agendada). */
export async function realizarDevolutiva(
  leadId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    await pb.collection('leads').update(leadId, { status: 'devolutiva_realizada' })
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao marcar a devolutiva como realizada.' }
  }
}
