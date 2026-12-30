import docxSdd from '@/assets/sddappvetormasterjbpgmv7.5v1.230dez26-bcec6.docx?url'
import docxComando from '@/assets/instrucaocomando0expertjbpgmv2.5.030dez26-00043.docx?url'
import docxRoteiro from '@/assets/jbproteirodeexecucaov2.513promptsfixosprompt8-bis30dez26-b9f06.docx?url'

/**
 * Documentos da linha de base SDD — anexados ao Plano (Admin → Plano de Desenvolvimento,
 * Seção 1 — Alinhamento V7.5) para consulta interna e documentação versionada.
 * Fonte: DOCX fornecidos pelo titular em 30/12/2026 (SDD v1.2 substitui a v1.1).
 */

export interface DocLinhaBase {
  nome: string
  documento: string
  versao: string
  data: string
  observacao: string
  url: string
}

export const DOCS_LINHA_BASE_SDD: DocLinhaBase[] = [
  {
    nome: 'SDD — Documento de Especificação e Design de Software — App Vetor Master (JBP Gestão Master V7.5)',
    documento: 'SDD',
    versao: 'v1.2',
    data: '30/12/2026',
    observacao: 'Linha de base vigente para desenvolvimento; substitui a v1.1 (29/12/2026).',
    url: docxSdd,
  },
  {
    nome: 'Instrução de Comando 0 — Contrato de Saída Estruturada (Pacote V2.0 e os três níveis)',
    documento: 'Comando 0',
    versao: 'V2.5.0',
    data: '30/12/2026',
    observacao: 'Contrato de validação e matriz de profundidade; substitui a V2.4.0 (11/12/2026).',
    url: docxComando,
  },
  {
    nome: 'Skill JBP — Roteiro de Execução (13 Prompts Fixos + Prompt 8-BIS)',
    documento: 'Skill Roteiro',
    versao: 'V2.5',
    data: '30/12/2026',
    observacao:
      'Playbook operacional do expert JBP GM V7.5; substitui a V2.4 como referência de implementação.',
    url: docxRoteiro,
  },
]

/** Matriz de aderência das 18 regras (SDD v1.2, Seção 15.3) — estado declarado. */
export interface RegraAderencia {
  regra: string
  estado:
    | 'implementada e provada'
    | 'provada nos dois sentidos'
    | 'tolerável'
    | 'parcial'
    | 'ausente'
  observacao: string
}

export const MATRIZ_ADERENCIA_SDD: RegraAderencia[] = [
  {
    regra: 'R1 a R11',
    estado: 'implementada e provada',
    observacao:
      'Cobertura de schema, fases, DRE, EREC, gabarito, nao_trafega, projetos, planos, etapas, 5W2H e chaves estrangeiras.',
  },
  {
    regra: 'R12',
    estado: 'provada nos dois sentidos',
    observacao: 'Integridade da entrega verificada com e sem Parte B.',
  },
  {
    regra: 'R13',
    estado: 'tolerável',
    observacao: 'Informativa por declaração.',
  },
  {
    regra: 'R14',
    estado: 'implementada e provada',
    observacao: 'Vedação de projetos_e_planos no tipo_pacote cta.',
  },
  {
    regra: 'R15',
    estado: 'implementada e provada',
    observacao: 'Faixa de profundidade; a matriz do código ainda é a anterior (P-16).',
  },
  {
    regra: 'R16',
    estado: 'parcial',
    observacao: 'Correspondência por slot incompleta nos três anexos nominais.',
  },
  {
    regra: 'R17',
    estado: 'ausente',
    observacao: 'Cobertura integral de um para um, item a item.',
  },
  {
    regra: 'R18',
    estado: 'ausente',
    observacao: 'Fidelidade do dossiê ao instrumento (versão, hash e pergunta_id).',
  },
]

/** Pendências do SDD v1.2 (Seção 18) com estado declarado. */
export interface PendenciaSdd {
  id: string
  pendencia: string
  situacao: string
}

export const PENDENCIAS_SDD: PendenciaSdd[] = [
  {
    id: 'P-16',
    pendencia: 'Validador no código ainda opera sobre a matriz anterior (R15)',
    situacao: 'ABERTA — dívida declarada; implantação na Etapa 2, com prova por execução.',
  },
  {
    id: 'P-17',
    pendencia: 'Campo matriz_versao na raiz do pacote',
    situacao:
      'ABERTA — declarativo e não bloqueante nesta versão; implementar junto com a Etapa 1.',
  },
  {
    id: 'P-15',
    pendencia: 'Rastreabilidade V3.4 a emitir',
    situacao: 'ABERTA — correção de "17 regras" para 18 e atualização de referências.',
  },
  {
    id: 'P-01',
    pendencia: 'Stack, banco e hospedagem',
    situacao: 'ABERTA — decisão de engenharia.',
  },
  {
    id: 'P-05',
    pendencia: 'Teto de créditos por execução em produção',
    situacao: 'ABERTA — a definir pelo titular; permanece parâmetro configurável.',
  },
]

/** Etapas do projeto (SDD v1.2, Seção 17.1) — estado declarado pelo documento. */
export interface EtapaSdd {
  etapa: string
  escopo: string
  estado: 'concluída' | 'em andamento' | 'não iniciadas'
}

export const ETAPAS_SDD: EtapaSdd[] = [
  {
    etapa: 'E0',
    escopo: 'Fundação e ambiente de execução',
    estado: 'concluída',
  },
  {
    etapa: 'E2',
    escopo: 'Validador e contrato do pacote',
    estado: 'concluída',
  },
  {
    etapa: 'E3-A',
    escopo: 'Interface e captura de entrada',
    estado: 'em andamento',
  },
  {
    etapa: 'E3-B a E8',
    escopo: 'Interface completa, motor, comparador, governança e operação assistida',
    estado: 'não iniciadas',
  },
]
