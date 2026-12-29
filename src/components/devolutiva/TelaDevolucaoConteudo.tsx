import { useEffect, useMemo, useState } from 'react'
import { Loader2, Save, FileEdit, Presentation, Lock, RefreshCw, Sparkles } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import {
  salvarConteudoEditavel,
  type PacoteCtaLead,
  type ConteudoEditavelRecord,
} from '@/services/devolutiva-conteudo'
import {
  gerarPacoteCtaDaLead,
  pacoteCtaEhEsqueletoPayload,
} from '@/services/devolutiva-formato1-rules'
import { rotuloNivel } from '@/services/conversoes'

/**
 * TELA DA DEVOLUTIVA — apresentação de conversão (decisão do titular).
 *
 * Mostra o CONTEÚDO DO CTA da própria lead (pacote tipo_pacote='cta',
 * schema 2.0) para os 3 níveis, em modo MISTO: o CTA é a base e o
 * consultor pode editar/enriquecer cada bloco por cima (camada editável
 * gravada em `devolutiva_conteudo`, migration 0219). A lead vê o conteúdo
 * final apresentado. O Consultor Digital (chat) NÃO entra nesta tela.
 *
 * Modos:
 *  - "lead": somente leitura — a lead vê o conteúdo final apresentado.
 *  - "espelho" (admin/consultor): os blocos viram textareas editáveis com
 *    botão de salvar — durante a reunião, o consultor compartilha a própria
 *    tela (ex.: Meet) e enriquece o conteúdo ao vivo.
 */
export interface TelaDevolucaoConteudoProps {
  leadId: string
  pacoteCta: PacoteCtaLead | null
  conteudoEditavel: ConteudoEditavelRecord | null
  modo: 'lead' | 'espelho'
  /** No espelho, o admin pode recarregar o pacote após editar ao vivo. */
  onRecarregar?: () => void
}

