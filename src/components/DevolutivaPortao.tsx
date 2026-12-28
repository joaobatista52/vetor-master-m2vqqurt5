import { useCallback, useEffect, useState } from 'react'
import { Loader2, MessageSquare, Clock3, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'
import { TelaDevolucaoConteudo } from '@/components/devolutiva/TelaDevolucaoConteudo'
import PagamentoDiagnosticoCard from '@/components/PagamentoDiagnosticoCard'
import {
  buscarLeadPorEmail,
  ROTULO_PAGAMENTO_STATUS,
  type PagamentoStatus,
} from '@/services/pagamento'
import { iniciarSessaoDevolutiva, type SessaoDevolutivaRecord } from '@/services/devolutiva'
import {
  getPacoteCtaDaLead,
  getConteudoEditavel,
  type PacoteCtaLead,
  type ConteudoEditavelRecord,
} from '@/services/devolutiva-conteudo'

/**
 * Portão de pagamento da devolutiva (Fase 2-A, Bloco 2, parte 1).
 *
 * Área pós-portão do lead: com pagamento confirmado (ou isenção) mostra o
 * botão de iniciar a devolutiva e, após a sessão gravada no backend, a
 * APRESENTAÇÃO DE CONVERSÃO — o conteúdo do CTA da própria lead + camada
 * editável (decisão do titular; modo misto). O Consultor Digital (chat)
 * NÃO aparece mais na devolutiva — volta depois, na devolutiva do nível
 * SaaS Puro, após a liberação (componente intacto em ChatConsultorDigital).
 *
 * Com pagamento pendente (comprovante aguardando, em análise ou recusado)
 * mostra APENAS o status do pagamento — a devolutiva fica travada.
 *
 * A sessão de devolutiva é gravada no backend (rota autenticada
 * /backend/v1/devolutiva/sessao, migration 0215) vinculada ao lead, com a
 * origem do acesso (pagamento confirmado ou isento).
 */
export default function DevolutivaPortao() {
  const { user } = useAuth()
  const [lead, setLead] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessao, setSessao] = useState<SessaoDevolutivaRecord | null>(null)
  const [abrindoSessao, setAbrindoSessao] = useState(false)
  const [erroSessao, setErroSessao] = useState<string | null>(null)
  const [pacoteCta, setPacoteCta] = useState<PacoteCtaLead | null>(null)
  const [conteudo, setConteudo] = useState<ConteudoEditavelRecord | null>(null)

  const carregar = useCallback(async () => {
    if (!user?.email) {
      setLoading(false)
      return
    }
    const leadEncontrado = await buscarLeadPorEmail(user.email)
    setLead(leadEncontrado)
    // Pré-carrega pacote CTA + camada editável desta lead (tela de conversão)
    try {
      const pac = await getPacoteCtaDaLead(leadEncontrado?.id || '')
      setPacoteCta(pac)
      const cont = await getConteudoEditavel(leadEncontrado?.id || '')
      setConteudo(cont)
    } catch (_) {
      // Sem CTA ou sem camada editável: tela mostra aviso e segue o portão
    }
    setLoading(false)
  }, [user?.email])

  useEffect(() => {
    carregar()
  }, [carregar])

  // Atualiza a tela quando o admin confirma/recusa o pagamento no painel.
  useRealtime('leads', () => {
    carregar()
  })

  /**
   * Abre (ou retoma) a sessão de devolutiva no backend — a rota valida o
   * gate de pagamento server-side e grava a sessão vinculada ao lead.
   */
  const abrirDevolutiva = useCallback(async () => {
    setAbrindoSessao(true)
    setErroSessao(null)
    try {
      const res = await iniciarSessaoDevolutiva(lead?.id)
      if (res.success && res.sessao) {
        setSessao(res.sessao)
        // Garante que a tela de conversão já esteja carregada (CTA + camada editável)
        if (lead?.id) {
          const pac = await getPacoteCtaDaLead(lead.id)
          setPacoteCta(pac)
          const cont = await getConteudoEditavel(lead.id)
          setConteudo(cont)
        }
      } else {
        setErroSessao(res.error || 'Não foi possível abrir sua devolutiva agora.')
      }
    } catch (err: any) {
      setErroSessao(err?.message || 'Não foi possível abrir sua devolutiva agora.')
    } finally {
      setAbrindoSessao(false)
    }
  }, [lead?.id])

  if (loading) {
    return (
      <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px] shadow-sm">
        <CardContent className="pt-6 flex items-center justify-center gap-2 text-xs text-[#8B98B4]">
          <Loader2 className="w-4 h-4 animate-spin text-[#5B9DFF]" />
          Verificando seu acesso à devolutiva...
        </CardContent>
      </Card>
    )
  }

  const pagamento = (lead?.pagamento_status || '').toString() as PagamentoStatus | ''
  const liberado = pagamento === 'confirmado' || pagamento === 'isento'

  // Pendente: apenas o card de pagamento — devolutiva travada (portão).
  if (!liberado) {
    return <PagamentoDiagnosticoCard />
  }

  const isento = pagamento === 'isento'

  return (
    <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px] shadow-sm">
      <CardHeader className="border-b border-[#24334F] pb-3">
        <CardTitle className="flex items-center justify-between gap-2 text-[#F8FAFC] text-sm">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#22B14C]" />
            Devolutiva executiva liberada
          </span>
          <Badge
            variant="outline"
            className="border-[#22B14C]/40 bg-[#22B14C]/10 text-[#22B14C] text-[10px] font-semibold"
          >
            Liberada
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        <p className="text-xs text-[#C7D0E0]">
          {isento
            ? 'Seu acesso à devolutiva executiva está liberado. Inicie abaixo para ver o conteúdo da sua devolutiva.'
            : 'Pagamento confirmado — valor creditado na 1ª mensalidade se converter. Inicie abaixo para ver o conteúdo da sua devolutiva.'}
        </p>

        {!sessao && (
          <div className="space-y-2">
            <Button
              onClick={abrirDevolutiva}
              disabled={abrindoSessao}
              className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] text-xs font-semibold gap-2 h-10"
            >
              {abrindoSessao ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessageSquare className="w-4 h-4" />
              )}
              <span>
                {abrindoSessao ? 'Abrindo devolutiva...' : 'Iniciar devolutiva com o consultor'}
              </span>
            </Button>
            {erroSessao && (
              <div className="flex items-start gap-2 text-xs text-red-400" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{erroSessao}</span>
              </div>
            )}
          </div>
        )}

        {sessao && (
          <div className="flex items-center gap-2 text-xs text-[#8B98B4]" role="status">
            <Clock3 className="w-4 h-4 text-[#5B9DFF] shrink-0" />
            <span>
              Sessão de devolutiva em andamento
              {sessao.setor ? ` — setor ${sessao.setor}` : ''}.
            </span>
          </div>
        )}

        {/* Tela de conversão: conteúdo do CTA da lead + camada editável.
            O chat do Consultor Digital NÃO entra aqui (reaproveitado depois
            na devolutiva do nível SaaS Puro). */}
        {sessao && (
          <TelaDevolucaoConteudo
            leadId={lead.id}
            pacoteCta={pacoteCta}
            conteudoEditavel={conteudo}
            modo="lead"
            onRecarregar={carregar}
          />
        )}
      </CardContent>
    </Card>
  )
}
