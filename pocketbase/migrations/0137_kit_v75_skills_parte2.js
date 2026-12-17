/// <reference path="../../pb_data/types.d.ts" />
// 0137 — Kit V7.5 parte 2/3: importação de 3 skills na collection "skills"
// Fonte de verdade: 3 DOCX anexados pelo titular (11/12/2026 / 31/07/2026).
// 1) Contexto Estratégico Global V7.5 (11/12/2026)
// 2) Instrução de Comando 0 V2.4.0 (11/12/2026)
// 3) Biblioteca Profissional JBP V2.4 (31/07/2026)
// Padrão idêntico ao da migration 0134: upsert por slug com conteúdo integral,
// versão antiga preservada com ativo:false (nada é deletado), idempotente,
// com prova embutida de que cada skill nova ficou ativa.
// Down-migration: reativa as versões antigas e inativa as novas (sem deletar nada).

// @ts-nocheck
/* eslint-disable */

migrate(
  (db) => {
    const NOW = new Date().toISOString().replace('T', ' ')
    const CONTEUDOS = {
      'contexto-estrategico-global-v75': CONTEXTO_GLOBAL_V75,
      'instrucao-comando-0-contrato-saida-v240': COMANDO0_V240,
      'biblioteca-profissional-jbp-v24': BIBLIOTECA_V24,
    }
    let falhas = []

    // ---- upsert das 3 skills (conteúdo integral, fiel) ----
    for (const [slug, conteudo] of Object.entries(CONTEUDOS)) {
      let rec = null
      try {
        rec = db.findFirstRecordByFilter('skills', 'slug = {:slug}', { slug })
      } catch (e) {
        falhas.push('busca skill ' + slug + ': ' + e)
        continue
      }
      const meta = METADADOS[slug]
      if (!rec) {
        const col = db.findCollectionByNameOrId('skills')
        const nova = new Record(col)
        nova.set('slug', slug)
        for (const [k, v] of Object.entries(meta.campos)) nova.set(k, v)
        nova.set('conteudo', conteudo)
        nova.set('ativo', true)
        try {
          db.save(nova)
        } catch (e) {
          falhas.push('criar skill ' + slug + ': ' + e)
        }
      } else {
        // idempotência: se já está ativa com a mesma versão, não reescreve
        const ativa = !!rec.get('ativo')
        const versaoAtual = String(rec.get('versao') || '')
        if (!ativa || versaoAtual !== meta.campos.versao) {
          for (const [k, v] of Object.entries(meta.campos)) rec.set(k, v)
          rec.set('conteudo', conteudo)
          rec.set('ativo', true)
          try {
            db.save(rec)
          } catch (e) {
            falhas.push('atualizar skill ' + slug + ': ' + e)
          }
        }
      }
    }

    // ---- preserva versões antigas com ativo:false (nada deletado) ----
    for (const grupo of Object.values(METADADOS)) {
      for (const slugAntigo of grupo.slugsAntigos) {
        try {
          const antigo = db.findFirstRecordByFilter('skills', 'slug = {:slug}', {
            slug: slugAntigo,
          })
          if (antigo && !!antigo.get('ativo')) {
            antigo.set('ativo', false)
            antigo.set('substituido_por', grupo.slug)
            antigo.set('desativado_em', NOW)
            db.save(antigo)
          }
        } catch (e) {
          falhas.push('desativar ' + slugAntigo + ': ' + e)
        }
      }
    }

    // ---- prova embutida: cada skill nova deve existir ativa com a versão certa ----
    for (const [slug, meta] of Object.entries(METADADOS)) {
      const prova = db.findFirstRecordByFilter(
        'skills',
        'slug = {:slug} && ativo = true && versao = {:versao}',
        { slug: slug, versao: meta.campos.versao },
      )
      if (!prova) {
        throw new Error('0137: prova falhou para skill ' + slug + '; falhas: ' + falhas.join(' | '))
      }
    }
    if (falhas.length > 0) {
      throw new Error('0137: erros parciais na importação: ' + falhas.join(' | '))
    }
  },
  (db) => {
    // down-migration: reativa as antigas, inativa as novas — nada é deletado
    for (const [slug, grupo] of Object.entries(METADADOS)) {
      try {
        const nova = db.findFirstRecordByFilter('skills', 'slug = {:slug}', { slug: slug })
        if (nova) {
          nova.set('ativo', false)
          db.save(nova)
        }
      } catch (e) {}
      for (const slugAntigo of grupo.slugsAntigos) {
        try {
          const antigo = db.findFirstRecordByFilter('skills', 'slug = {:slug}', {
            slug: slugAntigo,
          })
          if (antigo) {
            antigo.set('ativo', true)
            antigo.set('substituido_por', '')
            db.save(antigo)
          }
        } catch (e) {}
      }
    }
  },
)

// metadados das 3 skills — slug, título, versão, data e slugs antigos a preservar
const METADADOS = {
  'contexto-estrategico-global-v75': {
    slug: 'contexto-estrategico-global-v75',
    campos: {
      titulo: 'Contexto Estratégico Global',
      versao: 'V7.5',
      data_documento: '2026-12-11',
      descricao:
        'Template único com bloco setorial parametrizável dos 12 setores. Substitui o Contexto Global V7.3.',
      origem: 'migration-0137',
    },
    slugsAntigos: ['contexto-global-v73', 'contexto-estrategico-global-v73'],
  },
  'instrucao-comando-0-contrato-saida-v240': {
    slug: 'instrucao-comando-0-contrato-saida-v240',
    campos: {
      titulo: 'Instrução de Comando 0 — Contrato de Saída Estruturada',
      versao: 'V2.4.0',
      data_documento: '2026-12-11',
      descricao:
        'Contrato do Pacote V2.0 com as 18 regras de validação. Substitui as versões V2.3.x.',
      origem: 'migration-0137',
    },
    slugsAntigos: [
      'instrucao-comando-0-contrato-saida-v239',
      'instrucao-comando-0-contrato-saida-v238',
      'instrucao-comando-0',
      'instrucao-comando-0-v230',
      'instrucao-comando-0-v231',
      'instrucao-comando-0-v232',
      'instrucao-comando-0-v233',
    ],
  },
  'biblioteca-profissional-jbp-v24': {
    slug: 'biblioteca-profissional-jbp-v24',
    campos: {
      titulo: 'Biblioteca Profissional JBP',
      versao: 'V2.4',
      data_documento: '2026-07-31',
      descricao: 'Catálogo de 138 obras em 8 áreas.',
      origem: 'migration-0137',
    },
    slugsAntigos: ['biblioteca-profissional-jbp', 'biblioteca-v24', 'biblioteca-profissional'],
  },
}
