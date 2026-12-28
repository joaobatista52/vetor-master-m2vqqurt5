import pb from '@/lib/pocketbase/client'

/**
 * Rota de montagem do pacote CTA (hook dossie_formato1.js / núcleo
 * dossie_montar_pacote_core). Chama POST /backend/v1/dossie/montar-pacote
 * autenticado com o token da sessão (admin/consultor no espelho; a própria
 * lead no portal). Idempotente: se o pacote CTA já existe, não chama a rota.
 */

export interface GerarPacoteCtaResult {
  ok: boolean
  motivo?: string
}

export async function gerarPacoteCtaDaLead(leadId: string): Promise<GerarPacoteCtaResult> {
  if (!leadId) return { ok: false, motivo: 'lead_id ausente.' }
  if (!pb.authStore.token) {
    return { ok: false, motivo: 'Sessão expirada ou não autenticada.' }
  }

  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  try {
    const response = await fetch(`${baseUrl}/backend/v1/dossie/montar-pacote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pb.authStore.token}`,
      },
      body: JSON.stringify({ lead_id: leadId }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      return {
        ok: false,
        motivo:
          (data && (data.motivo || data.codigo_erro)) ||
          `Erro HTTP ${response.status} ao montar o pacote CTA.`,
      }
    }
    return { ok: true }
  } catch (err: any) {
    return {
      ok: false,
      motivo: err?.message || 'Falha de rede ao montar o pacote CTA.',
    }
  }
}
