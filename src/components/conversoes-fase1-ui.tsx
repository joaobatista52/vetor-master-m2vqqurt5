import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ROTULO_FASE_ORIGEM, rotuloNivel, faseOrigemDaLead } from '@/services/conversoes'
import type { LeadRecord } from '@/services/site-leads-sync'

const SEM_INTERESSE = '—'

function interesseVisivel(l: LeadRecord): string {
  const nivel = l.nivel_assinatura || l.plano_interesse || l.formato_interesse
  if (!nivel) return SEM_INTERESSE
  return rotuloNivel(nivel)
}

/** Selo "Membro Fundador" para leads já marcadas (membro_fundador=true). */
export function SeloMembroFundador({ className = '' }: { className?: string }) {
  return (
    <Badge className={`bg-amber-500 text-black ${className}`} title="Membro Fundador">
      ⭐ Membro Fundador
      <span className="sr-only">lead já marcada como Membro Fundador</span>
    </Badge>
  )
}

export const ACAO_NEGATIVA_SDR = 'Marcar: negativa do SDR → lead de teste SaaS Puro'

/** Diálogo de confirmação da ação de marcação (negativa do SDR → teste SaaS Puro). */
export function DialogNegativaSdr({
  open,
  onOpenChange,
  leads,
  lead,
  onSelect,
  onConfirmar,
  processando,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  leads: LeadRecord[]
  lead: LeadRecord | null
  onSelect: (id: string) => void
  onConfirmar: () => void
  processando: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Negativa do SDR — virar lead de teste do SaaS Puro</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Ação restrita: só aparece para leads que <strong>JÁ optaram por SaaS Puro</strong> na
            Lista de Prioridade. Marcando como <strong>lead para testes reais do SaaS Puro</strong>{' '}
            — ela entra na Fase Fundadora, que vale só enquanto o SaaS executado não está liberado.
            Leads de MaaS Híbrido ou Bespoke CaaS nunca aparecem aqui (funil normal do SDR). Requer
            confirmação antes de gravar.
          </p>
          <div className="space-y-2">
            <Label htmlFor="sdr-lead">Lead</Label>
            <Select value={lead?.id || ''} onValueChange={onSelect}>
              <SelectTrigger id="sdr-lead">
                <SelectValue placeholder="Selecione a lead" />
              </SelectTrigger>
              <SelectContent>
                {leads.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.razao_social || l.nome_completo || l.id} ({interesseVisivel(l)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {lead && (
            <p className="text-xs text-muted-foreground">
              Interesse atual: {interesseVisivel(lead)} •{' '}
              {ROTULO_FASE_ORIGEM[faseOrigemDaLead(lead)]}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={onConfirmar} disabled={!lead || processando}>
            {processando ? 'Marcando…' : ACAO_NEGATIVA_SDR}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
