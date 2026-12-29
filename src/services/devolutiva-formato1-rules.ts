import pb from '@/lib/pocketbase/client'

/**
 * Rota de montagem do pacote CTA (hook dossie_formato1.js / núcleo
 * dossie_montar_pacote_core). Chama POST /backend/v1/dossie/montar-pacote
 * autenticado com o token da sessão (admin/consultor no espelho; a própria
 * lead no portal). Idempotente com DISTINÇÃO esqueleto x conteúdo: pacote
 * esqueleto ("Modo CTA determinístico ... sem IA", sem cta.ia) NÃO é devolvido
 * como pronto — com gerar_ia=true o backend REGENERA no mesmo registro.
 *
 * gerar_ia=true (padrão): o backend pede o conteúdo real do CTA ao AGENTE
 * NATIVO 'cta-devolutiva' (Skip Cloud, migration 0220) a partir das respostas
 * do questionário + demonstrativos — o esqueleto determinístico vira fallback
 * se a geração IA falhar. tokens+custo vão para ia_consumo.
 */
export interface GerarPacoteCtaResult {
  ok: boolean
  motivo?: string
  /** true quando a resposta traz um pacote esqueleto (não é conteúdo pronto). */
  esqueleto?: boolean
}

/** Mesma detecção do backend (dossie_formato1.js): aviso do esqueleto + sem cta.ia. */
export function pacoteCtaEhEsqueletoPayload(cta: unknown): boolean {
  if (!cta || typeof cta !== 'object') return false
  const ctaObj = cta as Record<string, unknown>
  if (ctaObj.ia && typeof ctaObj.ia === 'object') return false
  const aviso = String(ctaObj.aviso || '')
  return aviso.includes('determinístico') || aviso.includes('sem IA')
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
      body: JSON.stringify({ lead_id: leadId, gerar_ia: true }),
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
    // Esqueleto devolvido como pronto = não é conteúdo: marca para a tela
    // mostrar o estado de geração/regeneração em vez do esqueleto.
    const ehEsqueleto = pacoteCtaEhEsqueletoPayload(data?.cta)
    return {
      ok: true,
      esqueleto: ehEsqueleto,
      motivo: ehEsqueleto
        ? (data?.ia?.motivo as string | undefined) ||
          'Conteúdo gerado ainda não disponível — o pacote persistido é o esqueleto de fallback.'
        : undefined,
    }
  } catch (err: any) {
    return {
      ok: false,
      motivo: err?.message || 'Falha de rede ao montar o pacote CTA.',
    }
  }
}
