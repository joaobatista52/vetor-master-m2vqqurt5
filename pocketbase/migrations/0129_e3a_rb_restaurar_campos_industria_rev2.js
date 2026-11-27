/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A R-B (rev.2, 27/11/2026) — RESTAURAÇÃO ADITIVA COMPLETA DOS QUATRO CAMPOS
 * da lead de Indústria (id interno 6e8y7ju5owgfpsl, site_lead_id 1i96jjru3fwzv2o).
 *
 * Escopo fechado: SOMENTE esta lead. Nenhuma rota temporária (escrita sem rota,
 * mecanismo autorizado pelo comando, alínea 3: "se a escrita puder ser feita sem
 * rota, declarar o caminho usado"). Aditiva por construção: só escreve campo vazio
 * ou NULL — NUNCA sobrescreve valor existente (mesmo campo preenchido fica intocado).
 * UPDATE em SQL bruto: não dispara evento de modelo (nenhum gatilho de montagem,
 * zero chamada de IA, zero crédito, sem reenvio, sem tocar receptor ou ponte).
 *
 * Fontes (comando R-B, seção 5), declaradas campo a campo:
 *   setor        = "Indústria" — transcrição do nome de anexo da própria lead
 *                  (fonte c): "beatek_contrato_social_2024_autenticada..." / chaves
 *                  industria_* do campo respostas; setor do registro, vazio, era
 *                  exatamente o que o dano apagou.
 *   razao_social = "Beatek Indústria e Comércio de Eletro Eletrônicos Ltda" — fonte (c):
 *                  nome do arquivo em documentacao_adicional da própria lead
 *                  "beatek_cnpj_beatek_industria_e_comercio_de_eletro_eletronicos_ltda_cnpj_...",
 *                  slug transcrito com acentuação restaurada (transcrição de artefato real).
 *   cnpj         = "06.080.542/0001-06" — mesma fonte (c): grupos "06_080_542_0001_06"
 *                  do MESMO nome de arquivo, formatados no padrão CNPJ (transcrição).
 *   email        = NÃO DETERMINADO — nenhuma fonte disponível (registro do Site inacessível;
 *                  respostas sem chave de email; nomes de anexos não contêm email).
 *                  NÃO preenchido. Email não compõe o critério 6.
 *
 * Valores marcados para RECONCILIAÇÃO quando o Site reenviar o payload completo (R-C).
 * Idempotente: sem registro com este id (bases copiadas), o UPDATE não altera nada.
 */

migrate(
  (app) => {
    const ID = '6e8y7ju5owgfpsl'
    const RESTAURACOES = [
      { campo: 'setor', valor: 'Indústria' },
      { campo: 'razao_social', valor: 'Beatek Indústria e Comércio de Eletro Eletrônicos Ltda' },
      { campo: 'cnpj', valor: '06.080.542/0001-06' },
      // email: NÃO DETERMINADO — intencionalmente ausente da lista (fonte (d) do comando).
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
