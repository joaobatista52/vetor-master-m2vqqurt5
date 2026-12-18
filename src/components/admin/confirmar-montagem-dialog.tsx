import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface ConfirmarMontagemDialogProps {
  lead: {
    id: string
    protocolo?: string
    razao_social?: string
    nome_completo?: string
  } | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  loading?: boolean
}

export function ConfirmarMontagemDialog({
  lead,
  open,
  onOpenChange,
  onConfirm,
  loading,
}: ConfirmarMontagemDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Solicitar montagem do pacote?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-2">
              <p>
                A lead{' '}
                <strong>
                  {lead?.razao_social || lead?.nome_completo || lead?.protocolo || 'selecionada'}
                </strong>{' '}
                terá o status alterado para <strong>montagem_solicitada</strong>.
              </p>
              <p className="text-[#8B98B4]">
                O motor de montagem dispara automaticamente na primeira entrada nesse status (a
                trava de idempotência processado_em impede nova montagem futura). Confirme apenas se
                tiver certeza.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
            disabled={loading}
          >
            {loading ? 'Solicitando...' : 'Confirmar montagem'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
