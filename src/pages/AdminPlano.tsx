import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RefreshCw, CheckCircle2, XCircle, Clock, Circle } from 'lucide-react'
import {
  verificarSkills,
  verificarAgente,
  verificarAnexos,
  provarInteresseFundadoras,
  type SkillVerificacao,
  type AgenteVerificacao,
  type AnexosSetor,
  type ProvaInteresse,
} from '@/services/plano-desenvolvimento'
import { FASES_PLANO, DIVIDAS_ABERTAS, type StatusEtapa } from '@/data/plano-desenvolvimento'

/**
 * /admin/plano — Plano de Desenvolvimento do App.
 * Status AO VIVO do banco (skills, agentes_versoes, setores, leads) — verificação
 * automática, não estático. Estado das fases em constantes simples em código
 * (src/data/plano-desenvolvimento.ts), fáceis de atualizar em rodadas futuras.
 */

const seloStatus = (ok: boolean, okText = 'OK', failText = 'Divergência') =>
  ok ? (
    <Badge className="bg-green-600">
      <CheckCircle2 className="w-3 h-3 mr-1" /> {okText}
    </Badge>
  ) : (
    <Badge variant="destructive">
      <XCircle className="w-3 h-3 mr-1" /> {failText}
    </Badge>
  )

const seloEtapa = (s: StatusEtapa) => {
  if (s === 'concluida')
    return (
      <Badge className="bg-green-600">
        <CheckCircle2 className="w-3 h-3 mr-1" /> Concluída
      </Badge>
    )
  if (s === 'proxima')
    return (
      <Badge className="bg-blue-600">
        <Clock className="w-3 h-3 mr-1" /> Próxima
      </Badge>
    )
  if (s === 'adiada')
    return (
      <Badge variant="outline">
        <Clock className="w-3 h-3 mr-1" /> Adiada
      </Badge>
    )
  return (
    <Badge variant="secondary">
      <Circle className="w-3 h-3 mr-1" /> Pendente
    </Badge>
  )
}

const FORMATOS_OK = ['word', 'pdf', 'excel']

