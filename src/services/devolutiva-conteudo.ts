import pb from '@/lib/pocketbase/client'

/**
 * TELA DA DEVOLUTIVA — apresentação de conversão (decisão do titular).
 *
 * A devolutiva como apresentação é o CONTEÚDO DO CTA da própria lead
 * (pacote tipo_pacote='cta' em pacotes_v2, schema 2.0), para os 3 níveis
 * (SaaS Puro, MaaS Híbrido, Bespoke CaaS), em modo MISTO: o CTA é a base e
 * o consultor pode editar/enricher por cima (camada editável gravada em
 * `devolutiva_conteudo`, migration 0219). O Consultor Digital (chat) NÃO
 * entra nesta tela — volta depois, na devolutiva do nível SaaS Puro.
 */

export interface BlocoDevolutiva {
  id: string
  titulo: string
  texto: string
}

export interface PacoteCtaLead {
  id: string
  tipo_pacote: string
  nivel: string
  blocos: BlocoDevolutiva[]
  raiz: Record<string, any> | null
  /** Payload completo do pacote (raiz + cta) — base da detecção de esqueleto. */
  payload?: Record<string, any> | null
}

export interface ConteudoEditavelRecord {
  id: string
  lead: string
  campos: Record<string, string>
  nota_geral: string
  updated?: string
}

/** Texto de um valor qualquer do payload (string, array ou objeto). */
function textoDeValor(v: any): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v.trim()
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (Array.isArray(v)) {
    const partes = v.map((it) => textoDeValor(it)).filter(Boolean)
    // Arrays de objetos exibem cada item como "titulo — descrição", quando der
    if (partes.length && typeof v[0] === 'object') {
      return v
        .map((it: any) => {
          if (!it || typeof it !== 'object') return textoDeValor(it)
          const t = it.titulo || it.titulo_projeto || it.titulo_plano || it.texto || ''
          const d = it.descricao || it.escopo || it.texto || it.justificativa || it.observacao || ''
          const rotulo = it.rotulo || it.fase_titulo || ''
          const titulo = t || rotulo
          if (titulo && d && d !== titulo) return `• ${titulo} — ${d}`
          if (titulo) return `• ${titulo}`
          return d ? `• ${d}` : ''
        })
        .filter(Boolean)
        .join('\n')
    }
    return partes.join('\n')
  }
  if (typeof v === 'object') {
    // Objetos com "fonte" (padrão do Expert: cada afirmação com fonte por
    // pergunta) e com "valor/origem/leitura" (vazamentos/indicadores) ficam
    // legíveis na camada cliente — sem jargão interno.
    if (v.fonte || v.origem || v.valor_estimado || v.valor || v.leitura || v.periodo) {
      const linhaFonte = v.fonte ? ` (fonte: ${v.fonte})` : ''
      const partes: string[] = []
      if (v.titulo) partes.push(String(v.titulo))
      const corpo =
        [
          v.texto,
          v.valor_estimado ? `valor: ${v.valor_estimado}` : '',
          v.origem && v.origem !== v.titulo ? `origem: ${v.origem}` : '',
          v.valor ? `valor: ${v.valor}` : '',
          v.periodo ? `período: ${v.periodo}` : '',
          v.leitura,
        ]
          .filter(Boolean)
          .join(' | ') || ''
      return corpo
        ? `${partes.join(' ')}${partes.length ? ' — ' : ''}${corpo}${linhaFonte}`.trim()
        : `${partes.join(' ')}${linhaFonte}`.trim()
    }
    return ''
  }
  return ''
}

/**
 * Torna um título de bloco legível a partir da chave técnica
 * ("pilar_3_abismo" → "Pilar 3 abismo").
 */
function tituloDeChave(chave: string): string {
  return chave
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim()
}

const TITULOS_AMIGAVEIS: Record<string, string> = {
  micro_epifanias: 'Micro-epifanias — o que os números dizem',
  vazamentos_financeiros: 'Vazamentos financeiros identificados',
  indicadores: 'Indicadores-chave da operação',
  proposta_reuniao_45min: 'Proposta da reunião de 45 minutos',
  complemento_escopo: 'O que este diagnóstico não mede (declarado)',
  ponto_de_atencao: 'Ponto de atenção',
  leitura_executiva: 'Leitura executiva',
}

const CHAVES_IGNORADAS = new Set([
  'ok',
  'ia',
  'duracao_ms',
  'codigo_erro',
  'motivo',
  'raiz',
  'nao_trafega',
  'payload',
])

/**
 * Normaliza o payload do pacote CTA numa lista de blocos (titulo + texto),
 * ordem estável (chaves ordenadas) — a apresentação da devolutiva.
 */
