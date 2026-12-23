import { useCallback, useEffect, useState } from 'react'
import { Loader2, MessageSquare, Lock, CheckCircle2, AlertCircle, Clock3 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'
import { ChatConsultorDigital } from '@/components/ChatConsultorDigital'
import PagamentoDiagnosticoCard from '@/components/PagamentoDiagnosticoCard'
import {
  buscarLeadPorEmail,
  ROTULO_PAGAMENTO_STATUS,
  type PagamentoStatus,
} from '@/services/pagamento'
import { iniciarSessaoDevolutiva, type SessaoDevolutivaRecord } from '@/services/devolutiva'

/**
 * Portão de pagamento da devolutiva (Fase 2-A, Bloco 2, parte 1).
 *
 * Área pós-portão do lead: com pagamento confirmado (ou isenção) mostra a
 * devolutiva liberada e o início da conversa com o agente do setor do lead;
 * com pagamento pendente (comprovante aguardando, em análise ou recusado)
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

  const carregar = useCallback(async () => {
    if (!user?.email) {
      setLoading(false)
      return
    }
    const leadEncontrado = await buscarLeadPorEmail(user.email)
    setLead(leadEncontrado)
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
      <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px]">
        <CardContent className="py-8 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#5B9DFF]" />
        </CardContent>
      </Card>
    )
  }

  const status = ((lead?.pagamento_status as string) || '').toString()

  // ── Pendente (ou recusado): lead vê o status do pagamento, sem devolutiva ──
  if (!lead || (status !== 'confirmado' && status !== 'isento')) {
    return (
      <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px]">
        <CardHeader className="border-b border-[#24334F]">
          <CardTitle className="flex items-center gap-2 text-[#F8FAFC] text-base">
            <Lock className="w-5 h-5 text-[#FFB84D]" />
            Devolutiva executiva
            {status && (
              <Badge
                variant="outline"
                className="ml-1 text-[10px] font-semibold border-[#FFB84D]/30 bg-[#FFB84D]/10 text-[#FFB84D]"
              >
                {ROTULO_PAGAMENTO_STATUS[status as PagamentoStatus] || 'Pagamento pendente'}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <p className="text-xs text-[#C7D0E0]">
            {status === 'aguardando_confirmacao'
              ? 'Comprovante recebido — em análise pela nossa equipe. Sua devolutiva abre assim que o pagamento for confirmado.'
              : status === 'recusado'
                ? 'O comprovante enviado foi recusado. Reenvie o arquivo correto abaixo para liberar sua devolutiva.'
                : 'Sua devolutiva executiva abre assim que o pagamento do Diagnóstico Estratégico for confirmado pela nossa equipe.'}
          </p>
          {/* Cobrança manual (Fase 1): instrução Pix + upload do comprovante */}
          <PagamentoDiagnosticoCard />
        </CardContent>
      </Card>
    )
  }

  // ── Liberado: devolutiva + início da conversa com o agente do setor ──
  const isento = status === 'isento'
  return (
    <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px]">
      <CardHeader className="border-b border-[#24334F]">
        <CardTitle className="flex items-center gap-2 text-[#F8FAFC] text-base">
          <CheckCircle2 className="w-5 h-5 text-[#3DDC74]" />
          Devolutiva executiva liberada
          <Badge
            variant="outline"
            className="ml-1 text-[10px] font-semibold border-[#3DDC74]/30 bg-[#3DDC74]/10 text-[#3DDC74]"
          >
            {isento ? 'Acesso por isenção' : 'Pagamento confirmado'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        <p className="text-xs text-[#C7D0E0]">
          {isento
            ? 'Seu acesso à devolutiva executiva está liberado. Inicie a conversa abaixo com o consultor do seu setor.'
            : 'Pagamento confirmado — valor creditado na 1ª mensalidade se converter. Inicie a conversa abaixo com o consultor do seu setor.'}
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
              {sessao.setor ? ` — setor ${sessao.setor}` : ''}. Converse com o consultor abaixo.
            </span>
          </div>
        )}

        {sessao && <ChatConsultorDigital />}
      </CardContent>
    </Card>
  )
}
