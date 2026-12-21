migrate(
  (app) => {
    // ETAPAS FUTURAS do plano de desenvolvimento — recuperadas do conteúdo
    // original de src/data/plano-desenvolvimento.ts (apagado na v0.0.366).
    // Idempotente: pula a etapa que já existir com o mesmo titulo.
    const colecao = app.findCollectionByNameOrId('plano_governanca')

    const etapas = [
      {
        titulo: 'Fase 2-A — Devolutiva de conversão (bloco CTA ao vivo)',
        descricao:
          'Roda a devolutiva real de conversão (bloco CTA) com uma lead de teste elegível, provando ia_consumo e teaser_protegido ponta a ponta em produção.',
        detalhes: {
          tipo: 'etapa',
          fase: 'Fase 2',
          provas: [
            'pacotes_v2 com registro da lead de teste, tipo_pacote=cta',
            'ia_consumo com funcao=fase2_etapa_a.bloco_cta (crédito medido)',
            'logs_auditoria com CTA_IA_EXECUTADO_F2_ETAPA_A',
          ],
        },
        ordem: 110,
      },
      {
        titulo: 'Fase 2-B — Autorização de documentos da devolutiva',
        descricao:
          'Exercitar o portão autorizacao_devolutiva na devolutiva real: solicitação de documentos faltantes (os 3 financeiros recomendados), recebimento e vínculo à lead.',
        detalhes: {
          tipo: 'etapa',
          fase: 'Fase 2',
          provas: [
            'lead com autorizacao_devolutiva gravada após devolutiva',
            'balanço, DRE e fluxo de caixa obtidos quando faltantes (regra 14/12/26)',
          ],
        },
        ordem: 120,
      },
      {
        titulo: 'Fase 2-C — Pacote completo pós-conversão (Parte B)',
        descricao:
          'Após conversão de nível fechado, rodar o pacote completo com Parte B (projetos, planos 5W2H, etapas, OKRs, Hoshin, rituais) validado pelas 16 regras.',
        detalhes: {
          tipo: 'etapa',
          fase: 'Fase 2',
          provas: [
            'pacotes_v2 com tipo_pacote=completo e status_validacao=valido',
            'projetos_e_planos emitido (R12 atendida)',
          ],
        },
        ordem: 130,
      },
      {
        titulo: 'Fase 3 — Fases 2 a 8 do framework por devolutiva',
        descricao:
          'Produzir as fases seguintes do Master Framework (Foresight, Estratégia, Capacidade, Execução/Roadmap, Validação Financeira, Governança, Inovação) por lead convertida.',
        detalhes: {
          tipo: 'etapa',
          fase: 'Fase 3',
          provas: ['diagnostico_fases preenchido por fase, com versão V7.5'],
        },
        ordem: 140,
      },
      {
        titulo: 'Fase 4 — Cobrança e cadência de parceiros',
        descricao:
          'Fase 1 manual sem gateway validada; automação da cobrança pós-Fase 2 (Asaas ideal, Stripe descartado) e cadência D+3/D+10/D+25 do parceiro com origem_parceiro para comissão.',
        detalhes: {
          tipo: 'etapa',
          fase: 'Fase 4',
          provas: [
            'pagamentos com registro real de cobrança',
            'cadencia_nutricao_leads com disparos D+3/D+10/D+25 do parceiro',
          ],
        },
        ordem: 150,
      },
    ]

    for (const e of etapas) {
      let jaExiste = false
      try {
        app.findFirstRecordByFilter(colecao, 'titulo = {:titulo}', { titulo: e.titulo })
        jaExiste = true
      } catch (err) {}
      if (jaExiste) continue

      const rec = new Record(colecao)
      rec.set('titulo', e.titulo)
      rec.set('descricao', e.descricao)
      rec.set('status', 'pendente')
      rec.set('data_evento', '')
      rec.set('ordem', e.ordem)
      rec.set('detalhes', e.detalhes)
      app.save(rec)
    }
  },
  (app) => {
    // DOWN idempotente: remove apenas as etapas futuras inseridas pelo UP.
    const colecao = app.findCollectionByNameOrId('plano_governanca')
    const titulos = [
      'Fase 2-A — Devolutiva de conversão (bloco CTA ao vivo)',
      'Fase 2-B — Autorização de documentos da devolutiva',
      'Fase 2-C — Pacote completo pós-conversão (Parte B)',
      'Fase 3 — Fases 2 a 8 do framework por devolutiva',
      'Fase 4 — Cobrança e cadência de parceiros',
    ]
    for (const t of titulos) {
      try {
        const rec = app.findFirstRecordByFilter(colecao, 'titulo = {:titulo}', { titulo: t })
        if (rec) app.delete(rec)
      } catch (e) {}
    }
  },
)
