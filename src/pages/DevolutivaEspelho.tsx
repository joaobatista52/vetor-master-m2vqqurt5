import { useCallback, useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Loader2, ArrowLeft, MonitorPlay } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'
import { TelaDevolucaoConteudo } from '@/components/devolutiva/TelaDevolucaoConteudo'
import {
  getPacoteCtaDaLead,
  getConteudoEditavel,
  type PacoteCtaLead,
  type ConteudoEditavelRecord,
} from '@/services/devolutiva-conteudo'
import pb from '@/lib/pocketbase/client'

/**
 * ESPELHO DA DEVOLUTIVA (admin/consultor) — /admin/leads/:id/devolutiva
 *
 * Renderiza EXATAMENTE a mesma tela que a lead vê ("Iniciar devolutiva com
 * o consultor" no portal dela), em modo espelho: os blocos do CTA vêm do
 * banco e o consultor pode editar/enriquecer cada um ao vivo durante a
 * reunião (camada editável persistida em `devolutiva_conteudo`). O uso
 * na reunião é por compartilhamento de tela do próprio consultor (ex.:
 * Google Meet) — a lead acompanha pela tela dela, ou pelo vídeo do consultor.
 *
 * O Consultor Digital (chat) NÃO entra nesta tela (decisão do titular).
 */
export default function DevolutivaEspelho() {
  const { leadId } = useParams<{ leadId: string }>()
  const { user } = useAuth()
  const [lead, setLead] = useState<any | null>(null)
  const [pacoteCta, setPacoteCta] = useState<PacoteCtaLead | null>(null)
  const [conteudo, setConteudo] = useState<ConteudoEditavelRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    if (!leadId) return
    setLoading(true)
    setErro(null)
    try {
      const leadRec = await pb.collection('leads').getOne(leadId)
      setLead(leadRec)
      const pac = await getPacoteCtaDaLead(leadId)
      setPacoteCta(pac)
      const cont = await getConteudoEditavel(leadId)
      setConteudo(cont)
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível carregar a devolutiva desta lead.')
    } finally {
      setLoading(false)
    }
  }, [leadId])

  useEffect(() => {
    carregar()
  }, [carregar])

  // Acompanha em tempo real edições feitas por outro consultor/admin.
  useRealtime('devolutiva_conteudo', () => {
    if (leadId) getConteudoEditavel(leadId).then(setConteudo)
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (erro || !lead) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-base">Erro ao abrir o espelho da devolutiva</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{erro || 'Lead não encontrada.'}</p>
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/leads">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Voltar para Leads
            </Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="py-8 animate-fade-in">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <Badge className="mb-2 bg-[#FFB84D]/15 text-[#FFB84D] border border-[#FFB84D]/30 font-semibold rounded-[3px]">
              <MonitorPlay className="w-3 h-3 mr-1" />
              Espelho da devolutiva — modo consultor
            </Badge>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
              {lead.nome_completo || lead.razao_social || 'Lead'}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {lead.razao_social || lead.nome_completo || ''}
              {lead.setor ? ` • ${lead.setor}` : ''}
              {' • '}
              {lead.email}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/leads">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Voltar para Leads
            </Link>
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Esta é a mesma tela que a lead vê na devolutiva dela. Durante a reunião, compartilhe esta
          tela (ex.: Google Meet) e edite os blocos ao vivo — o que salvar é o que a lead passa a
          ver no portal dela. Consultor: {user?.name || user?.email || ''}.
        </p>

        <TelaDevolucaoConteudo
          leadId={lead.id}
          pacoteCta={pacoteCta}
          conteudoEditavel={conteudo}
          modo="espelho"
          onRecarregar={carregar}
        />
      </div>
    </div>
  )
}
