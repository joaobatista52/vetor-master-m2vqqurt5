import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  RefreshCw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Activity,
  History,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export type PerfilUsuario = 'visitante' | 'lead' | 'assinante_saas' | 'assinante_maas_bespoke'

interface ContextualCtaProps {
  perfil: PerfilUsuario
  className?: string
  origem?: 'resultados' | 'dashboard' | 'app' | 'diagnosticos'
}

/**
 * DIRETRIZ 1 — CTAs CONTEXTUAIS POR PERFIL
 *
 * Regra de ouro:
 * - Um assinante NUNCA vê um CTA que o trata como lead.
 * - Um lead NUNCA vê CTA de assinatura às cegas.
 *
 * Comportamento por perfil:
 * (a) Visitante (não logado): CTA de conversão para questionário/Lista de Prioridade.
 * (b) Lead com diagnóstico pronto: CTA único "Agendar minha Devolutiva Executiva" (nunca "fazer outro diagnóstico").
 * (c) Assinante SaaS: CTA "Atualizar Diagnóstico" apenas onde faz sentido (dashboard), levando ao histórico.
 * (d) Assinante MaaS/Bespoke: igual ao SaaS + indicação do portão de validação humano ativo.
 */
export function ContextualCta({
  perfil,
  className = '',
  origem = 'resultados',
}: ContextualCtaProps) {
  // Rodada 1.5b / Adendo II — origem 'diagnosticos':
  // Lead mantém CTA único de Devolutiva Executiva.
  // Visitante não logado vê CTA para o questionário gratuito.
  // Assinante logado NÃO tem CTA para o questionário público na sua área (Adendo II).
  if (origem === 'diagnosticos' && perfil !== 'lead') {
    if (perfil === 'visitante') {
      return (
        <div className={`flex items-center ${className}`}>
          <Button
            asChild
            className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] shadow-sm font-semibold text-xs h-auto min-h-10 py-1.5 px-4 gap-2"
          >
            <Link to="/questionario" className="text-left">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Diagnóstico Estratégico — R$ 290</span>
              <span className="block w-full text-[10px] font-normal text-white/80 leading-snug">
                Valor creditado na 1ª mensalidade se converter
              </span>
            </Link>
          </Button>
        </div>
      )
    }

    // Assinante logado (SaaS / MaaS / Bespoke)
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Button
          asChild
          className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] shadow-sm font-semibold text-xs h-10 px-4 gap-2"
        >
          <Link to="/diagnosticos">
            <History className="w-3.5 h-3.5" />
            <span>Atualizar Diagnóstico</span>
          </Link>
        </Button>
      </div>
    )
  }

  // (a) Visitante (não logado)
  if (perfil === 'visitante') {
    return (
      <div
        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${className}`}
      >
        <Button
          asChild
          className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] shadow-sm font-semibold text-xs h-auto min-h-10 py-1.5 px-4 gap-1.5"
        >
          <Link to="/questionario" className="text-left">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Diagnóstico Estratégico — R$ 290</span>
            <span className="block w-full text-[10px] font-normal text-white/80 leading-snug">
              Valor creditado na 1ª mensalidade se converter
            </span>
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="border-[#FF9900] text-[#D97706] hover:bg-[#FF9900]/10 rounded-[4px] text-xs h-10 px-3.5"
        >
          <Link to="/lista-prioridade">Lista de Prioridade</Link>
        </Button>
      </div>
    )
  }

  // (b) Lead com diagnóstico pronto — CTA único
  if (perfil === 'lead') {
    return (
      <div
        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${className}`}
      >
        <Button
          asChild
          className="bg-[#22B14C] hover:bg-[#1E9E43] text-white rounded-[4px] shadow-sm font-semibold text-xs h-10 px-5 gap-2"
        >
          <a
            href="mailto:contato.comercial@vetormaster.com.br?subject=Agendamento%20de%20Devolutiva%20Executiva"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Calendar className="w-4 h-4" />
            <span>Agendar minha Devolutiva Executiva</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </Button>
        <Badge
          variant="outline"
          className="border-[#22B14C]/40 bg-[#22B14C]/10 text-[#1E9E43] text-[11px] font-semibold px-2.5 py-1.5 rounded-[3px] justify-center"
        >
          SLA: Retorno em até 72h úteis
        </Badge>
      </div>
    )
  }

  // (c) Assinante SaaS
  if (perfil === 'assinante_saas') {
    return (
      <div
        className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${className}`}
      >
        <Button
          asChild
          className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] shadow-sm font-semibold text-xs h-10 px-4 gap-2"
        >
          <Link to="/diagnosticos">
            <History className="w-4 h-4" />
            <span>Atualizar Diagnóstico</span>
          </Link>
        </Button>
        <Badge
          variant="outline"
          className="border-[#0066CC]/30 bg-[#0066CC]/5 text-[#0066CC] text-[11px] font-semibold px-2.5 py-1.5 rounded-[3px] justify-center"
        >
          Assinatura SaaS Ativa
        </Badge>
      </div>
    )
  }

  // (d) Assinante MaaS / Bespoke
  return (
    <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 ${className}`}>
      <Button
        asChild
        className="bg-[#0066CC] hover:bg-[#22B14C] text-white rounded-[4px] shadow-sm font-semibold text-xs h-10 px-4 gap-2"
      >
        <Link to="/diagnosticos">
          <History className="w-4 h-4" />
          <span>Atualizar Diagnóstico</span>
        </Link>
      </Button>
      <Badge className="bg-[#3DDC74]/15 text-[#22B14C] border-[#22B14C]/30 text-[10px] font-semibold px-2.5 py-1.5 flex items-center gap-1 justify-center">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>Portão de Validação Humano Ativo (MaaS/Bespoke)</span>
      </Badge>
    </div>
  )
}
