/**
 * F2 · ETAPA A — medição de custo CONFERÍVEL em ia_consumo.
 *
 * Lacuna: o hook dossie_montar_pacote_evento.js (modo CTA) gravava em
 * ia_consumo apenas dia/criado_em/tipo/peso/funcao/lead_id — tokens e custo
 * USD iam somente para logs_auditoria. O titular quer ia_consumo como FONTE
 * da medição de custo, conferível por consulta direta no banco.
 *
 * Esta migration adiciona 3 campos (numéricos, opcionais) a ia_consumo:
 *   - tokens_entrada  (number)
 *   - tokens_saida    (number)
 *   - custo_usd       (number)
 *
 * Padrão da migration 0124 (mesma instância, padrão validado): construtores
 * tipados (NumberField) + col.fields.getByName como guarda idempotente —
 * getByName lança quando o campo não existe. O down() remove os 3 campos
 * (restaurando o estado anterior).
 */
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('ia_consumo')

    if (!col.fields.getByName('tokens_entrada')) {
      col.fields.add(new NumberField({ name: 'tokens_entrada' }))
    }
    if (!col.fields.getByName('tokens_saida')) {
      col.fields.add(new NumberField({ name: 'tokens_saida' }))
    }
    if (!col.fields.getByName('custo_usd')) {
      col.fields.add(new NumberField({ name: 'custo_usd' }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('ia_consumo')
    const nomes = ['tokens_entrada', 'tokens_saida', 'custo_usd']
    for (let i = 0; i < nomes.length; i++) {
      try {
        if (col.fields.getByName(nomes[i])) {
          col.fields.removeByName(nomes[i])
        }
      } catch (_) {
        // campo não existe — nada a remover
      }
    }
    app.save(col)
  },
)
