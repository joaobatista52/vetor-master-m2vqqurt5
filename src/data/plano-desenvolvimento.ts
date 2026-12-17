/**
 * PLANO DE DESENVOLVIMENTO DO APP — estado em constantes (não banco).
 * Atualize aqui em rodadas futuras: mudou a fase? Edite o status abaixo.
 */

export type StatusEtapa = 'concluida' | 'proxima' | 'pendente' | 'adiada'

export interface EtapaPlano {
  id: string
  titulo: string
  descricao: string
  status: StatusEtapa
}

export interface FasePlano {
  id: string
  numero: string
  titulo: string
  status: StatusEtapa
  etapas: EtapaPlano[]
}

export const FASES_PLANO: FasePlano[] = [
  {
    id: 'fase1',
    numero: 'Fase 1',
    titulo: 'Funil real e cobrança manual',
    status: 'concluida',
    etapas: [
      {
        id: 'f1-1',
        titulo: 'Coleções conversoes / pagamentos / ia_consumo',
        descricao: 'Funil real no App, liberação de nível por evento backend.',
        status: 'concluida',
      },
      {
        id: 'f1-2',
        titulo: 'Cobrança manual (PIX/boleto/link fora do App)',
        descricao: 'Gateway adiado; registro manual sem prejuízo.',
        status: 'concluida',
      },
    ],
  },
  {
    id: 'fase2',
    numero: 'Fase 2',
    titulo: 'Plataforma em escala',
    status: 'proxima',
    etapas: [
      {
        id: 'f2-a',
        titulo: 'A — Bloco CTA com IA na devolutiva',
        descricao: 'Medição de custo registrada em ia_consumo.',
        status: 'proxima',
      },
      {
        id: 'f2-b',
        titulo: 'B — Motor determinístico completo',
        descricao: '13 etapas / 8 Fases em código no Skip; conectar a Biblioteca.',
        status: 'pendente',
      },
      {
        id: 'f2-c',
        titulo: 'C — Diagnósticos de teste e teto de gasto',
        descricao: '2–3 diagnósticos (Beatek e Aurora) para definir o teto.',
        status: 'pendente',
      },
      {
        id: 'f2-d',
        titulo: 'D — Gateway Asaas',
        descricao: 'Adiada; cobrança manual segue.',
        status: 'adiada',
      },
    ],
  },
]

export type StatusDivida = 'resolvida' | 'pendente'

export interface DividaAberta {
  id: string
  titulo: string
  descricao: string
  status: StatusDivida
  motivo: string
}

export const DIVIDAS_ABERTAS: DividaAberta[] = [
  {
    id: 'd1',
    titulo: 'Prova visual da coluna Interesse em /admin/leads',
    descricao: 'Verificação ao vivo na Seção 3 desta página, pela mesma função da coluna.',
    status: 'resolvida',
    motivo: 'Coberta pela Seção 3 (Prova da coluna Interesse) desta página.',
  },
  {
    id: 'd2',
    titulo: 'Página Biblioteca lê de arquivo local',
    descricao: 'src/data/biblioteca-v24.ts no lugar da collection skills.',
    status: 'pendente',
    motivo: 'Conectar na collection skills quando a Etapa B (motor determinístico) entrar.',
  },
  {
    id: 'd3',
    titulo: 'Marcação de negativa do SDR — prova pendente',
    descricao:
      'Regra vigente: negativa do SDR em lead MaaS/Bespoke NÃO vira teste do SaaS Puro; só vira teste quem JÁ optou por SaaS Puro na Lista de Prioridade.',
    status: 'pendente',
    motivo:
      'Código verificado: ConversoesFase1.tsx filtra por faseOrigemDaLead(l) === "lista_espera" antes de oferecer o botão — leads MaaS/Bespoke não recebem a ação. Prova em tela do fluxo completo ainda pendente.',
  },
  {
    id: 'd4',
    titulo: 'R-14 diagnóstico pendente',
    descricao: 'Diagnóstico R-14 ainda sem execução/prova registrada.',
    status: 'pendente',
    motivo: 'Aguardando rodada própria do titular.',
  },
]
