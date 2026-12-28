import type { LeadRecord } from '@/services/site-leads-sync'
import { buscarLeadPorEmail } from '@/services/pagamento'

/**
 * PÓS-AUTH — PORTAL DA LEAD (Fase 2-A).
 *
 * Uma lead vinda do Site (push) que cria conta / faz login no App com o
 * MESMO e-mail informado no Site deve aterrar no portal da lead
 * (/portal-lead, com o portão de pagamento) enquanto o pagamento do
 * Diagnóstico Estratégico estiver pendente:
 *   aguardando_comprovante | aguardando_confirmacao | recusado.
 *
 * Com pagamento confirmado ou isento (ou sem lead vinculada), o fluxo
 * existente não muda: /app (ou o destino de origem, quando havia).
 */
const STATUS_PENDENTES_PORTAL: readonly string[] = [
  'aguardando_comprovante',
  'aguardando_confirmacao',
  'recusado',
]

export function destinoPortaoAplicavel(lead: LeadRecord | null): boolean {
  if (!lead) return false
  return STATUS_PENDENTES_PORTAL.includes((lead.pagamento_status || '').toString())
}

/** Destino pós-auth: /portal-lead quando há lead com pagamento pendente. */
export async function resolverDestinoPosAuth(
  email: string | undefined,
  fallback: string,
): Promise<string> {
  if (!email) return fallback
  try {
    const lead = await buscarLeadPorEmail(email)
    if (destinoPortaoAplicavel(lead)) return '/portal-lead'
  } catch {
    // Falha na busca nunca bloqueia o login: segue o destino padrão.
  }
  return fallback
}
