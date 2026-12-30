import { Badge } from '@/components/ui/badge'
import { CheckCircle2, XCircle, AlertTriangle, Download, FileText } from 'lucide-react'
import {
  DOCS_LINHA_BASE_SDD,
  MATRIZ_ADERENCIA_SDD,
  PENDENCIAS_SDD,
  ETAPAS_SDD,
  type RegraAderencia,
  type EtapaSdd,
} from '@/services/docs-linha-base-sdd'

/**
 * Bloco "Linha de base SDD" da Seção 1 do /admin/plano (Admin → Plano de
 * Desenvolvimento — Alinhamento V7.5): documentos oficiais para consulta
 * + matriz de aderência das 18 regras + etapas e dívida, no estado declarado
 * pelo SDD v1.2 (30/12/2026).
 */

const SELO_ESTADO: Record<
  RegraAderencia['estado'],
  { texto: string; className: string; icone: any }
> = {
  'implementada e provada': {
    texto: 'Implementada e provada',
    className: 'bg-green-600',
    icone: CheckCircle2,
  },
  'provada nos dois sentidos': {
    texto: 'Provada nos dois sentidos',
    className: 'bg-green-600',
    icone: CheckCircle2,
  },
  tolerável: {
    texto: 'Tolerável',
    className: 'bg-blue-600',
    icone: CheckCircle2,
  },
  parcial: {
    texto: 'Parcial',
    className: 'bg-yellow-600',
    icone: AlertTriangle,
  },
  ausente: {
    texto: 'Ausente',
    className: 'bg-red-900 text-red-100',
    icone: XCircle,
  },
}

const ETAPA_SELO: Record<EtapaSdd['estado'], { texto: string; className: string }> = {
  concluída: { texto: 'Concluída', className: 'bg-green-600' },
  'em andamento': { texto: 'Em andamento', className: 'bg-blue-600' },
  'não iniciadas': { texto: 'Não iniciadas', className: '' },
}

export default function LinhaBaseSdd() {
  return (
    <div className="border-t pt-4 mt-4 space-y-5">
      <div>
        <h3 className="text-sm font-semibold mb-1">Linha de base SDD</h3>
        <p className="text-xs text-muted-foreground">
          Documentos oficiais do método, para consulta interna e documentação versionada do projeto
          — SDD v1.2 de 30/12/2026 (que substitui a v1.1), Comando 0 V2.5.0 e Skill Roteiro V2.5,
          ambos de 30/12/2026.
        </p>
      </div>

      {/* Documentos disponíveis para consulta */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Documentos (DOCX, clique para baixar)
        </p>
        <div className="space-y-2">
          {DOCS_LINHA_BASE_SDD.map((d) => (
            <a
              key={d.versao + d.documento}
              href={d.url}
              download={d.nome + '.docx'}
              className="flex items-start gap-3 rounded-[4px] border border-[#24334F] bg-[#111A2E]/60 p-3 hover:bg-[#16213B] transition-colors"
            >
              <FileText className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium break-words">{d.nome}</p>
                <p className="text-xs text-muted-foreground">
                  {d.documento} • versão {d.versao} • {d.data} • {d.observacao}
                </p>
              </div>
              <Download className="w-4 h-4 shrink-0 mt-0.5 text-muted-foreground" />
            </a>
          ))}
        </div>
      </div>

      {/* Matriz de aderência das 18 regras (SDD v1.2, Seção 15.3) */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Matriz de aderência das 18 regras (Seção 15.3 do SDD v1.2)
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted-foreground border-b">
                <th className="py-2 pr-3">Regra</th>
                <th className="py-2 pr-3">Estado</th>
                <th className="py-2">Observação</th>
              </tr>
            </thead>
            <tbody>
              {MATRIZ_ADERENCIA_SDD.map((r) => {
                const s = SELO_ESTADO[r.estado]
                const Icone = s.icone
                return (
                  <tr key={r.regra} className="border-b last:border-0">
                    <td className="py-2 pr-3 font-medium">{r.regra}</td>
                    <td className="py-2 pr-3">
                      <Badge
                        className={s.className}
                        variant={r.estado === 'ausente' ? 'destructive' : 'default'}
                      >
                        <Icone className="w-3 h-3 mr-1" /> {s.texto}
                      </Badge>
                    </td>
                    <td className="py-2">{r.observacao}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Pendentes também declaradas pelo SDD: ampliação da R10, verificação de marco fora da
          janela da onda, cenário duplo com piso e teto e verificação da leitura financeira de
          trading.
        </p>
      </div>

      {/* Etapas (Seção 17.1) e dívida P-16 (Seção 18) */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Etapas do projeto (Seção 17.1 do SDD v1.2)
        </p>
        <div className="space-y-2">
          {ETAPAS_SDD.map((e) => {
            const s = ETAPA_SELO[e.estado]
            return (
              <div
                key={e.etapa}
                className="flex items-start gap-3 rounded-[4px] border border-[#24334F] bg-[#111A2E]/60 p-3"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {e.etapa} — {e.escopo}
                  </p>
                </div>
                <Badge
                  className={s.className}
                  variant={e.estado === 'não iniciadas' ? 'secondary' : 'default'}
                >
                  {s.texto}
                </Badge>
              </div>
            )
          })}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
          Dívida declarada (Seção 18 do SDD v1.2)
        </p>
        <div className="space-y-2">
          {PENDENCIAS_SDD.map((p) => (
            <div key={p.id} className="rounded-[4px] border border-[#24334F] bg-[#111A2E]/60 p-3">
              <p className="text-sm font-medium">
                {p.id} — {p.pendencia}
              </p>
              <p className="text-xs text-muted-foreground">{p.situacao}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
