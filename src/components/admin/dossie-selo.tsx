import React from 'react'
import { Badge } from '@/components/ui/badge'
import { ShieldCheck, FileWarning, Lock, Unlock } from 'lucide-react'
import type { LeadRecord } from '@/services/site-leads-sync'

/**
 * Selo de versão do dossiê (Rev.2 do Formato 1) — PARTE 2-B (somente frontend).
 *
 * O selo vem do CABEÇALHO do bloco `secoes` gravado em `dados_completos` do dossiê
 * (campos `instrumento_versao` e `instrumento_hash` — um fato, uma declaração).
 * Dossiê sem esse cabeçalho = documento antigo (legado).
 * Nenhum dado é alterado aqui: apenas leitura para exibição.
 */

export interface SeloDossie {
  instrumento_versao: string
  instrumento_hash: string
}

export interface EstadoPortaoCta {
  /** true = lead qualificada para a provocação pré-conversão (portão aberto) */
  qualificada: boolean
  /** Explicação em linguagem de negócio do motivo do estado */
  motivo: string
  /** true quando a qualificação veio via regra de legado (FORMATO1_LEGADO) */
  viaLegado: boolean
}

/**
 * Extrai o selo (versão + código único) do cabeçalho do bloco `secoes` do dossiê.
 * Aceita variações de aninhamento produzidas pelos hooks Rev.2
 * (`dados_completos.secoes.cabecalho` ou `dados_completos.cabecalho`).
 * Retorna null quando não há cabeçalho com os dois campos -> dossiê legado.
 */
export function extrairSeloDossie(dadosCompletos?: Record<string, any> | null): SeloDossie | null {
  if (!dadosCompletos || typeof dadosCompletos !== 'object') return null
  const secoes = (dadosCompletos.secoes || {}) as Record<string, any>
  const candidatos = [secoes.cabecalho, secoes.header, dadosCompletos.cabecalho]
  for (const cand of candidatos) {
    if (cand && typeof cand === 'object') {
      const versao = cand.instrumento_versao
      const hash = cand.instrumento_hash
      if (typeof versao === 'string' && versao.trim() && typeof hash === 'string' && hash.trim()) {
        return { instrumento_versao: versao.trim(), instrumento_hash: hash.trim() }
      }
    }
  }
  return null
}

/**
 * Respostas válidas do questionário V7.5: existe ao menos uma resposta registrada
 * no padrão setor_seção_pergunta (ex.: trade_1_1, varejo_2_3).
 */
function temRespostasV75(lead: LeadRecord): boolean {
  const fontes: Record<string, any>[] = []
  if (lead.respostas && typeof lead.respostas === 'object') fontes.push(lead.respostas)
  const dc = lead.dados_completos as Record<string, any> | null | undefined
  if (dc?.respostas && typeof dc.respostas === 'object') fontes.push(dc.respostas)
  const prefixos = [
    'saude',
    'varejo',
    'servicos',
    'trade',
    'trading',
    'facilities',
    'industria',
    'tecnologia',
    'construcao',
    'transporte',
    'educacao',
    'agronegocio',
    'academias',
  ]
  return fontes.some((fonte) =>
    Object.keys(fonte).some((k) => {
      const kk = k.trim().toLowerCase()
      return prefixos.some(
        (p) => kk.startsWith(`${p}_`) && /^\d+_\d+$/.test(kk.slice(p.length + 1)),
      )
    }),
  )
}

/**
 * Estado do portão de qualificação pré-conversão (provocação leve / modo CTA P3).
 * Derivado no frontend a partir dos mesmos dados usados pelos hooks:
 * - respostas válidas do questionário V7.5
 * - lead ainda não processada (sem devolutiva)
 * - dossiê legado qualifica com aviso de legado (FORMATO1_LEGADO), nunca bloqueado
 */
export function calcularEstadoPortaoCta(
  lead: LeadRecord,
  selo: SeloDossie | null,
): EstadoPortaoCta {
  const processada = Boolean(lead.processado_em)
  const temRespostas = temRespostasV75(lead)

  if (processada) {
    return {
      qualificada: false,
      motivo: 'Lead já processada — a provocação pré-conversão é etapa anterior à devolutiva.',
      viaLegado: false,
    }
  }
  if (temRespostas) {
    return {
      qualificada: true,
      motivo: 'Questionário V7.5 com respostas válidas e devolutiva ainda não gerada.',
      viaLegado: false,
    }
  }
  if (selo) {
    return {
      qualificada: false,
      motivo: 'Sem respostas válidas do questionário V7.5 registradas para esta lead.',
      viaLegado: false,
    }
  }
  return {
    qualificada: true,
    motivo:
      'Documento antigo (legado) — qualificação mantida com aviso de rastreabilidade (FORMATO1_LEGADO).',
    viaLegado: true,
  }
}

/** Badge do selo de versão do dossiê; dossiê sem cabeçalho = marcação de legado. */
export function SeloDossieBadge({
  selo,
  className,
}: {
  selo: SeloDossie | null
  className?: string
}) {
  if (selo) {
    return (
      <Badge
        variant="outline"
        title={`Instrumento V7.5 — versão ${selo.instrumento_versao} • código único ${selo.instrumento_hash}`}
        className={
          className ||
          'border-[#5B9DFF]/60 text-[#5B9DFF] bg-[#0066CC]/15 text-xs font-semibold gap-1'
        }
      >
        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
        <span>
          Selo do dossiê: {selo.instrumento_versao} • código {selo.instrumento_hash}
        </span>
      </Badge>
    )
  }
  return (
    <Badge
      variant="outline"
      title="Dossiê sem cabeçalho de instrumento — gerado antes do selo Rev.2"
      className={
        className ||
        'border-[#FF9900]/60 text-[#FFB84D] bg-[#FF9900]/15 text-xs font-semibold gap-1'
      }
    >
      <FileWarning className="w-3.5 h-3.5" aria-hidden="true" />
      <span>Documento antigo (legado)</span>
    </Badge>
  )
}

/** Badge do estado do portão de qualificação pré-conversão (provocação). */
export function PortaoCtaBadge({
  estado,
  className,
}: {
  estado: EstadoPortaoCta
  className?: string
}) {
  const aberto = estado.qualificada
  return (
    <Badge
      variant="outline"
      title={estado.motivo}
      className={
        (className ||
          (aberto
            ? 'border-[#3DDC74]/50 text-[#3DDC74] bg-[#3DDC74]/10'
            : 'border-[#8B98B4]/50 text-[#C7D0E0] bg-[#16213A]')) + ' text-xs font-semibold gap-1'
      }
    >
      {aberto ? (
        <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
      ) : (
        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
      )}
      <span>
        Provocação pré-conversão: {aberto ? 'Qualificada' : 'Não qualificada'}
        {estado.viaLegado ? ' (legado)' : ''}
      </span>
    </Badge>
  )
}
