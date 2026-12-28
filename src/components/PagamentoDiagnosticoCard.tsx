import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Loader2,
  Upload,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Receipt,
  Copy,
  QrCode,
  Landmark,
  User,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'
import {
  VALOR_DIAGNOSTICO,
  ROTULO_VALOR_DIAGNOSTICO,
  NOTA_CREDITO,
  ROTULO_PAGAMENTO_STATUS,
  TAMANHO_MAX_COMPROVANTE_MB,
  ACCEPT_COMPROVANTE,
  DADOS_PIX,
  urlComprovante,
  comprovanteEhImagem,
  buscarLeadPorEmail,
  anexarComprovante,
  type PagamentoStatus,
} from '@/services/pagamento'

/**
 * Cartão de cobrança manual do Diagnóstico Estratégico (Fase 1, sem gateway):
 * instrução Pix + nota de crédito + upload do comprovante pelo lead.
 * Usado na tela pós-portão (QuestionarioSucesso) e na tela de conversão.
 */
export default function PagamentoDiagnosticoCard({ compacto = false }: { compacto?: boolean }) {
  const { user } = useAuth()
  const [lead, setLead] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)
  const [chaveCopiada, setChaveCopiada] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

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

  useRealtime('leads', () => {
    carregar()
  })

  const status = (lead?.pagamento_status || '') as PagamentoStatus | ''
  const recusado = status === 'recusado'
  const confirmado = status === 'confirmado'
  const aguardandoConfirmacao = status === 'aguardando_confirmacao'
  const temComprovante = Boolean(
    Array.isArray(lead?.pagamento_comprovante)
      ? lead?.pagamento_comprovante?.length
      : lead?.pagamento_comprovante,
  )
  const urlArquivo = lead ? urlComprovante(lead) : ''

  const handleSelecionar = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErro(null)
    const f = e.target.files?.[0] || null
    if (f && f.size > TAMANHO_MAX_COMPROVANTE_MB * 1024 * 1024) {
      setErro(`Arquivo acima do limite de ${TAMANHO_MAX_COMPROVANTE_MB} MB.`)
      setArquivo(null)
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    setArquivo(f)
  }

  const handleCopiarChave = async () => {
    try {
      await navigator.clipboard.writeText(DADOS_PIX.chave)
      setChaveCopiada(true)
      setTimeout(() => setChaveCopiada(false), 2500)
    } catch (_) {
      setErro('Não foi possível copiar a chave Pix. Copie manualmente.')
    }
  }

  const handleEnviar = async () => {
    if (!lead || !arquivo) return
    setEnviando(true)
    setErro(null)
    setSucesso(false)
    const res = await anexarComprovante(lead.id, arquivo)
    setEnviando(false)
    if (res.success) {
      setSucesso(true)
      setArquivo(null)
      if (inputRef.current) inputRef.current.value = ''
      await carregar()
    } else {
      setErro(res.error || 'Falha ao anexar o comprovante.')
    }
  }

  if (loading) {
    return (
      <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px]">
        <CardContent className="py-8 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#5B9DFF]" />
        </CardContent>
      </Card>
    )
  }

  if (!lead) {
    return null
  }

  return (
    <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px]">
      <CardHeader className="border-b border-[#24334F]">
        <CardTitle className="flex items-center gap-2 text-[#F8FAFC] text-base">
          <CreditCard className="w-5 h-5 text-[#FFB84D]" />
          Diagnóstico Estratégico — R$ 290
          {confirmado && (
            <Badge className="bg-[#3DDC74]/15 text-[#3DDC74] border-[#3DDC74]/30 text-[10px] font-semibold ml-1">
              Pago
            </Badge>
          )}
          {aguardandoConfirmacao && (
            <Badge className="bg-[#0066CC]/15 text-[#5B9DFF] border-[#5B9DFF]/30 text-[10px] font-semibold ml-1">
              Em análise
            </Badge>
          )}
          {recusado && (
            <Badge className="bg-red-500/15 text-red-400 border-red-500/30 text-[10px] font-semibold ml-1">
              Reenviar
            </Badge>
          )}
        </CardTitle>
        {!compacto && (
          <p className="text-xs text-[#8B98B4] mt-1">
            Pagamento único via Pix, confirmado manualmente pela nossa equipe nesta fase.
          </p>
        )}
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        {/* Instrução de pagamento + nota de crédito */}
        <div className="rounded-[4px] border border-[#24334F] bg-[#0B1120] p-4 space-y-2">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-sm font-semibold text-[#F8FAFC]">
              Diagnóstico Estratégico — {ROTULO_VALOR_DIAGNOSTICO}
            </span>
            <Badge
              variant="outline"
              className="border-[#3DDC74]/50 text-[#3DDC74] bg-[#3DDC74]/10 text-[10px] font-semibold"
            >
              {NOTA_CREDITO}
            </Badge>
          </div>
          <p className="text-xs text-[#C7D0E0]">
            Pague via Pix e anexe o comprovante abaixo. Após a confirmação (feita manualmente pela
            nossa equipe), sua devolutiva executiva é liberada.
          </p>
          {recusado && lead?.pagamento_motivo_recusa && (
            <p className="text-xs text-red-400">
              Motivo da recusa do comprovante anterior: {lead.pagamento_motivo_recusa}
            </p>
          )}
          {recusado && !lead?.pagamento_motivo_recusa && (
            <p className="text-xs text-red-400">
              O comprovante anterior foi recusado. Reenvie o arquivo correto.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-[#8B98B4] font-semibold">
                CNPJ do titular
              </span>
              <div className="bg-[#16213A] border border-[#24334F] rounded px-2 py-1.5 font-mono text-[11px] text-[#F8FAFC]">
                {DADOS_PIX.cnpj}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-[#8B98B4] font-semibold">
                Banco
              </span>
              <div className="bg-[#16213A] border border-[#24334F] rounded px-2 py-1.5 text-[11px] text-[#F8FAFC]">
                {DADOS_PIX.banco}
              </div>
            </div>
          </div>
        </div>

        {/* Dados de Pix — REAIS (fonte única: DADOS_PIX em services/pagamento.ts) */}
        {!confirmado && (
          <div className="rounded-[4px] border border-[#24334F] bg-[#0B1120] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C7D0E0]">
              <QrCode className="w-4 h-4 text-[#FFB84D]" />
              Dados para o Pix
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#8B98B4] font-semibold flex items-center gap-1">
                  <QrCode className="w-3 h-3" />
                  Chave Pix
                </span>
                <div className="flex items-center justify-between gap-2 bg-[#16213A] border border-[#24334F] rounded px-2 py-1.5">
                  <span className="font-mono text-[11px] text-[#5B9DFF] break-all">
                    {DADOS_PIX.chave}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopiarChave}
                    aria-label="Copiar chave Pix"
                    className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold text-[#5B9DFF] hover:text-[#3DDC74] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5B9DFF] rounded px-1 py-0.5"
                  >
                    {chaveCopiada ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-[#3DDC74]" />
                        <span className="text-[#3DDC74]">Copiada</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#8B98B4] font-semibold flex items-center gap-1">
                  <User className="w-3 h-3" />
                  Titular
                </span>
                <div className="bg-[#16213A] border border-[#24334F] rounded px-2 py-1.5 text-[11px] text-[#F8FAFC]">
                  {DADOS_PIX.titular}
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-wider text-[#8B98B4] font-semibold flex items-center gap-1">
                  <Landmark className="w-3 h-3" />
                  Banco
                </span>
                <div className="bg-[#16213A] border border-[#24334F] rounded px-2 py-1.5 text-[11px] text-[#F8FAFC]">
                  {DADOS_PIX.banco}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#8B98B4]">
              Pague {ROTULO_VALOR_DIAGNOSTICO} via Pix com os dados acima e anexe o comprovante
              abaixo.
            </p>
          </div>
        )}

        {/* Comprovante anexado */}
        {temComprovante && (
          <div className="rounded-[4px] border border-[#24334F] bg-[#0B1120] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C7D0E0]">
              <Receipt className="w-4 h-4 text-[#5B9DFF]" />
              Comprovante anexado
            </div>
            {urlArquivo && comprovanteEhImagem(lead) ? (
              <img
                src={urlArquivo}
                alt="Comprovante de pagamento anexado"
                className="max-h-56 rounded border border-[#24334F] object-contain"
                width={224}
                height={224}
              />
            ) : (
              urlArquivo && (
                <a
                  href={urlArquivo}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#5B9DFF] underline break-all"
                >
                  Abrir comprovante anexado
                </a>
              )
            )}
            {confirmado && lead?.valor_pago_diagnostico != null && (
              <p className="text-xs text-[#3DDC74]">
                Pagamento confirmado: R$ {Number(lead.valor_pago_diagnostico).toFixed(2)} — crédito
                de {ROTULO_VALOR_DIAGNOSTICO} registrado para a 1ª mensalidade.
              </p>
            )}
          </div>
        )}

        {/* Upload — oculto quando confirmado */}
        {!confirmado && (
          <div className="space-y-2">
            <Label htmlFor="upload-comprovante" className="text-xs text-[#C7D0E0]">
              {temComprovante ? 'Substituir comprovante' : 'Anexar comprovante de pagamento'} (PDF,
              imagem ou Office; até {TAMANHO_MAX_COMPROVANTE_MB} MB)
            </Label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <Input
                id="upload-comprovante"
                ref={inputRef}
                type="file"
                accept={ACCEPT_COMPROVANTE}
                onChange={handleSelecionar}
                className="bg-[#0B1120] border-[#24334F] text-xs text-[#F8FAFC] rounded-[4px] h-9 file:mr-3 file:rounded-[3px] file:border-0 file:bg-[#0066CC] file:text-white file:text-xs file:font-semibold file:px-3 file:py-1.5"
              />
              <Button
                onClick={handleEnviar}
                disabled={!arquivo || enviando}
                className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] text-xs font-semibold gap-2 h-9 shrink-0"
              >
                {enviando ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{enviando ? 'Enviando...' : 'Enviar comprovante'}</span>
              </Button>
            </div>
            {erro && (
              <div className="flex items-start gap-2 text-xs text-red-400" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{erro}</span>
              </div>
            )}
            {sucesso && (
              <div className="flex items-start gap-2 text-xs text-[#3DDC74]" role="status">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Comprovante enviado! Nossa equipe fará a confirmação manual e sua devolutiva será
                  liberada em seguida.
                </span>
              </div>
            )}
            {!sucesso && aguardandoConfirmacao && temComprovante && (
              <p className="text-xs text-[#8B98B4]">
                Estado atual: {ROTULO_PAGAMENTO_STATUS.aguardando_confirmacao} — aguardando
                confirmação manual.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
