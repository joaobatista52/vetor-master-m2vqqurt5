import pb from '@/lib/pocketbase/client'

/**
 * Página /admin/plano — Plano de Desenvolvimento do App (V7.5).
 * Leitura em tempo real do banco: verificação automática, não estático.
 * Zero IA, zero gateway, zero migração — somente leitura + estado em constantes.
 */

export interface SkillStatus {
  id: string
  nome: string
  versao: string
  ativo: boolean
  atualizadaEm: string
}

export interface SkillVerificacao {
  skills: SkillStatus[]
  totalAtivas: number
  erro: string | null
}

export interface AgenteVersaoInfo {
  agente: string
  versao: string
  ativo: boolean
  atualizadaEm: string
}

export interface AgenteVerificacao {
  versoes: AgenteVersaoInfo[]
  versaoAtiva: string
  erro: string | null
}

export interface AnexosSetor {
  setor: string
  grupos: string[]
  formatos: string[]
  limiteMb: number
  maxPorCampo: number
  bloqueiaEnvio: boolean
  erro: string | null
}

export interface ProvaInteresse {
  id: string
  nome: string
  status: string
  interesseBruto: string
  interesseRotulado: string
  ok: boolean
  erro: string | null
}

const strDe = (v: any): string => (v === undefined || v === null ? '' : String(v))

/** Lê as skills da collection `skills` (nome, versão, ativo). */
export async function verificarSkills(): Promise<SkillVerificacao> {
  try {
    const recs = await pb.collection('skills').getFullList<any>({ sort: '-updated' })
    const skills: SkillStatus[] = recs.map((r) => ({
      id: r.id,
      nome: strDe(r.nome) || strDe(r.titulo) || r.id,
      versao: strDe(r.versao),
      ativo: !!r.ativo,
      atualizadaEm: strDe(r.updated),
    }))
    return { skills, totalAtivas: skills.filter((s) => s.ativo).length, erro: null }
  } catch (err: any) {
    console.error('Falha ao ler skills:', err)
    return { skills: [], totalAtivas: 0, erro: err?.message || String(err) }
  }
}

/** Lê as versões do agente em `agentes_versoes` (deve mostrar V7.5 ativo). */
export async function verificarAgente(): Promise<AgenteVerificacao> {
  try {
    const recs = await pb.collection('agentes_versoes').getFullList<any>({ sort: '-updated' })
    const versoes: AgenteVersaoInfo[] = recs.map((r) => ({
      agente: strDe(r.agente) || strDe(r.nome) || r.id,
      versao: strDe(r.versao),
      ativo: !!r.ativo,
      atualizadaEm: strDe(r.updated),
    }))
    const doAgente = versoes.filter((v) => v.agente.toLowerCase().includes('jbp-gestao-master'))
    const ativas = doAgente.filter((v) => v.ativo)
    return {
      versoes,
      versaoAtiva: ativas[0]?.versao || '—',
      erro: null,
    }
  } catch (err: any) {
    console.error('Falha ao ler agentes_versoes:', err)
    return { versoes: [], versaoAtiva: '—', erro: err?.message || String(err) }
  }
}

/** Lê a regra de anexos (etapa 12) do JSON de setores. */
export async function verificarAnexos(): Promise<AnexosSetor[]> {
  try {
    const recs = await pb.collection('setores').getFullList<any>({ sort: 'nome' })
    const resultado: AnexosSetor[] = []
    for (const r of recs) {
      let q: any = r.questionario
      if (typeof q === 'string') {
        try {
          q = JSON.parse(q)
        } catch (_) {
          q = null
        }
      }
      const anexos = q?.instrumento?.anexos
      if (!anexos || typeof anexos !== 'object') continue
      const grupos = Array.isArray(anexos.grupos)
        ? anexos.grupos.map((g: any) => strDe(g?.titulo ?? g?.nome ?? g))
        : []
      const formatos: string[] = Array.isArray(anexos.formatos) ? anexos.formatos : []
      const limiteMb = Number(anexos.limite_mb ?? anexos.limiteMb ?? 0) || 0
      const maxPorCampo = Number(anexos.max_por_campo ?? anexos.maxPorCampo ?? 0) || 0
      const bloqueiaEnvio = !!anexos.bloqueia_envio
      resultado.push({
        setor: strDe(r.nome) || strDe(r.titulo) || r.id,
        grupos,
        formatos,
        limiteMb,
        maxPorCampo,
        bloqueiaEnvio,
        erro: null,
      })
    }
    return resultado
  } catch (err: any) {
    console.error('Falha ao ler setores (anexos):', err)
    return [
      {
        setor: '—',
        grupos: [],
        formatos: [],
        limiteMb: 0,
        maxPorCampo: 0,
        bloqueiaEnvio: false,
        erro: err?.message || String(err),
      },
    ]
  }
}

/**
 * Prova da coluna Interesse (Seção 3): resolve com a MESMA função
 * interesseDaLead + rotuloNivel usada em /admin/conversoes e /admin/leads.
 */
export async function provarInteresseFundadoras(): Promise<ProvaInteresse[]> {
  const ALVOS = ['beatek', 'trading', 'aurora']
  try {
    const recs = await pb
      .collection('leads')
      .getFullList<any>({ filter: "status = 'lista_espera'", sort: '-created' })
    const { interesseDaLead, rotuloNivel } = await import('@/services/conversoes')
    return recs
      .filter((l) => {
        const alvo = `${strDe(l.razao_social)} ${strDe(l.nome_completo)}`.toLowerCase()
        return ALVOS.some((k) => alvo.includes(k))
      })
      .map((l) => {
        const bruto = interesseDaLead(l)
        const rotulado = rotuloNivel(bruto)
        return {
          id: l.id,
          nome: strDe(l.razao_social) || strDe(l.nome_completo) || l.id,
          status: strDe(l.status),
          interesseBruto: bruto,
          interesseRotulado: rotulado,
          ok: rotulado.includes('SaaS Puro'),
          erro: null,
        }
      })
  } catch (err: any) {
    console.error('Falha na prova de interesse:', err)
    return [
      {
        id: '—',
        nome: '—',
        status: '—',
        interesseBruto: '',
        interesseRotulado: '',
        ok: false,
        erro: err?.message || String(err),
      },
    ]
  }
}