export function TelaDevolucaoConteudo({
  leadId,
  pacoteCta,
  conteudoEditavel,
  modo,
  onRecarregar,
}: TelaDevolucaoConteudoProps) {
  const ehEspelho = modo === 'espelho'
  const [editando, setEditando] = useState(ehEspelho)
  const [campos, setCampos] = useState<Record<string, string>>({})
  const [notaGeral, setNotaGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [erroGeracao, setErroGeracao] = useState<string | null>(null)

  useEffect(() => {
    setCampos(conteudoEditavel?.campos || {})
    setNotaGeral(conteudoEditavel?.nota_geral || '')
    setEditando(ehEspelho)
  }, [conteudoEditavel, ehEspelho])

  const blocos = useMemo(() => pacoteCta?.blocos || [], [pacoteCta])

  // Pacote ESQUELETO (montagem determinística, sem conteúdo gerado) NÃO é
  // conteúdo pronto: entra no mesmo caminho de geração — o clique no botão
  // ("Gerar pacote CTA da lead") regenera via agente e a tela nunca mostra o
  // esqueleto como se fosse o CTA real.
  const esqueleto = useMemo(
    () => pacoteCtaEhEsqueletoPayload((pacoteCta?.payload as Record<string, unknown> | null)?.cta),
    [pacoteCta],
  )

  const semConteudo = !pacoteCta || blocos.length === 0 || esqueleto

  /** Texto exibido: camada editável se houver, senão o CTA bruto. */
  const textoBloco = (b: { id: string; texto: string }) =>
    (campos[b.id] !== undefined && campos[b.id] !== '' ? campos[b.id] : b.texto) || ''

  const salvar = async () => {
    setSalvando(true)
    const res = await salvarConteudoEditavel({
      leadId,
      campos,
      notaGeral,
      registroId: conteudoEditavel?.id || null,
    })
    setSalvando(false)
    if (res) {
      toast({
        title: 'Conteúdo salvo',
        description: 'A devolutiva desta lead foi atualizada com o conteúdo editado.',
      })
      onRecarregar?.()
    } else {
      toast({
        title: 'Não foi possível salvar',
        description: 'Tente novamente. Se persistir, verifique seu acesso de admin/consultor.',
        variant: 'destructive',
      })
    }
  }

  /** Gera (ou regera) o pacote CTA da lead e recarrega o conteúdo. */
  const gerarPacote = async () => {
    setGerando(true)
    setErroGeracao(null)
    const res = await gerarPacoteCtaDaLead(leadId)
    setGerando(false)
    if (res.ok) {
      onRecarregar?.()
    } else {
      setErroGeracao(res.motivo || 'Falha ao gerar o pacote CTA.')
    }
  }

  // PORTAL DA LEAD — fallback automático: quando a lead abre a devolutiva
  // sem pacote CTA, dispara a geração sozinha, sem exigir recarga manual.
  useEffect(() => {
    if (!semConteudo || modo !== 'lead' || gerando) return
    let cancelado = false
    const disparar = async () => {
      setGerando(true)
      setErroGeracao(null)
      const res = await gerarPacoteCtaDaLead(leadId)
      if (cancelado) return
      setGerando(false)
      if (res.ok) {
        onRecarregar?.()
      } else {
        setErroGeracao(res.motivo || 'Falha ao gerar o pacote CTA.')
      }
    }
    disparar()
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [semConteudo, modo, leadId])

  if (semConteudo) {
    return (
      <Card className="bg-[#111A2E] border-[#24334F] text-[#F8FAFC] rounded-[4px]">
        <CardContent className="pt-5 space-y-2">
          {gerando ? (
            <>
              <p className="text-xs font-semibold text-[#5B9DFF] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Preparando conteúdo...
              </p>
              <p className="text-xs text-[#C7D0E0]">
                Estamos montando o conteúdo de conversão desta lead. Em instantes ele aparece aqui.
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold text-[#FFB84D] flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Conteúdo da devolutiva ainda não disponível
              </p>
              <p className="text-xs text-[#C7D0E0]">
                O conteúdo de conversão desta lead ainda está sendo preparado pela equipe. Você será
                avisado assim que estiver pronto — sua devolutiva executiva será apresentada na
                reunião com o consultor.
              </p>
              {modo === 'espelho' && (
                <div className="pt-2 space-y-2">
                  <Button
                    onClick={gerarPacote}
                    disabled={gerando}
                    size="sm"
                    className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] text-xs font-semibold gap-1.5"
                  >
                    {gerando ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    {gerando ? 'Gerando...' : 'Gerar pacote CTA da lead'}
                  </Button>
                  {erroGeracao && (
                    <p className="text-[11px] text-[#FF6B6B] max-w-md break-words">
                      Não foi possível gerar: {erroGeracao}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Presentation className="w-4 h-4 text-[#5B9DFF]" />
          <h3 className="text-sm font-semibold text-[#F8FAFC]">Sua devolutiva executiva</h3>
          {pacoteCta.nivel && (
            <Badge
              variant="outline"
              className="border-[#5B9DFF]/40 bg-[#5B9DFF]/10 text-[#5B9DFF] text-[10px] font-semibold"
            >
              {rotuloNivel(pacoteCta.nivel)}
            </Badge>
          )}
        </div>
        {ehEspelho && (
          <Button
            onClick={salvar}
            disabled={salvando}
            size="sm"
            className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] text-xs font-semibold gap-1.5"
          >
            {salvando ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {salvando ? 'Salvando...' : 'Salvar conteúdo'}
          </Button>
        )}
      </div>

      {ehEspelho && (
        <p className="text-[11px] text-[#8B98B4] flex items-center gap-1.5">
          <FileEdit className="w-3.5 h-3.5 shrink-0" />
          Modo espelho: edite e enriqueça cada bloco abaixo — o que salvar é o que a lead vê na
          devolutiva dela (compartilhe esta tela na reunião, ex. via Meet).
        </p>
      )}

      {ehEspelho && (
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            onClick={gerarPacote}
            disabled={gerando}
            size="sm"
            variant="outline"
            className="border-[#5B9DFF]/40 text-[#5B9DFF] hover:bg-[#5B9DFF]/10 rounded-[4px] text-xs font-semibold gap-1.5"
          >
            {gerando ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {gerando ? 'Gerando com IA... (pode levar ~1 min)' : 'Gerar CTA com IA'}
          </Button>
          {erroGeracao && <span className="text-[11px] text-[#FF6B6B]">{erroGeracao}</span>}
        </div>
      )}

      {notaGeral !== '' && !editando && (
        <div className="rounded-[4px] border border-[#FFB84D]/30 bg-[#FFB84D]/5 p-3">
          <p className="text-[10px] font-semibold text-[#FFB84D] uppercase tracking-wide mb-1">
            Nota do consultor
          </p>
          <p className="text-xs text-[#F8FAFC] whitespace-pre-wrap">{notaGeral}</p>
        </div>
      )}

      <div className="space-y-3">
        {blocos.map((b) =>
          editando ? (
            <div key={b.id} className="space-y-1">
              <label
                htmlFor={`bloco-${b.id}`}
                className="text-xs font-semibold text-[#F8FAFC] block"
              >
                {b.titulo}
              </label>
              <Textarea
                id={`bloco-${b.id}`}
                value={campos[b.id] !== undefined ? campos[b.id] : b.texto}
                onChange={(e) => setCampos((prev) => ({ ...prev, [b.id]: e.target.value }))}
                className="min-h-[90px] bg-[#16213A] border-[#24334F] text-[#F8FAFC] text-xs rounded-[4px]"
              />
            </div>
          ) : (
            <div
              key={b.id}
              className="rounded-[4px] border border-[#24334F] bg-[#111A2E] p-3 space-y-1"
            >
              <p className="text-xs font-semibold text-[#F8FAFC]">{b.titulo}</p>
              <p className="text-xs text-[#C7D0E0] whitespace-pre-wrap">{textoBloco(b)}</p>
            </div>
          ),
        )}
      </div>

      {ehEspelho && (
        <div className="space-y-1">
          <label
            htmlFor="nota-geral-devolutiva"
            className="text-xs font-semibold text-[#F8FAFC] block"
          >
            Nota do consultor (opcional — aparece em destaque para a lead)
          </label>
          <Textarea
            id="nota-geral-devolutiva"
            value={notaGeral}
            onChange={(e) => setNotaGeral(e.target.value)}
            placeholder="Ex.: combinados da reunião, próximos passos..."
            className="min-h-[70px] bg-[#16213A] border-[#24334F] text-[#F8FAFC] text-xs rounded-[4px]"
          />
        </div>
      )}
    </div>
  )
}
