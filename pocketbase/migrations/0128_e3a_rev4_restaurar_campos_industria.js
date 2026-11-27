/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A rev.4 — RESTAURAÇÃO ADITIVA DE CAMPOS DA LEAD DE INDÚSTRIA (6e8y7ju5owgfpsl)
 *
 * Campos apagados pelo reenvio parcial da rodada anterior (dano, sem cópia).
 * Regra ADITIVA: só preenche campo vazio; NUNCA sobrescreve valor existente.
 * Fontes declaradas:
 *   setor        = "Indústria" — valor esperado declarado pelo titular no comando
 *                  (coerente com as 59 chaves industria_* de respostas).
 *   razao_social = "Beatek Indústria e Comércio de Eletro Eletrônicos Ltda" —
 *                  fonte (c): nome do arquivo em documentacao_adicional da própria lead
 *                  ("beatek_cnpj_beatek_industria_e_comercio_de_eletro_eletronicos_ltda_cnpj_..."),
 *                  slug transcrito com acentuação restaurada.
 *   cnpj         = "06.080.542/0001-06" — mesma fonte (c): grupos 06_080_542_0001_06 do
 *                  mesmo nome de arquivo, formatados no padrão CNPJ.
 *   email        = NÃO DETERMINADO — sem fonte; NÃO preenchido nesta migration.
 *
 * UPDATE em SQL bruto: não dispara eventos de modelo (nenhum gatilho de montagem).
 * Idempotente: sem registro com este id (bases copiadas) o UPDATE não altera nada.
 */

migrate(
  (app) => {
    const ID = '6e8y7ju5owgfpsl'
    const RESTAURACOES = [
      { campo: 'setor', valor: 'Indústria' },
      { campo: 'razao_social', valor: 'Beatek Indústria e Comércio de Eletro Eletrônicos Ltda' },
      { campo: 'cnpj', valor: '06.080.542/0001-06' },
    ]
    for (let i = 0; i < RESTAURACOES.length; i++) {
      const c = RESTAURACOES[i]
      app
        .db()
        .newQuery(
          'UPDATE leads SET ' +
            c.campo +
            " = '" +
            c.valor +
            "' WHERE id = '" +
            ID +
            "' AND (" +
            c.campo +
            ' IS NULL OR ' +
            c.campo +
            " = '')",
        )
        .execute()
    }
  },
  (app) => {
    // Restauração de dado não se desfaz por migration (reverter apagaria o dado restaurado).
  },
)
