import React, { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { ArrowRight, Sparkles, CheckCircle2, ChevronDown, ChevronUp, X } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { SETORES_CANONICOS_12, type SetorCanonicoInfo } from '@/data/setores-canonicos'
import { ESCADA_DE_VALOR_OFICIAL } from '@/data/escada-valor-oficial'
import { CASES_REAIS_OFICIAIS, FAIXA_AUTORIDADE_OFICIAL, FAQ_OFICIAL_V13 } from '@/data/cases-e-faq'

/**
 * CAMADA 0 — INSTITUCIONAL / VENDEDORA
 * 1ª Tela para TODOS os visitantes (público e assinante).
 * Resumo comercial adaptado com fundo escuro oficial (#0B1120 / #111A2E).
 * CTA completo: "Começar Diagnóstico Estratégico — R$ 290" (primário) + "Ver Níveis e Planos" (laranja) + "Entrar" (assinante).
 */
export default function InstitucionalVendedora() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [setorAbertoId, setSetorAbertoId] = useState<string>('saude')
  const caixaRef = useRef<HTMLDivElement | null>(null)

  const loginOrAppPath = isAuthenticated ? '/app' : '/login'
  const loginButtonLabel = isAuthenticated ? 'Acessar Plataforma' : 'Entrar'

  const rolarParaCaixa = () => {
    // Pequeno timeout para garantir que o DOM renderizou a caixa (se estava fechada ou trocou)
    setTimeout(() => {
      if (caixaRef.current) {
        const navbarHeight = 80 // header h-20 = 80px
        const rect = caixaRef.current.getBoundingClientRect()
        const targetY = window.pageYOffset + rect.top - navbarHeight - 24 // 24px de respiro visual
        window.scrollTo({
          top: Math.max(0, targetY),
          behavior: 'smooth',
        })
      }
    }, 50)
  }

  const toggleSetor = (id: string) => {
    if (setorAbertoId === id) {
      setSetorAbertoId('')
    } else {
      setSetorAbertoId(id)
      rolarParaCaixa()
    }
  }

  const setorSelecionado = SETORES_CANONICOS_12.find((s) => s.id === setorAbertoId)

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC] selection:bg-[#0066CC] selection:text-white">
      {/* 1. NAVBAR OFICIAL — Logomarca colorida limpa na navbar escura + CTA Completo */}
      <header className="sticky top-0 z-50 border-b border-[#24334F] bg-[#111A2E]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 focus:outline-none">
            <Logo variant="horizontal" size="sm" showTagline />
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-[#C7D0E0] hover:text-[#5B9DFF] hover:bg-[#16213A] text-xs font-medium rounded-[4px]"
            >
              <Link to={loginOrAppPath}>{loginButtonLabel}</Link>
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="hidden md:inline-flex border-[#FF9900] text-[#FFB84D] hover:bg-[#FF9900]/15 hover:text-[#FFB84D] text-xs font-medium rounded-[4px]"
            >
              <a href="#niveis">Ver Níveis e Planos</a>
            </Button>
            <Button
              size="sm"
              asChild
              className="bg-[#0066CC] hover:bg-[#22B14C] text-white text-xs font-semibold rounded-[4px] shadow-sm transition-all duration-200"
            >
              <Link to="/questionario" className="flex flex-col items-center gap-0.5 py-1">
                <span className="flex items-center gap-1.5">
                  Começar Diagnóstico Estratégico — R$ 290
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
                <span className="block text-[9px] font-normal text-white/80 leading-snug">
                  Valor creditado na 1ª mensalidade se converter
                </span>
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* 2. HERO PRINCIPAL — Caixa grande no padrão aprovado (Seção 7.1) */}
      <section className="relative overflow-hidden pt-4 pb-12 md:pt-6 md:pb-16 border-b border-[#24334F]">
        {/* Textura sutil 3-6% + gradiente sutil azul->verde */}
        <div className="absolute inset-0 hex-watermark opacity-70 pointer-events-none" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-[#0066CC]/15 via-[#22B14C]/10 to-transparent blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-[4px] bg-[#16213A] border border-[#24334F] text-[#5B9DFF] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[#3DDC74]" />
            <span>DIREÇÃO • CONEXÃO • CRESCIMENTO</span>
          </div>

          <div className="p-5 md:p-8 rounded-[6px] bg-[#111A2E]/90 border border-[#24334F] shadow-2xl relative">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-[#F8FAFC] leading-tight font-heading">
              Sua empresa cresce, mas você continua preso na operação?{' '}
              <span className="text-vm-gradient block mt-0 leading-tight">
                Diagnósticos estratégicos em 72h. Expertise de C-Level. Preço de PME.
              </span>
            </h1>

            {/* L1 — Selo sob o headline (Seção 8.6 / 8.7) */}
            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[4px] bg-[#16213A] border border-[#FF9900]/40 text-[#FFB84D] text-xs sm:text-sm font-medium">
              <Sparkles className="w-4 h-4 text-[#FF9900] shrink-0" />
              <span>
                Fase fundadora em curso — condição de Membro Fundador disponível pela Lista de
                Prioridade.
              </span>
            </div>

            <p className="mt-6 text-base sm:text-lg text-[#C7D0E0] max-w-3xl mx-auto leading-relaxed">
              Plataforma (SaaS Puro), Plataforma + Mentoria (MaaS Híbrido — Mentorship as a Service)
              e Executivo Sob Medida (Bespoke CaaS — C-Level as a Service). Mais de 40 anos de
              liderança executiva traduzidos em algoritmos determinísticos proprietários que
              libertam o fundador da operação e estancam vazamentos invisíveis de margem.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                size="lg"
                asChild
                className="w-full sm:w-auto bg-[#0066CC] hover:bg-[#22B14C] text-white text-sm font-semibold rounded-[4px] px-8 py-6 shadow-lg shadow-[#0066CC]/20 transition-all duration-200"
              >
                <Link to="/questionario" className="flex flex-col items-center gap-0.5 py-1">
                  <span className="flex items-center justify-center gap-2">
                    Começar Diagnóstico Estratégico — R$ 290
                    <ArrowRight className="w-4 h-4" />
                  </span>
                  <span className="block text-[10px] font-normal text-white/80 leading-snug">
                    Valor creditado na 1ª mensalidade se converter
                  </span>
                </Link>
              </Button>
              <Button
                size="lg"
                asChild
                variant="outline"
                className="w-full sm:w-auto border-[#FF9900] text-[#FFB84D] hover:bg-[#FF9900]/15 hover:text-[#FFB84D] text-sm font-semibold rounded-[4px] px-6 py-6"
              >
                <a href="#niveis">Ver Níveis e Planos</a>
              </Button>
              <Button
                size="lg"
                asChild
                variant="ghost"
                className="w-full sm:w-auto text-[#C7D0E0] hover:text-[#F8FAFC] hover:bg-[#16213A] text-sm font-medium rounded-[4px] px-5 py-6"
              >
                <Link to={loginOrAppPath}>
                  {isAuthenticated ? 'Acessar Plataforma' : 'Entrada do Assinante'}
                </Link>
              </Button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#24334F] flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-[#8B98B4]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3DDC74]" />
                <span>Zero alucinação (Algoritmos proprietários)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3DDC74]" />
                <span>SLA 72 horas para devolutiva</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3DDC74]" />
                <span>12 setores com parâmetros calibrados</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3DDC74]" />
                <span>Acurácia 95%+ em 138 obras</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PROPOSTA DE VALOR E DORES RESOLVIDAS (Seção 7.2) */}
      <section className="py-20 md:py-24 bg-[#111A2E]/60 border-b border-[#24334F] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge className="bg-[#16213A] text-[#5B9DFF] border-[#24334F] text-xs uppercase tracking-wider font-semibold">
              Diagnóstico Estratégico Determinístico
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] font-heading">
              As 3 Dores que Aprisionam Pequenas e Médias Empresas
            </h2>
            <p className="text-sm sm:text-base text-[#C7D0E0] leading-relaxed">
              Mais de 40 anos de liderança em reestruturações e governança comprovam: empresas não
              quebram por falta de trabalho do fundador, mas pela ausência de método determinístico.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px] p-2 hover:border-[#5B9DFF]/50 transition-all">
              <CardHeader>
                <div className="w-10 h-10 rounded-[4px] bg-[#FF9900]/15 text-[#FFB84D] flex items-center justify-center font-bold font-mono text-sm mb-2 border border-[#FF9900]/30">
                  01
                </div>
                <CardTitle className="text-lg text-[#F8FAFC]">Prisão do Fundador</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs sm:text-sm text-[#C7D0E0]">
                <p>
                  Todas as decisões críticas (compras, descontos, contratações e revisões de
                  propostas) dependem exclusivamente da presença física ou validação do
                  proprietário.
                </p>
                <p className="text-[#8B98B4] italic pt-2">
                  → Se você tirar 30 dias de férias, a operação perde o padrão e o faturamento
                  desaba.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px] p-2 hover:border-[#5B9DFF]/50 transition-all">
              <CardHeader>
                <div className="w-10 h-10 rounded-[4px] bg-[#5B9DFF]/15 text-[#5B9DFF] flex items-center justify-center font-bold font-mono text-sm mb-2 border border-[#5B9DFF]/30">
                  02
                </div>
                <CardTitle className="text-lg text-[#F8FAFC]">Ineficiência Invisível</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs sm:text-sm text-[#C7D0E0]">
                <p>
                  Vazamentos silenciosos de margem: glosas, horas trabalhadas não faturadas,
                  retrabalho, ociosidade de maquinário ou frota e compras emergenciais com
                  sobrepreço.
                </p>
                <p className="text-[#8B98B4] italic pt-2">
                  → Sangria contínua que não aparece nas DREs contábeis tradicionais até o caixa
                  secar.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px] p-2 hover:border-[#3DDC74]/50 transition-all">
              <CardHeader>
                <div className="w-10 h-10 rounded-[4px] bg-[#3DDC74]/15 text-[#3DDC74] flex items-center justify-center font-bold font-mono text-sm mb-2 border border-[#3DDC74]/30">
                  03
                </div>
                <CardTitle className="text-lg text-[#F8FAFC]">
                  Abismo Estratégia × Execução
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs sm:text-sm text-[#C7D0E0]">
                <p>
                  Planos elaborados em reuniões anuais morrem no dia seguinte. As lideranças não
                  sabem o custo ou margem por produto, e metas não se desdobram em rotinas 5W2H.
                </p>
                <p className="text-[#8B98B4] italic pt-2">
                  → Rituais de gestão ausentes geram dispersão de foco e paralisia operacional.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Faixa de benefícios consolidados com animação numérica ao entrar na viewport */}
          <FaixaContadorDores />
        </div>
      </section>

      {/* 4. AS 8 FASES REAIS DO MOTOR ANALÍTICO (Master Framework) */}
      <section className="py-20 md:py-24 border-b border-[#24334F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge className="bg-[#16213A] text-[#3DDC74] border-[#24334F] text-xs uppercase tracking-wider font-semibold">
              Master Framework
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] font-heading">
              As 8 Fases Reais da Transformação Estratégica
            </h2>
            <p className="text-sm sm:text-base text-[#C7D0E0]">
              Uma esteira analítica e determinística com metodologia de C-Level aplicada à realidade
              da sua empresa.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: '01',
                fase: 'F1',
                titulo: 'Diagnóstico Profundo',
                desc: 'causa raiz, micro-epifanias e vazamentos de valor quantificados',
                highlight: true,
              },
              {
                num: '02',
                fase: 'F2',
                titulo: 'Foresight Estratégico',
                desc: 'cenários, sinais de alerta e backcasting do futuro preferível',
                highlight: false,
              },
              {
                num: '03',
                fase: 'F3',
                titulo: 'Estratégia e BSC',
                desc: 'tese, EREC, Curva de Valor, Canvas To Be e Mapa Estratégico',
                highlight: false,
              },
              {
                num: '04',
                fase: 'F4',
                titulo: 'Capacidade e Design',
                desc: 'condições de Hackman e classificação de lideranças em Tiers',
                highlight: false,
              },
              {
                num: '05',
                fase: 'F5',
                titulo: 'Execução e Roadmap',
                desc: 'Regra Camaleão, roadmap em três horizontes e rituais de gestão',
                highlight: false,
              },
              {
                num: '06',
                fase: 'F6',
                titulo: 'Validação Financeira',
                desc: 'DRE, fluxo de caixa, valuation e stress test',
                highlight: false,
              },
              {
                num: '07',
                fase: 'F7',
                titulo: 'Governança e Liderança',
                desc: 'conselho, sucessão, compliance e matriz de riscos',
                highlight: false,
              },
              {
                num: '08',
                fase: 'F8',
                titulo: 'Inovação e Tecnologia',
                desc: 'maturidade digital, roadmap tecnológico e ROI por iniciativa',
                highlight: false,
              },
            ].map((step) => (
              <div
                key={step.num}
                className={`p-5 rounded-[4px] border ${
                  step.highlight
                    ? 'bg-[#1B2742] border-[#5B9DFF]/60 shadow-lg'
                    : 'bg-[#16213A] border-[#24334F]'
                } flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-bold font-mono text-[#5B9DFF]">{step.num}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#111A2E] text-[#3DDC74] border border-[#24334F]">
                      {step.fase}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base text-[#F8FAFC] mb-2">{step.titulo}</h3>
                  <p className="text-xs text-[#C7D0E0] leading-relaxed">{step.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#24334F] text-[11px] text-[#8B98B4] flex items-center justify-between">
                  <span>Fase {step.num}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#5B9DFF]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. 12 SETORES NA SEQUÊNCIA CANÔNICA (Seção 7.4 / 11) */}
      <section id="setores" className="py-20 md:py-24 bg-[#111A2E]/60 border-b border-[#24334F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] font-heading">
              12 Setores Parametrizados com o Mercado
            </h2>
            <p className="text-sm sm:text-base text-[#C7D0E0]">
              O mesmo rigor determinístico, aplicado aos indicadores, gargalos e alavancas que
              definem os 12 principais setores da economia brasileira. Clique em cada card para
              alternar entre o modo fechado (dor) e aberto (intervenção determinística).
            </p>
          </div>

          {/* Grade fixa de 12 cards fechados — intacta, sem expansão inline */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SETORES_CANONICOS_12.map((setor) => {
              const isAberto = setorAbertoId === setor.id
              return (
                <div
                  key={setor.numero}
                  onClick={() => toggleSetor(setor.id)}
                  className={`rounded-[4px] border bg-[#16213A] transition-all duration-200 flex flex-col justify-between cursor-pointer select-none ${
                    isAberto
                      ? 'border-[#5B9DFF] ring-1 ring-[#5B9DFF]/40 shadow-lg shadow-[#0066CC]/10'
                      : 'border-[#24334F] hover:border-[#5B9DFF]/60 hover:bg-[#1B2742]'
                  }`}
                >
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-sm font-bold px-2 py-0.5 rounded-[3px] border transition-colors ${
                            isAberto
                              ? 'text-white bg-[#0066CC] border-[#5B9DFF]'
                              : 'text-[#5B9DFF] bg-[#111A2E] border-[#24334F]'
                          }`}
                        >
                          {setor.numero}
                        </span>
                        <h3 className="font-bold text-base text-[#F8FAFC]">{setor.nome}</h3>
                      </div>
                      {isAberto && (
                        <span className="text-[10px] font-semibold text-[#5B9DFF] uppercase tracking-wider bg-[#5B9DFF]/10 px-2 py-0.5 rounded-[3px] border border-[#5B9DFF]/30">
                          Aberto abaixo
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {setor.segmentos.slice(0, 3).map((seg) => (
                        <span
                          key={seg}
                          className="text-[10px] px-2 py-0.5 rounded-[2px] bg-[#111A2E] text-[#8B98B4] border border-[#24334F]"
                        >
                          {seg}
                        </span>
                      ))}
                    </div>

                    <div className="pt-2 space-y-2.5">
                      <p className="text-xs text-[#C7D0E0] leading-relaxed">
                        {setor.subsegmentosLinha}
                      </p>
                      <div className="text-[11px] font-medium text-[#3DDC74] pt-1 border-t border-[#24334F]/60">
                        {setor.linhaSla}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pt-0 border-t border-[#24334F]/60 flex items-center justify-between text-xs mt-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleSetor(setor.id)
                      }}
                      className="text-[#5B9DFF] hover:text-[#F8FAFC] font-medium flex items-center gap-1 focus:outline-none"
                    >
                      <span>{isAberto ? 'Fechar setor' : 'Ver setor completo'}</span>
                      {isAberto ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <Button
                      size="sm"
                      variant="ghost"
                      asChild
                      onClick={(e) => e.stopPropagation()}
                      className="h-7 text-xs text-[#C7D0E0] hover:text-white hover:bg-[#1B2742] p-1.5 rounded-[3px]"
                    >
                      <Link to={setor.questionarioPath}>Diagnosticar →</Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* CAIXA EXCLUSIVA posicionada logo após a última linha de cards, em largura total */}
          {setorSelecionado && (
            <div
              ref={caixaRef}
              className="scroll-mt-28 rounded-[6px] bg-[#111A2E] border-2 border-[#5B9DFF] shadow-2xl ring-1 ring-[#5B9DFF]/30 p-6 md:p-8 space-y-6 relative animate-fade-in transition-all"
            >
              {/* Botão de Fechar (X) no canto superior */}
              <button
                type="button"
                onClick={() => setSetorAbertoId('')}
                aria-label="Fechar detalhes do setor"
                className="absolute top-4 right-4 md:top-6 md:right-6 p-2 rounded-[4px] bg-[#16213A] text-[#8B98B4] hover:text-[#F8FAFC] hover:bg-[#1B2742] border border-[#24334F] transition-all focus:outline-none focus:ring-2 focus:ring-[#5B9DFF]"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Cabeçalho: Identificação SETOR XX · NOME e Linha SLA */}
              <div className="border-b border-[#24334F] pb-4 pr-12">
                <span className="font-mono text-xs md:text-sm font-bold text-[#5B9DFF] tracking-wider uppercase block">
                  SETOR {setorSelecionado.numero} · {setorSelecionado.nome.toUpperCase()}
                </span>
                <span className="text-xs md:text-sm font-medium text-[#3DDC74] block mt-1">
                  {setorSelecionado.linhaSla}
                </span>
              </div>

              {/* Descrição introdutória do setor */}
              <div className="space-y-1.5">
                <h3 className="text-lg md:text-xl font-bold text-[#F8FAFC] font-heading">
                  {setorSelecionado.nome}
                </h3>
                <p className="text-sm md:text-base text-[#C7D0E0] leading-relaxed">
                  {setorSelecionado.descricaoIntro}
                </p>
              </div>

              {/* Grid 2 colunas para Gargalo Crítico Típico e Alavanca Determinística */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* Gargalo Crítico Típico */}
                <div className="space-y-2 bg-[#16213A] p-4 md:p-5 rounded-[4px] border border-[#24334F] flex flex-col justify-start">
                  <span className="text-xs uppercase font-bold text-[#FFB84D] tracking-wider block">
                    Gargalo Crítico Típico
                  </span>
                  <p className="text-xs md:text-sm text-[#C7D0E0] leading-relaxed">
                    {setorSelecionado.gargaloCritico}
                  </p>
                </div>

                {/* Alavanca Determinística VETOR MASTER */}
                <div className="space-y-2 bg-[#16213A] p-4 md:p-5 rounded-[4px] border border-[#24334F] flex flex-col justify-start">
                  <span className="text-xs uppercase font-bold text-[#5B9DFF] tracking-wider block">
                    Alavanca Determinística VETOR MASTER
                  </span>
                  <p className="text-xs md:text-sm text-[#C7D0E0] leading-relaxed">
                    {setorSelecionado.alavancaDeterministica}
                  </p>
                </div>
              </div>

              {/* Bloco Pronto para destravar o setor de [Setor]? */}
              <div className="space-y-3 pt-4 border-t border-[#24334F]">
                <h4 className="text-sm md:text-base font-bold text-[#F8FAFC] font-heading">
                  {setorSelecionado.blocoDestravarTitulo}
                </h4>
                <p className="text-xs md:text-sm text-[#C7D0E0] leading-relaxed max-w-4xl">
                  {setorSelecionado.blocoDestravarTexto}
                </p>
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <Button
                    size="lg"
                    asChild
                    className="bg-[#0066CC] hover:bg-[#22B14C] text-white text-xs md:text-sm font-semibold rounded-[4px] px-6 py-5 shadow-lg shadow-[#0066CC]/20 transition-all"
                  >
                    <Link
                      to={setorSelecionado.questionarioPath}
                      className="flex items-center justify-center gap-2"
                    >
                      <span>{setorSelecionado.botaoDestravarTexto}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="ghost"
                    onClick={() => setSetorAbertoId('')}
                    className="text-[#8B98B4] hover:text-[#F8FAFC] hover:bg-[#16213A] text-xs font-medium rounded-[4px]"
                  >
                    Recolher caixa
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. PROVA SOCIAL: CASES REAIS & FAIXA DE AUTORIDADE (Seção 8.4) */}
      <section className="py-20 md:py-24 border-b border-[#24334F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge className="bg-[#16213A] text-[#3DDC74] border-[#24334F] text-xs uppercase tracking-wider font-semibold">
              Resultados Validados
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] font-heading">
              Cases Reais de Transformação Executiva
            </h2>
            <p className="text-sm sm:text-base text-[#C7D0E0]">
              Empresas reais que saíram da asfixia operacional e destravaram crescimento exponencial
              com nossa governança determinística.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {CASES_REAIS_OFICIAIS.map((item, idx) => (
              <Card
                key={idx}
                className="bg-[#16213A] border-[#24334F] text-[#F8FAFC] rounded-[4px] flex flex-col justify-between hover:border-[#3DDC74]/50 transition-all"
              >
                <CardHeader className="p-5 pb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-[#5B9DFF]">{item.setor}</span>
                  </div>
                  <CardTitle className="text-lg text-[#F8FAFC]">{item.empresa}</CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0 space-y-3 text-xs leading-relaxed flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div>
                      <strong className="text-[#FFB84D] block text-[11px] uppercase tracking-wider">
                        Dor Inicial:
                      </strong>
                      <span className="text-[#C7D0E0]">{item.dor}</span>
                    </div>
                    <div>
                      <strong className="text-[#5B9DFF] block text-[11px] uppercase tracking-wider">
                        Intervenção:
                      </strong>
                      <span className="text-[#C7D0E0]">{item.intervencao}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[#24334F] bg-[#111A2E]/60 p-2.5 rounded-[4px]">
                    <strong className="text-[#3DDC74] block text-[11px] uppercase tracking-wider mb-0.5">
                      Resultado:
                    </strong>
                    <span className="text-[#F8FAFC] font-medium">{item.resultado}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Faixa de autoridade oficial */}
          <div className="rounded-[6px] bg-[#111A2E] border border-[#24334F] p-6 text-center space-y-4">
            <span className="text-xs uppercase font-bold text-[#5B9DFF] tracking-wider block">
              Faixa de Autoridade Executiva — Mais de 40 Anos de Liderança Codificados
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left pt-2">
              {FAIXA_AUTORIDADE_OFICIAL.map((faixa, i) => (
                <div
                  key={i}
                  className="p-4 rounded-[4px] bg-[#16213A] border border-[#24334F]/70 flex flex-col justify-start"
                >
                  <div className="text-sm font-bold text-[#F8FAFC]">{faixa.nome}</div>
                  <div className="text-xs text-[#8B98B4] mt-1.5 leading-relaxed">
                    {faixa.credencial}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. ESCADA DE VALOR COM VALORES OFICIAIS (Seção 8.3) */}
      <section id="niveis" className="py-20 md:py-24 bg-[#111A2E]/60 border-b border-[#24334F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <Badge className="bg-[#16213A] text-[#FFB84D] border-[#24334F] text-xs uppercase tracking-wider font-semibold">
              Escada de Valor Oficial
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] font-heading">
              Três Níveis de Profundidade Estratégica
            </h2>
            <p className="text-sm sm:text-base text-[#C7D0E0]">
              Precificação oficial baseada no valor entregue (Value-Based Pricing). Sem taxas
              ocultas.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {ESCADA_DE_VALOR_OFICIAL.map((plano) => (
              <Card
                key={plano.id}
                className={`flex flex-col justify-between rounded-[4px] relative transition-all ${
                  plano.destaque
                    ? 'bg-[#16213A] border-2 border-[#5B9DFF] shadow-2xl ring-1 ring-[#5B9DFF]/30'
                    : 'bg-[#16213A] border-[#24334F] shadow-sm hover:border-[#5B9DFF]/40'
                }`}
              >
                {plano.destaque && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-[#3DDC74] hover:bg-[#3DDC74] text-[#0B1120] text-[10px] uppercase font-bold tracking-wider px-3 py-0.5 rounded-[3px] border-none">
                      {plano.badge}
                    </Badge>
                  </div>
                )}

                <CardHeader className="p-6 pb-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#8B98B4] mb-2">
                    <span>{plano.nivel}</span>
                    {!plano.destaque && (
                      <Badge
                        variant="outline"
                        className="text-[10px] border-[#24334F] text-[#C7D0E0]"
                      >
                        {plano.badge}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-2xl font-bold text-[#F8FAFC] font-heading">
                    {plano.nome}
                  </CardTitle>
                  <p className="text-xs text-[#5B9DFF] font-medium mt-1">{plano.subtitulo}</p>

                  <div className="pt-4 border-t border-[#24334F] mt-4">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-[#F8FAFC] font-mono">
                        {plano.preco}
                      </span>
                      <span className="text-xs text-[#8B98B4]">{plano.periodo}</span>
                    </div>
                    <p className="text-xs text-[#C7D0E0] mt-2 line-clamp-2">{plano.incluso}</p>
                    {plano.adicionais !== '—' && (
                      <div className="text-[11px] text-[#FFB84D] font-medium mt-2 bg-[#111A2E] p-2 rounded-[3px] border border-[#24334F]">
                        Adicionais: {plano.adicionais}
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="p-6 pt-0 flex-1">
                  <div className="text-xs font-semibold text-[#8B98B4] uppercase tracking-wider mb-3">
                    O que está incluso:
                  </div>
                  <ul className="space-y-2.5">
                    {plano.itens.map((it, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-xs text-[#C7D0E0] leading-relaxed"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#3DDC74] shrink-0 mt-0.5" />
                        <span>
                          {it}
                          {plano.observacaoPorItem?.[it] && (
                            <span className="block text-[11px] text-[#8B98B4] mt-0.5">
                              {plano.observacaoPorItem[it]}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <div className="p-6 pt-2 space-y-2">
                  <Button
                    asChild
                    className={`w-full rounded-[4px] font-semibold text-xs py-5 ${
                      plano.destaque
                        ? 'bg-[#0066CC] hover:bg-[#22B14C] text-white shadow-md'
                        : 'bg-[#111A2E] hover:bg-[#5B9DFF]/20 text-[#5B9DFF] border border-[#24334F]'
                    }`}
                  >
                    <Link
                      to={plano.id === 'saas-puro' ? '/lista-prioridade' : '/questionario'}
                      className="flex items-center justify-center gap-2"
                    >
                      <span>
                        {plano.id === 'saas-puro' ? 'Entrar na lista de prioridade' : plano.ctaText}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </Button>

                  {/* L3 — microcopy sob o botão da Lista de Prioridade (Seção 8.6 / 8.7) */}
                  {plano.id === 'saas-puro' && (
                    <p className="text-[11px] text-[#8B98B4] leading-relaxed text-center px-1 pt-1">
                      Quem entra pela Lista garante a condição de Membro Fundador: trava de preço
                      vitalícia, checkpoint trimestral por 12 meses e acesso antecipado a novos
                      módulos.
                    </p>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* L4 — SEÇÃO NOVA: Condição de Membro Fundador (Seção 8.6 / 8.7 / 8.8) */}
      <section
        id="membro-fundador"
        className="py-20 md:py-24 bg-[#111A2E]/80 border-b border-[#24334F] relative"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            <Badge className="bg-[#FF9900]/15 text-[#FFB84D] border-[#FF9900]/30 text-xs uppercase tracking-wider font-bold px-3 py-1">
              FASE FUNDADORA
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] font-heading">
              Condição de Membro Fundador
            </h2>
            <p className="text-base sm:text-lg text-[#C7D0E0] leading-relaxed">
              Quem entra pela Lista de Prioridade garante a condição de Membro Fundador — o pacote
              de acompanhamento reservado aos primeiros assinantes da Vetor Master.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Benefício 1 */}
            <Card className="bg-[#16213A] border-[#24334F] p-6 rounded-[4px] space-y-3 hover:border-[#5B9DFF]/40 transition-all">
              <div className="flex items-center justify-between gap-2 border-b border-[#24334F] pb-3">
                <span className="font-mono text-sm font-bold text-[#5B9DFF]">01</span>
                <Badge className="bg-[#5B9DFF]/15 text-[#5B9DFF] border-[#5B9DFF]/30 text-[10px] font-bold uppercase tracking-wider">
                  Vitalício
                </Badge>
              </div>
              <h3 className="text-base font-bold text-[#F8FAFC]">1. Trava de preço vitalícia</h3>
              <p className="text-xs sm:text-sm text-[#C7D0E0] leading-relaxed">
                o valor da sua assinatura não sobe enquanto ela permanecer ativa e contínua.
              </p>
            </Card>

            {/* Benefício 2 */}
            <Card className="bg-[#16213A] border-[#24334F] p-6 rounded-[4px] space-y-3 hover:border-[#3DDC74]/40 transition-all">
              <div className="flex items-center justify-between gap-2 border-b border-[#24334F] pb-3">
                <span className="font-mono text-sm font-bold text-[#3DDC74]">02</span>
                <Badge className="bg-[#3DDC74]/15 text-[#3DDC74] border-[#3DDC74]/30 text-[10px] font-bold uppercase tracking-wider">
                  12 meses
                </Badge>
              </div>
              <h3 className="text-base font-bold text-[#F8FAFC]">
                2. Checkpoint trimestral de acompanhamento — 12 meses
              </h3>
              <p className="text-xs sm:text-sm text-[#C7D0E0] leading-relaxed">
                sessão trimestral de 20 a 30 minutos com o time de Customer Success para revisar o
                progresso do seu plano de ação e destravar o próximo passo.
              </p>
            </Card>

            {/* Benefício 3 */}
            <Card className="bg-[#16213A] border-[#24334F] p-6 rounded-[4px] space-y-3 hover:border-[#FFB84D]/40 transition-all">
              <div className="flex items-center justify-between gap-2 border-b border-[#24334F] pb-3">
                <span className="font-mono text-sm font-bold text-[#FFB84D]">03</span>
                <Badge className="bg-[#FF9900]/15 text-[#FFB84D] border-[#FF9900]/30 text-[10px] font-bold uppercase tracking-wider">
                  12 meses
                </Badge>
              </div>
              <h3 className="text-base font-bold text-[#F8FAFC]">
                3. Prioridade na fila de diagnóstico — 12 meses
              </h3>
              <p className="text-xs sm:text-sm text-[#C7D0E0] leading-relaxed">
                seu diagnóstico entra na frente da fila enquanto durar a fase fundadora.
              </p>
            </Card>

            {/* Benefício 4 */}
            <Card className="bg-[#16213A] border-[#24334F] p-6 rounded-[4px] space-y-3 hover:border-[#5B9DFF]/40 transition-all">
              <div className="flex items-center justify-between gap-2 border-b border-[#24334F] pb-3">
                <span className="font-mono text-sm font-bold text-[#5B9DFF]">04</span>
                <Badge className="bg-[#5B9DFF]/15 text-[#5B9DFF] border-[#5B9DFF]/30 text-[10px] font-bold uppercase tracking-wider">
                  Vitalício
                </Badge>
              </div>
              <h3 className="text-base font-bold text-[#F8FAFC]">
                4. Acesso antecipado a novos módulos — vitalício
              </h3>
              <p className="text-xs sm:text-sm text-[#C7D0E0] leading-relaxed">
                você conhece e testa cada novo módulo antes do lançamento para todos.
              </p>
            </Card>
          </div>

          <div className="text-center space-y-3 pt-2">
            <Button
              size="lg"
              asChild
              className="bg-[#0066CC] hover:bg-[#22B14C] text-white font-semibold rounded-[4px] px-8 py-6 shadow-xl shadow-[#0066CC]/20"
            >
              <Link to="/lista-prioridade" className="flex items-center justify-center gap-2">
                <span>Garantir minha condição de Membro Fundador</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
            <p className="text-xs text-[#8B98B4] max-w-xl mx-auto">
              Vagas limitadas à fase fundadora. Entrar na lista não gera compromisso — a condição é
              confirmada na assinatura.
            </p>
          </div>

          {/* Nota legal integral de 8.8 */}
          <div className="p-4 sm:p-5 rounded-[4px] bg-[#0B1120] border border-[#24334F] text-[11px] sm:text-xs text-[#8B98B4] leading-relaxed">
            <span className="font-semibold text-[#C7D0E0] block mb-1">Nota Legal:</span>
            Condição de Membro Fundador exclusiva para adesões à Lista de Prioridade durante a fase
            fundadora. Checkpoint trimestral e prioridade na fila: válidos por 12 meses contados da
            assinatura (prioridade: ou enquanto durar a fase fundadora, o que ocorrer primeiro).
            Trava de preço e acesso antecipado: válidos enquanto a assinatura estiver ativa e
            contínua. Em caso de upgrade de plano, o checkpoint trimestral é substituído pelas
            sessões consultivas do plano contratado. O checkpoint é sessão de acompanhamento de
            sucesso do cliente e não constitui consultoria estratégica. Condições completas no
            contrato de adesão.
          </div>
        </div>
      </section>

      {/* 8. FAQ ADITIVA (Seção 7.7 / 12) */}
      <section className="py-20 md:py-24 border-b border-[#24334F]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-3">
            <Badge className="bg-[#16213A] text-[#5B9DFF] border-[#24334F] text-xs uppercase tracking-wider font-semibold">
              Perguntas Frequentes
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC] font-heading">
              Dúvidas Frequentes sobre a Metodologia
            </h2>
            <p className="text-sm text-[#C7D0E0]">
              Tudo o que você precisa saber antes de iniciar seu Diagnóstico Estratégico — R$ 290,
              valor creditado na 1ª mensalidade se converter.
            </p>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-3">
            {FAQ_OFICIAL_V13.map((faq, i) => (
              <AccordionItem
                key={i}
                value={`item-${i}`}
                className="bg-[#16213A] border border-[#24334F] rounded-[4px] px-4"
              >
                <AccordionTrigger className="text-sm font-semibold text-[#F8FAFC] hover:text-[#5B9DFF] text-left py-4">
                  {faq.pergunta}
                </AccordionTrigger>
                <AccordionContent className="text-xs sm:text-sm text-[#C7D0E0] leading-relaxed pb-4">
                  {renderRespostaFaq(faq.resposta)}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* 9. CTA FINAL COMPLETO (Seção 7.8) */}
      <section className="py-20 bg-gradient-to-b from-[#111A2E] to-[#0B1120] text-center relative overflow-hidden">
        <div className="absolute inset-0 hex-watermark opacity-40 pointer-events-none" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
          <Badge className="bg-[#3DDC74]/15 text-[#3DDC74] border-[#3DDC74]/30 text-xs uppercase tracking-wider font-semibold">
            Comece em Menos de 10 Minutos
          </Badge>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#F8FAFC] font-heading">
            Pronto para Descobrir os Gargalos Ocultos da Sua Empresa?
          </h2>
          <p className="text-base text-[#C7D0E0] max-w-2xl mx-auto leading-relaxed">
            Inicie seu Diagnóstico Estratégico agora — R$ 290, valor creditado na 1ª mensalidade se
            converter. Leve sua liderança a um novo patamar com modelos determinísticos e governança
            de C-Level.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              size="lg"
              asChild
              className="w-full sm:w-auto bg-[#0066CC] hover:bg-[#22B14C] text-white font-semibold rounded-[4px] px-8 py-6 shadow-xl shadow-[#0066CC]/20"
            >
              <Link to="/questionario" className="flex flex-col items-center gap-0.5 py-1">
                <span className="flex items-center justify-center gap-2">
                  Começar Diagnóstico Estratégico — R$ 290
                  <ArrowRight className="w-4 h-4" />
                </span>
                <span className="block text-[10px] font-normal text-white/80 leading-snug">
                  Valor creditado na 1ª mensalidade se converter
                </span>
              </Link>
            </Button>
            <Button
              size="lg"
              asChild
              variant="outline"
              className="w-full sm:w-auto border-[#FF9900] text-[#FFB84D] hover:bg-[#FF9900]/15 rounded-[4px] px-6 py-6"
            >
              <a href="#niveis">Ver Níveis e Planos</a>
            </Button>
            <Button
              size="lg"
              asChild
              variant="ghost"
              className="w-full sm:w-auto text-[#C7D0E0] hover:text-[#F8FAFC] hover:bg-[#16213A] rounded-[4px] px-5 py-6"
            >
              <Link to={loginOrAppPath}>
                {isAuthenticated ? 'Acessar Plataforma' : 'Já sou Assinante'}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 10. RODAPÉ OFICIAL — Fundo #0B1120 / #111A2E com logomarca colorida */}
      <footer className="border-t border-[#24334F] py-10 bg-[#0B1120] text-[#8B98B4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center md:items-start gap-2">
            <Logo variant="horizontal" size="sm" showTagline />
            <p className="text-xs text-[#8B98B4] mt-1">
              Expertise Executiva. Velocidade Tecnológica. Preço Acessível.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs">
            <Link
              to="/questionario"
              className="text-[#C7D0E0] hover:text-[#5B9DFF] text-center leading-snug"
            >
              Diagnóstico Estratégico — R$ 290
              <span className="block text-[10px] text-[#8B98B4] font-normal">
                Valor creditado na 1ª mensalidade se converter
              </span>
            </Link>
            <a href="#setores" className="text-[#C7D0E0] hover:text-[#5B9DFF]">
              12 Setores
            </a>
            <a href="#niveis" className="text-[#C7D0E0] hover:text-[#5B9DFF]">
              Escada de Valor
            </a>
            <Link to="/privacidade" className="text-[#C7D0E0] hover:text-[#5B9DFF]">
              Privacidade e LGPD
            </Link>
            <Link to={loginOrAppPath} className="text-[#C7D0E0] hover:text-[#5B9DFF]">
              {isAuthenticated ? 'Área Logada (/app)' : 'Área do Assinante'}
            </Link>
          </div>
          <div className="text-xs text-center md:text-right">
            <div>© 2026 VETOR MASTER. Todos os direitos reservados.</div>
            {/* L6 — nota no rodapé referindo às condições completas no contrato de adesão */}
            <p className="text-[11px] text-[#8B98B4] mt-1 max-w-md">
              Condições da fase fundadora e benefícios de Membro Fundador: condições completas no
              contrato de adesão.
            </p>
            <div className="font-mono text-[10px] text-[#3DDC74] mt-0.5">
              C-Level as a Service • Mentorship as a Service
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

interface StatItemConfig {
  alvo: number | null // null para textos não puramente numéricos como 'Zero'
  prefixo?: string
  sufixo: string
  label: string
  textoEstatico?: string
}

const STATS_DORES_CONFIG: StatItemConfig[] = [
  { alvo: 0, sufixo: '', label: 'Alucinação de IA', textoEstatico: 'Zero' },
  { alvo: 40, sufixo: ' Anos', label: 'Liderança Codificada' },
  { alvo: 72, sufixo: 'h', label: 'SLA de Devolutiva' },
  { alvo: 12, sufixo: '', label: 'Setores Canônicos' },
  { alvo: 95, sufixo: '%+', label: 'Acurácia Analítica' },
  { alvo: 138, sufixo: '', label: 'Obras na Biblioteca' },
]

function FaixaContadorDores() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [iniciou, setIniciou] = useState(false)
  const [progresso, setProgresso] = useState(0) // 0 a 1

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry && entry.isIntersecting) {
          setIniciou(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )

    observer.observe(el)

    return () => {
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!iniciou) return

    let animationFrameId: number
    const duracao = 1500 // 1.5s
    const startTime = performance.now()

    const step = (now: number) => {
      const elapsed = now - startTime
      const linearT = Math.min(1, elapsed / duracao)
      // Easing suave (easeOutQuart: 1 - (1 - t)^4)
      const ease = 1 - Math.pow(1 - linearT, 4)
      setProgresso(ease)

      if (linearT < 1) {
        animationFrameId = requestAnimationFrame(step)
      } else {
        setProgresso(1)
      }
    }

    animationFrameId = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [iniciou])

  return (
    <div ref={containerRef} className="grid grid-cols-2 md:grid-cols-6 gap-3 pt-6 text-center">
      {STATS_DORES_CONFIG.map((stat, i) => {
        let displayValor: string

        if (stat.textoEstatico && stat.alvo === 0) {
          displayValor = stat.textoEstatico
        } else if (stat.alvo !== null) {
          const valorAtual = Math.round(stat.alvo * progresso)
          displayValor = `${stat.prefixo || ''}${valorAtual}${stat.sufixo}`
        } else {
          displayValor = `${stat.prefixo || ''}${stat.sufixo}`
        }

        return (
          <div
            key={i}
            className="p-4 rounded-[4px] bg-[#16213A] border border-[#24334F] flex flex-col justify-center"
          >
            <div className="text-xl sm:text-2xl font-bold text-[#5B9DFF] font-heading tabular-nums">
              {displayValor}
            </div>
            <div className="text-[11px] text-[#8B98B4] mt-1">{stat.label}</div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Renderiza o texto da resposta de uma FAQ transformando qualquer menção ao e-mail
 * contato.comercial@vetormaster.com.br (ou regex de e-mail) em um link mailto: clicável,
 * preservando exatamente o texto literal da resposta.
 */
function renderRespostaFaq(texto: string): React.ReactNode {
  const emailRegex = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g
  const partes: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = emailRegex.exec(texto)) !== null) {
    if (match.index > lastIndex) {
      partes.push(texto.substring(lastIndex, match.index))
    }
    const email = match[1]
    partes.push(
      <a
        key={match.index}
        href={`mailto:${email}`}
        className="text-[#5B9DFF] hover:underline font-medium inline-flex items-center gap-0.5 focus:outline-none focus:ring-1 focus:ring-[#5B9DFF] rounded-[2px]"
      >
        {email}
      </a>,
    )
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < texto.length) {
    partes.push(texto.substring(lastIndex))
  }

  return partes.length > 0 ? partes : texto
}