export function blocosDoPacoteCta(payload: Record<string, any> | null): BlocoDevolutiva[] {
  if (!payload || typeof payload !== 'object') return []
  const blocos: BlocoDevolutiva[] = []

  const empurra = (id: string, titulo: string, texto: string) => {
    if (!texto.trim()) return
    blocos.push({ id, titulo, texto })
  }

  // 1) Raiz: metadados do pacote (tipo, nível, parte) — cabeçalho da tela
  const raiz = payload.raiz && typeof payload.raiz === 'object' ? payload.raiz : null
  if (raiz) {
    const linhas: string[] = []
    const nivel = textoDeValor(raiz.nivel_profundidade || raiz.nivel)
    if (nivel) linhas.push(`Nível: ${nivel}`)
    const parte = textoDeValor(raiz.parte)
    if (parte) linhas.push(`Parte: ${parte}`)
    const setor = textoDeValor(raiz.setor)
    if (setor) linhas.push(`Setor: ${setor}`)
    const protocolo = textoDeValor(raiz.protocolo)
    if (protocolo) linhas.push(`Protocolo: ${protocolo}`)
    empurra('_cabecalho', 'Resumo do diagnóstico', linhas.join('\n'))
  }

  // 2) Demais chaves do payload: cada uma vira um bloco (texto agregado)
  // ORDEM CANÔNICA do CTA (leitura → epifanias → vazamentos → indicadores →
  // proposta → escopo → atenção) — igual ao padrão do Expert.
  const ORDEM_CTA = [
    'cta.leitura_executiva',
    'cta.micro_epifanias',
    'cta.vazamentos_financeiros',
    'cta.indicadores',
    'cta.proposta_reuniao_45min',
    'cta.complemento_escopo',
    'cta.ponto_de_atencao',
  ]
  const ctaPayload = payload.cta && typeof payload.cta === 'object' ? payload.cta : null
  if (ctaPayload) {
    for (const chave of ORDEM_CTA) {
      const sub = chave.split('.')[1]
      if (!CHAVES_IGNORADAS.has(sub) && ctaPayload[sub] !== undefined && ctaPayload[sub] !== null) {
        empurra(chave, TITULOS_AMIGAVEIS[sub] || tituloDeChave(sub), textoDeValor(ctaPayload[sub]))
      }
    }
    // sub-blocos não previstos no ORDEM_CTA (defensivo, mesmo padrão do genérico)
    Object.keys(ctaPayload)
      .filter((sk) => !ORDEM_CTA.some((c) => c.endsWith('.' + sk)) && !CHAVES_IGNORADAS.has(sk))
      .sort()
      .forEach((sk) => {
        const txt = textoDeValor(ctaPayload[sk])
        empurra(`cta.${sk}`, TITULOS_AMIGAVEIS[sk] || tituloDeChave(sk), txt)
      })
    if (blocos.length) return blocos // CTA IA (ou determinístico) encontrado
  }

  Object.keys(payload)
    .filter((k) => !CHAVES_IGNORADAS.has(k))
    .sort()
    .forEach((k) => {
      const conteudo = payload[k]
      if (conteudo === null || conteudo === undefined) return
      if (typeof conteudo === 'object' && !Array.isArray(conteudo)) {
        // Objeto: cada subchave vira um sub-bloco "k.subchave"
        const subs = Object.keys(conteudo)
          .filter((sk) => !CHAVES_IGNORADAS.has(sk))
          .sort()
        subs.forEach((sk) => {
          const txt = textoDeValor(conteudo[sk])
          empurra(`${k}.${sk}`, tituloDeChave(sk), txt)
        })
        if (!subs.length) {
          const txt = textoDeValor(conteudo)
          empurra(k, tituloDeChave(k), txt)
        }
      } else {
        const txt = textoDeValor(conteudo)
        empurra(k, tituloDeChave(k), txt)
      }
    })

  return blocos
}

/**
 * Busca o pacote CTA da lead (tipo_pacote='cta', mais recente por updated).
 * O pacote completo (pré/pós-conversão) NÃO entra aqui — é outra montagem.
 */
export async function getPacoteCtaDaLead(leadId: string): Promise<PacoteCtaLead | null> {
  if (!leadId) return null
  try {
    const recs = await pb.collection('pacotes_v2').getList(1, 20, {
      filter: `lead = "${leadId}"`,
      sort: '-updated',
    })
    for (const rec of recs.items) {
      let payload: any = (rec as any).payload
      if (typeof payload === 'string') {
        try {
          payload = JSON.parse(payload)
        } catch (_) {
          payload = null
        }
      }
      const raiz = payload?.raiz || {}
      const tipo = String(raiz.tipo_pacote || '').toLowerCase()
      if (tipo !== 'cta') continue
      return {
        id: rec.id,
        tipo_pacote: raiz.tipo_pacote || 'cta',
        nivel: String(raiz.nivel_profundidade || raiz.nivel || ''),
        blocos: blocosDoPacoteCta(payload),
        raiz,
        payload,
      }
    }
    return null
  } catch (err) {
    console.error('Falha ao buscar pacote CTA da lead:', err)
    return null
  }
}

/** Busca a camada editável gravada da lead (modo misto). */
export async function getConteudoEditavel(leadId: string): Promise<ConteudoEditavelRecord | null> {
  try {
    const rec = await pb.collection('devolutiva_conteudo').getFirstListItem(`lead = "${leadId}"`)
    return {
      id: rec.id,
      lead: rec.lead,
      campos: (rec as any).campos || {},
      nota_geral: (rec as any).nota_geral || '',
      updated: rec.updated,
    }
  } catch (_) {
    return null
  }
}

/** Grava (create ou update) a camada editável da lead — admin/consultor. */
export async function salvarConteudoEditavel(params: {
  leadId: string
  campos: Record<string, string>
  notaGeral: string
  registroId?: string | null
}): Promise<ConteudoEditavelRecord | null> {
  try {
    const body = {
      lead: params.leadId,
      campos: params.campos,
      nota_geral: params.notaGeral,
      atualizado_por: pb.authStore.record?.id || undefined,
    }
    const rec = params.registroId
      ? await pb.collection('devolutiva_conteudo').update(params.registroId, body)
      : await pb.collection('devolutiva_conteudo').create(body)
    return {
      id: rec.id,
      lead: rec.lead,
      campos: (rec as any).campos || {},
      nota_geral: (rec as any).nota_geral || '',
      updated: rec.updated,
    }
  } catch (err) {
    console.error('Falha ao salvar conteúdo editável da devolutiva:', err)
    return null
  }
}
