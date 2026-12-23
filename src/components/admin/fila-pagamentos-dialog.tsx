import { useState } from 'react'
import { Loader2, CheckCircle2, Receipt, ExternalLink, AlertCircle, Wallet } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  VALOR_DIAGNOSTICO,
  ROTULO_VALOR_DIAGNOSTICO,
  NOTA_CREDITO,
  urlComprovante,
  comprovanteEhImagem,
  confirmarPagamento,
  recusarPagamento,
  marcarIsento,
} from '@/services/pagamento'
import type { LeadRecord } from '@/services/site-leads-sync'

interface FilaPagamentosDialogProps {
  lead: LeadRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Recarrega a lista de leads do painel após confirmar/recusar. */
  onLeadUpdated: () => void
  /** Mensagem de feedback no topo do painel (sucesso/erro). */
  onFeedback: (f: { type: 'success' | 'error'; message: string } | null) => void
}

/**
 * Fila de pagamentos a confirmar (cobrança manual, Fase 1 — sem gateway):
 * visualiza o comprovante, confirma em 1 clique (grava valor, data e crédito
 * e libera a devolutiva) ou recusa com motivo devolvendo ao estado anterior.
 */
export function FilaPagamentosDialog({
  lead,
  open,
  onOpenChange,
  onLeadUpdated,
  onFeedback,
}: FilaPagamentosDialogProps) {
  const [processando, setProcessando] = useState(false)
  const [recusando, setRecusando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  const fecha = () => {
    setRecusando(false)
    setMotivo('')
    setErro(null)
    onOpenChange(false)
  }

  const handleConfirmar = async () => {
    if (!lead) return
    setProcessando(true)
    setErro(null)
    const res = await confirmarPagamento(lead.id)
    setProcessando(false)
    if (res.success) {
      onFeedback({
        type: 'success',
        message: `Pagamento de ${ROTULO_VALOR_DIAGNOSTICO} confirmado — crédito na 1ª mensalidade gravado e devolutiva liberada.`,
      })
      onLeadUpdated()
      fecha()
    } else {
      setErro(res.error || 'Falha ao confirmar o pagamento.')
    }
  }

  const handleRecusar = async () => {
    if (!lead || !motivo.trim()) return
    setProcessando(true)
    setErro(null)
    const res = await recusarPagamento(lead, motivo.trim())
    setProcessando(false)
    if (res.success) {
      onFeedback({
        type: 'success',
        message: 'Comprovante recusado com motivo — o lead volta ao estado anterior para reenvio.',
      })
      onLeadUpdated()
      fecha()
    } else {
      setErro(res.error || 'Falha ao recusar o comprovante.')
    }
  }

  const handleIsentar = async () => {
    if (!lead) return
    setProcessando(true)
    setErro(null)
    const res = await marcarIsento(lead.id)
    setProcessando(false)
    if (res.success) {
      onFeedback({
        type: 'success',
        message: 'Lead marcada como isenta do pagamento (isenção manual, nunca retroativa).',
      })
      onLeadUpdated()
      fecha()
    } else {
      setErro(res.error || 'Falha ao marcar isenção.')
    }
  }

  if (!lead) return null

  const urlArquivo = urlComprovante(lead)
  const ehImagem = comprovanteEhImagem(lead)

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(true) : fecha())}>
      <DialogContent className="bg-[#111A2E] border-[#24334F] text-[#F8FAFC] max-w-2xl max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#F8FAFC]">
            <Wallet className="w-5 h-5 text-[#FFB84D]" />
            Confirmar pagamento — {lead.razao_social || lead.nome_completo || lead.protocolo}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#8B98B4]">
            Protocolo {lead.protocolo} • Diagnóstico Estratégico — {ROTULO_VALOR_DIAGNOSTICO}
          </DialogDescription>
        </DialogHeader>

        {/* Comprovante visualizável */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#C7D0E0]">
            <Receipt className="w-4 h-4 text-[#5B9DFF]" />
            Comprovante anexado pelo lead
          </div>
          {urlArquivo && ehImagem ? (
            <img
              src={urlArquivo}
              alt="Comprovante de pagamento enviado pelo lead"
              className="max-h-72 w-auto rounded border border-[#24334F] object-contain"
              width={512}
              height={288}
            />
          ) : urlArquivo ? (
            <a
              href={urlArquivo}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#5B9DFF] underline break-all"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              Abrir comprovante (PDF ou documento)
            </a>
          ) : (
            <p className="text-xs text-[#8B98B4]">Nenhum arquivo de comprovante disponível.</p>
          )}
          {lead.pagamento_anexado_em && (
            <p className="text-[11px] text-[#8B98B4]">
              Anexado em: {new Date(lead.pagamento_anexado_em).toLocaleString('pt-BR')}
            </p>
          )}
        </div>

        {/* Resumo da confirmação */}
        <div className="rounded-[4px] border border-[#24334F] bg-[#0B1120] p-3 space-y-1 text-xs">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[#C7D0E0]">Valor a gravar:</span>
            <span className="font-semibold text-[#F8FAFC]">R$ {VALOR_DIAGNOSTICO.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[#C7D0E0]">Crédito:</span>
            <Badge
              variant="outline"
              className="border-[#3DDC74]/50 text-[#3DDC74] bg-[#3DDC74]/10 text-[10px] font-semibold"
            >
              {NOTA_CREDITO}
            </Badge>
          </div>
          <p className="text-[11px] text-[#8B98B4]">
            Ao confirmar, o valor, a data do pagamento e o crédito do diagnóstico ficam gravados no
            lead e a devolutiva executiva é liberada.
          </p>
        </div>

        {/* Recusa com motivo */}
        {recusando && (
          <div className="space-y-2">
            <Label htmlFor="motivo-recusa" className="text-xs text-[#C7D0E0]">
              Motivo da recusa (obrigatório — volta o lead ao estado anterior)
            </Label>
            <Textarea
              id="motivo-recusa"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              rows={3}
              placeholder="Ex.: comprovante ilegível / valor divergente / documento não corresponde ao Pix"
              className="bg-[#0B1120] border-[#24334F] text-xs text-[#F8FAFC]"
            />
          </div>
        )}

        {erro && (
          <div className="flex items-start gap-2 text-xs text-red-400" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {!recusando ? (
            <>
              <Button
                variant="outline"
                onClick={() => setRecusando(true)}
                disabled={processando}
                className="border-red-500/40 text-red-400 hover:bg-red-500/10 rounded-[4px] text-xs"
              >
                Recusar com motivo
              </Button>
              <Button
                variant="outline"
                onClick={handleIsentar}
                disabled={processando}
                title="Campanha/isenção manual — nunca retroativa"
                className="border-[#24334F] text-[#8B98B4] hover:bg-[#16213A] rounded-[4px] text-xs"
              >
                Marcar isento
              </Button>
              <Button
                onClick={handleConfirmar}
                disabled={processando}
                className="bg-[#22B14C] hover:bg-[#3DDC74] text-[#0B1120] font-semibold rounded-[4px] text-xs gap-2"
              >
                {processando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Confirmar pagamento
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => setRecusando(false)}
                disabled={processando}
                className="border-[#24334F] text-[#C7D0E0] hover:bg-[#16213A] rounded-[4px] text-xs"
              >
                Voltar
              </Button>
              <Button
                onClick={handleRecusar}
                disabled={processando || !motivo.trim()}
                className="bg-red-600 hover:bg-red-500 text-white rounded-[4px] text-xs gap-2"
              >
                {processando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                Recusar comprovante
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
