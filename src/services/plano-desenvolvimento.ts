import pb from '@/lib/pocketbase/client'

/**
 * Página /admin/plano — Plano de Desenvolvimento do App (V7.5).
 * Leitura em tempo real do banco: verificação automática, não estático.
 * Zero IA, zero gateway — somente leitura.
 * Governança (fases/etapas e dívidas) agora vem da coleção `plano_governanca`
 * (decisão do titular: nenhum texto de roadmap em código).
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
  slugAgente: string
  titulo: string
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
  regrasVigentes: string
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

export type StatusGovernanca = 'pendente' | 'em_andamento' | 'concluida' | 'bloqueada'

export interface RegistroGovernanca {
  id: string
  titulo: string
  descricao: string
  status: StatusGovernanca
  dataEvento: string
  ordem: number
  detalhes: Record<string, any> | null
  atualizadaEm: string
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

/** Lê as versões do agente em `agentes_versoes` — identificador real no campo `slug_agente`. */
export async function verificarAgente(): Promise<AgenteVerificacao> {
  try {
    const recs = await pb.collection('agentes_versoes').getFullList<any>({ sort: '-updated' })
    const versoes: AgenteVersaoInfo[] = recs.map((r) => ({
      slugAgente: strDe(r.slug_agente),
      titulo: strDe(r.titulo) || r.id,
      versao: strDe(r.versao),
      ativo: !!r.ativo,
      atualizadaEm: strDe(r.updated),
    }))
    const doAgente = versoes.filter((v) => v.slugAgente.toLowerCase() === 'jbp-gestao-master')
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

/**
 * Lê a regra de anexos (Seção 2) do JSON de setores.
 * Fonte verdadeira: o TEXTO da regra gravada em
 * `setores.questionario.instrumento.anexos.regras_vigentes` (migration 0139):
 * "Word/PDF/Excel, sem imagens, 25 MB por arquivo, 1 arquivo por campo,
 *  sem bloqueio do fluxo (...)". Valida por palavras-chave nesse texto.
 */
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
      resultado.push({
        setor: strDe(r.nome) || strDe(r.titulo) || r.id,
        grupos,
        regrasVigentes: strDe(anexos.regras_vigentes ?? anexos.regrasVigentes),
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
        regrasVigentes: '',
        erro: err?.message || String(err),
      },
    ]
  }
}

/**
 * Validação do selo da Seção 2 pela REGRA GRAVADA (texto é a fonte verdadeira).
 * Exige os pontos da regra V7.5 no texto de cada setor.
 */
export function anexosConformeRegraGravada(anexos: AnexosSetor[] | null): boolean {
  if (!anexos || anexos.length === 0) return false
  const textoOk = (t: string) => {
    const s = t.toLowerCase()
    return (
      s.includes('word') &&
      s.includes('pdf') &&
      s.includes('excel') &&
      s.includes('sem imagens') &&
      s.includes('25 mb') &&
      s.includes('1 arquivo por campo') &&
      s.includes('sem bloqueio')
    )
  }
  return anexos.every((a) => !a.erro && textoOk(a.regrasVigentes))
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

/** Lê a governança (fases/etapas + dívidas) da coleção `plano_governanca`, ao vivo. */
export async function buscarGovernanca(): Promise<{
  registros: RegistroGovernanca[]
  erro: string | null
}> {
  try {
    const recs = await pb.collection('plano_governanca').getFullList<any>({
      sort: 'ordem,-created',
    })
    const registros: RegistroGovernanca[] = recs.map((r) => {
      let d: any = r.detalhes
      if (typeof d === 'string') {
        try {
          d = JSON.parse(d)
        } catch (_) {
          d = null
        }
      }
      return {
        id: r.id,
        titulo: strDe(r.titulo) || r.id,
        descricao: strDe(r.descricao),
        status: (strDe(r.status) || 'pendente') as StatusGovernanca,
        dataEvento: strDe(r.data_evento),
        ordem: Number(r.ordem) || 0,
        detalhes: d && typeof d === 'object' ? d : null,
        atualizadaEm: strDe(r.updated),
      }
    })
    return { registros, erro: null }
  } catch (err: any) {
    console.error('Falha ao ler plano_governanca:', err)
    return { registros: [], erro: err?.message || String(err) }
  }
}
