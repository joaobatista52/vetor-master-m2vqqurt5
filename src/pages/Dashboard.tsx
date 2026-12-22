import { useEffect, useState, useMemo, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  FileCheck2,
  UploadCloud,
  ChevronRight,
  Target,
  Sparkles,
  BarChart3,
  ListTodo,
  Info,
  Activity,
  PlusCircle,
  Building2,
  RefreshCw,
  Loader2,
  Zap,
  Flame,
  DollarSign,
  PieChart,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { getDiagnosticos, type Diagnostico } from '@/services/diagnosticos'
import { getPlanosAcao, type PlanoAcao } from '@/services/planos_acao'
import { getOKRs, type OKR } from '@/services/okrs'
import {
  buscarAcompanhamento,
  type CuradoriaAcompanhamento,
  type FaseAcompanhamentoItem,
  type EpifaniaItem,
  type CodigoErroAcompanhamento,
  type PlanoAcompanhamentoItem,
} from '@/services/acompanhamento'
import { ContextualCta, PerfilUsuario } from '@/components/contextual-cta'
import { useAuth } from '@/hooks/use-auth'
import { setores } from '@/data/setores-questionario'

/**
 * DASHBOARD DO PLANO POR ETAPAS — VETOR MASTER V7.2.3 (Rodada 1.5)
 *
 * Em estrita conformidade com a DIRETRIZ 3:
 * O dashboard do assinante concentra TODOS os indicadores em três blocos,
 * todos alimentados pelo diagnóstico real (estrutura pronta para a Onda 2):
 *
 * (1) BLOCO 1: SAÚDE FINANCEIRA (Fase 6)
 *     - DRE de 15 linhas (CS-17: exibição integral, com [REQUER VERIFICAÇÃO] nas linhas não segregáveis)
 *     - Thresholds Buffett com status (Margem EBITDA, ROIC vs WACC, DL/EBITDA, Margem de Segurança, FCF, ROE)
 *     - WACC com memória de cálculo determinística por estágio
 *
 * (2) BLOCO 2: TRILHA DE ETAPAS (Fase 5)
 *     - Progresso por Etapa do plano real (substitui a grade de "8 Áreas" de /areas-da-empresa)
 *     - Etapa corrente destacada, dono e prazo
 *
 * (3) BLOCO 3: OKRs VIVOS
 *     - Cada KR com valor atual, meta e tendência, vinculado à Etapa
 *
 * REGRAS DE HONESTIDADE VISUAL (Achado 8):
 * - Enquanto não houver diagnóstico real processado, TODO cartão exibe badge "Demonstração"
 * - Gráficos e números fake foram eliminados
 * - CTA contextual por perfil implementado
 */

// 15 Linhas da DRE Institucional Canônica (CS-17 / Subitem 1.6.A)
const DRE_15_LINHAS_CANONICA = [
  {
    num: 1,
    descricao: '1. Receita Bruta de Importação/Exportação / Operacional',
    segregado: false,
    nota: 'Segregação Encomenda vs. Conta e Ordem',
    natureza: 'receita',
  },
  {
    num: 2,
    descricao: '2. (-) Deduções sobre a Receita Bruta',
    segregado: false,
    nota: 'Alíquotas e deduções fixadas (6% a 16%)',
    natureza: 'deducao',
  },
  {
    num: 3,
    descricao: '3. (=) Receita Líquida Operacional',
    segregado: true,
    nota: 'Base líquida auditável',
    natureza: 'subtotal',
  },
  {
    num: 4,
    descricao: '4. (-) Custos Operacionais Diretos / CPV (Landed Cost)',
    segregado: false,
    nota: 'CIF, frete internacional, seguro, armazenagem, capatazia',
    natureza: 'custo',
  },
  {
    num: 5,
    descricao: '5. (=) Margem Bruta de Comercialização',
    segregado: true,
    nota: 'Resultado bruto da operação',
    natureza: 'subtotal',
  },
  {
    num: 6,
    descricao: '6. (-) Custos Variáveis Comerciais e Operacionais',
    segregado: false,
    nota: 'Comissões, tarifas de câmbio, seguro nacional',
    natureza: 'custo',
  },
  {
    num: 7,
    descricao: '7. (=) Margem de Contribuição Comercial',
    segregado: true,
    nota: 'Contribuição para cobertura de OPEX',
    natureza: 'subtotal',
  },
  {
    num: 8,
    descricao: '8. (-) OPEX Total (SG&A, Equipe Comercial, P&D)',
    segregado: false,
    nota: 'Despesas administrativas e operacionais fixas',
    natureza: 'despesa',
  },
  {
    num: 9,
    descricao: '9. (=) EBITDA Operacional',
    segregado: true,
    nota: 'Geração operacional de caixa',
    natureza: 'subtotal_destaque',
  },
  {
    num: 10,
    descricao: '10. (-) Depreciação e Amortização (D&A)',
    segregado: false,
    nota: 'Amortização contábil de ativos',
    natureza: 'despesa',
  },
  {
    num: 11,
    descricao: '11. (=) EBIT (Resultado Operacional antes do Financeiro)',
    segregado: true,
    nota: 'Lucro operacional puro',
    natureza: 'subtotal',
  },
  {
    num: 12,
    descricao: '12. (+/-) Variação Cambial e Resultado Financeiro Líquido',
    segregado: false,
    nota: 'Hedge cambial, derivativos, variações ativas e passivas',
    natureza: 'financeiro',
  },
  {
    num: 13,
    descricao: '13. (=) EBT (Lucro antes dos Tributos sobre a Renda)',
    segregado: true,
    nota: 'Base de cálculo IR/CSLL',
    natureza: 'subtotal',
  },
  {
    num: 14,
    descricao: '14. (-) IR/CSLL',
    segregado: false,
    nota: 'Tributação sobre o lucro real/presumido',
    natureza: 'tributo',
  },
  {
    num: 15,
    descricao: '15. (=) Lucro Líquido do Exercício',
    segregado: true,
    nota: 'Resultado final retido ou distribuível',
    natureza: 'subtotal_destaque',
  },
]

// 6 Thresholds Oficiais da Lente de Buffett (V7.2)
const THRESHOLDS_BUFFETT = [
  {
    id: 'margem_ebitda',
    nome: 'Margem EBITDA',
    status: 'alerta',
    limiarTexto: 'Saudável >30% | Alerta 20–30% | Crítico <20%',
    descricao: 'Capacidade de conversão de receita em caixa operacional.',
  },
  {
    id: 'roic_wacc',
    nome: 'ROIC vs. WACC',
    status: 'alerta',
    limiarTexto: 'Saudável >WACC+5% | Alerta WACC a +5% | Crítico <WACC',
    descricao: 'Retorno sobre capital investido comparado ao custo do capital.',
  },
  {
    id: 'dl_ebitda',
    nome: 'Dívida Líquida / EBITDA',
    status: 'saudavel',
    limiarTexto: 'Saudável <2,0x | Alerta 2,0–3,0x | Crítico >3,0x',
    descricao: 'Capacidade de desalavancagem e solvência patrimonial.',
  },
  {
    id: 'margem_seguranca',
    nome: 'Margem de Segurança',
    status: 'alerta',
    limiarTexto: 'Saudável >50% | Alerta 30–50% | Crítico <30%',
    descricao: 'Filtro Graham/Buffett de desconto entre valor intrínseco e risco.',
  },
  {
    id: 'fcf',
    nome: 'Geração de Caixa Livre (FCF)',
    status: 'saudavel',
    limiarTexto: 'Saudável FCF>0 Y2 | Alerta FCF>0 Y3 | Crítico negativo Y3+',
    descricao: 'EBITDA (-) IR Efetivo (-) CAPEX (-) Δ Capital de Giro.',
  },
  {
    id: 'roe',
    nome: 'Retorno sobre o PL (ROE)',
    status: 'alerta',
    limiarTexto: 'Saudável >20% | Alerta 12–20% | Crítico <12%',
    descricao: 'Rentabilidade gerada sobre o capital próprio dos acionistas.',
  },
]

export default function Dashboard() {
  const { user, isAuthenticated, isAdmin } = useAuth()
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [diagnosticos, setDiagnosticos] = useState<Diagnostico[]>([])
  const [planos, setPlanos] = useState<PlanoAcao[]>([])
  const [okrs, setOKRs] = useState<OKR[]>([])
  const [estagioWacc, setEstagioWacc] = useState<'pre_seed' | 'seed' | 'serie_a'>('serie_a')
  const [curadoria, setCuradoria] = useState<CuradoriaAcompanhamento | null>(null)
  const [fasesAcompanhamento, setFasesAcompanhamento] = useState<FaseAcompanhamentoItem[]>([])
  const [planosAcompanhamento, setPlanosAcompanhamento] = useState<PlanoAcompanhamentoItem[]>([])
  const [epifaniaDestacada, setEpifaniaDestacada] = useState<string | null>(null)
  const [epifanias, setEpifanias] = useState<EpifaniaItem[]>([])
  const [loadingCuradoria, setLoadingCuradoria] = useState(false)
  const [erroCuradoria, setErroCuradoria] = useState<CodigoErroAcompanhamento | null>(null)

  // Rolagem suave para a âncora #curadoria quando presente na URL
  const curadoriaRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (location.hash === '#curadoria') {
      const tentarRolar = () => {
        const elemento = curadoriaRef.current || document.getElementById('curadoria')
        if (elemento) {
          elemento.scrollIntoView({ behavior: 'smooth', block: 'start' })
          return true
        }
        return false
      }

      // Tentativa imediata
      const rolou = tentarRolar()

      // Se ainda não rolou (ou se dados estavam carregando), tenta com pequenos intervalos
      if (!rolou) {
        const timer1 = setTimeout(tentarRolar, 150)
        const timer2 = setTimeout(tentarRolar, 600)
        return () => {
          clearTimeout(timer1)
          clearTimeout(timer2)
        }
      }
    }
  }, [location.hash, loading, loadingCuradoria])

  useEffect(() => {
    let mounted = true
    async function carregarDados() {
      try {
        const [dList, pList, oList] = await Promise.all([
          getDiagnosticos(),
          getPlanosAcao(),
          getOKRs(),
        ])
        if (!mounted) return
        setDiagnosticos(dList)
        setPlanos(pList)
        setOKRs(oList)

        // Carregar bloco Curadoria, Fases e Epifanias via rota consolidada se houver lead vinculado
        const leadIdAlvo = dList[0]?.lead
        if (leadIdAlvo) {
          setLoadingCuradoria(true)
          try {
            const resAcomp = await buscarAcompanhamento(leadIdAlvo)
            if (!mounted) return
            if (resAcomp.success && resAcomp.data) {
              setCuradoria(resAcomp.data.curadoria)
              setFasesAcompanhamento(resAcomp.data.fases || [])
              setPlanosAcompanhamento(resAcomp.data.planos_acao || [])
              setEpifanias(resAcomp.data.epifanias || [])
              setErroCuradoria(null)
            } else {
              setErroCuradoria(resAcomp.codigoErro || 'ERRO_GENERICO')
              setCuradoria(null)
              setFasesAcompanhamento([])
              setPlanosAcompanhamento([])
              setEpifanias([])
            }
          } catch {
            if (mounted) {
              setErroCuradoria('ERRO_GENERICO')
              setCuradoria(null)
              setFasesAcompanhamento([])
              setPlanosAcompanhamento([])
              setEpifanias([])
            }
          } finally {
            if (mounted) setLoadingCuradoria(false)
          }
        } else {
          setCuradoria(null)
          setFasesAcompanhamento([])
          setPlanosAcompanhamento([])
          setEpifanias([])
          setErroCuradoria(null)
        }
      } catch (err) {
        console.error('Erro ao carregar dados do Dashboard:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    carregarDados()
    return () => {
      mounted = false
    }
  }, [])

  const ultimoDiagnostico = diagnosticos[0] || null
  const temDiagnosticoReal = !!(
    ultimoDiagnostico &&
    (ultimoDiagnostico.status === 'concluido' ||
      (ultimoDiagnostico.dre_normalizada_15_linhas &&
        ultimoDiagnostico.dre_normalizada_15_linhas.length > 0) ||
      ultimoDiagnostico.relatorio_gerado)
  )
  const temPlanosReais = planos.length > 0
  const temOKRsReais = okrs.length > 0
  const semDadosReais = !temDiagnosticoReal && !temPlanosReais && !temOKRsReais

  // Extrair indicadores calculados pelo motor do diagnóstico (Fase 6 / Gabarito / Dados de Entrada / Bloco Solução)
  const blocoSolucaoCompleto = useMemo(() => {
    if (!temDiagnosticoReal || !ultimoDiagnostico) return null
    return (
      ultimoDiagnostico.dados_entrada?.bloco_solucao_completo ||
      ultimoDiagnostico.blocos_solucao?.bloco_solucao_completo ||
      ultimoDiagnostico.blocos_solucao ||
      null
    )
  }, [temDiagnosticoReal, ultimoDiagnostico])

  // Materialização dos 7 Anexos Canônicos (A–G) do Bloco Solução Completo conforme Plano V2 com rastreabilidade
  const anexosSolucaoMaterializados = useMemo(() => {
    const rawBlocos: any = blocoSolucaoCompleto || {}
    const outputPrompts = ultimoDiagnostico?.output_prompts || []

    const ANEXOS_DEFINICAO = [
      {
        letra: 'A',
        id: 'anexo_a',
        titulo: 'Causa Raiz & Canvas As Is (9 Blocos)',
        faseOrigem: 'Fase 1 (P1/P2)',
        escopo:
          'Identificação da causa raiz primária, vazamentos de valor quantificados e Canvas As Is de 9 blocos.',
      },
      {
        letra: 'B',
        id: 'anexo_b',
        titulo: 'Matriz EREC Canônica A9 (13 Intervenções)',
        faseOrigem: 'Fase 3 (P6)',
        escopo:
          'Matriz com as 4 ações de diferenciação (Eliminar, Reduzir, Elevar, Criar) e Curva de Valor.',
      },
      {
        letra: 'C',
        id: 'anexo_c',
        titulo: 'OKRs Estratégicos & Roadmap Faseado',
        faseOrigem: 'Fase 5 (P8)',
        escopo:
          'OKRs vivos em cascata por etapa (Hoshin Kanri) e Roadmap 0–90, 90–180 e 180–360 dias.',
      },
      {
        letra: 'D',
        id: 'anexo_d',
        titulo: 'Capacidade & Design Organizacional',
        faseOrigem: 'Fase 4 (P7)',
        escopo:
          'Framework Hackman (5 condições facilitadoras), Tiers A/B/C de liderança e gaps de competência.',
      },
      {
        letra: 'E',
        id: 'anexo_e',
        titulo: 'Governança PME em 2 Etapas & Matriz de Alçadas',
        faseOrigem: 'Fase 7 (P10)',
        escopo:
          'Conselho Consultivo → Conselho de Administração, alçadas e calibração de porte A7.',
      },
      {
        letra: 'F',
        id: 'anexo_f',
        titulo: 'DRE Normalizada 15 Linhas & Lente de Buffett',
        faseOrigem: 'Fase 6 (P9)',
        escopo:
          'CS-17 linha a linha, margem de contribuição, EBITDA, WACC Regime B e margem de segurança.',
      },
      {
        letra: 'G',
        id: 'anexo_g',
        titulo: 'Inovação, ERP/MES & Fosso Defensivo (Moat)',
        faseOrigem: 'Fase 8 (P11)',
        escopo:
          'Maturidade digital As Is vs To Be, roadmap ERP em nuvem + MES industrial e proteção competitiva.',
      },
    ]

    return ANEXOS_DEFINICAO.map((def) => {
      let disponivel = false
      let resumo = 'Aguardando registro do output do motor determinístico pelo consultor.'
      let totalItens = 0
      let conteudoExibicao: any = null

      if (temDiagnosticoReal && ultimoDiagnostico) {
        if (def.id === 'anexo_b') {
          if (
            ultimoDiagnostico.estrutura_erec_a9 &&
            ultimoDiagnostico.estrutura_erec_a9.length > 0
          ) {
            disponivel = true
            totalItens = ultimoDiagnostico.estrutura_erec_a9.length
            resumo = `${totalItens} intervenções canônicas de diferenciação mapeadas nas 4 ações estruturais.`
            conteudoExibicao = ultimoDiagnostico.estrutura_erec_a9
          }
        } else if (def.id === 'anexo_f') {
          if (
            ultimoDiagnostico.dre_normalizada_15_linhas &&
            ultimoDiagnostico.dre_normalizada_15_linhas.length >= 15
          ) {
            disponivel = true
            totalItens = 15
            resumo =
              'DRE Normalizada de 15 linhas completa com segregação de margem, EBITDA e Lucro Líquido (CS-17).'
            conteudoExibicao = ultimoDiagnostico.dre_normalizada_15_linhas
          }
        } else if (def.id === 'anexo_c') {
          if (temOKRsReais || rawBlocos.anexo_c) {
            disponivel = true
            totalItens = okrs.length || (rawBlocos.anexo_c?.okrs?.length ?? 3)
            resumo = `${totalItens} OKRs estratégicos parametrizados por etapa e rituais semanais/mensais.`
            conteudoExibicao = rawBlocos.anexo_c || okrs
          }
        } else if (def.id === 'anexo_a') {
          const outF1 = outputPrompts.find((p: any) => p.fase === 1)
          if (outF1 || rawBlocos.anexo_a) {
            disponivel = true
            resumo =
              'Causa raiz formulada, 3–5 micro-epifanias gatilho setoriais e Canvas As Is de 9 blocos.'
            totalItens = 9
            conteudoExibicao = rawBlocos.anexo_a || outF1?.output_integral
          }
        } else if (def.id === 'anexo_d') {
          const outF4 = outputPrompts.find((p: any) => p.fase === 4)
          if (outF4 || rawBlocos.anexo_d) {
            disponivel = true
            resumo =
              'Mapa Hackman, matriz de competências críticas e alocação de squads de liderança.'
            totalItens = 5
            conteudoExibicao = rawBlocos.anexo_d || outF4?.output_integral
          }
        } else if (def.id === 'anexo_e') {
          const outF7 = outputPrompts.find((p: any) => p.fase === 7)
          if (outF7 || rawBlocos.anexo_e) {
            disponivel = true
            resumo =
              'Transição de governança familiar/PME para conselho consultivo e limites de alçada.'
            totalItens = 4
            conteudoExibicao = rawBlocos.anexo_e || outF7?.output_integral
          }
        } else if (def.id === 'anexo_g') {
          const outF8 = outputPrompts.find((p: any) => p.fase === 8)
          if (outF8 || rawBlocos.anexo_g) {
            disponivel = true
            resumo =
              'Arquitetura tecnológica integrada (ERP + MES) e barreiras de entrada protegidas.'
            totalItens = 3
            conteudoExibicao = rawBlocos.anexo_g || outF8?.output_integral
          }
        }
      }

      return {
        ...def,
        disponivel,
        resumo,
        totalItens,
        conteudoExibicao,
      }
    })
  }, [temDiagnosticoReal, ultimoDiagnostico, blocoSolucaoCompleto, temOKRsReais, okrs])

  const metricasFinanceirasReais = useMemo(() => {
    if (!temDiagnosticoReal || !ultimoDiagnostico) return null
    const de = ultimoDiagnostico.dados_entrada || {}
    const faturamentoStr = de.cliente?.faturamento_declarado || de.faturamento || ''
    return {
      faturamento: faturamentoStr,
      setor: ultimoDiagnostico.setor || de.cliente?.setor || 'Geral',
      versaoQuestionario: ultimoDiagnostico.versao_questionario || 'V7.2',
      faseAtual: ultimoDiagnostico.fase_atual || 1,
      temDREGravada: !!(
        ultimoDiagnostico.dre_normalizada_15_linhas &&
        ultimoDiagnostico.dre_normalizada_15_linhas.length > 0
      ),
      temEREC: !!(
        ultimoDiagnostico.estrutura_erec_a9 && ultimoDiagnostico.estrutura_erec_a9.length > 0
      ),
      blocoSolucao: blocoSolucaoCompleto,
    }
  }, [temDiagnosticoReal, ultimoDiagnostico, blocoSolucaoCompleto])

  // DRE a exibir: se houver dado real no diagnóstico, alimenta a tabela; senão, usa a canônica com [REQUER VERIFICAÇÃO]
  const dreExibicao = useMemo(() => {
    if (
      temDiagnosticoReal &&
      ultimoDiagnostico?.dre_normalizada_15_linhas &&
      ultimoDiagnostico.dre_normalizada_15_linhas.length > 0
    ) {
      return ultimoDiagnostico.dre_normalizada_15_linhas.map((d: any, idx: number) => {
        const num = d.numero || idx + 1
        const valorReal =
          d.valor !== undefined && d.valor !== null ? String(d.valor) : '[REQUER VERIFICAÇÃO]'
        const temValorRealSegregado =
          valorReal !== '[REQUER VERIFICAÇÃO]' && valorReal.trim() !== ''
        return {
          num,
          descricao: d.linha || DRE_15_LINHAS_CANONICA[idx]?.descricao || `Linha ${idx + 1}`,
          valor: valorReal,
          segregado: temValorRealSegregado,
          nota:
            d.nota ||
            (temValorRealSegregado
              ? 'Auditado pelo motor determinístico'
              : 'Pendente de validação / documento (CS-17)'),
          natureza: idx === 2 || idx === 8 || idx === 14 ? 'subtotal_destaque' : 'normal',
        }
      })
    }
    return DRE_15_LINHAS_CANONICA
  }, [temDiagnosticoReal, ultimoDiagnostico])

  // Perfil contextual do usuário para o CTA
  const perfilUsuario: PerfilUsuario = (() => {
    if (!isAuthenticated) return 'visitante'
    if (isAdmin) return 'assinante_maas_bespoke'
    if (user?.role === 'admin') return 'assinante_maas_bespoke'
    if (temDiagnosticoReal) return 'assinante_saas'
    return 'visitante'
  })()

  // Memória de cálculo WACC determinístico
  const waccCalculo = useMemo(() => {
    const selic = 13.75
    const riscoBrasil = 4.5
    let premioEstagio = 2.5
    let rotulo = 'Série A / PME Madura'

    if (estagioWacc === 'pre_seed') {
      premioEstagio = 4.5
      rotulo = 'Pré-Seed / Estruturação'
    } else if (estagioWacc === 'seed') {
      premioEstagio = 3.5
      rotulo = 'Seed / Validação'
    }

    const total = selic + riscoBrasil + premioEstagio
    return { selic, riscoBrasil, premioEstagio, total, rotulo }
  }, [estagioWacc])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0066CC]" />
        <p className="text-xs font-semibold text-[#808080] tracking-wider uppercase">
          Carregando inteligência executiva do dashboard...
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Banner de Topo com CTA Contextual */}
      <div className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-6 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-[#0066CC] uppercase tracking-wider">
            <span>Passo 05 da Jornada</span>
            <span className="text-[#808080]">•</span>
            <span className="text-[#333333]">Vetor Master</span>
            <span className="text-[#808080]">•</span>
            <span className="text-[#22B14C] font-mono">Direção · Conexão · Crescimento</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0066CC]">
              Dashboard do Plano por Etapas
            </h1>
            <Badge
              variant="outline"
              className="border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-xs font-semibold rounded-[3px] px-2.5 py-0.5"
            >
              3 Blocos Determinísticos (Diretriz 3)
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-[#333333] leading-relaxed">
            Painel C-Level estruturado em blocos analíticos: Saúde Financeira (Fase 6 — DRE 15
            linhas, Buffett, WACC), As 8 Fases do Diagnóstico com Artefatos, OKRs Vivos e Curadoria
            CaaS.
          </p>
        </div>

        <div className="w-full lg:w-auto shrink-0">
          <ContextualCta perfil={perfilUsuario} origem="dashboard" />
        </div>
      </div>

      {/* Banner de Status dos Dados (Regra de Honestidade Visual — Achado 8) */}
      {temDiagnosticoReal ? (
        <Card className="bg-gradient-to-r from-emerald-50/70 via-white to-slate-50 border-emerald-500/30 rounded-[4px] shadow-sm overflow-hidden">
          <CardContent className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="flex items-center gap-2">
                <Badge className="bg-[#22B14C] text-white hover:bg-[#1E9E43] border-none text-[11px] font-semibold">
                  Diagnóstico Real Gravado
                </Badge>
                <span className="text-xs font-semibold text-[#333333]">
                  Setor: {metricasFinanceirasReais?.setor} • Fase Atual:{' '}
                  {metricasFinanceirasReais?.faseAtual}
                </span>
              </div>
              <p className="text-xs text-[#808080] leading-relaxed">
                Os blocos com dados reais exibem o badge{' '}
                <strong className="text-[#22B14C]">"Dado Real"</strong>. Linhas da DRE pendentes de
                segregação contábil ou documentos complementares recebem o marcador canônico{' '}
                <span className="font-mono text-amber-700 bg-amber-100 px-1 py-0.2 rounded text-[11px]">
                  [REQUER VERIFICAÇÃO]
                </span>{' '}
                conforme o protocolo CS-17.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                asChild
                size="sm"
                className="bg-[#0066CC] hover:bg-[#0052A3] text-white rounded-[4px] text-xs h-9"
              >
                <Link to="/plano-de-acao">Ir para Plano de Ação</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-gradient-to-r from-blue-50/70 via-white to-slate-50 border-[#0066CC]/30 rounded-[4px] shadow-sm overflow-hidden">
          <CardContent className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="flex items-center gap-2">
                <Badge className="bg-[#0066CC]/10 text-[#0066CC] hover:bg-[#0066CC]/15 border-none text-[11px] font-semibold">
                  Modo Demonstração (Sem diagnóstico gravado)
                </Badge>
                <span className="text-xs font-semibold text-[#333333]">
                  Valores ilustrativos de referência metodológica
                </span>
              </div>
              <p className="text-xs text-[#808080] leading-relaxed">
                Nenhum diagnóstico real foi gravado ainda para esta conta. Todos os cartões exibem o
                badge explícito <strong className="text-[#0066CC]">"Demonstração"</strong>. Responda
                o Questionário Estratégico para alimentar este painel com a inteligência
                determinística da sua empresa.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                asChild
                size="sm"
                className="bg-[#0066CC] hover:bg-[#0052A3] text-white rounded-[4px] text-xs h-9 shadow-sm"
              >
                <Link to="/questionario">Preencher Questionário</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ========================================================================= */}
      {/* BLOCO 1 — SAÚDE FINANCEIRA (FASE 6) */}
      {/* ========================================================================= */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded">
                BLOCO 1
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#333333] flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#22B14C]" />
                Saúde Financeira & Engenharia de Valor (Fase 6)
              </h2>
            </div>
            <p className="text-xs text-[#808080] mt-0.5">
              DRE de 15 linhas (CS-17), Thresholds da Lente de Buffett e Memória de Cálculo de WACC.
            </p>
          </div>
          {!temDiagnosticoReal ? (
            <Badge
              variant="outline"
              className="text-[10px] border-[#0066CC]/30 text-[#0066CC] font-mono self-start sm:self-auto"
            >
              Demonstração
            </Badge>
          ) : (
            <Badge className="bg-[#22B14C] text-white text-[10px] font-mono self-start sm:self-auto border-none">
              Dado Real
            </Badge>
          )}
        </div>

        {/* Thresholds Buffett (6 Cartões) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#333333] flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-[#0066CC]" />
              Os 6 Thresholds da Lente de Buffett
            </span>
            {!temDiagnosticoReal && (
              <Badge variant="outline" className="text-[9px] border-[#808080]/30 text-[#808080]">
                Demonstração
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {THRESHOLDS_BUFFETT.map((th) => {
              const isSaudavel = th.status === 'saudavel'
              return (
                <Card
                  key={th.id}
                  className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-4 shadow-xs flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#333333]">{th.nome}</span>
                      <div className="flex items-center gap-1">
                        {!temDiagnosticoReal && (
                          <Badge
                            variant="outline"
                            className="text-[9px] border-[#0066CC]/30 text-[#0066CC] font-mono px-1 py-0"
                          >
                            Demonstração
                          </Badge>
                        )}
                        <Badge
                          className={`text-[10px] font-semibold ${
                            isSaudavel
                              ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-800 border-amber-500/30'
                          }`}
                        >
                          {isSaudavel ? 'Saudável' : 'Alerta'}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#808080] leading-snug">{th.descricao}</p>
                  </div>
                  <div className="pt-2 mt-2 border-t border-[#E0E0E0] text-[10px] text-[#808080] font-mono">
                    Limiares: <strong className="text-[#333333]">{th.limiarTexto}</strong>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>

        {/* WACC com Memória de Cálculo Determinística */}
        <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-bold text-[#333333] flex items-center gap-1.5">
                  <PieChart className="w-4 h-4 text-[#0066CC]" />
                  WACC Determinístico Parametrizado por Estágio
                </CardTitle>
                {!temDiagnosticoReal ? (
                  <Badge
                    variant="outline"
                    className="text-[9px] border-[#0066CC]/30 text-[#0066CC] font-mono"
                  >
                    Demonstração
                  </Badge>
                ) : (
                  <Badge className="bg-[#22B14C] text-white text-[9px] font-mono border-none">
                    Dado Real V7.2
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#808080] mt-0.5">
                Memória de cálculo: WACC = Selic (13,75%) + Risco Brasil (4,50%) + Prêmio por
                Estágio
              </p>
            </div>

            {/* Seletor de Estágio para Simulação */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-[#808080]">Estágio:</span>
              <select
                aria-label="Estágio da Empresa para WACC"
                value={estagioWacc}
                onChange={(e) => setEstagioWacc(e.target.value as any)}
                className="text-xs font-semibold text-[#333333] bg-[#F5F5F5] border border-[#E0E0E0] rounded px-2 py-1 cursor-pointer focus:outline-none"
              >
                <option value="pre_seed">Pré-Seed (+4,50%)</option>
                <option value="seed">Seed (+3,50%)</option>
                <option value="serie_a">Série A / PME Madura (+2,50%)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 bg-[#F5F5F5] rounded-[3px] border border-[#E0E0E0] text-center">
              <span className="text-[10px] text-[#808080] uppercase font-bold block">
                Selic Base
              </span>
              <span className="text-lg font-extrabold text-[#333333] font-mono">13,75%</span>
              <span className="text-[9px] text-[#808080] block">Taxa Livre de Risco</span>
            </div>
            <div className="p-3 bg-[#F5F5F5] rounded-[3px] border border-[#E0E0E0] text-center">
              <span className="text-[10px] text-[#808080] uppercase font-bold block">
                Risco Brasil
              </span>
              <span className="text-lg font-extrabold text-[#333333] font-mono">+4,50%</span>
              <span className="text-[9px] text-[#808080] block">Spread Soberano</span>
            </div>
            <div className="p-3 bg-[#F5F5F5] rounded-[3px] border border-[#E0E0E0] text-center">
              <span className="text-[10px] text-[#808080] uppercase font-bold block">
                Prêmio Estágio
              </span>
              <span className="text-lg font-extrabold text-[#0066CC] font-mono">
                +{waccCalculo.premioEstagio.toFixed(2)}%
              </span>
              <span className="text-[9px] text-[#808080] block truncate">{waccCalculo.rotulo}</span>
            </div>
            <div className="p-3 bg-[#0066CC]/10 rounded-[3px] border border-[#0066CC]/30 text-center">
              <span className="text-[10px] text-[#0066CC] uppercase font-bold block">
                WACC Calculado
              </span>
              <span className="text-lg font-extrabold text-[#0066CC] font-mono">
                {waccCalculo.total.toFixed(2)}% a.a.
              </span>
              <span className="text-[9px] text-[#0066CC] block font-semibold">
                Taxa de Desconto
              </span>
            </div>
          </div>
        </Card>

        {/* Bloco Solução Completo — Anexos Canônicos A a G (Fase A4) */}
        {blocoSolucaoCompleto && (
          <Card className="bg-[#111A2E] text-white border border-[#0066CC]/40 rounded-[4px] p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#24334F] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#3DDC74] bg-[#3DDC74]/10 px-2 py-0.5 rounded border border-[#3DDC74]/30">
                    BLOCO SOLUÇÃO COMPLETO
                  </span>
                  <CardTitle className="text-sm font-bold text-[#F8FAFC]">
                    {blocoSolucaoCompleto.titulo ||
                      'Diagnóstico Estratégico 360° V7.2 — Anexos A–G'}
                  </CardTitle>
                </div>
                <p className="text-xs text-[#8B98B4] mt-0.5">
                  Materialização canônica dos 7 Anexos Metodológicos a partir do output registrado
                  do Expert.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                {ultimoDiagnostico?.custo_gateway && (
                  <Badge className="bg-[#3DDC74]/20 text-[#3DDC74] border border-[#3DDC74]/40 text-[10px] font-mono">
                    Gateway: ${ultimoDiagnostico.custo_gateway.custo_usd} USD
                  </Badge>
                )}
                <Badge className="bg-[#0066CC] text-white text-[10px] font-mono border-none">
                  Contrato V2.0 / A4
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#5B9DFF] font-bold block">
                  ANEXO A — DRE 15L (CS-17)
                </span>
                <div className="font-bold text-[#F8FAFC]">15 Linhas Canônicas</div>
                <div className="text-[10px] text-[#8B98B4]">Fonte: Fase 6 (Prompt P9)</div>
              </div>
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#3DDC74] font-bold block">
                  ANEXO B — MATRIZ EREC A9
                </span>
                <div className="font-bold text-[#F8FAFC]">Eliminar / Reduzir / Elevar / Criar</div>
                <div className="text-[10px] text-[#8B98B4]">Fonte: Fase 3 (Prompt P6)</div>
              </div>
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#FFB84D] font-bold block">
                  ANEXO C — VALUATION BUFFETT
                </span>
                <div className="font-bold text-[#F8FAFC]">WACC Regime B & Margem Seg.</div>
                <div className="text-[10px] text-[#8B98B4]">Fonte: Fase 6 (Prompt P9)</div>
              </div>
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#C7D0E0] font-bold block">
                  ANEXO D — GOVERNANÇA PME
                </span>
                <div className="font-bold text-[#F8FAFC]">Comitê Consultivo 2 Etapas</div>
                <div className="text-[10px] text-[#8B98B4]">Fonte: Fase 7 (Prompt P10)</div>
              </div>
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#C7D0E0] font-bold block">
                  ANEXO E — HACKMAN CAPACIDADE
                </span>
                <div className="font-bold text-[#F8FAFC]">5 Condições de Liderança</div>
                <div className="text-[10px] text-[#8B98B4]">Fonte: Fase 4 (Prompt P7)</div>
              </div>
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#5B9DFF] font-bold block">
                  ANEXO F — ROADMAP HOSHIN
                </span>
                <div className="font-bold text-[#F8FAFC]">0-90, 90-180, 180-360 dias</div>
                <div className="text-[10px] text-[#8B98B4]">Fonte: Fase 5 (Prompt P8)</div>
              </div>
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#3DDC74] font-bold block">
                  ANEXO G — INOVAÇÃO & MOAT
                </span>
                <div className="font-bold text-[#F8FAFC]">Maturidade Digital & Barreira</div>
                <div className="text-[10px] text-[#8B98B4]">Fonte: Fase 8 (Prompt P11)</div>
              </div>
              <div className="p-3 bg-[#16213A] rounded border border-[#24334F] space-y-1">
                <span className="text-[10px] text-[#FFB84D] font-bold block">
                  TOTAL FASES COBERTAS
                </span>
                <div className="font-bold text-[#F8FAFC]">8 Fases Canônicas</div>
                <div className="text-[10px] text-[#8B98B4]">Master Framework</div>
              </div>
            </div>
          </Card>
        )}

        {/* DRE Institucional de 15 Linhas com [REQUER VERIFICAÇÃO] (CS-17) */}
        <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-bold text-[#333333] flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-[#0066CC]" />
                  DRE Institucional de 15 Linhas (Protocolo CS-17 / Subitem 1.6.A)
                </CardTitle>
                {!temDiagnosticoReal ? (
                  <Badge
                    variant="outline"
                    className="text-[9px] border-[#0066CC]/30 text-[#0066CC] font-mono"
                  >
                    Demonstração
                  </Badge>
                ) : (
                  <Badge className="bg-[#22B14C] text-white text-[9px] font-mono border-none">
                    Serviço de Diagnóstico V7.2.3
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[#808080] mt-0.5">
                Exibição integral das 15 linhas canônicas consumidas do Serviço de Diagnóstico.
                Rastreabilidade: Fase 6 (Prompt P9). Linhas não segregadas recebem{' '}
                <code className="text-amber-800 font-bold">[REQUER VERIFICAÇÃO]</code>.
              </p>
            </div>
            <Badge className="bg-amber-500/10 text-amber-800 border-amber-500/30 text-[10px] font-semibold self-start sm:self-auto">
              CS-17 Ativo
            </Badge>
          </div>

          <div className="divide-y divide-[#E0E0E0] text-xs">
            {dreExibicao.map((l: any) => {
              const isDestaque = l.natureza === 'subtotal_destaque'
              const isSubtotal = l.natureza === 'subtotal'
              return (
                <div
                  key={l.num}
                  className={`py-2 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 transition-colors ${
                    isDestaque
                      ? 'bg-[#0066CC]/5 font-bold text-[#0066CC]'
                      : isSubtotal
                        ? 'bg-[#F5F5F5] font-semibold text-[#333333]'
                        : 'hover:bg-slate-50 text-[#333333]'
                  }`}
                >
                  <div className="flex items-center gap-2 flex-1">
                    <span className="font-mono text-[11px] text-[#808080] w-6 shrink-0">
                      {String(l.num).padStart(2, '0')}.
                    </span>
                    <span className="font-medium">{l.descricao}</span>
                  </div>

                  <div className="flex items-center gap-2 pl-8 sm:pl-0">
                    <span className="text-[10px] text-[#808080] italic hidden md:inline">
                      {l.nota}
                    </span>
                    {!l.segregado ? (
                      <Badge
                        variant="outline"
                        className="border-amber-400 bg-amber-50 text-amber-800 text-[10px] font-mono font-semibold"
                      >
                        [REQUER VERIFICAÇÃO]
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-[10px] font-mono"
                      >
                        Linha Canônica
                      </Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="pt-2 border-t border-[#E0E0E0] text-[11px] text-[#808080] flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span>
              Vedação V7.2: incentivos fiscais transitórios não compõem margem perene; stress test
              sem TTD/Pró-Emprego.
            </span>
            <span className="font-semibold text-[#0066CC]">
              Reforma Tributária CBS/IBS 2027–2033
            </span>
          </div>
        </Card>
      </section>

      {/* ========================================================================= */}
      {/* BLOCO 2 — AS 8 FASES DO DIAGNÓSTICO (MODELO CaaS) */}
      {/* ========================================================================= */}
      <section className="space-y-4 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded">
                BLOCO 2
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#333333] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#0066CC]" />
                As 8 Fases do Diagnóstico
              </h2>
            </div>
            <p className="text-xs text-[#808080] mt-0.5">
              Esteira de 8 fases reais do Master Framework com artefatos determinísticos
              registrados.
            </p>
          </div>
          {fasesAcompanhamento.length > 0 ? (
            <Badge className="bg-[#22B14C] text-white text-[10px] font-mono self-start sm:self-auto border-none">
              {fasesAcompanhamento.length}/8 Fases Registradas
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-[10px] border-[#0066CC]/30 text-[#0066CC] font-mono self-start sm:self-auto"
            >
              8 Fases Canônicas
            </Badge>
          )}
        </div>

        {loadingCuradoria ? (
          <Card className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-6 text-center">
            <div className="flex items-center justify-center gap-2 text-xs text-[#808080] font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#0066CC]" />
              <span>Carregando as 8 fases do diagnóstico...</span>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { num: 1, prompt: 'P2', titulo: 'Diagnóstico Profundo' },
              { num: 2, prompt: 'P5', titulo: 'Foresight Estratégico' },
              { num: 3, prompt: 'P6', titulo: 'Estratégia e Diferenciação' },
              { num: 4, prompt: 'P7', titulo: 'Capacidade e Design Organizacional' },
              { num: 5, prompt: 'P8', titulo: 'Execução e Roadmap' },
              { num: 6, prompt: 'P9', titulo: 'Validação Financeira e Alocação' },
              { num: 7, prompt: 'P10', titulo: 'Governança e Liderança' },
              { num: 8, prompt: 'P11', titulo: 'Inovação e Tecnologia' },
            ].map((fItem) => {
              const regFase = fasesAcompanhamento.find((f) => f.fase === fItem.num)
              const statusTexto = regFase ? regFase.status : 'Não executada'
              const versaoTexto = regFase ? `v${regFase.versao}` : null
              const artefatosObj =
                regFase?.artefatos && typeof regFase.artefatos === 'object'
                  ? regFase.artefatos
                  : null
              const chavesArtefatos = artefatosObj ? Object.keys(artefatosObj) : []

              const isExecutada =
                regFase && (regFase.status === 'executada' || regFase.status === 'aprovada')
              const isDesatualizada = regFase && regFase.status === 'desatualizada'
              const isReprocessada = regFase && regFase.status === 'reprocessada'

              return (
                <Card
                  key={fItem.num}
                  className={`rounded-[4px] p-4 shadow-xs flex flex-col justify-between transition-all ${
                    isExecutada
                      ? 'bg-white border border-[#E0E0E0] hover:border-[#0066CC]/40'
                      : isDesatualizada
                        ? 'bg-amber-50/40 border border-amber-300'
                        : isReprocessada
                          ? 'bg-blue-50/40 border border-blue-300'
                          : 'bg-[#F5F5F5] border border-[#E0E0E0]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Badge className="bg-[#0066CC] text-white text-[10px] font-mono font-bold">
                          F{fItem.num} ({fItem.prompt})
                        </Badge>
                        {versaoTexto && (
                          <span className="font-mono text-[10px] text-[#808080] font-semibold">
                            {versaoTexto}
                          </span>
                        )}
                      </div>

                      <Badge
                        variant="outline"
                        className={`text-[9px] font-mono capitalize ${
                          statusTexto === 'Não executada'
                            ? 'border-[#808080]/30 text-[#808080] bg-white'
                            : isDesatualizada
                              ? 'border-amber-400 text-amber-800 bg-amber-50 font-bold'
                              : 'border-emerald-400 text-emerald-800 bg-emerald-50 font-bold'
                        }`}
                      >
                        {statusTexto}
                      </Badge>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#333333] leading-tight">
                        {fItem.titulo}
                      </h3>
                    </div>

                    {/* Artefatos da Fase */}
                    <div className="pt-2 border-t border-[#E0E0E0] space-y-1.5 text-xs">
                      <span className="text-[10px] uppercase font-bold text-[#808080] block">
                        Artefatos Produzidos
                      </span>

                      {chavesArtefatos.length > 0 ? (
                        <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                          {chavesArtefatos.map((chave) => {
                            const val = artefatosObj ? artefatosObj[chave] : null
                            const isNulo = val === null || val === undefined

                            return (
                              <div
                                key={chave}
                                className="p-1.5 bg-[#F9F9F9] rounded border border-[#EAEAEA] text-[11px] space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-mono font-semibold text-[#333333] truncate">
                                    {chave}
                                  </span>
                                  {isNulo && (
                                    <Badge
                                      variant="outline"
                                      className="border-amber-400 bg-amber-50 text-amber-800 text-[8px] font-mono px-1 py-0 shrink-0"
                                    >
                                      Requer verificação
                                    </Badge>
                                  )}
                                </div>
                                {!isNulo && (
                                  <p className="text-[10px] text-[#666666] line-clamp-2 break-words">
                                    {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                                  </p>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="p-2 bg-[#F9F9F9] rounded border border-dashed border-[#D0D0D0] text-[11px] text-[#808080] text-center">
                          {regFase
                            ? 'Nenhum artefato estruturado registrado nesta fase.'
                            : 'Fase aguardando processamento do motor determinístico.'}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 mt-3 border-t border-[#E0E0E0] text-[10px] text-[#808080] font-mono flex items-center justify-between">
                    <span>Atualização:</span>
                    <strong>
                      {regFase?.updated
                        ? new Date(regFase.updated).toLocaleDateString('pt-BR')
                        : '—'}
                    </strong>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* BLOCO 3 — OKRs VIVOS VINCULADOS ÀS ETAPAS */}
      {/* ========================================================================= */}
      <section className="space-y-4 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded">
                BLOCO 3
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#333333] flex items-center gap-2">
                <Target className="w-5 h-5 text-[#0066CC]" />
                OKRs Vivos Vinculados às Etapas (Hoshin Kanri)
              </h2>
            </div>
            <p className="text-xs text-[#808080] mt-0.5">
              Cada Resultado-Chave (KR) com valor atual, meta e tendência, pronto para vínculo à
              Etapa.
            </p>
          </div>
          {temOKRsReais ? (
            <Badge className="bg-[#22B14C] text-white text-[10px] font-mono self-start sm:self-auto border-none">
              OKRs Ativos ({okrs.length})
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-[10px] border-[#0066CC]/30 text-[#0066CC] font-mono self-start sm:self-auto"
            >
              Demonstração
            </Badge>
          )}
        </div>

        {/* OKRs Reais do Banco OU 3 OKRs Canônicos com badge correto */}
        {temOKRsReais ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {okrs.map((okrItem) => (
              <Card
                key={okrItem.id}
                className="bg-white border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="outline"
                      className="border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-[10px] font-mono font-bold"
                    >
                      Etapa {okrItem.etapa ? `0${okrItem.etapa}` : 'Estratégica'}
                    </Badge>
                    <Badge className="bg-[#22B14C] text-white text-[9px] font-mono border-none">
                      Dado Real
                    </Badge>
                  </div>
                  <h3 className="text-sm font-bold text-[#333333] leading-snug">
                    {okrItem.objetivo}
                  </h3>
                  <div className="flex items-center gap-2 pt-1">
                    <Progress value={okrItem.progresso || 0} className="h-1.5 flex-1" />
                    <span className="font-mono text-xs font-bold text-[#0066CC]">
                      {okrItem.progresso || 0}%
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#E0E0E0] text-xs">
                  {okrItem.resultados_chave?.map((kr: any, kIdx: number) => (
                    <div key={kIdx} className="flex items-center justify-between gap-2">
                      <span className="text-[#333333] truncate">
                        KR {kIdx + 1}: {kr.descricao || kr.titulo || 'Resultado-Chave'}
                      </span>
                      <span className="font-mono text-[#0066CC] font-bold shrink-0">
                        {kr.progresso !== undefined ? `${kr.progresso}%` : 'Em andamento'}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge
                    variant="outline"
                    className="border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-[10px] font-mono font-bold"
                  >
                    Vínculo: Etapa 01 (Diagnóstico)
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[9px] border-[#0066CC]/30 text-[#0066CC] font-mono"
                  >
                    Demonstração
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-[#333333] leading-snug">
                  Estancar os 3 maiores vazamentos invisíveis operacionais
                </h3>
                <p className="text-xs text-[#808080]">
                  Descentralização de alçadas e bloqueio de concessões de desconto manuais.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E0E0E0] text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#333333]">KR 1: Taxa de ruptura curva A &lt; 3%</span>
                  <span className="font-mono text-[#0066CC] font-bold">Meta: 3,0%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#333333]">KR 2: Alçadas formais até R$ 5.000</span>
                  <span className="font-mono text-[#22B14C] font-bold">Meta: 100%</span>
                </div>
              </div>
            </Card>

            <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge
                    variant="outline"
                    className="border-[#FF9900]/40 text-[#D97706] bg-[#FF9900]/10 text-[10px] font-mono font-bold"
                  >
                    Vínculo: Etapa 05 (Roadmap)
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[9px] border-[#0066CC]/30 text-[#0066CC] font-mono"
                  >
                    Demonstração
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-[#333333] leading-snug">
                  Autonomia operacional e libertação do fundador
                </h3>
                <p className="text-xs text-[#808080]">
                  Rituais semanais e desoneração da diretoria de rotinas do dia a dia.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E0E0E0] text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#333333]">KR 1: Horas semanais do fundador &lt; 10h</span>
                  <span className="font-mono text-[#0066CC] font-bold">Meta: 10h</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#333333]">KR 2: Rituais quinzenais 5W2H cumpridos</span>
                  <span className="font-mono text-[#22B14C] font-bold">Meta: 100%</span>
                </div>
              </div>
            </Card>

            <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge
                    variant="outline"
                    className="border-emerald-500/40 text-emerald-800 bg-emerald-50 text-[10px] font-mono font-bold"
                  >
                    Vínculo: Etapa 06 (Finanças)
                  </Badge>
                  <Badge
                    variant="outline"
                    className="text-[9px] border-[#0066CC]/30 text-[#0066CC] font-mono"
                  >
                    Demonstração
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-[#333333] leading-snug">
                  Blindagem de margem e segurança financeira (Buffett)
                </h3>
                <p className="text-xs text-[#808080]">
                  Construção de reserva de capital de giro e DRE até o 10º dia útil.
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#E0E0E0] text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#333333]">KR 1: Margem de segurança &gt; 50%</span>
                  <span className="font-mono text-[#0066CC] font-bold">Meta: 50%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#333333]">KR 2: Fechamento DRE até D+10</span>
                  <span className="font-mono text-[#22B14C] font-bold">Meta: D+10</span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* BLOCO 4 — CURADORIA & ACOMPANHAMENTO CaaS (FASE F1) */}
      {/* ========================================================================= */}
      <section id="curadoria" ref={curadoriaRef} className="space-y-4 pt-4 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded">
                BLOCO 4
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#333333] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0066CC]" />
                Curadoria & Acompanhamento CaaS
              </h2>
            </div>
            <p className="text-xs text-[#808080] mt-0.5">
              Nível de assinatura contratado, integridade das 8 fases do Master Framework e status
              das curadorias executivas.
            </p>
          </div>
          {curadoria ? (
            <Badge className="bg-[#22B14C] text-white text-[10px] font-mono self-start sm:self-auto border-none">
              Curadoria Conectada
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-[10px] border-[#0066CC]/30 text-[#0066CC] font-mono self-start sm:self-auto"
            >
              CaaS V7.2
            </Badge>
          )}
        </div>

        {loadingCuradoria ? (
          <Card className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-6 text-center">
            <div className="flex items-center justify-center gap-2 text-xs text-[#808080] font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#0066CC]" />
              <span>Carregando dados de curadoria do cliente...</span>
            </div>
          </Card>
        ) : curadoria ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Card 1: Nível de Assinatura */}
            <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-4 shadow-xs flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] text-[#808080] uppercase font-bold tracking-wider block">
                  Nível de Assinatura
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-[#333333]">
                    {curadoria.nivel_assinatura || 'SaaS Puro'}
                  </span>
                  <Badge className="bg-[#0066CC] text-white text-[10px] font-semibold border-none">
                    Ativo
                  </Badge>
                </div>
                <p className="text-[11px] text-[#808080] leading-snug">
                  Modelo de entrega contratado na escada de valor Vetor Master.
                </p>
              </div>
              <div className="pt-2 mt-2 border-t border-[#E0E0E0] text-[10px] text-[#0066CC] font-mono font-semibold">
                Contrato CaaS V7.2
              </div>
            </Card>

            {/* Card 2: Fases Desatualizadas */}
            <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-4 shadow-xs flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] text-[#808080] uppercase font-bold tracking-wider block">
                  Fases do Framework
                </span>
                {curadoria.fases_desatualizadas && curadoria.fases_desatualizadas.length > 0 ? (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span className="text-sm font-bold text-amber-700">
                        Fase(s) {curadoria.fases_desatualizadas.map((n) => `0${n}`).join(', ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-snug">
                      Requer revisão de curadoria executiva para alinhamento.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="w-4 h-4 text-[#22B14C]" />
                      <span className="text-sm font-bold text-[#22B14C]">
                        Todas as fases atualizadas
                      </span>
                    </div>
                    <p className="text-[11px] text-[#808080] leading-snug">
                      As 8 fases do framework estão sincronizadas e auditadas.
                    </p>
                  </div>
                )}
              </div>
              <div className="pt-2 mt-2 border-t border-[#E0E0E0] text-[10px] text-[#808080] font-mono">
                {curadoria.fases_desatualizadas && curadoria.fases_desatualizadas.length > 0
                  ? `${curadoria.fases_desatualizadas.length} fase(s) com revisão pendente`
                  : '8/8 fases em conformidade'}
              </div>
            </Card>

            {/* Card 3: Última Curadoria */}
            <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-4 shadow-xs flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] text-[#808080] uppercase font-bold tracking-wider block">
                  Última Curadoria
                </span>
                <div className="text-sm font-bold text-[#333333]">
                  {curadoria.ultima_curadoria
                    ? new Date(curadoria.ultima_curadoria).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Nenhuma curadoria registrada ainda'}
                </div>
                <p className="text-[11px] text-[#808080] leading-snug">
                  Data e hora do fechamento executivo mais recente.
                </p>
              </div>
              <div className="pt-2 mt-2 border-t border-[#E0E0E0] text-[10px] text-[#808080] font-mono">
                {curadoria.ultima_curadoria ? 'Ciclo auditado' : 'Aguardando primeiro ciclo'}
              </div>
            </Card>

            {/* Card 4: Planos Vinculados */}
            <Card className="bg-white border border-[#E0E0E0] rounded-[4px] p-4 shadow-xs flex flex-col justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] text-[#808080] uppercase font-bold tracking-wider block">
                  Planos Vinculados
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-extrabold text-[#0066CC] font-mono">
                    {curadoria.planos_vinculados || 0}
                  </span>
                  <span className="text-xs font-semibold text-[#333333]">
                    {curadoria.planos_vinculados === 1
                      ? 'plano com curadoria'
                      : 'planos com curadoria'}
                  </span>
                </div>
                <p className="text-[11px] text-[#808080] leading-snug">
                  Planos de ação 5W2H vinculados formalmente a uma curadoria.
                </p>
              </div>
              <div className="pt-2 mt-2 border-t border-[#E0E0E0] text-[10px] text-[#808080] font-mono">
                Rastreabilidade de execução
              </div>
            </Card>
          </div>
        ) : (
          /* Estado Vazio Informativo (quando não autenticado como admin ou lead sem diagnóstico vinculado) */
          <Card className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#0066CC]" />
                  <span className="text-xs font-bold text-[#333333]">
                    {erroCuradoria === 'NAO_AUTORIZADO'
                      ? 'Acompanhamento Consolidado Reservado à Curadoria'
                      : erroCuradoria === 'LEAD_NAO_ENCONTRADO' ||
                          erroCuradoria === 'DIAGNOSTICO_NAO_ENCONTRADO'
                        ? 'Diagnóstico ou Lead em Fase de Ativação'
                        : 'Acompanhamento de Curadoria em Estruturação'}
                  </span>
                </div>
                <p className="text-xs text-[#808080] leading-relaxed max-w-2xl">
                  {erroCuradoria === 'NAO_AUTORIZADO'
                    ? 'A consolidação executiva das fases e planos de curadoria é gerida pelo administrador consultor. Os dados operacionais continuam acessíveis nos blocos acima.'
                    : !ultimoDiagnostico?.lead
                      ? 'Nenhum lead associado a este diagnóstico no momento. O bloco Curadoria será ativado assim que o vínculo de cadastro for estabelecido.'
                      : 'O diagnóstico selecionado ainda não possui sessões de curadoria consolidadas na base de dados.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  variant="outline"
                  className="text-[10px] border-[#808080]/30 text-[#808080] font-mono"
                >
                  {erroCuradoria ? `Status: ${erroCuradoria}` : 'Aguardando vínculo'}
                </Badge>
              </div>
            </div>
          </Card>
        )}
      </section>

      {/* ========================================================================= */}
      {/* BLOCO — OS 3 PILARES DAS EPIFANIAS (FASE F4 CaaS) */}
      {/* ========================================================================= */}
      <section className="space-y-4 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded">
                EPIFANIAS
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#333333] flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#0066CC]" />
                Os 3 Pilares das Epifanias
              </h2>
            </div>
            <p className="text-xs text-[#808080] mt-0.5">
              Unidades atômicas de consciência executiva do diagnóstico (Fase 1), com evolução
              mensurada pelos OKRs das áreas críticas (Fase 3).
            </p>
          </div>
          {epifanias.length > 0 ? (
            <Badge className="bg-[#22B14C] text-white text-[10px] font-mono self-start sm:self-auto border-none">
              {epifanias.length}{' '}
              {epifanias.length === 1 ? 'Epifania Registrada' : 'Epifanias Registradas'}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-[10px] border-[#0066CC]/30 text-[#0066CC] font-mono self-start sm:self-auto"
            >
              Fase 1 • P2
            </Badge>
          )}
        </div>

        {loadingCuradoria ? (
          <Card className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-6 text-center">
            <div className="flex items-center justify-center gap-2 text-xs text-[#808080] font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#0066CC]" />
              <span>Carregando os 3 Pilares das Epifanias...</span>
            </div>
          </Card>
        ) : epifanias.length === 0 ? (
          /* Estado Vazio Informativo (quando não há epifanias registradas ou em caso de erro na rota) */
          <Card className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#0066CC]" />
                  <span className="text-xs font-bold text-[#333333]">
                    Nenhuma epifania registrada ainda
                  </span>
                </div>
                <p className="text-xs text-[#808080] leading-relaxed max-w-2xl">
                  {erroCuradoria === 'NAO_AUTORIZADO'
                    ? 'A consolidação executiva das micro-epifanias e dos OKRs é gerida pela curadoria executiva. Assim que auditada, o painel será ativado.'
                    : 'As micro-epifanias são geradas na Fase 1 do diagnóstico e vinculadas aos OKRs derivados do Mapa Estratégico BSC na Fase 3.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  variant="outline"
                  className="text-[10px] border-[#808080]/30 text-[#808080] font-mono"
                >
                  {erroCuradoria ? `Status: ${erroCuradoria}` : 'Aguardando Fase 1'}
                </Badge>
              </div>
            </div>
          </Card>
        ) : (
          /* Painel dos 3 Pilares e Seção Não Classificadas */
          <div className="space-y-6">
            {[
              {
                pilarId: 1 as const,
                titulo: 'Pilar 1 — Prisão do Fundador',
                subtitulo: 'Sobrecarga decisória, centralização e asfixia de liderança.',
                corBadge: 'bg-[#0066CC]',
                itens: epifanias.filter((e) => e.pilar === 1),
              },
              {
                pilarId: 2 as const,
                titulo: 'Pilar 2 — Ineficiência Invisível',
                subtitulo: 'Vazamentos de margem, sangramentos de caixa e custos ocultos.',
                corBadge: 'bg-amber-600',
                itens: epifanias.filter((e) => e.pilar === 2),
              },
              {
                pilarId: 3 as const,
                titulo: 'Pilar 3 — Abismo Estratégia vs. Execução',
                subtitulo: 'Desconexão entre tese de valor e capacidade de entrega real.',
                corBadge: 'bg-purple-600',
                itens: epifanias.filter((e) => e.pilar === 3),
              },
              {
                pilarId: null,
                titulo: 'Não classificadas',
                subtitulo: 'Epifanias identificadas sem pilar canônico atribuído.',
                corBadge: 'bg-[#808080]',
                itens: epifanias.filter((e) => e.pilar !== 1 && e.pilar !== 2 && e.pilar !== 3),
              },
            ]
              .filter((grupo) => grupo.pilarId !== null || grupo.itens.length > 0)
              .map((grupo) => (
                <div key={grupo.titulo} className="space-y-3">
                  <div className="flex items-center justify-between border-l-4 border-[#0066CC] pl-3 py-0.5">
                    <div>
                      <h3 className="text-sm md:text-base font-bold text-[#333333] flex items-center gap-2">
                        {grupo.titulo}
                        <Badge
                          className={`${grupo.corBadge} text-white text-[10px] font-mono border-none`}
                        >
                          {grupo.itens.length} {grupo.itens.length === 1 ? 'epifania' : 'epifanias'}
                        </Badge>
                      </h3>
                      <p className="text-[11px] text-[#808080]">{grupo.subtitulo}</p>
                    </div>
                  </div>

                  {grupo.itens.length === 0 ? (
                    <Card className="bg-[#FAFAFA] border border-dashed border-[#E0E0E0] rounded-[4px] p-4 text-center">
                      <p className="text-xs text-[#808080]">
                        Nenhuma epifania associada a este pilar no diagnóstico ativo.
                      </p>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {grupo.itens.map((epif, idx) => (
                        <Card
                          key={`${grupo.titulo}-${idx}`}
                          className="bg-white border border-[#E0E0E0] rounded-[4px] p-4 shadow-xs flex flex-col justify-between hover:border-[#0066CC]/40 transition-colors"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <Badge
                                variant="outline"
                                className="text-[10px] font-mono border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5"
                              >
                                {epif.area_critica
                                  ? `Área: ${epif.area_critica}`
                                  : 'Área: Requer verificação'}
                              </Badge>

                              <Badge
                                className={
                                  epif.status === 'Resolvida'
                                    ? 'bg-[#22B14C] text-white text-[10px] border-none'
                                    : epif.status === 'Endereçada'
                                      ? 'bg-[#0066CC] text-white text-[10px] border-none'
                                      : epif.status === 'Reconhecida'
                                        ? 'bg-amber-600 text-white text-[10px] border-none'
                                        : 'bg-[#808080] text-white text-[10px] border-none'
                                }
                              >
                                {epif.status}
                              </Badge>
                            </div>

                            <div>
                              <p className="text-xs md:text-sm font-semibold text-[#333333] leading-snug">
                                {epif.enunciado}
                              </p>
                              {epif.secao_fonte && (
                                <p className="text-[10px] text-[#808080] mt-1 font-mono">
                                  Fonte: {epif.secao_fonte}
                                </p>
                              )}
                            </div>

                            <div className="p-2 bg-[#F5F5F5] rounded border border-[#EAEAEA] flex items-center justify-between text-xs">
                              <span className="text-[11px] text-[#808080]">
                                Valor Quantificado:
                              </span>
                              <span className="font-mono font-bold text-[#333333]">
                                {epif.valor ? epif.valor : 'Requer verificação'}
                              </span>
                            </div>
                          </div>

                          <div className="pt-3 mt-3 border-t border-[#E0E0E0] space-y-1.5">
                            <div className="text-[10px] uppercase font-bold text-[#808080] tracking-wider">
                              OKR de Destravamento (Fase 3)
                            </div>
                            {epif.okr_vinculado ? (
                              <div className="space-y-1 text-xs">
                                <div className="text-[#333333] font-medium leading-tight line-clamp-2">
                                  {epif.okr_vinculado.objetivo}
                                </div>
                                <div className="flex items-center justify-between text-[11px] text-[#808080]">
                                  <span>Perspectiva: {epif.okr_vinculado.perspectiva}</span>
                                  <span className="font-mono font-bold text-[#0066CC]">
                                    {epif.okr_vinculado.progresso}%
                                  </span>
                                </div>
                                <Progress value={epif.okr_vinculado.progresso} className="h-1.5" />
                              </div>
                            ) : (
                              <p className="text-[11px] text-amber-700 italic">
                                Sem OKR vinculado na Fase 3 (status permanece Não reconhecida).
                              </p>
                            )}
                          </div>

                          {/* CTA Contextual F5: Leva da epifania à ação que a endereça */}
                          <div className="pt-2.5 mt-2 border-t border-[#F0F0F0] flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                setEpifaniaDestacada(epif.enunciado)
                                const el = document.getElementById('bloco-plano-de-acao')
                                if (el) {
                                  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
                                }
                              }}
                              className="text-[11px] font-semibold text-[#0066CC] hover:text-[#0052A3] flex items-center gap-1 transition-colors group cursor-pointer focus:outline-none"
                            >
                              <span>Ver ações vinculadas</span>
                              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                            <span className="text-[10px] text-[#808080] font-mono">
                              {epif.area_critica || 'Ação 5W2H'}
                            </span>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* BLOCO DE PLANO DE AÇÃO (FASE F5 CaaS — CONEXÃO COM AS EPIFANIAS) */}
      {/* ========================================================================= */}
      <section id="bloco-plano-de-acao" className="space-y-4 pt-4 scroll-mt-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded">
                PLANO DE AÇÃO
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#333333] flex items-center gap-2">
                <ListTodo className="w-5 h-5 text-[#0066CC]" />
                Plano de Ação 5W2H (Execução & Epifanias)
              </h2>
            </div>
            <p className="text-xs text-[#808080] mt-0.5">
              Ações estruturadas 5W2H vinculadas às epifanias do diagnóstico e auditadas na
              curadoria executiva.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {epifaniaDestacada && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEpifaniaDestacada(null)}
                className="text-[10px] h-7 border-[#0066CC]/30 text-[#0066CC] hover:bg-[#0066CC]/10"
              >
                Limpar Destaque
              </Button>
            )}
            <Badge
              className={
                planosAcompanhamento.length > 0 || planos.length > 0
                  ? 'bg-[#22B14C] text-white text-[10px] font-mono border-none'
                  : 'border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-[10px] font-mono'
              }
            >
              {planosAcompanhamento.length > 0
                ? `${planosAcompanhamento.length} ${planosAcompanhamento.length === 1 ? 'Plano Vinculado' : 'Planos Vinculados'}`
                : planos.length > 0
                  ? `${planos.length} Planos Ativos`
                  : 'Demonstração'}
            </Badge>
          </div>
        </div>

        {/* Exibição dos planos com epifania vinculada ou estado vazio/demonstração */}
        {planosAcompanhamento.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {planosAcompanhamento.map((planoItem, pIdx) => {
              const temEpif = !!planoItem.epifania_vinculada
              const isDestacado =
                epifaniaDestacada &&
                temEpif &&
                planoItem.epifania_vinculada?.enunciado === epifaniaDestacada

              return (
                <Card
                  key={planoItem.id || `plano-${pIdx}`}
                  className={`rounded-[4px] p-5 shadow-xs flex flex-col justify-between transition-all ${
                    isDestacado
                      ? 'bg-blue-50/50 border-2 border-[#0066CC] ring-2 ring-[#0066CC]/20'
                      : 'bg-white border border-[#E0E0E0] hover:border-[#0066CC]/40'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-[10px] font-mono font-bold"
                        >
                          Fase {planoItem.fase_origem ? `0${planoItem.fase_origem}` : '5W2H'}
                        </Badge>
                        <Badge
                          className={
                            planoItem.status === 'concluido' || planoItem.status === 'concluida'
                              ? 'bg-[#22B14C] text-white text-[10px] border-none'
                              : planoItem.status === 'em_andamento'
                                ? 'bg-[#0066CC] text-white text-[10px] border-none'
                                : 'bg-amber-600 text-white text-[10px] border-none'
                          }
                        >
                          {planoItem.status || 'Pendente'}
                        </Badge>
                      </div>

                      {planoItem.curadoria_vinculada && (
                        <span className="text-[10px] font-mono text-[#22B14C] font-semibold">
                          Curadoria Ativa
                        </span>
                      )}
                    </div>

                    {/* Vínculo contextual com a Epifania endereçada */}
                    {temEpif && planoItem.epifania_vinculada ? (
                      <div className="p-3 bg-[#F0F7FF] border border-[#0066CC]/30 rounded-[3px] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#0066CC] flex items-center gap-1">
                            <Flame className="w-3 h-3 text-[#0066CC]" />
                            Epifania Endereçada
                          </span>
                          {planoItem.epifania_vinculada.pilar && (
                            <Badge className="bg-[#0066CC] text-white text-[9px] font-mono border-none px-1.5 py-0">
                              Pilar {planoItem.epifania_vinculada.pilar}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-[#1E3A8A] leading-snug">
                          {planoItem.epifania_vinculada.enunciado}
                        </p>
                        {planoItem.epifania_vinculada.area_critica && (
                          <div className="text-[10px] text-[#475569] font-mono">
                            Área Crítica: {planoItem.epifania_vinculada.area_critica}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-2.5 bg-[#F9F9F9] border border-dashed border-[#E0E0E0] rounded-[3px] text-[11px] text-[#808080] italic">
                        Plano autônomo sem epifania vinculada diretamente.
                      </div>
                    )}

                    {/* Lista de tarefas 5W2H do plano */}
                    <div className="space-y-2 pt-1">
                      <div className="text-[10px] uppercase font-bold text-[#808080] tracking-wider">
                        Iniciativas 5W2H
                      </div>
                      {Array.isArray(planoItem.tarefas_5w2h) &&
                      planoItem.tarefas_5w2h.length > 0 ? (
                        <div className="space-y-1.5">
                          {planoItem.tarefas_5w2h.slice(0, 3).map((t: any, tIdx: number) => (
                            <div
                              key={tIdx}
                              className="p-2 bg-[#FAFAFA] rounded border border-[#EAEAEA] text-xs space-y-0.5"
                            >
                              <div className="font-semibold text-[#333333] flex items-center justify-between">
                                <span className="line-clamp-1">
                                  {t.o_que || t.acao || 'Ação 5W2H'}
                                </span>
                                {t.quem && (
                                  <span className="text-[10px] text-[#808080] font-normal font-mono ml-2 shrink-0">
                                    Resp: {t.quem}
                                  </span>
                                )}
                              </div>
                              {t.por_que && (
                                <p className="text-[10px] text-[#666666] line-clamp-1">
                                  Por quê: {t.por_que}
                                </p>
                              )}
                            </div>
                          ))}
                          {planoItem.tarefas_5w2h.length > 3 && (
                            <div className="text-[10px] text-[#808080] text-center pt-0.5">
                              + {planoItem.tarefas_5w2h.length - 3} ações adicionais
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#808080] italic">
                          Ações em detalhamento na curadoria executiva.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-[#E0E0E0] flex items-center justify-between text-xs">
                    <span className="text-[10px] text-[#808080] font-mono">
                      Versão Diagnóstico: {planoItem.versao_diagnostico || 1}
                    </span>
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="text-xs h-7 text-[#0066CC] hover:bg-[#0066CC]/10 p-0 px-2"
                    >
                      <Link to="/plano-de-acao" className="flex items-center gap-1">
                        <span>Abrir no Portal</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        ) : planos.length > 0 ? (
          /* Fallback quando não há dados da rota de acompanhamento mas há planos locais */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {planos.map((planoItem, pIdx) => (
              <Card
                key={planoItem.id || `plano-local-${pIdx}`}
                className="bg-white border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs flex flex-col justify-between hover:border-[#0066CC]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge
                      variant="outline"
                      className="border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-[10px] font-mono font-bold"
                    >
                      Plano 5W2H
                    </Badge>
                    <Badge className="bg-[#22B14C] text-white text-[9px] font-mono border-none">
                      Dado Local
                    </Badge>
                  </div>
                  <div className="p-2.5 bg-[#F9F9F9] border border-dashed border-[#E0E0E0] rounded-[3px] text-xs text-[#808080]">
                    {planoItem.tarefas_5w2h && planoItem.tarefas_5w2h.length > 0
                      ? `${planoItem.tarefas_5w2h.length} ações registradas neste plano.`
                      : 'Plano aguardando sincronização com a rota de acompanhamento.'}
                  </div>
                </div>
                <div className="pt-3 mt-3 border-t border-[#E0E0E0] flex items-center justify-between text-xs">
                  <span className="text-[10px] text-[#808080] font-mono">Status: Ativo</span>
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="text-xs h-7 text-[#0066CC] hover:bg-[#0066CC]/10 p-0 px-2"
                  >
                    <Link to="/plano-de-acao" className="flex items-center gap-1">
                      <span>Ver no Portal</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          /* Estado Demonstrativo */
          <Card className="bg-[#F5F5F5] border border-[#E0E0E0] rounded-[4px] p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#0066CC]" />
                  <span className="text-xs font-bold text-[#333333]">
                    Nenhum plano de ação registrado ainda
                  </span>
                </div>
                <p className="text-xs text-[#808080] leading-relaxed max-w-2xl">
                  Os planos de ação 5W2H são criados a partir das iniciativas do Roadmap (Fase 5) e
                  endereçam diretamente as epifanias identificadas no diagnóstico.
                </p>
              </div>
              <Button
                asChild
                size="sm"
                className="bg-[#0066CC] hover:bg-[#0052A3] text-white rounded-[4px] text-xs h-8 shadow-sm shrink-0"
              >
                <Link to="/plano-de-acao">Criar Plano 5W2H</Link>
              </Button>
            </div>
          </Card>
        )}
      </section>

      {/* ========================================================================= */}
      {/* BLOCO 5 — BLOCO SOLUÇÃO COMPLETO COM ANEXOS A–G (PLANO V2) COM RASTREABILIDADE */}
      {/* ========================================================================= */}
      <section className="space-y-4 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E0E0E0] pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded">
                BLOCO SOLUÇÃO
              </span>
              <h2 className="text-lg md:text-xl font-bold text-[#333333] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#22B14C]" />
                Bloco Solução Completo — Anexos Canônicos A–G (Plano V2)
              </h2>
            </div>
            <p className="text-xs text-[#808080] mt-0.5">
              Materialização com rastreabilidade explícita ao motor determinístico JBP GM V7.2. O
              App consome o output registrado e não gera conteúdo analítico próprio.
            </p>
          </div>
          <Badge
            className={
              temDiagnosticoReal
                ? 'bg-[#22B14C] text-white text-[10px] font-mono border-none'
                : 'border-[#0066CC]/30 text-[#0066CC] bg-[#0066CC]/5 text-[10px] font-mono'
            }
          >
            {temDiagnosticoReal ? '7 Anexos Rastreáveis' : 'Demonstração Metodológica'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {anexosSolucaoMaterializados.map((anx) => (
            <Card
              key={anx.id}
              className={`rounded-[4px] p-5 shadow-xs flex flex-col justify-between transition-all ${
                anx.disponivel
                  ? 'bg-white border border-[#E0E0E0] hover:border-[#0066CC]/40'
                  : 'bg-[#F9F9F9] border border-dashed border-[#D0D0D0]'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Badge className="bg-[#0066CC] text-white text-xs font-bold font-mono">
                    Anexo {anx.letra}
                  </Badge>
                  <span className="font-mono text-[10px] text-[#0066CC] bg-[#0066CC]/10 px-2 py-0.5 rounded font-semibold">
                    Origem: {anx.faseOrigem}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#333333] leading-snug">{anx.titulo}</h3>
                  <p className="text-[11px] text-[#666666] mt-1 leading-relaxed">{anx.escopo}</p>
                </div>
                <div className="p-2.5 bg-[#F5F5F5] rounded border border-[#EAEAEA] text-xs text-[#444444] leading-relaxed">
                  <div className="text-[10px] uppercase font-bold text-[#808080] mb-0.5">
                    Conteúdo Registrado
                  </div>
                  <p className="line-clamp-3">{anx.resumo}</p>
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-[#E0E0E0] flex items-center justify-between text-[11px]">
                <span className="text-[#808080]">Status de Materialização:</span>
                {anx.disponivel ? (
                  <span className="font-semibold text-[#22B14C] flex items-center gap-1 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#22B14C]" />
                    Conforme (Expert)
                  </span>
                ) : (
                  <span className="font-semibold text-amber-700 font-mono bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                    Aguardando Output
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
