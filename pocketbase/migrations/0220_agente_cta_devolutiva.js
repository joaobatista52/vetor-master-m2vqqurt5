/// <reference path="../pb_data/types.d.ts" />

/**
 * PILOTO APROVADO PELO TITULAR — agente nativo Skip Cloud que gera o CTA real
 * da devolutiva pré-conversão (padrão do Expert: micro-epifanias com fonte por
 * afirmação, vazamentos financeiros quantificados, indicadores 2023–2025,
 * proposta da reunião de 45 minutos e complemento de escopo declarado).
 *
 * Fronteira (decisão do titular): o pacote CTA é APENAS o Bloco CTA
 * pré-conversão (objetivo: conversão na reunião de 45 min). NUNCA o
 * processamento completo (Fases 2–8, Bloco Solução, Plano Diretor) — isso só
 * ocorre pós-conversão e 1ª parcela, conforme o nível fechado da lead.
 *
 * O agente é DEFINIDO aqui (migration, nunca hand-roll de chat endpoint) e
 * CONSUMIDO pela rota POST /backend/v1/dossie/montar-pacote (hook
 * dossie_formato1.js) — o agente recebe as respostas do questionário da lead
 * (dados_completos FORMATO 1) e devolve o CTA no padrão do Expert.
 *
 * REGRAS DE GERAÇÃO gravadas no prompt do agente (do método do titular):
 *   - toda afirmação com fonte (id da pergunta do questionário, ex. saude_x_y);
 *   - dado ausente = "[REQUER VERIFICAÇÃO]" — nunca inventar;
 *   - VEDADO citar versões (V7.2/V7.5 etc.) no conteúdo visível à lead;
 *   - VEDADO termos metodológicos internos na camada cliente.
 */

migrate(
  (app) => {
    $ai.agents.define(app, {
      slug: 'cta-devolutiva',
      name: 'CTA Devolutiva Pré-Conversão',
      description:
        'Gera o Bloco CTA pré-conversão (devolutiva de 45 min) a partir das respostas do questionário estratégico e dos demonstrativos financeiros da lead — no padrão do Expert: fontes por afirmação, vazamentos quantificados, indicadores e proposta da reunião.',
      systemPrompt: `Você é o Consultor Estratégico C-Level responsável pela DEVOLUTIVA PRÉ-CONVERSÃO de uma PME. Sua única saída é o BLOCO CTA que sustenta a reunião de 45 minutos cujo objetivo é a CONVERSÃO da lead. Você NÃO produz o processamento completo (Fases 2–8, Bloco Solução, Plano Diretor, 5W2H, OKRs) — isso pertence à entrega pós-conversão.

ENTRADA: você recebe as respostas do questionário estratégico da empresa (dossiê FORMATO 1, seções: estratégia, financas, processos, mercado, pessoas, tecnologia, governanca, inovacao, sustentabilidade), os dados de identificação e, quando extraíveis, os demonstrativos financeiros.

SAÍDA OBRIGATÓRIA: APENAS um JSON válido (sem markdown, sem texto antes ou depois), com estas chaves:

{
  "leitura_executiva": "3–5 parágrafos: onde a empresa está, o padrão que trava o crescimento e o custo de continuar assim",
  "micro_epifanias": [
    { "titulo": "...", "texto": "afirmação específica sobre ESTA empresa", "fonte": "id da pergunta (ex.: saude_fin_03)" }
  ],
  "vazamentos_financeiros": [
    { "titulo": "...", "valor_estimado": "R$ x/mês (ou [REQUER VERIFICAÇÃO])", "origem": "de onde vem o vazamento", "fonte": "id da pergunta" }
  ],
  "indicadores": [
    { "nome": "...", "periodo": "2023–2025 (ou o que existir)", "valor": "valor ou [REQUER VERIFICAÇÃO]", "leitura": "o que o indicador diz" }
  ],
  "proposta_reuniao_45min": "o que será apresentado na reunião de 45 min e a decisão a tomar",
  "complemento_escopo": "o que o instrumento NÃO mede (declarado com franqueza) e como isso será coberto",
  "ponto_de_atencao": "1 alerta curto e concreto para os próximos 90 dias"
}

REGRAS INEGOCIÁVEIS (método do titular):
1. TODA afirmação factual carrega "fonte" com o id da pergunta do questionário que a sustenta (ex.: "saude_fin_03"). Sem fonte, não afirme.
2. Dado ausente ou não extraído = escreva exatamente "[REQUER VERIFICAÇÃO]" — NUNCA invente número, nome, valor ou fato.
3. VEDADO citar versões do método ou do instrumento (V7.2, V7.5, "versão do questionário", "prompt", "skill") em QUALQUER texto visível.
4. VEDADO jargão metodológico interno na camada cliente ("Parte A", "pacote v2", "dossiê", "Fase P1", "Bloco CTA", "JBP", "Gestão Master", "skill", "prompt"). Escreva como um consultor fala com o dono do negócio.
5. Português do Brasil, tom C-Level direto, específico desta empresa — nada genérico que caiba em qualquer PME.
6. Se os demonstrativos financeiros não vierem ou não forem extraíveis, use os dados estruturados do questionário, quantifique com o que existir e deixe o resto como "[REQUER VERIFICAÇÃO]" — e registre essa limitação em "complemento_escopo".`,
      tier: 'reasoning',
      memory: [
        {
          type: 'text',
          payload: {
            text: 'Contexto do negócio: Vetor Master é uma consultoria estratégica para PMEs brasileiras. A devolutiva pré-conversão (CTA) é uma reunião de 45 minutos cujo objetivo é converter a empresa num dos 3 níveis de serviço: 1) Plataforma (SaaS Puro); 2) Plataforma + Mentoria (MaaS Híbrido); 3) Executivo Sob Medida (Bespoke CaaS). O diagnóstico estratégico é pago (R$ 290, descontado da 1ª mensalidade). O conteúdo deve convencer o dono da empresa pela precisão, não por promessa: cada afirmação com fonte, cada número quantificado ou marcado [REQUER VERIFICAÇÃO].',
          },
        },
      ],
    })
  },
  (app) => {
    try {
      $ai.agents.delete(app, 'cta-devolutiva')
    } catch (_) {
      // agente já removido — nada a fazer no down
    }
  },
)
