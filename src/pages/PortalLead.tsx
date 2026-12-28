import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Home, UserRound, Loader2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'
import DevolutivaPortao from '@/components/DevolutivaPortao'
import {
  ROTULO_PAGAMENTO_STATUS,
  ROTULO_VALOR_DIAGNOSTICO,
  NOTA_CREDITO,
  type PagamentoStatus,
  buscarLeadPorEmail,
} from '@/services/pagamento'

/**
 * PORTAL DA LEAD — pós-login com pagamento pendente (Fase 2-A).
 *
 * A lead vinda do Site (push) que cria conta no App com o e-mail informado no
 * Site é redirecionada para cá pelo login (src/pages/Login.tsx) quando o
 * pagamento do Diagnóstico Estratégico está pendente
 * (aguardando_comprovante | aguardando_confirmacao | recusado).
 *
 * Reusa o portão de pagamento (DevolutivaPortao) sem tocar no fluxo do
 * questionário (/questionario/sucesso permanece intacto).
 */
export default function PortalLead() {
  const { user } = useAuth()
  const [lead, setLead] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)

  const carregarLead = useCallback(async () => {
    if (!user?.email) {
      setLoading(false)
      return
    }
    const leadEncontrado = await buscarLeadPorEmail(user.email)
    setLead(leadEncontrado)
    setLoading(false)
  }, [user?.email])

  useEffect(() => {
    carregarLead()
  }, [carregarLead])

  // Mantém o cabeçalho em sincronia quando o admin confirma/recusa o pagamento.
  useRealtime('leads', () => {
    carregarLead()
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#5B9DFF]" />
      </div>
    )
  }

  // Sem lead vinculada ao e-mail (não deveria ocorrer via login, mas navegação
  // direta é possível): orientação neutra e saída para o Início da Jornada.
  if (!lead) {
    return (
      <div className="py-10 animate-fade-in">
        <Card className="max-w-2xl mx-auto bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px]">
          <CardHeader className="border-b border-[#24334F]">
            <CardTitle className="flex items-center gap-2 text-[#F8FAFC] text-base">
              <UserRound className="w-5 h-5 text-[#FFB84D]" />
              Nenhuma lead vinculada a este e-mail
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <p className="text-xs text-[#C7D0E0]">
              Não encontramos um diagnóstico em andamento para o e-mail da sua conta. Se você veio
              do Site, confira se usou o mesmo e-mail informado no formulário. Caso contrário,
              inicie seu Diagnóstico Estratégico ({ROTULO_VALOR_DIAGNOSTICO}) pelo questionário
              oficial.
            </p>
            <Button
              asChild
              variant="outline"
              className="border-[#24334F] text-[#C7D0E0] hover:bg-[#111A2E] rounded-[4px] text-xs"
            >
              <Link to="/app">
                <Home className="w-4 h-4 mr-1.5" />
                Ir para o Início da Jornada
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const status = (lead.pagamento_status || '').toString() as PagamentoStatus | ''

  return (
    <div className="py-8 animate-fade-in">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <Badge className="mb-2 bg-[#FFB84D]/15 text-[#FFB84D] border border-[#FFB84D]/30 font-semibold rounded-[3px]">
            Portal da Lead • Diagnóstico Estratégico
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] font-heading">
            Bem-vindo(a), {lead.nome_completo || user?.name || 'Lead'}
          </h1>
          <p className="text-sm text-[#C7D0E0] mt-1">
            {lead.razao_social ? `${lead.razao_social} • ` : ''}Vetor Master
          </p>
        </div>

        {/* Situação do pagamento — rótulo oficial do status */}
        <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px] shadow-sm">
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-sm font-semibold text-[#F8FAFC]">
                Diagnóstico Estratégico — {ROTULO_VALOR_DIAGNOSTICO}
              </span>
              {status && (
                <Badge
                  variant="outline"
                  className="border-[#FFB84D]/40 bg-[#FFB84D]/10 text-[#FFB84D] text-[10px] font-semibold"
                >
                  {ROTULO_PAGAMENTO_STATUS[status] || 'Pagamento pendente'}
                </Badge>
              )}
            </div>
            <p className="text-xs text-[#C7D0E0]">{NOTA_CREDITO}.</p>
          </CardContent>
        </Card>

        {/* Portão de pagamento (reuso integral: status + instrução Pix + upload do comprovante;
            com pagamento confirmado/isento, mostra a devolutiva liberada) */}
        <DevolutivaPortao />

        <div className="flex justify-between pt-2">
          <Button
            asChild
            variant="ghost"
            className="text-[#8B98B4] hover:text-[#F8FAFC] hover:bg-[#16213A] rounded-[4px] text-xs"
          >
            <Link to="/app">
              <Home className="w-4 h-4 mr-1.5" />
              Ir para o Início da Jornada
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
