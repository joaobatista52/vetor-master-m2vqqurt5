// Escada de Valor Oficial — Vetor Master (Seção 8.3 do Documento de Alinhamento)
// Nomenclatura comercial oficial (titular, 15/12/26): título PT + técnico entre parênteses,
// com o inglês por extenso no subtítulo dos níveis 2 e 3.
// Precificação oficial (inalterada):
// Plataforma (SaaS Puro): R$ 1.190,00/mês
// Plataforma + Mentoria (MaaS Híbrido — Mentorship as a Service): R$ 3.290,00/mês
//   (+ R$ 890,00/reunião extra de 90 min)
// Executivo Sob Medida (Bespoke CaaS — C-Level as a Service): R$ 15.750,00/mês
//   (12 h/mês presenciais) + R$ 790,00/hora adicional

export interface NivelEscadaValor {
  id: string
  nivel: string
  nome: string
  subtitulo: string
  preco: string
  periodo: string
  valorNumerico: number
  incluso: string
  adicionais: string
  itens: string[]
  observacaoPorItem?: Record<string, string>
  destaque?: boolean
  badge?: string
  ctaText: string
}

export const ESCADA_DE_VALOR_OFICIAL: NivelEscadaValor[] = [
  {
    id: 'saas-puro',
    nivel: 'Nível 1',
    nome: 'Plataforma (SaaS Puro)',
    subtitulo: 'Software como Serviço — Consultor Digital em Autosserviço Total',
    preco: 'R$ 1.190,00',
    periodo: '/mês',
    valorNumerico: 1190,
    incluso: 'Consultor digital em autosserviço total; tarefas executáveis simplificadas.',
    adicionais: '—',
    destaque: false,
    badge: 'Lista de Prioridade',
    ctaText: 'Entrar na Lista de Prioridade',
    itens: [
      'Acesso contínuo ao Consultor Digital em autosserviço',
      'Diagnósticos estratégicos determinísticos com SLA 72h',
      'Heat Map de criticalidade nas 8 áreas da empresa',
      'Tarefas executáveis simplificadas e desdobramento 5W2H',
      'Dashboards executivos de indicadores e acompanhamento',
      'Acesso à base curada de micro-lições por setor',
    ],
    observacaoPorItem: {
      'Acesso contínuo ao Consultor Digital em autosserviço':
        'Exclusivo para a Plataforma (SaaS Puro). Os demais níveis incluem Curadorias virtuais e/ou presenciais.',
    },
  },
  {
    id: 'maas-hibrido',
    nivel: 'Nível 2',
    nome: 'Plataforma + Mentoria (MaaS Híbrido)',
    subtitulo: 'MaaS Híbrido — Mentorship as a Service',
    preco: 'R$ 3.290,00',
    periodo: '/mês',
    valorNumerico: 3290,
    incluso:
      'Tudo da Plataforma (SaaS Puro) + profundidade metodológica + 2 reuniões virtuais de 90 min/mês com Consultor Executivo.',
    adicionais: '+ R$ 890,00 / reunião virtual extra de 90 min',
    destaque: true,
    badge: 'Mais Recomendado',
    ctaText: 'Contratar Plataforma + Mentoria',
    itens: [
      'Tudo incluso na Plataforma (SaaS Puro) com profundidade analítica total',
      '2 reuniões virtuais estratégicas de 90 min/mês com Consultor Executivo',
      'Auditoria de vazamentos invisíveis e validação de alavancas de margem',
      'Desdobramento de OKRs corporativos e setoriais (Hoshin Kanri)',
      'Stress test financeiro e validação de cenários de curto e médio prazo',
      'Reunião extra disponível por R$ 890,00 / sessão de 90 min',
    ],
  },
  {
    id: 'bespoke-caas',
    nivel: 'Nível 3',
    nome: 'Executivo Sob Medida (Bespoke CaaS)',
    subtitulo: 'Bespoke CaaS — C-Level as a Service presencial de alta complexidade',
    preco: 'R$ 15.750,00',
    periodo: '/mês',
    valorNumerico: 15750,
    incluso:
      'Tudo da Plataforma + Mentoria (MaaS Híbrido) + 12 h/mês presenciais com Consultor Executivo Sênior dedicado.',
    adicionais: '+ R$ 790,00 / hora presencial adicional',
    destaque: false,
    badge: 'Enterprise C-Level',
    ctaText: 'Solicitar Executivo Sob Medida',
    itens: [
      'Tudo incluso na Plataforma + Mentoria (MaaS Híbrido) com governança executiva dedicada',
      '12 horas/mês de intervenção presencial com Consultor Executivo',
      'Estruturação de Conselho Consultivo ou de Administração',
      'Valuation FCD determinístico e preparação para captação ou M&A',
      'Reestruturação societária, plano de sucessão e compliance executivo',
      'Horas adicionais disponíveis por R$ 790,00 / hora',
    ],
  },
]
