import { useEffect, useState } from 'react'
import { Loader2, AlertCircle, CalendarClock, CalendarCheck2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { agendarDevolutiva, realizarDevolutiva } from '@/services/pagamento'
import type { LeadRecord } from '@/services/site-leads-sync'

interface AgendarDevolutivaDialogProps {
  lead: LeadRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Recarrega a lista de leads do painel após agendar/marcar realizada. */
  onLeadUpdated: () => void
  /** Mensagem de feedback no topo do painel (sucesso/erro). */
  onFeedback: (f: { type: 'success' | 'error'; message: string } | null) => void
}

/** Valor do input datetime-local a partir da data gravada (ISO) na lead. */
function valorInputDe(lead: LeadRecord | null): string {
  if (!lead?.data_devolutiva) return ''
  const d = new Date(lead.data_devolutiva)
  if (isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * Agendamento da devolutiva pelo admin (Fase 1): com o pagamento confirmado
 * (ou isenção), o admin agenda data/hora (grava status + data_devolutiva) e
 * depois marca a devolutiva como realizada. Cobrança manual, sem gateway.
 */
export function AgendarDevolutivaDialog({
  lead,
  open,
  onOpenChange,
  onLeadUpdated,
  onFeedback,
}: AgendarDevolutivaDialogProps) {
  const [dataHora, setDataHora] = useState('')
  const [linkReuniao, setLinkReuniao] = useState('')
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setDataHora(valorInputDe(lead))
      setLinkReuniao(lead?.link_reuniao || '')
      setErro(null)
    }
  }, [open, lead])

  if (!lead) return null

  const nomeLead = lead.razao_social || lead.nome_completo || lead.protocolo || 'lead'
  const agendada = (lead.status || '') === 'devolutiva_agendada'

  const handleAgendar = async () => {
    if (!dataHora) {
      setErro('Escolha a data e a hora da devolutiva.')
      return
    }
    setProcessando(true)
    setErro(null)
    const res = await agendarDevolutiva(lead.id, new Date(dataHora), linkReuniao)
    setProcessando(false)
    if (res.success) {
      onFeedback({
        type: 'success',
        message: `Devolutiva de ${nomeLead} agendada para ${new Date(dataHora).toLocaleString('pt-BR')}.`,
      })
      onLeadUpdated()
      onOpenChange(false)
    } else {
      setErro(res.error || 'Falha ao agendar a devolutiva.')
    }
  }

  const handleRealizar = async () => {
    setProcessando(true)
    setErro(null)
    const res = await realizarDevolutiva(lead.id)
    setProcessando(false)
    if (res.success) {
      onFeedback({
        type: 'success',
        message: `Devolutiva de ${nomeLead} marcada como realizada.`,
      })
      onLeadUpdated()
      onOpenChange(false)
    } else {
      setErro(res.error || 'Falha ao marcar a devolutiva como realizada.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#111A2E] border-[#24334F] text-[#F8FAFC] max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#F8FAFC]">
            <CalendarClock className="w-5 h-5 text-[#FFB84D]" />
            {agendada ? 'Devolutiva agendada' : 'Agendar devolutiva'}
          </DialogTitle>
          <DialogDescription className="text-xs text-[#8B98B4]">
            {nomeLead} • Protocolo {lead.protocolo}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="data-devolutiva" className="text-xs text-[#C7D0E0]">
            Data e hora da devolutiva
          </Label>
          <Input
            id="data-devolutiva"
            type="datetime-local"
            value={dataHora}
            onChange={(e) => setDataHora(e.target.value)}
            className="bg-[#0B1120] border-[#24334F] text-xs text-[#F8FAFC]"
          />
          {lead.data_devolutiva && (
            <p className="text-[11px] text-[#8B98B4]">
              Agendada atualmente para: {new Date(lead.data_devolutiva).toLocaleString('pt-BR')}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="link-reuniao" className="text-xs text-[#C7D0E0]">
            Link da reunião
          </Label>
          <Input
            id="link-reuniao"
            type="url"
            inputMode="url"
            placeholder="https://meet.google.com/... ou https://zoom.us/j/..."
            value={linkReuniao}
            onChange={(e) => setLinkReuniao(e.target.value)}
            className="bg-[#0B1120] border-[#24334F] text-xs text-[#F8FAFC]"
          />
          <p className="text-[11px] text-[#8B98B4]">
            Opcional (Google Meet, Zoom...). Enviado por e-mail à lead junto com a confirmação da
            devolutiva — editável ao reagendar.
          </p>
        </div>

        {erro && (
          <div className="flex items-start gap-2 text-xs text-red-400" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{erro}</span>
          </div>
        )}

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={processando}
            className="border-[#24334F] text-[#C7D0E0] hover:bg-[#16213A] rounded-[4px] text-xs"
          >
            Cancelar
          </Button>
          {agendada && (
            <Button
              variant="outline"
              onClick={handleRealizar}
              disabled={processando}
              className="border-[#3DDC74]/50 text-[#3DDC74] hover:bg-[#3DDC74]/10 rounded-[4px] text-xs gap-2"
            >
              {processando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CalendarCheck2 className="w-4 h-4" />
              )}
              Marcar como realizada
            </Button>
          )}
          <Button
            onClick={handleAgendar}
            disabled={processando || !dataHora}
            className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] text-xs font-semibold gap-2"
          >
            {processando ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CalendarClock className="w-4 h-4" />
            )}
            {agendada ? 'Reagendar' : 'Agendar devolutiva'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
