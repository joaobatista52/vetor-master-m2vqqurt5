import { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'
import {
  NIVEIS_FASE1,
  getConversoes,
  registrarConversao,
  registrarPagamentoManual,
  marcarDevolutivaRealizada,
  propostaExecutivaResumo,
  faseOrigemPorNivel,
  faseOrigemDaLead,
  interesseDaLead,
  ROTULO_FASE_ORIGEM,
  rotuloNivel,
  marcarNegativaSdrComoTesteSaaS,
  type ConversaoRecord,
} from '@/services/conversoes'
import {
  SeloMembroFundador,
  DialogNegativaSdr,
  ACAO_NEGATIVA_SDR,
} from '@/components/conversoes-fase1-ui'
import { getLeadsList, type LeadRecord } from '@/services/site-leads-sync'
import { ROTULO_VALOR_DIAGNOSTICO } from '@/services/pagamento'

/**
 * FASE 1 — Funil real: Lista de Prioridade → devolutiva humana → conversão →
 * pagamento manual registrado → nível liberado automaticamente (evento
 * backend) → proposta executiva (só após devolutiva com os 3 documentos).
 * Zero IA. O pagamento é emitido FORA do App (PIX/boleto/link) — aqui só se
 * registra e a liberação é automática.
 *
 * Regra do titular (14/12/26): a fase de origem segue o NÍVEL (interesse/
 * contratado), NUNCA o status. Fase Fundadora (Lista de Prioridade) vale só
 * para leads interessadas no SaaS Puro — inclusive quando a RESPOSTA do
 * questionário (plano_escolhido/origem em respostas) indica SaaS mesmo com o
 * formato_interesse antigo dizendo MaaS/Híbrido.
 * Regra do titular (15/12/26, REVOGA a anterior): leads de MaaS Híbrido ou
 * Bespoke CaaS NÃO convertidas NUNCA viram teste do SaaS Puro — seguem o funil
 * normal (contato/devolutiva/conversão pelo SDR, sem ação de teste). APENAS
 * leads que JÁ optaram por SaaS Puro na Lista de Prioridade podem ser marcadas
 * como teste real do SaaS Puro.
 */
export default function ConversoesFase1() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [leads, setLeads] = useState<LeadRecord[]>([])
  const [conversoes, setConversoes] = useState<ConversaoRecord[]>([])
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState<'todas' | 'aguardando_pagamento' | 'convertidas'>('todas')

  const [convOpen, setConvOpen] = useState(false)
  const [convLead, setConvLead] = useState<LeadRecord | null>(null)
  const [convNivel, setConvNivel] = useState<string>('')
  const [convObservacao, setConvObservacao] = useState('')

  const [pagOpen, setPagOpen] = useState(false)
  const [pagConversao, setPagConversao] = useState<ConversaoRecord | null>(null)
  const [pagMeio, setPagMeio] = useState<string>('')
  const [pagComprovante, setPagComprovante] = useState('')
  const [pagData, setPagData] = useState('')

  const [devOpen, setDevOpen] = useState(false)
  const [devConversao, setDevConversao] = useState<ConversaoRecord | null>(null)
  const [devBalanco, setDevBalanco] = useState('')
  const [devDre, setDevDre] = useState('')
  const [devFluxo, setDevFluxo] = useState('')
  const [devConfirmada, setDevConfirmada] = useState(false)

  const [sdrOpen, setSdrOpen] = useState(false)
  const [sdrLead, setSdrLead] = useState<LeadRecord | null>(null)
  const [sdrProcessando, setSdrProcessando] = useState(false)

  const carregar = useCallback(async () => {
    setCarregando(true)
    const [ls, cs] = await Promise.all([getLeadsList(), getConversoes()])
    setLeads(ls)
    setConversoes(cs)
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const nomeLead = (leadId: string): string => {
    const l = leads.find((x) => x.id === leadId)
    if (l) return l.razao_social || l.nome_completo || leadId
    return leadId
  }

  const conversaoDaLead = (leadId: string): ConversaoRecord | undefined =>
    conversoes.find((c) => c.lead === leadId)

  const registrarConversaoSubmit = async () => {
    if (!convLead || !convNivel) {
      toast({ title: 'Selecione o nível contratado', variant: 'destructive' })
      return
    }
    const nivelInfo = NIVEIS_FASE1.find((n) => n.id === convNivel)
    const ok = await registrarConversao({
      lead: convLead.id,
      nivel: convNivel as any,
      valor: nivelInfo ? nivelInfo.valor : 0,
      fase_origem: faseOrigemPorNivel(convNivel),
      registrado_por: user?.email || 'admin',
      observacao: convObservacao,
    })
    if (ok) {
      toast({ title: 'Conversão registrada — registre agora o pagamento manual' })
      setConvOpen(false)
      setConvNivel('')
      setConvObservacao('')
      carregar()
    } else {
      toast({ title: 'Falha ao registrar conversão', variant: 'destructive' })
    }
  }

  const registrarPagamentoSubmit = async () => {
    if (!pagConversao || !pagMeio) {
      toast({ title: 'Informe o meio de pagamento', variant: 'destructive' })
      return
    }
    const ok = await registrarPagamentoManual({
      conversao: pagConversao.id,
      valor: pagConversao.valor,
      meio: pagMeio as any,
      comprovante: pagComprovante,
      data_pagamento: pagData || new Date().toISOString(),
      registrado_por: user?.email || 'admin',
    })
    if (ok) {
      toast({
        title: 'Pagamento registrado — nível liberado automaticamente',
        description: 'A lead passou a "convertida" com o nível e o valor contratados.',
      })
      setPagOpen(false)
      setPagMeio('')
      setPagComprovante('')
      setPagData('')
      carregar()
    } else {
      toast({ title: 'Falha ao registrar pagamento', variant: 'destructive' })
    }
  }

  const marcarDevolutivaSubmit = async () => {
    if (!devConversao) return
    if (!devConfirmada) {
      toast({
        title: 'Confirme que a devolutiva humana foi realizada',
        variant: 'destructive',
      })
      return
    }
    const ok = await marcarDevolutivaRealizada({
      conversaoId: devConversao.id,
      doc_balanco: devBalanco,
      doc_dre: devDre,
      doc_fluxo_caixa: devFluxo,
      registrado_por: user?.email || 'admin',
    })
    if (ok) {
      toast({ title: 'Devolutiva registrada — proposta executiva gerada' })
      setDevOpen(false)
      setDevBalanco('')
      setDevDre('')
      setDevFluxo('')
      setDevConfirmada(false)
      carregar()
    } else {
      toast({
        title: 'Devolutiva exige os 3 documentos financeiros',
        description:
          'Balanço, DRE e fluxo de caixa são recomendados; se faltarem, devem ser obtidos na devolutiva.',
        variant: 'destructive',
      })
    }
  }

  const marcarNegativaSdrSubmit = async () => {
    if (!sdrLead) return
    setSdrProcessando(true)
    const atualizada = await marcarNegativaSdrComoTesteSaaS(sdrLead.id)
    setSdrProcessando(false)
    if (atualizada) {
      toast({
        title: 'Lead marcada como teste do SaaS Puro',
        description: `${sdrLead.razao_social || sdrLead.nome_completo || sdrLead.id} entrou na Fase Fundadora (Lista de Prioridade).`,
      })
      setSdrOpen(false)
      setSdrLead(null)
      carregar()
    } else {
      toast({ title: 'Falha ao marcar a lead como teste do SaaS Puro', variant: 'destructive' })
    }
  }

  const listaFiltrada = conversoes.filter((c) => {
    if (filtro === 'aguardando_pagamento') return !c.nivel_liberado
    if (filtro === 'convertidas') return c.nivel_liberado
    return true
  })

  const leadsSemConversao = leads.filter((l) => !conversaoDaLead(l.id))
  // Regra do titular (15/12/26, revoga a anterior): APENAS leads que JÁ
  // optaram por SaaS Puro na Lista de Prioridade (fase de origem
  // 'lista_espera') podem ser marcadas como teste real do SaaS Puro.
  // Leads de MaaS Híbrido/Bespoke CaaS NÃO convertidas NUNCA viram teste —
  // seguem o funil normal do SDR (contato/devolutiva/conversão).
  const candidatosNegativaSdr = leadsSemConversao.filter(
    (l) => faseOrigemDaLead(l) === 'lista_espera' && !l.membro_fundador,
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Fase 1 — Conversões</h1>
        <p className="text-muted-foreground mt-1">
          Funil real: Lista de Prioridade → devolutiva humana → conversão → pagamento manual → nível
          liberado. Zero IA, zero gateway.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Regra da Fase Fundadora: só para leads que <strong>JÁ optaram por SaaS Puro</strong> na
          Lista de Prioridade — essas podem ser marcadas como teste real do SaaS Puro. Leads de MaaS
          Híbrido ou Bespoke CaaS NÃO convertidas NUNCA viram teste: seguem o funil normal
          (contato/devolutiva/conversão pelo SDR).
        </p>
      </div>

      {/* Funil */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Lista de Prioridade</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {leads.filter((l) => faseOrigemDaLead(l) === 'lista_espera').length}
            </div>
            <p className="text-xs text-muted-foreground">
              interesse SaaS Puro (nível ou resposta do questionário)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Conversões</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversoes.length}</div>
            <p className="text-xs text-muted-foreground">registradas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Níveis liberados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {conversoes.filter((c) => c.nivel_liberado).length}
            </div>
            <p className="text-xs text-muted-foreground">pagamentos confirmados</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Propostas executivas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {conversoes.filter((c) => c.proposta_gerada).length}
            </div>
            <p className="text-xs text-muted-foreground">geradas após devolutiva</p>
          </CardContent>
        </Card>
      </div>

      {/* Ações principais */}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            setConvLead(leadsSemConversao[0] || null)
            setConvOpen(true)
          }}
          disabled={leadsSemConversao.length === 0}
        >
          Registrar conversão
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setSdrLead(candidatosNegativaSdr[0] || null)
            setSdrOpen(true)
          }}
          disabled={candidatosNegativaSdr.length === 0}
        >
          Marcar: lead de teste real do SaaS Puro
          {candidatosNegativaSdr.length > 0 ? ` (${candidatosNegativaSdr.length})` : ''}
        </Button>
        <Button variant="outline" onClick={carregar} disabled={carregando}>
          Atualizar
        </Button>
      </div>

      {/* Tabela de conversões */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle>Conversões registradas</CardTitle>
            <Select value={filtro} onValueChange={(v) => setFiltro(v as any)}>
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Filtrar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas</SelectItem>
                <SelectItem value="aguardando_pagamento">Aguardando pagamento</SelectItem>
                <SelectItem value="convertidas">Nível liberado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {listaFiltrada.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma conversão registrada ainda.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="py-2 pr-3">Lead</th>
                    <th className="py-2 pr-3">Nível</th>
                    <th className="py-2 pr-3">Valor</th>
                    <th className="py-2 pr-3">Fase origem</th>
                    <th className="py-2 pr-3">Pagamento</th>
                    <th className="py-2 pr-3">Devolutiva</th>
                    <th className="py-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {listaFiltrada.map((c) => (
                    <tr key={c.id} className="border-b last:border-0">
                      <td className="py-2 pr-3">{nomeLead(c.lead)}</td>
                      <td className="py-2 pr-3">{rotuloNivel(c.nivel)}</td>
                      <td className="py-2 pr-3">
                        R$ {c.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge variant={c.fase_origem === 'lista_espera' ? 'secondary' : 'outline'}>
                          {ROTULO_FASE_ORIGEM[c.fase_origem] || c.fase_origem || '—'}
                        </Badge>
                      </td>
                      <td className="py-2 pr-3">
                        {c.nivel_liberado ? (
                          <div className="space-y-1">
                            <Badge className="bg-green-600">Liberado</Badge>
                            {(() => {
                              const leadPag = leads.find((l) => l.id === c.lead)
                              const valorPago =
                                leadPag?.pagamento_status === 'confirmado'
                                  ? leadPag?.valor_pago_diagnostico
                                  : undefined
                              return valorPago != null && valorPago > 0 ? (
                                <p className="text-[11px] text-muted-foreground">
                                  Crédito de {ROTULO_VALOR_DIAGNOSTICO} (diagnóstico pago: R${' '}
                                  {Number(valorPago).toLocaleString('pt-BR', {
                                    minimumFractionDigits: 2,
                                  })}
                                  ) descontado da 1ª mensalidade.
                                </p>
                              ) : null
                            })()}
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPagConversao(c)
                              setPagOpen(true)
                            }}
                          >
                            Registrar pagamento
                          </Button>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        {c.proposta_gerada ? (
                          <Badge className="bg-green-600">Proposta gerada</Badge>
                        ) : c.devolutiva_realizada ? (
                          <Badge variant="secondary">Sem documentos</Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setDevConversao(c)
                              setDevOpen(true)
                            }}
                          >
                            Marcar devolutiva
                          </Button>
                        )}
                      </td>
                      <td className="py-2">
                        {c.proposta_gerada ? (
                          <span className="text-xs text-muted-foreground">
                            {propostaExecutivaResumo(c) || 'documento gravado'}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de leads sem conversão (Fase Fundadora por nível) */}
      <Card>
        <CardHeader>
          <CardTitle>Leads sem conversão — fase de origem pelo nível</CardTitle>
        </CardHeader>
        <CardContent>
          {leadsSemConversao.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Todas as leads têm conversão registrada.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="py-2 pr-3">Lead</th>
                    <th className="py-2 pr-3">Interesse / contratado</th>
                    <th className="py-2 pr-3">Fase de origem</th>
                    <th className="py-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {leadsSemConversao.map((l) => {
                    const fase = faseOrigemDaLead(l)
                    const interesse = interesseDaLead(l)
                    return (
                      <tr key={l.id} className="border-b last:border-0">
                        <td className="py-2 pr-3">
                          {l.razao_social || l.nome_completo || l.id}
                          <span className="block text-xs text-muted-foreground">
                            {l.status || '—'}
                          </span>
                          {l.membro_fundador ? <SeloMembroFundador className="ml-2" /> : null}
                        </td>
                        <td className="py-2 pr-3">{rotuloNivel(interesse)}</td>
                        <td className="py-2 pr-3">
                          <Badge variant={fase === 'lista_espera' ? 'secondary' : 'outline'}>
                            {ROTULO_FASE_ORIGEM[fase]}
                          </Badge>
                        </td>
                        <td className="py-2">
                          {fase === 'lista_espera' ? (
                            <Button
                              size="sm"
                              variant="default"
                              aria-label={ACAO_NEGATIVA_SDR}
                              onClick={() => {
                                setSdrLead(l)
                                setSdrOpen(true)
                              }}
                            >
                              {ACAO_NEGATIVA_SDR}
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Funil normal (SDR: contato/devolutiva/conversão)
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog conversão */}
      <Dialog open={convOpen} onOpenChange={setConvOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar conversão — Fase 1</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="conv-lead">Lead</Label>
              <Select
                value={convLead?.id || ''}
                onValueChange={(v) => setConvLead(leads.find((l) => l.id === v) || null)}
              >
                <SelectTrigger id="conv-lead">
                  <SelectValue placeholder="Selecione a lead" />
                </SelectTrigger>
                <SelectContent>
                  {leadsSemConversao.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.razao_social || l.nome_completo || l.id} (
                      {rotuloNivel(interesseDaLead(l) || l.status)})
                    </SelectItem>
                  ))}
                  {convLead && !leadsSemConversao.find((l) => l.id === convLead.id) && (
                    <SelectItem value={convLead.id}>
                      {convLead.razao_social || convLead.nome_completo || convLead.id}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="conv-nivel">Nível contratado</Label>
              <Select value={convNivel} onValueChange={setConvNivel}>
                <SelectTrigger id="conv-nivel">
                  <SelectValue placeholder="Selecione o nível" />
                </SelectTrigger>
                <SelectContent>
                  {NIVEIS_FASE1.map((n) => (
                    <SelectItem key={n.id} value={n.id}>
                      {n.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {convNivel && (
                <p className="text-xs text-muted-foreground">
                  Fase de origem pela regra do nível:{' '}
                  <strong>{ROTULO_FASE_ORIGEM[faseOrigemPorNivel(convNivel)]}</strong>
                  {convNivel === 'SaaS Puro' &&
                    ' — negativa do SDR pode ser marcada como lead de teste real do SaaS Puro (Fase Fundadora).'}
                  {(convNivel === 'MaaS Híbrido' || convNivel === 'Bespoke CaaS') &&
                    ' — conversão tentada pelo SDR; negativa NÃO vira teste do SaaS Puro (funil normal).'}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="conv-obs">Observação</Label>
              <Textarea
                id="conv-obs"
                value={convObservacao}
                onChange={(ev) => setConvObservacao(ev.target.value)}
                placeholder="Observação da conversão"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConvOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={registrarConversaoSubmit}>Registrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog pagamento manual */}
      <Dialog open={pagOpen} onOpenChange={setPagOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar pagamento manual</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Conversão: <strong>{rotuloNivel(pagConversao?.nivel)}</strong> — R${' '}
              {pagConversao?.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}. PIX,
              boleto ou link emitidos FORA do App; o registro aqui libera o nível automaticamente.
            </p>
            <div className="space-y-2">
              <Label htmlFor="pag-meio">Meio</Label>
              <Select value={pagMeio} onValueChange={setPagMeio}>
                <SelectTrigger id="pag-meio">
                  <SelectValue placeholder="PIX, boleto, link, transferência" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="boleto">Boleto</SelectItem>
                  <SelectItem value="link">Link</SelectItem>
                  <SelectItem value="transferencia">Transferência</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pag-comprovante">Comprovante / referência</Label>
              <Input
                id="pag-comprovante"
                value={pagComprovante}
                onChange={(ev) => setPagComprovante(ev.target.value)}
                placeholder="Ex.: comprovante PIX #123"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pag-data">Data do pagamento</Label>
              <Input
                id="pag-data"
                type="date"
                value={pagData}
                onChange={(ev) => setPagData(ev.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPagOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={registrarPagamentoSubmit}>Registrar pagamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog devolutiva */}
      <Dialog open={devOpen} onOpenChange={setDevOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Devolutiva humana — marcar como realizada</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Devolutiva feita por você/consultor. Os 3 documentos financeiros são recomendados e
              devem ser obtidos aqui quando faltarem; a proposta executiva só é gerada quando
              marcada realizada — nunca antes.
            </p>
            <div className="space-y-2">
              <Label htmlFor="dev-balanco">Balanço</Label>
              <Input
                id="dev-balanco"
                value={devBalanco}
                onChange={(ev) => setDevBalanco(ev.target.value)}
                placeholder="Referência/arquivo do balanço"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dev-dre">DRE</Label>
              <Input
                id="dev-dre"
                value={devDre}
                onChange={(ev) => setDevDre(ev.target.value)}
                placeholder="Referência/arquivo da DRE"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dev-fluxo">Fluxo de caixa</Label>
              <Input
                id="dev-fluxo"
                value={devFluxo}
                onChange={(ev) => setDevFluxo(ev.target.value)}
                placeholder="Referência/arquivo do fluxo de caixa"
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="dev-confirmada"
                checked={devConfirmada}
                onCheckedChange={(v) => setDevConfirmada(v === true)}
              />
              <Label htmlFor="dev-confirmada">
                Confirmo que a devolutiva foi realizada com o cliente
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDevOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={marcarDevolutivaSubmit} disabled={!devConfirmada}>
              Marcar como realizada
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog negativa do SDR → lead de teste do SaaS Puro (componente com confirmação) */}
      <DialogNegativaSdr
        open={sdrOpen}
        onOpenChange={setSdrOpen}
        leads={candidatosNegativaSdr}
        lead={sdrLead}
        onSelect={(id) => setSdrLead(leads.find((l) => l.id === id) || null)}
        onConfirmar={marcarNegativaSdrSubmit}
        processando={sdrProcessando}
      />
    </div>
  )
}
