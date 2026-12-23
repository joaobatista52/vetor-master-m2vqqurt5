import pb from '@/lib/pocketbase/client'

/**
 * Fase 2-A — BLOCO 2, PARTE 1: acesso do lead à devolutiva.
 *
 * O gate de pagamento vive no backend (rota autenticada
 * POST /backend/v1/devolutiva/sessao — hook devolutiva_sessao.js): só
 * pagamento_status 'confirmado' ou 'isento' liberam, e a sessão de devolutiva
 * é gravada lá, vinculada ao lead, com a origem do acesso.
 */

export type OrigemAcessoDevolutiva = 'pagamento_confirmado' | 'isento'

export interface SessaoDevolutivaRecord {
  id: string
  lead: string
  setor: string
  origem_acesso: OrigemAcessoDevolutiva
  iniciada_em: string
  status: 'em_andamento' | 'concluida' | ''
}

export interface SessaoDevolutivaResult {
  success: boolean
  acesso: 'liberado' | 'pendente'
  error?: string
  sessao?: SessaoDevolutivaRecord | null
}

/** Resolve a autorização e grava/garante a sessão de devolutiva no backend. */
export async function iniciarSessaoDevolutiva(leadId?: string): Promise<SessaoDevolutivaResult> {
  try {
    const res = await pb.send('/backend/v1/devolutiva/sessao', {
      method: 'POST',
      body: leadId ? { lead_id: leadId } : {},
    })
    const data = res as Record<string, any>
    if (data && data.success) {
      return {
        success: true,
        acesso: 'liberado',
        sessao: {
          id: data.sessao_id || '',
          lead: data.lead_id || '',
          setor: data.setor || '',
          origem_acesso: data.origem_acesso,
          iniciada_em: new Date().toISOString(),
          status: data.sessao_status || 'em_andamento',
        },
      }
    }
    return { success: false, acesso: 'pendente', error: data?.error }
  } catch (err: any) {
    return {
      success: false,
      acesso: 'pendente',
      error: err?.message || 'Não foi possível abrir sua devolutiva agora.',
    }
  }
}

/** Lê a sessão de devolutiva gravada do lead (se houver). */
export async function buscarSessaoDevolutiva(
  leadId: string,
): Promise<SessaoDevolutivaRecord | null> {
  try {
    const rec = await pb.collection('devolutiva_sessoes').getFirstListItem(`lead="${leadId}"`)
    return {
      id: rec.id,
      lead: rec.lead,
      setor: (rec as any).setor || '',
      origem_acesso: (rec as any).origem_acesso,
      iniciada_em: (rec as any).iniciada_em || rec.created,
      status: (rec as any).status || 'em_andamento',
    }
  } catch (_) {
    return null
  }
}

/**
 * Decisão de UI: o lead pode ver a devolutiva? (pagamento confirmado ou
 * isento). Pendente/aguardando/recusado — não.
 */
export function devolutivaLiberada(pagamentoStatus: string | null | undefined): boolean {
  const s = (pagamentoStatus || '').toString().trim().toLowerCase()
  return s === 'confirmado' || s === 'isento'
}
