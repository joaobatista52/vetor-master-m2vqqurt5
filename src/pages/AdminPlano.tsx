import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RefreshCw, CheckCircle2, XCircle, Clock, Circle, Ban } from 'lucide-react'
import LinhaBaseSdd from '@/components/admin/linha-base-sdd'
import {
  verificarSkills,
  verificarAgente,
  verificarAnexos,
  anexosConformeRegraGravada,
  provarInteresseFundadoras,
  buscarGovernanca,
  type SkillVerificacao,
  type AgenteVerificacao,
  type AnexosSetor,
  type ProvaInteresse,
  type RegistroGovernanca,
  type StatusGovernanca,
} from '@/services/plano-desenvolvimento'

/**
 * /admin/plano — Plano de Desenvolvimento do App.
 * TUDO lido ao vivo do banco: skills, agentes_versoes, setores, leads e — Seções
 * 4 e 5 — a coleção plano_governanca (decisão do titular: nenhum roadmap fixo em
 * código; editar o registro no painel Skip Cloud muda a tela).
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

const SELO_GOVERNANCA: Record<StatusGovernanca, { texto: string; className: string; icone: any }> =
  {
    concluida: { texto: 'Concluída', className: 'bg-green-600', icone: CheckCircle2 },
    em_andamento: { texto: 'Em andamento', className: 'bg-blue-600', icone: Clock },
    bloqueada: { texto: 'Bloqueada', className: 'bg-red-900 text-red-100', icone: Ban },
    pendente: { texto: 'Pendente', className: '', icone: Circle },
  }

const SeloGovernanca = ({ status }: { status: StatusGovernanca }) => {
  const s = SELO_GOVERNANCA[status] || SELO_GOVERNANCA.pendente
  const Icone = s.icone
  return (
    <Badge className={s.className} variant={status === 'pendente' ? 'secondary' : 'default'}>
      <Icone className="w-3 h-3 mr-1" /> {s.texto}
    </Badge>
  )
}

const GrupoEtapas = ({
  titulo,
  itens,
  total,
}: {
  titulo: string
  itens: RegistroGovernanca[]
  total: number
}) => {
  if (itens.length === 0) return null
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
        {titulo} ({itens.length} de {total})
      </p>
      <div className="space-y-3">
        {itens.map((e) => (
          <div key={e.id} className="rounded-[4px] border border-[#24334F] bg-[#111A2E]/60 p-3">
            <div className="flex items-start gap-3 flex-wrap">
              <div className="flex-1 min-w-[220px]">
                <p className="text-sm font-medium">{e.titulo}</p>
                {e.descricao && <p className="text-xs text-muted-foreground">{e.descricao}</p>}
                {e.detalhes?.provas && (
                  <ul className="list-disc list-inside text-xs text-muted-foreground mt-1 space-y-0.5">
                    {e.detalhes.provas.map((p: string, i: number) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {formatarDataEvento(e.dataEvento)
                    ? `Data do evento: ${formatarDataEvento(e.dataEvento)} • `
                    : ''}
                  atualizado em {formatarDataEvento(e.atualizadaEm) || e.atualizadaEm}
                </p>
              </div>
              <SeloGovernanca status={e.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const formatarDataEvento = (iso: string) => {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  return d.toLocaleDateString('pt-BR')
}

export default function AdminPlano() {
  const [skills, setSkills] = useState<SkillVerificacao | null>(null)
  const [agente, setAgente] = useState<AgenteVerificacao | null>(null)
  const [anexos, setAnexos] = useState<AnexosSetor[] | null>(null)
  const [provas, setProvas] = useState<ProvaInteresse[] | null>(null)
  const [governanca, setGovernanca] = useState<RegistroGovernanca[] | null>(null)
  const [governancaErro, setGovernancaErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)

  const carregar = async () => {
    setCarregando(true)
    const [s, a, an, p, g] = await Promise.all([
      verificarSkills(),
      verificarAgente(),
      verificarAnexos(),
      provarInteresseFundadoras(),
      buscarGovernanca(),
    ])
    setSkills(s)
    setAgente(a)
    setAnexos(an)
    setProvas(p)
    setGovernanca(g.registros)
    setGovernancaErro(g.erro)
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  const anexosOk = anexosConformeRegraGravada(anexos)

  // Governança: dívida = registro cujo título começa com "Dívida:"; demais = etapas.
  const etapas = (governanca || []).filter((r) => !r.titulo.toLowerCase().startsWith('dívida:'))
  const dividas = (governanca || []).filter((r) => r.titulo.toLowerCase().startsWith('dívida:'))
  const ordem = (a: RegistroGovernanca, b: RegistroGovernanca) => (a.ordem || 0) - (b.ordem || 0)
  const etapasRealizadas = etapas.filter((e) => e.status === 'concluida').sort(ordem)
  const etapasEmAndamento = etapas
    .filter((e) => e.status === 'em_andamento' || e.status === 'bloqueada')
    .sort(ordem)
  const etapasAFazer = etapas
    .filter((e) => e.status === 'pendente' || e.status === undefined)
    .sort(ordem)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Plano de Desenvolvimento</h1>
          <p className="text-muted-foreground mt-1">
            Status ao vivo do plano do App — verificação automática lida do banco, sem painel
            técnico e sem texto fixo em código.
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
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm">
                    Versão ativa: <strong>{agente?.versaoAtiva || '—'}</strong>
                  </span>
                  {seloStatus(
                    agente?.versaoAtiva.toLowerCase().includes('7.5') ?? false,
                    'V7.5 ativo',
                    'Verificar',
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {agente?.versoes.find((v) => v.ativo)?.titulo || '—'} • lido ao vivo da collection
                  agentes_versoes (campo slug_agente, versão ativa=true).
                </p>
              </div>
            )}
          </div>

          {/* Linha de base SDD — documentos oficiais + matriz de aderência + etapas */}
          <LinhaBaseSdd />
        </CardContent>
      </Card>

      {/* Seção 2 — Selo de anexos (regra gravada) */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle>Seção 2 — Selo de anexos (regra gravada no instrumento)</CardTitle>
            {anexos && seloStatus(anexosOk, 'Regra V7.5 vigente', 'Verificar')}
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3">
            Fonte verdadeira: o texto da regra gravado em
            setores.questionario.instrumento.anexos.regras_vigentes (migration 0139).
          </p>
          {anexos && anexos.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground border-b">
                    <th className="py-2 pr-3">Setor</th>
                    <th className="py-2 pr-3">Grupos</th>
                    <th className="py-2">Regra vigente (gravada)</th>
                  </tr>
                </thead>
                <tbody>
                  {anexos.map((a, i) => (
                    <tr key={i} className="border-b last:border-0">
                      <td className="py-2 pr-3">{a.setor}</td>
                      <td className="py-2 pr-3">
                        {a.grupos.length > 0 ? a.grupos.join(', ') : '—'}
                      </td>
                      <td className="py-2">
                        {a.erro ? (
                          <span className="text-red-400">Erro: {a.erro}</span>
                        ) : (
                          a.regrasVigentes || '—'
                        )}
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

      {/* Seção 4 — Etapas do plano (coleção plano_governanca, ao vivo) */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle>Seção 4 — Etapas do plano</CardTitle>
            <span className="text-xs text-muted-foreground">
              lida ao vivo da coleção plano_governanca (ordem, status, data, detalhes)
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {governancaErro && <p className="text-sm text-red-400">Erro: {governancaErro}</p>}
          {!governancaErro && etapas.length === 0 && !carregando && (
            <p className="text-sm text-muted-foreground">
              Nenhuma etapa em plano_governanca. Cadastre registros (sem "Dívida:" no título) no
              painel Skip Cloud.
            </p>
          )}

          <GrupoEtapas titulo="Concluídas" itens={etapasRealizadas} total={etapas.length} />
          <GrupoEtapas
            titulo="Em andamento / bloqueadas"
            itens={etapasEmAndamento}
            total={etapas.length}
          />
          <GrupoEtapas titulo="A realizar" itens={etapasAFazer} total={etapas.length} />
        </CardContent>
      </Card>

      {/* Seção 5 — Dívidas (coleção plano_governanca, ao vivo) */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle>Seção 5 — Dívidas</CardTitle>
            <span className="text-xs text-muted-foreground">
              lida ao vivo da coleção plano_governanca
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {!governancaErro && dividas.length === 0 && !carregando && (
            <p className="text-sm text-muted-foreground">
              Nenhuma dívida em plano_governanca. Cadastre registros com título começando em
              "Dívida:" no painel Skip Cloud.
            </p>
          )}
          {dividas.map((d) => (
            <div
              key={d.id}
              className="flex items-start gap-3 rounded-[4px] border border-[#24334F] bg-[#111A2E]/60 p-3"
            >
              <div className="flex-1">
                <p className="text-sm font-medium">{d.titulo.replace(/^Dívida:\s*/i, '')}</p>
                {d.descricao && <p className="text-xs text-muted-foreground">{d.descricao}</p>}
                {d.detalhes?.resolucao && (
                  <p className="text-xs text-muted-foreground mt-1">
                    <strong>Resolução:</strong> {d.detalhes.resolucao}
                  </p>
                )}
                {d.detalhes?.bloqueio && (
                  <p className="text-xs text-muted-foreground mt-1">
                    <strong>Bloqueio:</strong> {d.detalhes.bloqueio}
                  </p>
                )}
              </div>
              <SeloGovernanca status={d.status} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
