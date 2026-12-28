/// <reference lib="dom" />
/**
 * 0219 — DEVOLUTIVA: TELA DE CONVERSÃO (conteúdo do CTA + camada editável).
 *
 * Decisão do titular: a devolutiva como apresentação é o CONTEÚDO DO CTA da
 * própria lead (pacote tipo_pacote='cta' em pacotes_v2) para os 3 níveis, em
 * modo MISTO — o CTA é a base e o consultor pode editar/enriquecer por cima.
 *
 * Esta migration:
 *  1. Cria a coleção `devolutiva_conteudo` — camada editável por lead:
 *     campos (JSON com o texto editado por bloco) + nota_geral.
 *  2. Ajusta as regras de leitura de `pacotes_v2`: o usuário-lead também pode
 *     LER o(s) seu(s) próprio(s) pacote(s) (por e-mail), sem poder criar/
 *     alterar nada — a tela da devolutiva renderiza o CTA dele.
 *
 * Beatek e Aurora (dossiês legados) NÃO são tocadas. Regras de coleção de
 * conversão/portão inalteradas.
 *
 * Idempotente: cria só se a coleção não existir; regras são regravadas.
 */
migrate(
  (app) => {
    // ---- 1) Coleção devolutiva_conteudo (camada editável, 1 registro/lead) ----
    let col = null
    try {
      col = app.findCollectionByNameOrId('devolutiva_conteudo')
    } catch (_) {
      col = null
    }
    if (!col) {
      const leads = app.findCollectionByNameOrId('leads')
      const users = app.findCollectionByNameOrId('users')

      const regraDono =
        "(@request.auth.id != '' && @request.auth.email != '' && lead.email = @request.auth.email)"

      col = new Collection({
        name: 'devolutiva_conteudo',
        type: 'base',
        listRule:
          "@request.auth.role = 'admin' || @request.auth.role = 'consultor' || " + regraDono,
        viewRule:
          "@request.auth.role = 'admin' || @request.auth.role = 'consultor' || " + regraDono,
        createRule: "@request.auth.role = 'admin' || @request.auth.role = 'consultor'",
        updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'consultor'",
        deleteRule: "@request.auth.role = 'admin'",
      })

      // Construtores tipados (JSVM descarta `new Field()` genérico no save)
      col.fields.add(
        new RelationField({
          name: 'lead',
          required: true,
          maxSelect: 1,
          cascadeDelete: true,
          collectionId: leads.id,
        }),
      )
      col.fields.add(new JSONField({ name: 'campos', maxSize: 2000000 }))
      col.fields.add(new TextField({ name: 'nota_geral', max: 20000 }))
      col.fields.add(
        new RelationField({
          name: 'atualizado_por',
          maxSelect: 1,
          collectionId: users.id,
        }),
      )
      app.save(col)

      // Índice único por lead (depois do save — convenção do projeto)
      const salvo = app.findCollectionByNameOrId('devolutiva_conteudo')
      salvo.addIndex('idx_devolutiva_conteudo_lead_unico', true, 'lead', '')
      app.save(salvo)
    }

    // ---- 2) pacotes_v2: usuário-lead pode LER o próprio pacote (CTA) ----
    const pacotes = app.findCollectionByNameOrId('pacotes_v2')
    const regraLeituraDonoPacote =
      "(@request.auth.id != '' && @request.auth.email != '' && lead.email = @request.auth.email)"
    pacotes.listRule =
      "@request.auth.role = 'admin' || @request.auth.role = 'consultor' || " +
      regraLeituraDonoPacote
    pacotes.viewRule =
      "@request.auth.role = 'admin' || @request.auth.role = 'consultor' || " +
      regraLeituraDonoPacote
    // create/update/delete permanecem como estavam (null/admin)
    app.save(pacotes)

    const chk = app.findCollectionByNameOrId('pacotes_v2')
    console.log('[0219] pacotes_v2.listRule =', chk.listRule)
    console.log('[0219] devolutiva_conteudo pronta (camada editável por lead)')
  },
  (app) => {
    // Reverte: apaga a coleção nova e volta as regras de pacotes_v2 (0026/E2)
    try {
      const col = app.findCollectionByNameOrId('devolutiva_conteudo')
      app.delete(col)
    } catch (_) {
      // nada a reverter
    }
    const pacotes = app.findCollectionByNameOrId('pacotes_v2')
    pacotes.listRule = "@request.auth.role = 'admin' || @request.auth.role = 'consultor'"
    pacotes.viewRule = "@request.auth.role = 'admin' || @request.auth.role = 'consultor'"
    app.save(pacotes)
  },
)