export default function AdminPlano() {
  const [skills, setSkills] = useState<SkillVerificacao | null>(null)
  const [agente, setAgente] = useState<AgenteVerificacao | null>(null)
  const [anexos, setAnexos] = useState<AnexosSetor[] | null>(null)
  const [provas, setProvas] = useState<ProvaInteresse[] | null>(null)
  const [carregando, setCarregando] = useState(true)

  const carregar = async () => {
    setCarregando(true)
    const [s, a, an, p] = await Promise.all([
      verificarSkills(),
      verificarAgente(),
      verificarAnexos(),
      provarInteresseFundadoras(),
    ])
    setSkills(s)
    setAgente(a)
    setAnexos(an)
    setProvas(p)
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  const anexosOk =
    anexos !== null &&
    anexos.length > 0 &&
    anexos.every(
      (a) =>
        !a.erro &&
        a.limiteMb === 25 &&
        a.maxPorCampo === 1 &&
        !a.bloqueiaEnvio &&
        FORMATOS_OK.every((f) => a.formatos.some((x) => x.toLowerCase().includes(f))),
    )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Plano de Desenvolvimento</h1>
          <p className="text-muted-foreground mt-1">
            Status ao vivo do plano do App — verificação automática lida do banco, sem painel
            técnico.
          </p>
        </div>
        <Button variant="outline" onClick={carregar} disabled={carregando}>
          <RefreshCw className={`w-4 h-4 mr-2 ${carregando ? 'animate-spin' : ''}`} />
          Atualizar verificação
        </Button>
      </div>

      {carregando && <p className="text-sm text-muted-foreground">Verificando…</p>}

      {/* Seção 1 — Alinhamento V7.5 */}
      <Card>
        <CardHeader>
          <CardTitle>Seção 1 — Alinhamento V7.5 (skills e System Prompt do agente)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {skills?.erro && (
            <p className="text-sm text-red-400">Erro ao ler skills: {skills.erro}</p>
          )}
          {skills && skills.skills.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="py-2 pr-3">Skill</th>
                    <th className="py-2 pr-3">Versão</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {skills.skills.map((s) => (
                    <tr key={s.id} className="border-b last:border-0">
                      <td className="py-2 pr-3">{s.nome}</td>
                      <td className="py-2 pr-3">{s.versao || '—'}</td>
                      <td className="py-2">
                        {s.ativo ? (
                          <Badge className="bg-green-600">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Ativa
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            <XCircle className="w-3 h-3 mr-1" /> Inativa
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-muted-foreground mt-2">
                {skills.totalAtivas} skill(s) ativa(s) de {skills.skills.length} — esperado: 11
                ativas.
              </p>
            </div>
          ) : (
            !carregando && (
              <p className="text-sm text-muted-foreground">Nenhuma skill encontrada.</p>
            )
          )}
          <div className="border-t pt-4">
            <h3 className="text-sm font-semibold mb-2">
              System Prompt do agente jbp-gestao-master
            </h3>
            {agente?.erro ? (
              <p className="text-sm text-red-400">Erro ao ler agentes_versoes: {agente.erro}</p>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm">Versão ativa:</span>
                <Badge
                  className={
                    agente?.versaoAtiva.includes('7.5') ? 'bg-green-600' : 'variant-destructive'
                  }
                >
                  {agente?.versaoAtiva || '—'}
                </Badge>
                {seloStatus(!!agente?.versaoAtiva.includes('7.5'), 'V7.5 ativo', 'Verificar')}
                <span className="text-xs text-muted-foreground">
                  {agente?.versoes.length || 0} versão(ões) registrada(s) na collection
                  agentes_versoes.
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Seção 2 — Selo de anexos (etapa 12) */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle>Seção 2 — Selo de anexos (etapa 12)</CardTitle>
            {anexos && seloStatus(anexosOk, 'Regra V7.5 vigente', 'Verificar')}
          </div>
        </CardHeader>
        <CardContent>
          {anexos && anexos.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="py-2 pr-3">Setor</th>
                    <th className="py-2 pr-3">Grupos</th>
                    <th className="py-2 pr-3">Formatos</th>
                    <th className="py-2 pr-3">Limite</th>
                    <th className="py-2">Regra</th>
                  </tr>
                </thead>
                <tbody>
                  {anexos.map((a, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pr-3">{a.setor}</td>
                      <td className="py-2 pr-3">
                        {a.grupos.length > 0 ? a.grupos.join(', ') : '—'}
                      </td>
                      <td className="py-2 pr-3">{a.formatos.join(', ') || '—'}</td>
                      <td className="py-2 pr-3">
                        {a.limiteMb > 0 ? `${a.limiteMb} MB por arquivo` : '—'}
                      </td>
                      <td className="py-2">
                        {a.maxPorCampo} arquivo(s) por campo •{' '}
                        {a.bloqueiaEnvio ? 'bloqueia envio' : 'sem bloqueio'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma regra de anexos encontrada em setores.questionario.instrumento.anexos.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Seção 3 — Prova da coluna Interesse */}
      <Card>
        <CardHeader>
          <CardTitle>Seção 3 — Prova da coluna Interesse (leads fundadoras)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-3">
            Interesse resolvido pela MESMA função da coluna Interesse/contratado — deve resultar
            "Plataforma (SaaS Puro)".
          </p>
          {provas && provas.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="py-2 pr-3">Lead</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Interesse resolvido</th>
                    <th className="py-2">Verificação</th>
                  </tr>
                </thead>
                <tbody>
                  {provas.map((p) => (
                    <tr key={p.id} className="border-b last:border-0">
                      <td className="py-2 pr-3">{p.nome}</td>
                      <td className="py-2 pr-3">{p.status || '—'}</td>
                      <td className="py-2 pr-3">{p.interesseRotulado}</td>
                      <td className="py-2">{seloStatus(p.ok, 'SaaS Puro', 'Divergente')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma lead fundadora em lista_espera encontrada.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Seção 4 — Fases do plano */}
      <Card>
        <CardHeader>
          <CardTitle>Seção 4 — Fases do plano</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {FASES_PLANO.map((f) => (
            <div key={f.id}>
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <h3 className="text-sm font-semibold">
                  {f.numero} — {f.titulo}
                </h3>
                {seloEtapa(f.status)}
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {f.etapas.map((e) => (
                  <div
                    key={e.id}
                    className="flex items-start gap-3 rounded-[4px] border border-[#24334F] bg-[#111A2E]/60 p-3"
                  >
                    <div className="flex-1">
                      <p className="text-sm font-medium">{e.titulo}</p>
                      <p className="text-xs text-muted-foreground">{e.descricao}</p>
                    </div>
                    {seloEtapa(e.status)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Seção 5 — Dívidas abertas */}
      <Card>
        <CardHeader>
          <CardTitle>Seção 5 — Dívidas abertas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {DIVIDAS_ABERTAS.map((d) => (
            <div
              key={d.id}
              className="flex items-start gap-3 rounded-[4px] border border-[#24334F] bg-[#111A2E]/60 p-3"
            >
              <div className="flex-1">
                <p className="text-sm font-medium">{d.titulo}</p>
                <p className="text-xs text-muted-foreground">{d.descricao}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  <strong>Motivo:</strong> {d.motivo}
                </p>
              </div>
              {d.status === 'resolvida' ? (
                <Badge className="bg-green-600">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Resolvida
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <Clock className="w-3 h-3 mr-1" /> Pendente
                </Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
