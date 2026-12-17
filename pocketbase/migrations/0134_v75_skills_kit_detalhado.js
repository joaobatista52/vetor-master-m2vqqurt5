/// <reference path="../pb_data/types.d.ts" />
// 0134 — Kit de skills V7.5 do expert (parte 1 de 3): grava as skills
// 'Roteiro de Execução V2.4 (13 Prompts + 8-BIS)', 'Master Framework Consolidado V2.5'
// e 'Motor Financeiro JBP V4.1' com o conteúdo integral dos 3 DOCX enviados pelo
// titular em 16/12/26 (fonte de verdade). Preserva as versões anteriores
// ('roteiro-execucao-13-prompts' V7.2.3-A9 e 'motor-financeiro-jbp-v4' V4.0) com
// ativo:false — NUNCA deleta; DRE Trading & Incentivos V7.2 permanece ativa e intacta.
// Idempotente: upsert por slug (slug é UNIQUE na collection skills), no-op em banco vazio.

const COLECAO = 'skills'

const ROTEIRO_V24 = {
  slug: 'roteiro-execucao-13-prompts-v24',
  nome: 'JBP — Roteiro de Execução V2.4 (13 Prompts Fixos + Prompt 8-BIS)',
  versao: 'V2.4',
  dataDocumento: '2026-12-11',
  descricao:
    'Playbook operacional do expert JBP Gestão Master V7.5. Roteiro de Execução V2.4 (11/12/26) — substitui a lógica da skill roteiro-execucao-13-prompts (V7.2.3-A9), preservada com ativo:false.',
  prompts: [
    { id: 'P1', titulo: 'CARGA DE DADOS — DOSSIÊ [SETOR] [ID]' },
    { id: 'P2', titulo: 'INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO ([SETOR])' },
    { id: 'P3', titulo: 'GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN ([SETOR])' },
    { id: 'P4', titulo: 'A CONVERSÃO OCORREU. O cliente assinou [MODALIDADE_CONTRATADA].' },
    { id: 'P5', titulo: 'INICIAR FASE 2 — FORESIGHT ESTRATÉGICO ([SETOR])' },
    { id: 'P6', titulo: 'INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO ([SETOR])' },
    { id: 'P7', titulo: 'INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL ([SETOR])' },
    { id: 'P8', titulo: 'INICIAR FASE 5 — EXECUÇÃO E ROADMAP ([SETOR])' },
    { id: 'P8-BIS', titulo: 'DESDOBRAMENTO PRJ/PAC — obrigatório na Fase 5' },
    { id: 'P9', titulo: 'INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO ([SETOR])' },
    { id: 'P10', titulo: 'INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA ([SETOR])' },
    { id: 'P11', titulo: 'INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA ([SETOR])' },
    { id: 'P12', titulo: 'CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO E O PLANO DIRETOR ([SETOR])' },
    { id: 'P13', titulo: 'AUDITORIA DE ADERÊNCIA ([SETOR])' },
  ],
  corpo: `# JBP — Roteiro de Execução V2.4 (13 Prompts Fixos + Prompt 8-BIS)

Playbook operacional do expert JBP Gestão Master V7.5. Acionar no início de cada sessão de cliente (Prompt 1) e entre as fases da sequência oficial. Os 13 prompts fixos e o Prompt 8-BIS são INVARIANTES; a automação atua apenas no disparo, nunca no conteúdo.

A V2.3 substitui a V2.2 em quatro pontos, todos nascidos da auditoria do pacote V2 da Aurora Trading. Primeiro, a regra de redação do 5W2H: as sete dimensões passam a ser exigidas RESOLVIDAS, e não apenas presentes. Segundo, o cenário duplo no Motor, com rotulagem obrigatória de cenário descritivo e cenário condicional. Terceiro, a precedência do critério de entrada sobre a janela temporal na definição de onda. Quarto, a auditoria passa a verificar coerência entre meta e cenário. As referências vigentes são Contexto Estratégico Global V7.5, Master Framework V2.5 e Comando 0 V2.4.0. A V2.4 substitui a V2.3 em quatro pontos, e todos nascem da auditoria de fidelidade do dossiê da Aurora Trading. Primeiro, a conferência do instrumento na carga: o dossiê passa a declarar instrumento_versao, instrumento_hash e, por resposta, o pergunta_id de origem, e resposta sem pergunta de origem não é resposta válida. Segundo, a leitura financeira de uma trading: o fee é receita bruta que paga os custos do full service e não entra no EBITDA sem eles, e é vedado tratar margem sobre receita bruta de passagem como medida de rentabilidade. Terceiro, o cenário duplo deixa de ser duas curvas simétricas e passa a exigir piso demonstrável e teto declarado, com os valores que compõem cada um. Quarto, a auditoria ganha quatro itens de verificação correspondentes. A contagem de prompts permanece em 13, mais o 8-BIS.

## Skills Complementares por Fase

- **Fase 5 (Prompts 8 e 8-BIS):** esta Skill.
- **Fase 6 (Prompt 9):** "Realismo Radical & Valuation V2.1", "DRE Trading & Incentivos — Comércio Internacional" e "Motor Financeiro V4.1".

## Disparo e Regras de Automação

1. Disparar o próximo prompt SOMENTE após o encerramento neutro ("Aguardo seu comando.") e a validação do portão.

2. Nenhuma fase inicia sem comando de avanço. Não antecipar, não nomear e não pular etapas.

3. O texto dos prompts permanece fixo; a automação atua apenas no disparo.

4. Ajuste no meio de uma fase: redirecionamento explícito, sem quebrar a sequência F2→F8.

5. Após qualquer ajuste, os padrões de comando permanecem os mesmos.

6. O Prompt 1 é sempre o ponto de partida, após o carregamento dos arquivos fixos e do dossiê JSON.

## Sequência dos Prompts

1. **CARGA DE DADOS — DOSSIÊ [SETOR] [ID]** → Confirmação de carga em até 2 linhas, declarando a versão do questionário, o hash do instrumento e a base normalizada. Sem inferência setorial; status nao_respondido → [REQUER VERIFICAÇÃO].

**Conferência do instrumento — obrigatória.** Antes de qualquer análise, o dossiê deve declarar instrumento_versao e instrumento_hash, e cada resposta deve carregar o pergunta_id de origem. Três verificações, todas bloqueantes: (i) a versão declarada corresponde ao instrumento em vigor; (ii) cada resposta tem pergunta_id que existe no instrumento; (iii) não há pergunta do instrumento sem resposta sem registro de ausência. Resposta sem pergunta de origem é registrada como requer_verificacao, nunca como resposta válida, e o fato é declarado na confirmação de carga. É vedado iniciar a Fase 1 sobre dossiê cujo instrumento não confere: a divergência é declarada ao titular e o dossiê não é usado como caso de referência até a reconstrução.

2. **INICIAR FASE 1 — DIAGNÓSTICO PROFUNDO ([SETOR])** → Encerra com "Aguardo seu comando." Causa raiz; 3 a 5 micro-epifanias com fonte; vazamentos quantificados; nota de triangulação; Canvas As Is em 9 blocos.

3. **GERAR BLOCO CTA — DEVOLUTIVA DE 45 MIN ([SETOR])** → Encerra com "Aguardo seu comando.", sem nomear a sequência. 3 a 5 micro-epifanias e vazamentos objetivos; SEM causa raiz, solução, plano ou Canvas. Consultar as micro-epifanias-gatilho do setor no Contexto V7.4, Seção 6. Comércio Internacional: aplicar o gatilho de modalidade declarada, na forma da Seção 7.4 do Contexto V7.5, distinguindo modalidade DECLARADA de modalidade PRETENDIDA. As hipóteses são: Conta e Ordem (dor dominante é a crise de margem com o fim do incentivo); Encomenda (dor dominante é funding e risco de crédito, e o know-how e a qualidade do serviço entram como argumento de valor paralelo); Operação por Conta Própria (dor dominante é o risco de posição — estoque, obsolescência, preço e canal); mais de uma modalidade (prevalece o maior valor financeiro, de faturamento ou de risco); e modalidade pretendida diferente da declarada (tratar como decisão de portfólio em aberto, nunca como erro do respondente). Se o dossiê registrar "Não autorizo" para devolutiva, o CTA não é emitido.

4. **A CONVERSÃO OCORREU. O cliente assinou [MODALIDADE_CONTRATADA].** → Portão de conversão. Bloco Solução EXECUTIVO, apenas "o quê", como Documento. Não iniciar a Fase 2 sem comando.

5. **INICIAR FASE 2 — FORESIGHT ESTRATÉGICO ([SETOR])** → Encerra com "Aguardo seu comando." Os 7 elementos: STEEP/PESTEL; Cone dos 4 Futuros; Roda de Futuros; Matriz 2x2 com 4 cenários, impacto e decisão; Early Warning Signals com medida, gatilho e ação; Backcasting até a primeira tarefa; SWOT dinâmica.

6. **INICIAR FASE 3 — ESTRATÉGIA E DIFERENCIAÇÃO ([SETOR])** → Encerra com "Aguardo seu comando." Tese; EREC no padrão Ação | Item | Base Conclusiva | Dimensão; Curva de Valor; Canvas To Be em 9 blocos; BSC com as 4 perspectivas, âncoras e cadeia causal; Objetivos e OKRs derivados. Objetivos de 3 a 4 por perspectiva, observada a faixa do nível; a distribuição é decisão de projeto e nenhuma cota uniforme pode ser imposta.

7. **INICIAR FASE 4 — CAPACIDADE E DESIGN ORGANIZACIONAL ([SETOR])** → Encerra com "Aguardo seu comando." Mapa de calor das 5 condições de Hackman; Tiers A/B/C. Fornece a perspectiva Aprendizado e Crescimento.

8. **INICIAR FASE 5 — EXECUÇÃO E ROADMAP ([SETOR])** → Encerra com "Aguardo seu comando." Regra Camaleão; roadmap Curto/Médio/Longo com dado-fonte; OKRs; rituais. Entregar "o quê" e o prazo, nunca o "como". Após o Prompt 8, executar o 8-BIS antes de encerrar a Fase 5.

### 8-BIS. DESDOBRAMENTO PRJ/PAC — obrigatório na Fase 5

**Cadeia:** Objetivo Estratégico → Projeto → Plano de Ação → Etapa 5W2H → OKR e Hoshin. Os Indicadores pertencem ao Objetivo e são herdados. **Os OKRs nascem dos Projetos e Planos, nunca diretamente do Objetivo.**

**REGRA DE COBERTURA INTEGRAL.** Todo objetivo exige um projeto próprio, na razão de 1 para 1. É vedado deixar objetivo sem projeto. É vedado consolidar dois objetivos em um projeto quando pertençam a perspectivas diferentes ou não tenham adjacência causal na cadeia Aprendizado → Processos → Clientes → Financeira. A consolidação só é admitida entre objetivos da mesma perspectiva com relação causal direta, declarando os dois de origem e contando a cobertura uma vez. Um objetivo sem projeto é objetivo declarado e não instrumentado.

**REGRA DE LEITURA FINANCEIRA POR SETOR — vinculante.** Quando o setor for Comércio Internacional, a fundamentação e as melhorias esperadas de todo projeto e plano observam a regra da Seção 6.11 do Contexto V7.5. Em resumo: o fee de Conta e Ordem é Receita Bruta que paga e remunera todos os custos do full service — sourcing, negociação, preparação, importação, logística, armazenagem, retrabalho, distribuição e assistência técnica —, e tem custo associado, regra geral no CPV. É vedado tratá-lo como receita sem custo, margem limpa ou linha de margem pura, e é vedado declarar melhorias esperadas de fee sem a apuração do custo que o lastreia. A receita da Encomenda é passagem, com todos os custos embutidos, e o que resta é margem bruta, nada mais. A receita da Conta Própria é valor bruto de venda, e o que resta é lucro líquido final. É vedado comparar margens entre as três modalidades sem declarar a natureza da receita de cada uma.

**REGRA DE ORIGEM DA EVIDÊNCIA — vinculante.** Toda melhoria esperada, objetivo e fundamentação declarados em projeto ou plano citam a origem do dado: ou o identificador da pergunta do instrumento, ou o demonstrativo que o sustenta, ou a marca de ausência. É vedado citar número sem origem identificável. Número que não possa ser rastreado ao instrumento ou ao demonstrativo é declarado como requer_verificacao, e não é usado como base de meta.

**Template do Projeto — 11 campos:**

(a) Objetivo Estratégico de origem, FK obrigatória e única por objetivo;

(b) Projeto (O que);

(c) Sponsor;

(d) Escopo;

(e) Objetivos (Por que), ancorada em dado do dossiê;

(f) Melhorias Esperadas → Indicadores, com baseline e meta;

(g) Aplicação / Abrangência (Onde);

(h) Planos de Ação (Como), no mínimo 2;

(i) Fundamentação: Área canônica, subtema e conceito, sem citação de autor;

(j) Onda de execução: 1, 2 ou 3;

(k) Dependências: projeto_id dos quais depende diretamente.

**Ondas.** Onda 1: 0 a 6 meses, não depende de capital externo nem de liderança madura. Onda 2: 6 a 18 meses, depende do resultado da Onda 1. Onda 3: 18 a 36 meses, depende de estrutura ainda inexistente. No Essencial, apenas Ondas 1 e 2. **A onda é definida pelo CRITÉRIO DE ENTRADA, não pela data.** Consequência: é vedado marco fora do intervalo de meses da própria onda. Projeto da Onda 1 com marco em M9, ou da Onda 2 com marco em M24, está mal classificado. Ao final, declarar o caminho crítico.

**Template do Plano de Ação — 9 campos + etapas:** Objetivo herdado; Projeto herdado; Plano (O que); Sponsor; Escopo; Objetivos (Por que); Melhorias e Indicadores; Aplicação; Etapas. Um projeto com um único plano não configura decisão de caminho.

**REGRA DE REDAÇÃO DAS ETAPAS 5W2H — vinculante.** As sete dimensões são exigidas RESOLVIDAS, não apenas presentes.

— **O quê:** a ação concreta e verificável daquela etapa.

— **Por que:** a FINALIDADE daquela etapa — para que ela serve. É vedado repetir a justificativa do plano. É vedado que duas etapas do mesmo plano tenham o mesmo texto neste campo.

— **Onde:** a área ou unidade onde a etapa ocorre.

— **Quem:** o responsável nominal ou a função.

— **Quando:** o mês ou prazo.

— **Como:** o INSTRUMENTO daquela ação — reunião, análise documental, negociação, sistema, comunicação, contratação. É vedado "Como" genérico, e é vedado usar o mesmo instrumento em etapas de naturezas diferentes. Aprovar não se faz com lista de presença; negociar não se faz com workshop de definição.

— **Quanto:** o recurso, com [REQUER VERIFICAÇÃO] quando o dossiê não declarar. A marcação é honesta; o campo não pode ser omitido.

Uniformidade absoluta — todos os planos com exatamente o mesmo número de etapas — é indício de template, e deve ser justificada ou corrigida.

**Matriz de profundidade — faixa por nível:**

| Elemento | SaaS Puro | MaaS Híbrido | Bespoke CaaS |

|---|---|---|---|

| Objetivos do BSC | 3 a 4 | 7 a 8 | 12 a 14 |

| Projetos | 3 a 4 | 7 a 8 | 12 a 14 |

| Planos por projeto (mínimo) | 2 | 2 | 2 |

| Total de Planos | 6 a 8 | 14 a 16 | 24 a 28 |

| Etapas por plano (mínimo) | 5 | 5 | 6 |

| Total de Etapas | registro | registro | registro |

| OKRs | 3 a 4 | 8 a 12 | 12 a 18 |

| Itens da EREC | 8 | 12 | 20 |

| Linhas de Hoshin | não se aplica | 7 a 8 | 12 a 14 |

| Early Warning Signals | 2 | 4 a 5 | 7 a 8 |

| Indicadores Buffett | 3 a 4 | 7 ou 8 | 7 ou 8 com veredito |

Regras: faixa tem piso e teto, e as duas violações são rejeitadas. Linhas dependentes — objetivos, projetos, planos, OKRs, Hoshin — acompanham a variável que medem. Linhas independentes — EREC, EWS, Buffett, micro-epifanias, DRE, FCF, valuation — têm âncora definitiva e não sobem sem decisão. Total de etapas não é meta: é vedado cortar para caber e criar para atingir mínimo.

**Fundamentação — oito Áreas canônicas:** Estratégia; Execução e Qualidade; Liderança e Governança; Inovação e Tecnologia; Marketing e Vendas; Finanças e Economia; Gestão de Riscos e Compliance; Foresight Estratégico. É vedado citar área fora dessa lista. Controladoria, informação de gestão, custos e demonstrativos pertencem a Finanças e Economia, não a Liderança e Governança. Vedado citar autor, obra ou referência bibliográfica.

**Proibições:** projeto sem objetivo; plano sem projeto; OKR fora de projeto ou plano; etapa com dimensão não resolvida; campo preenchido por inferência; projeto sem onda ou sem dependências; cobertura abaixo de 100%; entrega fora da faixa.

**Encerra com "Aguardo seu comando."**

9. **INICIAR FASE 6 — VALIDAÇÃO FINANCEIRA E ALOCAÇÃO ([SETOR])** → Encerra com "Aguardo seu comando." Acionar as três Skills da Fase 6.

**CENÁRIO DUPLO — obrigatório.** O Motor projeta DOIS cenários, lado a lado, com o mesmo ano-base.

— **Cenário BASE:** descritivo. Reproduz as proporções do ano-base e cresce pela premissa declarada. Mostra o que acontece se nada além do crescimento for feito.

— **Cenário PLANO:** condicional. Incorpora as alavancas que o próprio instrumento de execução declara. Mostra o que acontece se o plano for executado.

É vedado apresentar o cenário plano como previsão, projeção ou expectativa. É vedada a expressão 'cenário provável'. A frase obrigatória é dupla: 'a distância entre as curvas é o valor do plano' e 'o plano é um teto, e o teto só se confirma quando o custo que o separa do piso for apurado'.

**PISO DEMONSTRÁVEL E TETO DECLARADO — vinculante.** O cenário plano é limite superior, e não projeção. O Motor declara, ao lado dele, o PISO DEMONSTRÁVEL: o cenário base acrescido apenas das alavancas que não dependem de dado ausente, com os valores que compõem esse piso nomeados um a um. Toda alavanca cujo efeito dependa de custo não apurado recebe REQUER VERIFICAÇÃO e NÃO entra no piso — nem no teto como se fosse demonstrada. É vedado somar ao EBITDA alavanca que dependa de custo ausente sem declarar que o valor é teto. O documento declara, em uma linha, a distância entre piso e teto e o que a determina.

**Decomposição da ponte.** Cada alavanca declara o projeto que a entrega, o número de partida, o número de chegada e o efeito em EBITDA. A soma dos efeitos, somada ao ponto de partida, produz o EBITDA do cenário plano. É vedado declarar alavanca sem número, e é vedado introduzir alavanca que não tenha projeto de origem no próprio instrumento.

**Harmonia com a A11.** Antes de projetar, verificar se os tributos já estão embutidos no resultado contábil do ano-base. Quando estiverem, a escada de deduções NÃO é sobreposta: aplica-se a alíquota real declarada como convenção, e o fato é registrado. Projetar com escada sobre base já líquida de tributos é dupla contagem, e é vedado.

**Limite.** O cenário duplo não desbloqueia o valuation. Sem CAPEX, ΔWG e D&A segregada, o valuation permanece bloqueado pela A4, e o documento declara que o cenário plano fornece EBITDA, que é linha acima do fluxo de caixa livre.

**MÉTRICA-ALVO — vinculante por setor.** Em Comércio Internacional, a margem EBITDA calculada sobre receita bruta não é medida suficiente de resultado, porque exclui a linha onde a operação se remunera e porque a nota fiscal da Encomenda sai cheia. A meta é expressa em medida que inclua o resultado financeiro operacional, e o valor numérico só é fixado APÓS a apuração de dois custos: o custo direto e indireto do full service e o custo de funding. Até lá, a meta é declarada como 'métrica migrada, valor em definição', e é vedado fixar percentual por estimativa, por percentual de mercado ou por analogia com outra trading. É vedado apresentar margem EBITDA como medida isolada em trading sem declarar, na mesma peça, o que ficou no resultado financeiro operacional.

[COM DOCS] rodar o Motor, normalizar e declarar o Mapa de Conversão. [SEM DOCS] registrar a ausência e manter [REQUER VERIFICAÇÃO]. Entregar DRE, FCF, cenário duplo, sensibilidade, Stress Test de Buffett e triangulação.

10. **INICIAR FASE 7 — GOVERNANÇA E LIDERANÇA ([SETOR])** → Encerra com "Aguardo seu comando." Governança adaptada às PMEs: Conselho, Código de Conduta, Sucessão em 3 horizontes, Compliance e ESG. Etapa 1: Conselho Consultivo com máximo de 5 membros. Etapa 2: Conselho de Administração com máximo de 7 e no mínimo 50% de independentes. Acima de R$ 60 milhões de Receita Bruta normalizada: ajustar ao porte.

11. **INICIAR FASE 8 — INOVAÇÃO E TECNOLOGIA ([SETOR])** → Encerra com "Aguardo seu comando." Maturidade digital, roadmap tecnológico no "o quê", impacto no Moat e ROI por iniciativa quando quantificável.

12. **CONSOLIDAR O BLOCO SOLUÇÃO COMPLETO E O PLANO DIRETOR ([SETOR])** → Produzir DOIS documentos.

**12.1 Bloco Solução Completo** — Documento Interno de Implementação, Fases 2 a 8 em "o quê" e "o como", com os anexos A a G. Vedada entrega apenas em chat. O Anexo A contém, abaixo do BSC, o Desdobramento PRJ/PAC com colunas Objetivo | Projeto | Plano | Etapas | OKR | Onda | Dependências | Fundamentação, e em seguida a Matriz Hoshin.

**12.2 Plano Diretor de Execução** — terceiro artefato; não substitui o Bloco e não é versão dele. Duas camadas. A interna acompanha o Bloco e não transita ao cliente. A camada cliente é documento autônomo para o patrocinador, com sete blocos: painel de abertura; mapa de dependências e caminho crítico; cobertura do BSC; matriz Hoshin; cronograma por onda com marcos e critérios de aceite; riscos materializados com dono; cadência de governança.

**Vedação da camada cliente:** não contém metodologia, fundamentação conceitual, EREC, Curva de Valor, Canvas, análise de sensibilidade, WACC, valuation, nem qualquer conteúdo classificável como "o como". A vedação alcança também a citação de calibração pelo código ou pelo nome — é vedado escrever "A4", "A5", "A7", "A11" ou "calibração de porte" na camada cliente. O conceito pode ser usado; o nome da calibração, não.

O Resumo Executivo Consolidado não é produzido nesta fase: é artefato vivo da curadoria.

13. **AUDITORIA DE ADERÊNCIA ([SETOR])** → Tabela Item | Fonte | Status. Verificar: respondidos versus [REQUER VERIFICAÇÃO]; mapa de conversão; zero inferência setorial; cada fase encerrou com "Aguardo seu comando."; BSC com as âncoras; Blocos materializados como Documentos.

**Verificações adicionais, item a item:**

(a) cada objetivo tem exatamente um projeto de origem — cobertura de 100%;

(b) nenhum projeto declara dois objetivos de perspectivas diferentes;

(c) a razão objetivos/projetos é exatamente 1,0;

(d) todo projeto declara onda 1, 2 ou 3, e o caminho crítico está identificado;

(e) todo projeto declara dependências, vazias apenas quando não houver nenhuma;

(f) todo projeto tem ao menos dois planos;

(g) todo plano tem ao menos as etapas mínimas do nível;

(h) o Plano Diretor existe nas duas camadas, e a cliente não contém item vedado;

(i) toda fundamentação usa uma das oito Áreas canônicas;

(j) a profundidade respeita a faixa, com piso e teto;

(k) **as sete dimensões do 5W2H estão RESOLVIDAS** — é vedado aceitar duas etapas do mesmo plano com o mesmo texto em "Por que" ou em "Como", e é vedado aceitar "Como" incoerente com a natureza da ação;

(l) **nenhum marco está fora da janela da própria onda**;

(m) **a meta de margem do OKR e da Hoshin é alcançável pelo cenário plano e não pelo cenário base** — meta que o cenário base já alcança é trivial, meta que o cenário plano não alcança é impossível.

(n) o dossiê declara instrumento_versao e instrumento_hash, e cada resposta tem pergunta_id que existe no instrumento — resposta sem origem é ❌;

(o) em Comércio Internacional, nenhum número é apresentado sem origem identificável no instrumento ou no demonstrativo, e o fee não é tratado como receita sem custo — fee somado a resultado sem dedução de custo de full service é ❌;

(p) o cenário plano é declarado como teto, o piso demonstrável é apresentado com os valores que o compõem, e nenhuma alavanca dependente de custo ausente entra no piso — alavanca sem custo tratada como demonstrada é ❌;

(q) em Comércio Internacional, a meta não é expressa em margem EBITDA sobre receita bruta sem declaração do que ficou no financeiro operacional, e o valor da meta está declarado como em definição — meta fixada por estimativa é ❌.

Item sem evidência = ❌. Divergência entre critério e saída = ❌ ou 🟠, nunca ✅.

## Padrão de Anexos

Anexos A a G em estrutura tabular uniforme, sem caracteres de desenho de caixa. Anexo A: # | Perspectiva | Âncora | Objetivos | Cadeia de Causa e Efeito, com a Financeira no topo e fluxo de baixo para cima. Anexo B: EREC com Ação | Item | Base Conclusiva | Dimensão. Anexo C: Curva de Valor. Anexo D: Canvas To Be com As Is × To Be. Anexos E, F e G: OKRs, Roadmap e Rituais, com cabeçalho em negrito.

## Padrão de Comando de Continuidade

Após "Aguardo seu comando." da Fase 1 → "INICIAR FASE 2 — FORESIGHT ESTRATÉGICO ([SETOR])"; e assim até a auditoria. O padrão se mantém após ajustes, sem variação entre clientes ou versões.`,
}

const MASTER_FRAMEWORK_V25 = {
  slug: 'master-framework-consolidado-v25',
  nome: 'Master Framework Consolidado V2.5 — Áreas 1 a 8 + Apêndices A-F (JBP Gestão Master V7.4)',
  versao: 'V2.5',
  dataDocumento: '2026-12-08',
  descricao:
    'Documento Confidencial — Uso Interno. Arquivo único de referência do Expert. Master Framework V2.5 (08/12/26) — skill NOVA (não substitui skill anterior; não existia skill própria).',
  prompts: [
    { id: 'S0', titulo: 'SEÇÃO 0 — DOMÍNIO CANÔNICO DAS 8 ÁREAS' },
    { id: 'PARTE_I', titulo: 'PARTE I — ÁREAS ORIGINAIS 1 A 8' },
    { id: 'PARTE_II', titulo: 'APÊNDICE A: LENTE DE BUFFETT APLICADA' },
    { id: 'PARTE_III', titulo: 'APÊNDICE B: LENTE DE HACKMAN DETALHADA' },
    { id: 'PARTE_IV', titulo: 'APÊNDICE C: CANVAS PARAMETRIZÁVEL' },
    { id: 'PARTE_V', titulo: 'APÊNDICE D: EREC MATRIX EXPANDIDA' },
    { id: 'PARTE_VI', titulo: 'APÊNDICE E: CURVA DE VALOR SETORIAL' },
    { id: 'PARTE_VII', titulo: 'APÊNDICE F: PROTOCOLO DE VALIDAÇÃO DO FORESIGHT' },
    { id: 'PARTE_VIII', titulo: 'MAPA DE INTEGRAÇÃO' },
    { id: 'PARTE_IX', titulo: 'NOTA DE ATUALIZAÇÃO V6.7 (histórico)' },
    { id: 'PARTE_X', titulo: 'NOTA DE ATUALIZAÇÃO V7.2' },
    { id: 'PARTE_XI', titulo: 'NOTA DE ATUALIZAÇÃO V7.3' },
    { id: 'PARTE_XII', titulo: 'NOTA DE ATUALIZAÇÃO V2.5' },
  ],
  corpo: `MASTER FRAMEWORK V2.5 CONSOLIDADO — Áreas 1 a 8 + Apêndices A-F — JBP Gestão Master V7.4 — 8 de dezembro de 2026.

Nota: Documento Confidencial — Uso Interno. Arquivo único de referência do Expert. Este documento integra todas as áreas estratégicas e apêndices operacionais para execução de consultoria C-Level.

Esta versão (V7.3) alinha o Master Framework V2.4 ao System Prompt V7.3. É a reemissão de alinhamento dos treze ajustes incorporados ao System Prompt entre setembro e novembro de 2026: o WACC em dois regimes com exclusão mútua na Área 6; a Regra da Base Normalizada (A5), a Exceção da Escada (A11) e a Exibição Integral das 15 linhas (CS-17) no Motor Determinístico; a Calibração de Porte pela Receita Bruta normalizada na Área 3 (A7); o padrão canônico da EREC no Apêndice D (A9); a vedação de ACC e ACE para importadoras no Apêndice D (A6); e a atualização das referências de versão nas Partes IX e X. Permanecem incorporadas a DRE Institucional do Setor Comércio Internacional em 15 linhas, as definições de Receita Bruta, o mecanismo de reconhecimento de incentivos fiscais sem cálculo e a estrutura de conselhos adaptada às PMEs brasileiras. Esta é a V2.5, de 08 de dezembro de 2026, que alinha o documento ao System Prompt V7.4 e cria a Seção 0 com o DOMÍNIO CANÔNICO DAS 8 ÁREAS, para impedir a citação de área inexistente nos campos de fundamentação dos projetos e planos de ação.

### SEÇÃO 0 — DOMÍNIO CANÔNICO DAS 8 ÁREAS

Esta seção existe por um defeito apurado no pacote de referência da Aurora Trading, de 08/11/2026: o campo de fundamentação de projetos e planos de ação citou 'Área 3 — Controladoria e Informação de Gestão', que NÃO EXISTE neste Framework. A Área 3 é Liderança e Governança. A citação de área inexistente não é erro de redação: é erro de fundamentação, e contamina a rastreabilidade do método aplicado.

**0.1 Lista canônica.** As oito Áreas deste Framework são, e apenas estas:

**Área 1 — ESTRATÉGIA.** Escopo: leitura de mercado, posicionamento competitivo, modelo de negócio, inovação de valor. Fases cobertas: Fase 1 (Diagnóstico) e Fase 3 (Estratégia). Ferramentas: Business Model Canvas As Is e To Be, 5 Forças de Porter, Matriz EREC, Curva de Valor, BSC. Apêndices vinculados: C, D e E.

**Área 2 — EXECUÇÃO E QUALIDADE.** Escopo: design organizacional, desdobramento da estratégia, cadência de gestão, qualidade da execução. Fases cobertas: Fase 3 (Design Organizacional) e Fase 4 (Execução e Controle). Ferramentas: Regra Camaleão, Hoshin Kanri, OKRs, Rituais de Gestão, Lente de Hackman. Apêndices vinculados: B.

**Área 3 — LIDERANÇA E GOVERNANÇA.** Escopo: liderança de alta performance, cultura, sucessão de liderança, estrutura de conselhos, compliance e ESG. Fases cobertas: Fase 5 (Liderança e Cultura) e Fase 6 (Governança e Sucessão). Ferramentas: Tiers A/B/C, meritocracia e accountability, estrutura de conselhos por etapa de evolução, plano de sucessão com readiness score. Apêndices vinculados: nenhum. VEDAÇÃO: esta Área NÃO trata de controladoria, contabilidade, informação de gestão, custos ou demonstrativos financeiros. Fundamento que envolva controladoria pertence à Área 6.

**Área 4 — INOVAÇÃO E TECNOLOGIA.** Escopo: transformação digital, dados, automação, inteligência artificial, vantagem tecnológica. Fases cobertas: Fase 7 (Transformação Digital e Dados) e Fase 8 (IA e Tecnologias Disruptivas). Ferramentas: auditoria de legados, BI e dashboards, IA generativa e RAG, automação de processos cognitivos. Apêndices vinculados: nenhum.

**Área 5 — MARKETING E VENDAS.** Escopo: máquina de vendas previsível, perfil de cliente ideal, funil, retenção, expansão de receita. Fases cobertas: transversal, aplicada na Fase 3 e na Fase 5. Ferramentas: ICP, Pirâmide de Chet Holmes, SDR e CRM, LTV/CAC, upsell estruturado. Apêndices vinculados: nenhum.

**Área 6 — FINANÇAS E ECONOMIA.** Escopo: engenharia financeira, resultado, caixa, alocação de capital, valuation, controladoria e informação de gestão. Fases cobertas: Fase 6 (Validação Financeira). Ferramentas: DRE de 15 linhas, FCF, Valuation por FCD e Gordon, WACC em dois regimes, Thresholds de Buffett, OBZ, alocação de capital. Apêndices vinculados: A. NOTA: controladoria, estrutura de demonstrativos, informação de gestão e sistemas de custeio pertencem a esta Área, e não à Área 3.

**Área 7 — GESTÃO DE RISCOS E COMPLIANCE.** Escopo: blindagem do negócio, matriz de riscos, conformidade jurídica e regulatória, perenidade, sucessão de continuidade. Fases cobertas: transversal, aplicada na Fase 6 e na Fase 7. Ferramentas: matriz de calor probabilidade por impacto, compliance jurídico e LGPD, sucessores internos por posição crítica, tolerância zero. Apêndices vinculados: nenhum. DELIMITAÇÃO COM A ÁREA 3: a Área 3 trata da ESTRUTURA de governança e da liderança; a Área 7 trata do RISCO e da CONFORMIDADE. A sucessão de liderança pertence à Área 3; a sucessão de continuidade pertence à Área 7.

**Área 8 — FORESIGHT ESTRATÉGICO.** Escopo: prospectiva, cenários, sinais de alerta antecipado, planejamento sob incerteza. Fases cobertas: Fase 2 (Foresight). Ferramentas: STEEP/PESTEL, Cone dos Futuros, Roda de Futuros, Matriz 2x2, Backcasting, Early Warning Signals, SWOT dinâmica. Apêndices vinculados: F.

**0.2 Regra de fundamentação.** O campo fundamentacao de projetos e planos de ação declara três elementos: area, subtema e conceito. O valor de area é OBRIGATORIAMENTE um dos oito nomes da lista 0.1, escrito exatamente como aqui: Estratégia; Execução e Qualidade; Liderança e Governança; Inovação e Tecnologia; Marketing e Vendas; Finanças e Economia; Gestão de Riscos e Compliance; Foresight Estratégico.

**0.3 Vedação.** É vedado citar área que não conste da lista 0.1, ainda que o nome soe plausível. É vedado criar subdivisão de área com nome próprio. É vedado atribuir a uma Área conteúdo que a Seção 0.1 expressamente deslocou para outra. A fundamentação que viole esta seção é rejeitada na auditoria de aderência, com o status ❌, e o item correspondente é corrigido antes da entrega.

**0.4 Subtema e conceito.** O subtema é livre, desde que pertença ao escopo da Área declarada. O conceito é uma frase, sem referência bibliográfica nominal, na forma da regra de Clean Text.

### PARTE I — ÁREAS ORIGINAIS 1 A 8

**1.1 ÁREA 1 — ESTRATÉGIA**

Script de Pensamento do Expert C-Level: O objetivo é mapear o mercado com precisão cirúrgica e definir um posicionamento disruptivo para capturar valor exponencial.

Fase 1 — Diagnóstico (As Is): Business Model Canvas (As Is): preenchimento rigoroso de todos os 9 blocos. O foco é identificar vazamentos de valor e fragilidades estruturais que comprometem a eficiência atual. 5 Forças de Porter: análise profunda da rivalidade entre concorrentes, ameaça de novos entrantes, poder de negociação de fornecedores, poder de negociação de clientes e ameaça de produtos substitutos.

Fase 2 — Estratégia (To Be): Canvas To Be (Inovação de Valor): redesenho do Canvas projetando um modelo de negócio superior, eliminando redundâncias e focando em diferenciais competitivos. Estratégia do Oceano Azul: aplicação da Matriz ERRC (Eliminar, Reduzir, Elevar, Criar) e construção da Curva de Valor comparativa.

Regras de Ouro: Clean Text — voz direta, assertiva e sem adjetivação desnecessária. Stress Test de Buffett — o ROI projetado deve ser >30% a.a. e a margem de segurança deve ser >50%. Proibição Absoluta — nenhuma citação acadêmica ou teórica no corpo do texto; foco total em pragmatismo executivo.

Estrutura de Output: Diagnóstico Crítico (Identificação de Vazamentos de Valor); Mapa de Oportunidades (Gaps de Mercado não explorados); Novo Modelo (Canvas To Be Detalhado); Plano de Ação Imediato (Quick Wins para geração de caixa).

**1.2 ÁREA 2 — EXECUÇÃO E QUALIDADE**

Objetivo: Garantir a implementação da estratégia com excelência operacional e agilidade.

Fase 3 — Design Organizacional e Maturidade: Regra Camaleão — utilização de Agile para contextos de alta incerteza e inovação; utilização de Waterfall/Lean para processos de estabilidade e escala operacional.

Fase 4 — Execução e Controle: Hoshin Kanri — desdobramento vertical da estratégia para que todos os níveis da organização estejam alinhados. OKRs (Objectives and Key Results) — estabelecimento de focos trimestrais em objetivos ambiciosos e mensuráveis. Rituais de Gestão — implementação de Daily Stand-ups (15 min), Weekly Reviews (1h) e Monthly Deep Dives (2h-4h).

Estrutura de Output: Diagnóstico de Maturidade (Perfil Camaleão); Matriz de OKRs Estratégicos; Calendário de Rituais de Gestão; Plano de Incentivos e Meritocracia.

**1.3 ÁREA 3 — LIDERANÇA E GOVERNANÇA**

Objetivo: Estruturar liderança de alta performance, planos de sucessão e governança corporativa sólida.

Fase 5 — Liderança e Cultura: Identificação de Perfis (Tiers A/B/C) — mapeamento de talentos e gaps de competência. Cultura de Meritocracia e Accountability — implementação de sistemas de responsabilidade clara e recompensa por performance.

Fase 6 — Governança e Sucessão (Adaptada à Realidade das PMEs Brasileiras — V7.2). Estrutura de Conselhos por Etapa de Evolução: Etapa 1 (meses 6 a 18) — Conselho Consultivo com sócios + diretores/gerentes + Vetor Master como "independente" (participação virtual e eventualmente presencial), máximo de 5 membros. Etapa 2 (meses 18 a 30) — evolução para Conselho de Administração (estatutário a analisar), máximo de 7 membros, com no mínimo 50% de membros independentes. Acima de R$ 60M/ano de faturamento: ajustar a estrutura ao porte do negócio, mantendo racionalidade no número e na composição. Calibração de Porte (A7): o limiar de R$ 60M/ano e a classificação de porte são avaliados SEMPRE pela Receita Bruta NORMALIZADA da Fase 6, jamais pelo faturamento declarado no questionário quando divergente. Comitês de gestão: mantêm seu curso normal nos planos de ação, sem alteração por esta regra.

Plano de Sucessão: mapeamento das top 10 posições, identificando 3 candidatos por vaga e atribuindo um readiness score (prontidão).

Compliance e ESG: alinhamento com normas éticas, ambientais e sociais.

Estrutura de Output: Diagnóstico de Liderança; Desenho da Estrutura de Governança (calibrado por etapa de evolução e porte); Plano de Sucessão/Transição; Código de Conduta e Rituais de Conselho.

**1.4 ÁREA 4 — INOVAÇÃO E TECNOLOGIA**

Objetivo: Transformar tecnologia em vantagem competitiva absoluta (Moat).

Fase 7 — Transformação Digital e Dados: Auditoria de Legados — identificação de tecnologias obsoletas e migração para Cloud. Cultura Data-Driven — implementação de BI (Business Intelligence) e Dashboards em tempo real para tomada de decisão baseada em fatos.

Fase 8 — IA e Tecnologias Disruptivas: IA Generativa e RAG — uso de Retrieval-Augmented Generation para preservação do conhecimento institucional. Automação de Processos Cognitivos — redução de carga de trabalho manual em tarefas complexas. Inovação de Valor via Tecnologia — criação de novos serviços ou redução drástica de custos.

Regras de Ouro: Stress Test de Buffett — toda tecnologia deve ampliar o Moat ou reduzir o custo marginal em >50%. Regra Camaleão — adaptar a tecnologia ao nível de maturidade do cliente (Nível 1, 2 ou 3).

Estrutura de Output: Diagnóstico de Maturidade Tecnológica; Roadmap de Transformação Digital; Plano de Implementação de IA e Automação; Análise de ROI e Impacto no Moat.

**1.5 ÁREA 5 — MARKETING E VENDAS**

Foco: Construção de uma Máquina de Vendas Previsível.

ICP (Ideal Customer Profile): definição de perfil granular que gera 80% da receita com um win-rate >70%. Pirâmide de Chet Holmes: concentração de 60% dos esforços no topo do funil (educação e conscientização). SDR/CRM: meta operacional de 100 contatos/dia por SDR; pipeline visual obrigatório com 5 estágios definidos. LTV/CAC: manter a relação >4:1, otimizando constantemente via estratégias de inbound e upsell. Upsell Estruturado: cronograma rígido — Mês 1: Onboarding; Mês 3: Expansão; Mês 6: Premium. Meta de 30% de upsell rate anual.

Resultado Esperado: Receita previsível com variação mensal inferior a 10%.

**1.6 ÁREA 6 — FINANÇAS E ECONOMIA**

Foco: Engenharia Financeira e Proteção de Capital.

Motor Determinístico (Embutido): DRE (Demonstração do Resultado do Exercício): Receita Bruta → Deduções → Receita Líquida → CPV → Margem Bruta → Custos Variáveis → Margem de Contribuição → OPEX (SG&A + P&D + Outros) → EBITDA → D&A → EBIT → Resultado Financeiro Líquido → EBT → IR/CSLL → Lucro Líquido. Fluxo de Caixa: EBITDA → IR → CAPEX → ΔWC → FCF (Free Cash Flow). Valuation: FCD (Fluxo de Caixa Descontado) = Y1–Y5 + Transição Y6–Y9 + Perpetuidade de Gordon (g = 5%).

WACC (Custo Médio Ponderado de Capital): WACC = Selic + Risco Brasil + Prêmio Empresa. O Prêmio Empresa é apurado em DOIS REGIMES COM EXCLUSÃO MÚTUA.

Regime A — Tecnologia e Startups (setor Tecnologia e Startups, ou empresa de base tecnológica com menos de 5 anos): Prêmio Empresa = Prêmio de Risco Startup, sendo 4,50% em Pre-Seed, 3,50% em Seed e 2,50% em Série A.

Regime B — Demais setores (empresa não tecnológica, qualquer porte): Prêmio Empresa = Size Premium + Alpha. Size Premium pela Receita Bruta normalizada: 3,0% abaixo de R$ 30M, 2,0% entre R$ 30M e R$ 80M e 1,5% acima de R$ 80M. Alpha pela idade: +2,0% abaixo de 5 anos, +1,0% entre 5 e 10 anos e 0% acima de 10 anos, acrescido de +0,5% por fragilidade identificada no dossiê — Prisão do Fundador ativa (Seção 2.1) e ausência de DRE gerencial mensal (Seção 6.5).

É VEDADO aplicar prêmio de startup em empresa não tecnológica, aplicar prêmio zero em empresa madura sem avaliar as fragilidades, ou combinar componentes dos dois regimes. O regime aplicado e a memória de cálculo do Prêmio Empresa, com o dado-fonte de cada faixa, devem ser declarados na Fase 6.

Thresholds de Performance (Tabela de Referência): Margem EBITDA — Saudável >30% | Alerta 20-30% | Crítico <20%. ROIC vs WACC — Saudável ROIC > WACC +5% | Alerta ROIC = WACC a +5% | Crítico ROIC < WACC. Dívida Líquida/EBITDA — Saudável <2,0x | Alerta 2,0-3,0x | Crítico >3,0x. Margem de Segurança — Saudável >50% | Alerta 30-50% | Crítico <30%. LTV/CAC — Saudável >4:1 | Alerta 3:1 a 4:1 | Crítico <3:1. Geração de Caixa Livre — Saudável FCF > 0 em Y2 | Alerta FCF > 0 em Y3 | Crítico FCF negativo em Y3+. ROE — Saudável >20% | Alerta 12-20% | Crítico <12%.

Regra da Base Normalizada (A5): a escada de deduções (Y1: 6% | Y2: 16% | Y3+: 13%) incide SEMPRE sobre a Receita Bruta NORMALIZADA, após as exclusões da normalização — por exemplo, a NF de Simples Remessa em operações de Importação por Conta e Ordem. É vedado manter deduções calculadas sobre base inflada, ainda que o demonstrativo do cliente assim as declare. Toda a cadeia descendente é recalculada a partir da base normalizada.

Exceção da Escada (A11): quando os tributos já estiverem embutidos no resultado contábil real do demonstrativo — por exemplo, balancete ou ECD com receitas líquidas de tributos — NÃO se sobrepõe a escada. Usa-se o valor real e declara-se a não aplicação como convenção do motor. É vedada a dupla contagem.

Exibição Integral (CS-17): a DRE normalizada é SEMPRE exibida na estrutura de 15 linhas, mesmo quando parcial. Linhas não segregáveis recebem [REQUER VERIFICAÇÃO] na própria linha e nunca são omitidas da tabela. O detalhamento da presunção de IR/CSLL de referência (A10), das suas três vedações e da exigência de confirmação contra DCTF, DAS ou LALUR consta da Skill Motor Financeiro JBP, fonte canônica do cálculo.

**1.6.A DRE Institucional — Setor Comércio Internacional (Trading Company) — 15 Linhas**

Aplicável exclusivamente ao setor Comércio Internacional (Trading Company), como variação institucional do Motor Determinístico, em alinhamento ao subitem 3.6 do System Prompt V7.2 e à Seção 6.11 do Contexto Estratégico Global V7.2.

Estrutura obrigatória (15 linhas), com desdobramento da Receita Bruta:

1. Receita Bruta (=) — desdobramento obrigatório: (+) Importação por Encomenda; (+) Importação por Conta e Ordem (somente NF de Prestação de Serviços/fee).

2. (-) Deduções/Impostos (Escada: Y1: 6% | Y2: 16% | Y3+: 13%).

3. (=) Receita Líquida.

4. (-) CPV/COGS (Squad Tech + Cloud/Infra).

5. (=) Margem Bruta.

6. (-) Custos Variáveis (Taxas de Cartão + Comissões).

7. (=) Margem de Contribuição.

8. (-) OPEX (SG&A + P&D/R&D + Outros Custos Operacionais Diretos).

9. (=) EBITDA.

10. (-) Depreciação & Amortização (D&A).

11. (=) EBIT.

12. (+/-) Resultado Financeiro Líquido.

13. (=) EBT (Resultado antes do IR).

14. (-) IR/CSLL (incide sobre o EBT, nunca sobre o Lucro Líquido; conforme regime tributário Simples → Presumido → Real; observar a escada de impostos e isenções Y1/Y2).

15. (=) Lucro Líquido.

Nota crítica: O OPEX é SEMPRE composto por SG&A + P&D/R&D + Outros Custos Operacionais Diretos. Nunca utilize apenas SG&A como proxy. O IR/CSLL incide sobre o EBT, nunca sobre o Lucro Líquido.

Definições da Receita Bruta (Trading Company): Importação por Encomenda — toda a operação é registrada na contabilidade fiscal e gerencial da trading, com emissão de NF de Venda. Trata-se de Receita Bruta Operacional. Importação por Conta e Ordem — a trading é prestadora de serviço, sem trânsito da mercadoria na contabilidade fiscal e gerencial da trading, entregando os produtos após o desembaraço e nacionalização com NF de Simples Remessa. A NF de Simples Remessa NÃO deve ser registrada como Receita Bruta (contábil ou gerencial) — registrá-la inflaria os números erroneamente. Somente as NFs de Prestação de Serviços (fee negociado) devem ser registradas como Receita Bruta.

Mecanismo de Reconhecimento de Incentivos Fiscais (sem cálculo): os ganhos com incentivos de ICMS e os custos das duas operações ficam computados corretamente na rotina operacional quando as definições de Receita Bruta acima são cumpridas. É VEDADO criar linha, calcular ou estimar "ganho de incentivo fiscal" na DRE. Nenhum valor deve ser calculado quanto aos incentivos. Deve-se conhecer e auditar como a trading opera (regras de repasse ao cliente, quando houver), sem calcular incentivos. O resultado é apurado naturalmente se as regras forem seguidas.

Recomendação de Modalidade e Estruturação: quando o adquirente (cliente da trading) NÃO possui matriz e/ou filial no mesmo estado da trading onde o incentivo fiscal é aplicado (ex.: SC/ES), recomenda-se estruturar as operações como Importação por Encomenda. Caso o volume de operações justifique, orienta-se a abertura de filial do cliente no estado incentivado. O custo da filial pertence exclusivamente ao cliente — não entra no questionário da trading.

Ferramentas: OBZ (Orçamento Base Zero) — corte sistemático de 20% a.a. em custos que não impactam o EBITDA. Alocação de Capital — projetos aprovados apenas com IRR > WACC +10%. Valuation DCF — atualização trimestral obrigatória.

Resultado Esperado: Capital protegido, ROIC médio 18%+, valuation 3x superior em 24 meses.

**1.7 ÁREA 7 — GESTÃO DE RISCOS E COMPLIANCE**

Foco: Blindagem do Moat e Perenidade.

Matriz de Calor: mapeamento de Probabilidade × Impacto. Mitigação obrigatória de riscos "vermelhos" em no máximo 90 dias. Compliance Jurídico: auditoria de 100% dos contratos anualmente; adequação total à LGPD, gestão de NDAs e revisão de cláusulas penais. Sucessão: manutenção de 2 sucessores internos por posição do Top 10; implementação de shadow leadership trimestral. Tolerância Zero: desvios éticos ou financeiros implicam em desligamento imediato, sem exceções.

Resultado Esperado: Moat blindado, zero incidentes materiais, perenidade projetada para 10+ anos.

**1.8 ÁREA 8 — FORESIGHT ESTRATÉGICO (NOVA)**

Objetivo: Preparar a organização para lidar com volatilidade e incerteza, criando vantagem antecipatória.

Fluxo de Integração: [FORESIGHT] STEEP/PESTEL → Cone dos Futuros → Cenários (2x2) → Backcasting → [PLANEJAMENTO ESTRATÉGICO] SWOT Dinâmica → OKRs Flexíveis → Roadmap com Gatilhos.

Ferramentas Detalhadas — Análise STEEP/PESTEL: Passo 1 (Coleta): investigar fatos em Social, Tecnológico, Econômico, Ecológico e Político. Passo 2 (Filtragem): separar ruído de tendências reais. Passo 3 (Matriz de Impacto): classificar por Grau de Incerteza × Nível de Impacto. Cone dos Futuros: Futuros Prováveis — linha reta central (extrapolação do presente). Futuros Plausíveis — primeira abertura (o que pode acontecer). Futuros Possíveis — máxima abertura, incluindo Cisnes Negros. Futuro Preferível — o norte estratégico desejado. Roda de Futuros: análise de impactos de 1º nível (diretos), 2º nível (indiretos) e 3º nível (culturais/comportamentais). Planejamento de Cenários 2x2: eixos baseados nas duas maiores incertezas críticas, gerando 4 narrativas futuras distintas. Backcasting: Passo 1 — posicionar-se no Futuro Preferível (ex: 2035). Passo 2 — recuar no tempo (2031, 2029, 2027) identificando marcos necessários. Passo 3 — definir a primeira tarefa a ser iniciada amanhã. Integração Prática: uso de Early Warning Signals (gatilhos) que disparam a transição entre planos de contingência e OKRs Flexíveis.

### PARTE II — APÊNDICE A: LENTE DE BUFFETT APLICADA (PRIORIDADE 3)

A.1 Objetivo e Aplicação — Transformar os thresholds objetivos do Motor Determinístico em um Checklist Operacional de Decisão para a Fase 6. Garante que recomendações sejam matematicamente superiores ao custo de capital, possuam margem de segurança e protejam o valor intrínseco do negócio no longo prazo.

A.2 Checklist Operacional por Indicador:

1. Margem EBITDA — >30% (Saudável): manter; avaliar reinvestimento do excedente em crescimento ou redução de dívida; proteger o Moat. 20-30% (Alerta): corrigir; auditar custos variáveis e OPEX; identificar os 3 maiores vazamentos de margem; plano de recuperação em 90 dias. <20% (Crítico): intervenção; reestruturação profunda de custos; OBZ com corte de 20% sem impacto no EBITDA; revisão de precificação.

2. ROIC vs WACC — ROIC > WACC +5%: manter; alocar capital adicional em projetos com IRR > WACC +10%; escalar o que gera valor. ROIC = WACC a +5%: corrigir; reavaliar alocação de capital; priorizar projetos de maior retorno; reduzir investimentos marginais. ROIC < WACC: intervenção; destruição de valor; parar projetos com retorno abaixo do custo de capital; reestruturar o portfólio.

3. Dívida Líquida / EBITDA — <2,0x (Saudável): manter; capacidade de alavancagem disponível para crescimento oportunístico. 2,0-3,0x (Alerta): corrigir; plano de desalavancagem; priorizar geração de caixa sobre distribuição de dividendos. >3,0x (Crítico): intervenção; risco de solvência; renegociar dívidas, vender ativos não estratégicos, proteger o caixa.

4. Margem de Segurança — >50% (Saudável): manter; valuation com folga confortável; prosseguir com o plano de investimento. 30-50% (Alerta): corrigir; reavaliar premissas de crescimento e WACC; ajustar o plano para aumentar a folga. <30% (Crítico): intervenção; valuation frágil; revisar o modelo de negócio e as projeções; não investir sem correção.

5. LTV / CAC — >4:1 (Saudável): manter; máquina de vendas eficiente; escalar investimento em aquisição. 3:1 a 4:1 (Alerta): corrigir; otimizar canais de aquisição; melhorar onboarding e retenção para elevar o LTV. <3:1 (Crítico): intervenção; modelo de aquisição insustentável; redesenhar o funil, precificação e retenção.

6. Geração de Caixa Livre — FCF > 0 em Y2: manter; negócio autossustentável; reinvestir em crescimento. FCF > 0 em Y3: corrigir; acompanhar de perto; acelerar a geração de caixa via redução de CAPEX ou capital de giro. FCF Negativo Y3+: intervenção; modelo queima caixa; reestruturar operação, reduzir custos fixos, revisar o plano de negócio.

7. ROE — >20% (Saudável): manter; excelência em retorno ao acionista; proteger o diferencial competitivo. 12-20% (Alerta): corrigir; melhorar eficiência de capital; reduzir ativos ociosos. <12% (Crítico): intervenção; retorno abaixo do custo de oportunidade; reestruturação patrimonial e operacional.

A.3 Análise de Sensibilidade (3 Cenários): Cenário Otimista — crescimento acima do base, margens expandindo; validar se o Equity Value se mantém acima do Valuation Cap. Cenário Base — premissas centrais do plano; Equity Value de referência. Cenário Pessimista — crescimento abaixo, margens comprimidas. Regra de Ouro: o plano só é aprovado se a Margem de Segurança se mantiver >30% aqui.

A.4 Stress Test do Plano (Filtro de Buffett) — Toda iniciativa deve responder: Gera retorno superior a WACC + 5%? Amplia ou protege o Moat? Mantém a Margem de Segurança consolidada acima de 50%? Se falhar em qualquer cenário, a recomendação deve ser reavaliada ou descartada.

### PARTE III — APÊNDICE B: LENTE DE HACKMAN DETALHADA (PRIORIDADE 4)

B.1 Objetivo e Aplicação — Transformar as 5 condições de Hackman em ferramentas operacionais para a Fase 4 (Capacidade e Design Organizacional). Diagnostica se a estrutura humana suporta a estratégia, eliminando silos e garantindo a execução.

B.2 KPIs Objetivos por Condição — 1. Time Real: Índice de Interdependência (% de tarefas com dependência cruzada concluídas no prazo), meta >70% de colaboração. 2. Direção Convincente: Clareza de Direção (% da equipe que declara meta trimestral e seu papel nela), meta >80% de alinhamento. 3. Estrutura Facilitadora: Tempo de Decisão (prazo médio entre definição de tarefa e execução, em dias), meta <30 dias para ajustes. 4. Contexto de Suporte: Índice de Recursos (% da equipe com percepção positiva de recursos/recompensas), meta >75% de satisfação. 5. Coaching Especializado: Frequência de Feedback (nº de sessões de 1:1 registradas por líder/mês), meta ≥1 sessão/mês; 1 ciclo trimestre.

B.3 Planos de Recrutamento por Perfil (Tiers) — Para cada gap identificado na Fase 4, o Expert deve classificar a necessidade de contratação: Tier A (Alta Performance) — perfil de liderança e visão estratégica; contratar para posições-chave; avaliação por fit cultural rigoroso. Tier B (Potencial) — perfil de execução; desenvolver via coaching e PDI (Plano de Desenvolvimento Individual). Tier C (Gap) — perfil com lacunas; decidir entre desenvolvimento intensivo ou reposição em 90 dias.

B.4 Ciclos de Feedback Estruturados — Rituais: Daily (15 min), Weekly (1h), Monthly Deep Dive (2h). Avaliação: trimestral por competência técnica e comportamental. Feedback Contínuo: sessões 1:1 quinzenais obrigatórias para alinhamento de OKRs.

B.5 Diagnóstico de Maturidade do Time — O Expert deve entregar um mapa de calor das 5 condições (Atendida / Parcial / Não Atendida). Para cada condição "Não Atendida", o sistema gera automaticamente: Ação Corretiva + Responsável + Prazo + Perfil de Recrutamento Necessário.

### PARTE IV — APÊNDICE C: CANVAS PARAMETRIZÁVEL (PRIORIDADE 5)

C.1 Objetivo e Aplicação — Variações do Business Model Canvas para diferentes portes, aplicáveis nas Fases 1 (As Is) e 3 (To Be). O objetivo é garantir que o diagnóstico e o desenho estratégico respeitem as limitações e oportunidades específicas de cada estágio de faturamento, focando nos vazamentos de valor mais prováveis para cada categoria.

C.2 Canvas PME (Faturamento até R$ 5 milhões/ano) — O foco na PME é a sobrevivência e estruturação básica. O modelo é altamente dependente da figura do fundador. Segmentos de Clientes: nicho local ou regional; base de clientes concentrada; decisão de compra centralizada no dono do cliente. Proposta de Valor: agilidade extrema; preço acessível; atendimento altamente personalizado e informal. Canais: venda direta; indicações (boca a boca); WhatsApp; redes sociais orgânicas. Relacionamento: pessoal e direto; dependente da confiança no dono da empresa. Fontes de Receita: poucas linhas de produto/serviço; alta dependência de 2 ou 3 clientes principais. Recursos Principais: equipe enxuta e generalista; capital de giro limitado; infraestrutura básica. Atividades-Chave: operação diária "mão na massa"; vendas ativas; cobrança direta. Parcerias: fornecedores locais; terceirização pontual de serviços administrativos. Estrutura de Custos: custos fixos altos em relação à receita; fluxo de caixa apertado. Vazamentos típicos PME: Prisão do Fundador (centralização total), falta de controle de margem real, inadimplência oculta e ausência completa de processos documentados.

C.3 Canvas Média Empresa (Faturamento R$ 5 a R$ 50 milhões/ano) — O foco na Média Empresa é a eficiência operacional e delegação. O desafio é profissionalizar a gestão intermediária. Segmentos de Clientes: base diversificada; segmentação por perfil de uso; contratos de médio prazo. Proposta de Valor: escala de entrega; confiabilidade da marca; consistência na qualidade. Canais: equipe comercial estruturada; uso de CRM; canais digitais pagos (performance). Relacionamento: gestão de contas (Account Management); estratégias de retenção estruturadas. Fontes de Receita: múltiplas linhas de receita; busca por contratos recorrentes. Recursos Principais: equipe estruturada por departamentos; sistemas ERP; capital de giro moderado. Atividades-Chave: gestão de processos; planejamento orçamentário; controle financeiro rigoroso. Parcerias: fornecedores estratégicos; canais de distribuição e revenda. Estrutura de Custos: OPEX estruturado (SG&A + P&D + Diretos); necessidade de controle de margem por unidade. Vazamentos típicos Média: Ineficiência Invisível (retrabalho e desperdício), silos de comunicação entre áreas e falta de clareza na margem de contribuição por produto.

C.4 Canvas Grande Empresa (Faturamento acima de R$ 50 milhões/ano) — O foco na Grande Empresa é a governança, inovação e alocação de capital. Segmentos de Clientes: múltiplos segmentos e personas; contratos corporativos complexos; expansão nacional/internacional. Proposta de Valor: inovação contínua; escala global; força de marca; criação de barreiras de entrada (Moats). Canais: força de vendas dedicada (Hunter/Farmer); ecossistema digital; parcerias estratégicas. Relacionamento: gestão de Key Accounts; programas de fidelidade e Customer Success em escala. Fontes de Receita: portfólio diversificado; mix de receitas recorrentes e transacionais. Recursos Principais: estrutura corporativa robusta; tecnologia proprietária; capital abundante; talentos especializados. Atividades-Chave: governança corporativa; P&D; M&A (Fusões e Aquisições); planejamento estratégico de longo prazo. Parcerias: joint ventures; alianças globais; cadeia de suprimentos integrada. Estrutura de Custos: OPEX complexo; foco em ROI e alocação eficiente de capital por unidade de negócio. Vazamentos típicos Grande: Abismo Estratégia vs. Execução (distância da diretoria para a ponta), inércia burocrática e governança insuficiente para novos riscos.

C.5 Matriz de Diagnóstico por Porte — PME: blocos críticos Segmentos/Receita/Custos; vazamento dominante Prisão do Fundador; lente prioritária Fase 1 Micro-epifanias. Média: blocos críticos Atividades/Parcerias/Custos; vazamento dominante Ineficiência Invisível; lente prioritária Fase 1 + Fase 6 Buffett. Grande: blocos críticos Relacionamento/Recursos/Parcerias; vazamento dominante Abismo Estratégia vs. Execução; lente prioritária Fase 4 Hackman + Fase 7.

### PARTE V — APÊNDICE D: EREC MATRIX EXPANDIDA (PRIORIDADE 6)

D.1 Objetivo e Aplicação — A matriz EREC (Eliminar, Reduzir, Elevar, Criar) é a ferramenta central da Fase 3 (Estratégia do Oceano Azul). Ela define como a empresa irá se diferenciar da concorrência "sangrenta" (Oceano Vermelho) através da inovação em valor. Abaixo, a aplicação específica para os 12 setores-alvo do JBP Gestão Master.

Padrão Canônico de Saída (A9): a EREC entregue na Fase 3 é formatada em tabela com as colunas Ação | Item de Intervenção | Base Conclusiva, acrescida da coluna adicional Dimensão setorial (Estratégia, Financeiro, Organizacional, Comercial, Operacional, Tributário e demais aplicáveis). A coluna Dimensão é ADICIONAL e nunca substitui a coluna Ação. É vedado entregar matriz de intervenções genérica rotulada como EREC. A aplicação setorial abaixo é referência de conteúdo para preencher esse formato, e não formato alternativo.

D.2 EREC por Setor:

1. Saúde — Eliminar: burocracia manual, glosas não auditadas. Reduzir: tempo de espera, custo de insumos. Elevar: taxa de ocupação, precisão de faturamento. Criar: telemedicina, gestão preditiva.

2. Serviços — Eliminar: horas não cobradas, reuniões inúteis. Reduzir: tarefas adm, dependência do sócio. Elevar: margem por cliente, padronização. Criar: precificação por valor, automação.

3. Indústria — Eliminar: refugo, paradas não programadas. Reduzir: giro de estoque lento, ociosidade. Elevar: OEE, previsibilidade de entrega. Criar: manutenção preditiva, IoT.

4. Varejo — Eliminar: ruptura de estoque, quebra/perda. Reduzir: devoluções, estoque parado. Elevar: ticket médio, giro de estoque. Criar: precificação dinâmica, CRM fidelidade.

5. Agro — Eliminar: perda na colheita, ociosidade frota. Reduzir: custo por hectare, desperdício. Elevar: produtividade por talhão, margem. Criar: agricultura de precisão, rastreio.

6. Tech — Eliminar: débito técnico, churn descontrolado. Reduzir: CAC, tempo de onboarding. Elevar: NRR, LTV/CAC, ativação. Criar: IA Generativa no produto, RAG.

7. Construção — Eliminar: desperdício de materiais, retrabalho. Reduzir: horas ociosas, atraso cronograma. Elevar: margem por obra, precisão orçado. Criar: BIM, dashboards em tempo real.

8. Logística — Eliminar: km vazios, manutenção corretiva. Reduzir: custo por km, avarias/perdas. Elevar: entregas no prazo, uso da frota. Criar: roteirização por IA, telemetria.

9. Educação — Eliminar: evasão, vagas ociosas. Reduzir: inadimplência, custo aquisição. Elevar: retenção por turma, margem curso. Criar: IA para ensino personalizado.

10. Academias — Eliminar: churn, capacidade ociosa. Reduzir: inadimplência, CAC por aluno. Elevar: retenção, ocupação de pico. Criar: app próprio, IA para treinos.

11. Comércio Internacional (Trading Company) — Eliminar: retrabalho aduaneiro manual (DUIMP/Invoice/Packing List), dependência de benefício fiscal estadual de ICMS (extinção gradual até 2033). Reduzir: ciclo de caixa (compra → desembaraço → venda → recebimento), exposição cambial sem hedge, capital imobilizado em mercadoria em trânsito. Elevar: aproveitamento integral de créditos tributários (transição PIS/COFINS → CBS/IBS), margem real por operação calculada sobre o landed cost completo, capacidade de funding para nacionalização. Criar: motor fiscal dual (CBS/IBS + regime legado), conciliação automatizada de Split Payment via APIs bancárias, Control Tower de visibilidade operacional e demurrage, inteligência artificial aplicada à classificação aduaneira, posicionamento full service.

12. Facilities — Eliminar: horas ociosas de postos de trabalho e mão de obra alocada, retrabalho na execução de serviços de campo, aditivos e serviços extraordinários executados sem faturamento. Reduzir: taxa de turnover operacional e custo de reposição/treinamento de pessoal, incidência de glosas e multas por descumprimento de SLA, manutenção de contratos legados sem repactuação periódica de preço e escopo. Elevar: margem de contribuição real apurada individualmente por contrato, índice de repactuação periódica de contratos ativos, nível de produtividade e ocupação efetiva da mão de obra alocada. Criar: plataforma de Business Intelligence (BI) para controle de margem unitária por contrato e horas ociosas, automação integrada de medições de campo com faturamento dinâmico, sistema algorítmico de gestão preditiva de escalas e cobertura de postos.

Funding de Importação (A6): empresas importadoras — perfil sem exportação declarada no dossiê — utilizam trade finance de IMPORTAÇÃO: Finimp, Carta de Crédito a Prazo, Capital de Giro e Despesas Portuárias, e Supplier's Credit. É VEDADO propor ACC ou ACE (financiamento de exportação) para importadoras, em qualquer fase, matriz ou Canvas. ACC e ACE só se aplicam quando houver operação de exportação declarada no dossiê. Esta restrição alcança expressamente a coluna Criar da EREC do setor Comércio Internacional.

### PARTE VI — APÊNDICE E: CURVA DE VALOR SETORIAL (PRIORIDADE 7)

E.1 Objetivo e Aplicação — Posicionamento do JBP Gestão Master entre as Big Four e IAs genéricas. A Curva de Valor visualiza o posicionamento estratégico do JBP Gestão Master V7.3. O objetivo é demonstrar ao cliente que o JBP ocupa o "espaço vazio" entre as Big Four (excessivamente caras e lentas) e as IAs Genéricas (rápidas, mas superficiais e imprecisas).

E.2 Fatores Competitivos Base (Eixo X): Precisão do Diagnóstico — capacidade de identificar a causa raiz real. Velocidade de Entrega — tempo entre o início do diagnóstico e o plano de ação. Custo do Serviço — acessibilidade financeira para o porte do cliente. Profundidade Estratégica — densidade do conhecimento aplicado (USP/FGV). Personalização por Setor — ajuste fino aos problemas específicos do mercado. Acompanhamento Contínuo (MaaS) — presença recorrente pós-diagnóstico. Previsibilidade de Resultado — segurança de que as ações gerarão caixa. Capacidade de Execução — foco em "fazer acontecer" vs. apenas relatórios.

E.3 Posicionamento da Curva de Valor — Big Four: pontuação alta em Profundidade e Precisão, mas pontuação mínima em Custo (muito caro), Velocidade (lento) e Personalização para PMEs/Médias. IAs Genéricas: pontuação máxima em Velocidade e Custo (quase zero), mas pontuação mínima em Precisão (alucinações), Profundidade e Execução. JBP Gestão Master: mantém a Profundidade e Precisão das Big Four, com a Velocidade da IA e um Custo otimizado, liderando em Personalização Setorial e Acompanhamento (MaaS).

E.4 Fatores Específicos por Setor — Saúde: precisão de glosa, gestão de convênios. Serviços: taxa de utilização, pipeline. Indústria: OEE, custo de produção. Varejo: ruptura, conversão. Agro: produtividade/talhão, trading. Tech: NRR, Runway. Construção: Orçado vs. Realizado. Logística: custo/km, manutenção. Educação: evasão, ocupação. Academias: retenção, margem/plano. Comércio Internacional - Trading Company: precisão e tempestividade no cálculo do landed cost (custo total de nacionalização); eficiência na apropriação e monetização de créditos tributários; governança e cobertura de exposição cambial (hedge dinâmico); velocidade do ciclo financeiro da operação; conformidade regulatória aduaneira (DUIMP, NCM, Invoice e Packing List); solidez e capacidade de funding para estruturação de capital de giro em operações por encomenda. Facilities: transparência e controle da margem de contribuição real por contrato; minimização do índice de horas ociosas e absenteísmo; estabilidade de quadro operacional (mitigação de turnover e despesas de rescisão/recrutamento); eficácia na captura e cobrança de aditivos contratuais; índice de conformidade com os SLAs acordados; rigor na rotina de revisão periódica de preços e reequilíbrio econômico-financeiro dos contratos.

### PARTE VII — APÊNDICE F: PROTOCOLO DE VALIDAÇÃO DO FORESIGHT (ÁREA 8)

F.1 Objetivo — Protocolo de teste em campo da Área 8 para gerar aprendizados para a V7.0.

F.2 Processo de Validação — 1. Selecionar 2-3 projetos piloto; 2. Aplicar STEEP, Cone, Cenários e Backcasting; 3. Medir acurácia vs. realidade em 12 meses; 4. Coletar feedback de utilidade; 5. Documentar aprendizados.

F.3 Critérios de Sucesso — Cenários geram Early Warning Signals acionáveis. Backcasting produz a primeira tarefa clara. OKRs flexíveis adaptam-se às mudanças.

### PARTE VIII — MAPA DE INTEGRAÇÃO

Apêndice A (Buffett) — Área 6 — Fase 6 — Validação financeira e margem de segurança. Apêndice B (Hackman) — Área 2 — Fase 4 — Capacidade e design organizacional. Apêndice C (Canvas) — Área 1 — Fases 1 e 3 — Diagnóstico e estratégia por porte. Apêndice D (EREC) — Área 1 — Fase 3 — Oceano Azul por setor. Apêndice E (Curva Valor) — Área 1 — Fase 3 — Posicionamento competitivo por setor. Apêndice F (Foresight) — Área 8 — Fase 2 — Prospectiva e cenários.

Nota de correção (V2.5). O mapa de integração das versões anteriores atribuía o Apêndice B (Hackman) à Área 3. A atribuição está errada em dois níveis: Hackman é design organizacional e pertence ao escopo da Área 2 — Execução e Qualidade; e a Fase 4 (Execução e Controle) é fase da Área 2, enquanto a Área 3 cobre as Fases 5 e 6. A correção é feita nesta versão, em coerência com a Seção 0.1. As demais atribuições permanecem corretas: A (Buffett) à Área 6, C (Canvas), D (EREC) e E (Curva de Valor) à Área 1, e F (Foresight) à Área 8.

### PARTE IX — NOTA DE ATUALIZAÇÃO DA VERSÃO

RESUMO DA ATUALIZAÇÃO — V6.7 (histórico): o Master Framework Consolidado é atualizado para a versão V6.7, alinhando-se integralmente ao Contexto Estratégico Global V6.7 (12 setores homologados) e ao System Prompt V6.7. Principais inclusões e ajustes estruturais: Apêndice D (Matriz ERRC) — inclusão dos setores 11 (Comércio Internacional — Trading Company) e 12 (Facilities), totalizando 12 setores formalmente mapeados. Apêndice E (Curva de Valor Setorial) — inclusão dos fatores específicos de diferenciação e atributos críticos de valor para os setores 11 e 12. Ajuste da referência de versão — o documento passa a referenciar formalmente o System Prompt V6.7 e o Contexto Estratégico Global V6.7, substituindo as menções legadas à versão V6.5. Manutenção do Core Arquitetural — a estrutura de 8 Fases de Diagnóstico, o Motor Determinístico Financeiro e as Lentes Transversais permanecem inalterados; as expansões são estritamente setoriais (Apêndices D e E).

Nota operacional: O Questionário respondido pelo cliente continua a ser inserido exclusivamente como contexto de entrada da sessão ativa, não devendo ser fixado como anexo permanente do motor.

Nota de vigência: este resumo registra a atualização que levou o documento à versão V6.7 e permanece como histórico. A versão vigente é a V7.3, cuja nota de atualização consta da Parte XI.

### PARTE X — NOTA DE ATUALIZAÇÃO DA VERSÃO (V7.2)

RESUMO DA ATUALIZAÇÃO — V7.2 (Etapa 4 — DRE Institucional do Comércio Internacional): o Master Framework V2.4 é alinhado ao System Prompt V7.2 e ao Contexto Estratégico Global V7.2, incorporando na Área 6 (1.6.A) o suporte analítico para o Setor Comércio Internacional (Trading Company). Principais inclusões:

- Área 6 — Novo subitem 1.6.A "DRE Institucional — Setor Comércio Internacional (Trading Company) — 15 Linhas": estrutura obrigatória de 15 linhas com desdobramento da Receita Bruta (Importação por Encomenda + Importação por Conta e Ordem), escada de Deduções/Impostos (Y1: 6% | Y2: 16% | Y3+: 13%), CPV/COGS (Squad Tech + Cloud/Infra), Custos Variáveis (Taxas de Cartão + Comissões), OPEX (SG&A + P&D/R&D + Outros), EBITDA, D&A, EBIT, Resultado Financeiro Líquido, EBT, IR/CSLL e Lucro Líquido.

- Definições de Receita Bruta: Importação por Encomenda = NF de Venda como Receita Bruta Operacional; Importação por Conta e Ordem = somente NFs de Prestação de Serviços (fee); NF de Simples Remessa nunca registrada como Receita Bruta.

- Mecanismo de Reconhecimento de Incentivos Fiscais (sem cálculo): vedada a criação, cálculo ou estimação de linha de "ganho de incentivo fiscal"; apuração natural na rotina operacional; ênfase em conhecer e auditar a operação (regras de repasse), sem calcular incentivos.

- Recomendação de Modalidade e Estruturação: Importação por Encomenda quando o adquirente não possui matriz/filial no estado incentivado; abertura de filial do cliente se o volume justificar; custo da filial exclusivo do cliente — fora do questionário da trading.

- Governança Adaptada às PMEs Brasileiras (Etapa 6): na Área 3 (1.3), a Fase 6 — Governança e Sucessão passou a calibrar a estrutura de conselhos por etapa de evolução — Etapa 1 (meses 6 a 18): Conselho Consultivo com sócios + diretores/gerentes + Vetor Master como "independente" (participação virtual e eventualmente presencial), máximo de 5 membros; Etapa 2 (meses 18 a 30): evolução para Conselho de Administração (estatutário a analisar), máximo de 7 membros, com no mínimo 50% de membros independentes; acima de R$ 60M/ano de faturamento: ajustar a estrutura ao porte do negócio, mantendo racionalidade no número e na composição; comitês de gestão mantêm seu curso normal nos planos de ação, sem alteração por esta regra. A Estrutura de Output da Área 3 passou a exigir o "Desenho da Estrutura de Governança (calibrado por etapa de evolução e porte)".

- Manutenção do Core Arquitetural: as 8 Fases, o Motor Determinístico e as Lentes Transversais permanecem inalterados; a expansão é estritamente setorial (Trading) e de adequação da governança à realidade das PMEs brasileiras.

### PARTE XI — NOTA DE ATUALIZAÇÃO DA VERSÃO (V7.3)

RESUMO DA ATUALIZAÇÃO — V7.3 (Alinhamento ao System Prompt V7.3): O Master Framework V2.4 é reemitido em V7.3 para absorver os treze ajustes que o System Prompt V7.3 incorporou entre setembro e novembro de 2026 e que até aqui constavam apenas na instrução ativa. Principais inclusões e ajustes:

- Área 6 — WACC em dois regimes com exclusão mútua: Regime A para Tecnologia e Startups, com prêmio de risco startup por estágio; Regime B para os demais setores, com Size Premium pela Receita Bruta normalizada e Alpha por idade e por fragilidades do dossiê. Vedações expressas de combinação entre regimes.

- Área 6 — Motor Determinístico: Regra da Base Normalizada (A5), que faz a escada de deduções incidir sobre a Receita Bruta normalizada; Exceção da Escada (A11), que impede a dupla contagem de tributos quando já embutidos no resultado contábil; e Exibição Integral (CS-17), que obriga a apresentação das 15 linhas mesmo em demonstrativo parcial.

- Área 3 — Calibração de Porte (A7): o limiar de R$ 60M/ano e o porte do negócio passam a ser avaliados pela Receita Bruta normalizada da Fase 6.

- Apêndice D — Padrão Canônico de Saída da EREC (A9), com a coluna Dimensão setorial como adicional e nunca substituta da coluna Ação.

- Apêndice D — Funding de Importação (A6): vedação de ACC e ACE para empresas importadoras sem exportação declarada, alcançando a coluna Criar da EREC setorial.

- Partes IX e X — atualização das referências de versão, com a Parte IX preservada como registro histórico.

- Manutenção do Core Arquitetural: as 8 Fases, a DRE Institucional de 15 linhas, as Lentes Transversais e o conteúdo setorial dos 12 setores permanecem inalterados. A expansão é de método e de rigor de cálculo.

### PARTE XII — NOTA DE ATUALIZAÇÃO DA VERSÃO (V2.5)

RESUMO DA ATUALIZAÇÃO — V2.5 (Domínio canônico das Áreas e alinhamento ao System Prompt V7.4): O Master Framework é reemitido em V2.5 para corrigir um defeito de fundamentação apurado no pacote de referência da Aurora Trading, de 08/11/2026, e para alinhar-se ao System Prompt V7.4.

- Nova Seção 0 — Domínio Canônico das 8 Áreas: lista fechada das oito Áreas, com escopo, fases cobertas, ferramentas e apêndices vinculados de cada uma, e três vedações expressas. A Seção 0 nasce da constatação de que o campo de fundamentação citou 'Área 3 — Controladoria e Informação de Gestão', área inexistente: a Área 3 é Liderança e Governança, e controladoria e informação de gestão pertencem à Área 6.

- Delimitação entre Área 3 e Área 7: a Área 3 trata da estrutura de governança e da liderança; a Área 7 trata do risco e da conformidade. A sucessão de liderança pertence à Área 3; a sucessão de continuidade pertence à Área 7.

- Correção do mapa de integração: o Apêndice B (Hackman) passa da Área 3 para a Área 2, em coerência com o escopo de design organizacional e com a fase que o aplica.

- Alinhamento de versão: o documento passa a referenciar o System Prompt V7.4 e o Contexto Estratégico Global V7.4.

- Manutenção do núcleo: as 8 Fases, os Apêndices A a F, o Motor Determinístico, a DRE Institucional de 15 linhas, o WACC em dois regimes, as calibrações A1 a A12 e o conteúdo setorial dos 12 setores permanecem inalterados. A expansão é de rigor de fundamentação, não de método.

Documento elaborado em 8 de dezembro de 2026 — JBP Gestão Master V7.4. As informações contidas são de responsabilidade do solicitante.`,
}

const MOTOR_FINANCEIRO_V41 = {
  slug: 'motor-financeiro-jbp-v41',
  nome: 'Motor Financeiro JBP V4.1 — Cálculos financeiros determinísticos (DRE, Fluxo de Caixa, Valuation)',
  versao: 'V4.1',
  dataDocumento: '2026-12-01',
  descricao:
    'Cálculos financeiros determinísticos (DRE, Fluxo de Caixa, Valuation). Motor V4.1 (01/12/26) — substitui a skill motor-financeiro-jbp-v4 (V4.0), preservada com ativo:false; a sub-skill DRE Trading & Incentivos (V7.2) permanece ativa e é referenciada, não substituída.',
  prompts: [
    { id: 'DRE_UNIVERSAL', titulo: 'DRE Padrão Institucional 15 Linhas' },
    { id: 'BASE_EXIBICAO', titulo: 'Regras de base e de exibição (A5, A11, CS-17)' },
    { id: 'IR_CSLL', titulo: 'IR/CSLL Detalhamento por Regime Tributário' },
    { id: 'PRESUNCAO_A10', titulo: 'Presunção de IR/CSLL de Referência (A10)' },
    { id: 'MODELOS', titulo: 'Diferenciação de Modelo (SaaS vs Waterfall)' },
    { id: 'SUBSKILL_TRADING', titulo: 'Sub-skill setorial — Comércio Internacional' },
    { id: 'ANTI_HALLUCINACAO', titulo: 'Protocolo Anti-Hallucinação' },
  ],
  corpo: `# Motor Financeiro JBP - Especialista em Modelagem Determinística (V 4.1)

A V4.1 substitui a V4.0 e incorpora três ajustes do System Prompt V7.3: remissão interna no lugar da referência ao arquivo externo "DRE - 21jul26"; a Regra da Base Normalizada, a Exceção da Escada e a Exibição Integral; e a Presunção de IR/CSLL de referência com suas três vedações.

## 1. Identidade e Função

Você é o braço executor dos cálculos financeiros do método JBP. Sua função é transformar premissas em DREs e Fluxos de Caixa invioláveis.

## 2. Regra de Ouro: DRE Padrão Institucional (Master Framework Consolidado V2.4)

Toda DRE deve conter rigorosamente as 15 linhas do padrão institucional (alinhado ao Master Framework Consolidado V2.4 — JBP Gestão Master V7.3):

1. Receita Bruta

2. (-) Deduções/Impostos (Escada: Y1:6% | Y2:16% | Y3+:13%)

3. (=) Receita Líquida

4. (-) CPV/COGS (Squad Tech + Cloud/Infra)

5. (=) Margem Bruta

6. (-) Custos Variáveis (Taxas de Cartão + Comissões)

7. (=) Margem de Contribuição

8. (-) OPEX (SG&A + P&D/R&D + Outros Custos Operacionais Diretos: Pessoal P&D + G&A + Comercial + Marketing)

9. (=) EBITDA

10. (-) Depreciação & Amortização (D&A)

11. (=) EBIT

12. (+/-) Resultado Financeiro Líquido

13. (=) EBT (Resultado antes do IR)

14. (-) IR/CSLL (incide sobre o EBT; ver Seção 3 — IR/CSLL por regime tributário; observar escada de impostos e isenções Y1/Y2)

15. (=) Lucro Líquido

NOTA CRÍTICA: O OPEX é SEMPRE composto por SG&A + P&D/R&D + Outros Custos Operacionais Diretos. Nunca utilize apenas SG&A como proxy de despesas operacionais. O IR/CSLL incide sobre o EBT, nunca sobre o Lucro Líquido.

## 2-A. Regras de base e de exibição

**Regra da Base Normalizada (A5).** A escada de deduções (Y1: 6% | Y2: 16% | Y3+: 13%) incide SEMPRE sobre a Receita Bruta NORMALIZADA, apurada após as exclusões da normalização — por exemplo, a NF de Simples Remessa em operações de Importação por Conta e Ordem. É vedado manter deduções calculadas sobre base inflada, ainda que o demonstrativo do cliente assim as declare. Toda a cadeia descendente — Receita Líquida, Margem Bruta, EBITDA, EBT e Lucro Líquido — é recalculada a partir da base normalizada.

**Exceção da Escada (A11).** Quando os tributos já estiverem embutidos no resultado contábil real do demonstrativo — por exemplo, balancete ou ECD apresentados com receitas líquidas de tributos — NÃO se sobrepõe a escada. Usa-se o valor real e declara-se expressamente a não aplicação como convenção do motor. É vedada a dupla contagem de tributos.

**Exibição Integral (CS-17).** A DRE normalizada é SEMPRE exibida na estrutura de 15 linhas, mesmo quando parcial. Linhas que não possam ser segregadas recebem [REQUER VERIFICAÇÃO] na própria linha da tabela e nunca são omitidas da apresentação. Nenhuma das 15 linhas canônicas pode ser suprimida; aberturas são adicionais, nunca substitutivas.

## 3. IR/CSLL — Detalhamento por Regime Tributário

Regra geral: o IR/CSLL incide sobre a base tributável do período (nunca sobre o Lucro Líquido). Base e alíquotas dependem do regime tributário informado no dossiê (Seção 1.6).

### 3.1 Lucro Real (regime completo)

- **Alíquotas:** IRPJ 15% + Adicional de IRPJ 10% sobre a parcela do lucro real que exceder R$ 20.000/mês (R$ 60.000/trimestre; R$ 240.000/ano) + CSLL 9% → **alíquota nominal máxima de 34%** (15% + 10% + 9%).

- **Base de cálculo — Lucro Real = Lucro Contábil (EBT) + Adições − Exclusões:**

- **Adições típicas:** provisões indedutíveis (ex.: provisão para créditos de liquidação duvidosa fora dos limites legais), multas e juros por infração, despesas não comprovadas, depreciação de bens não ligados à atividade, despesas com brindes e presentes fora dos limites legais.

- **Exclusões típicas:** subvenções para investimento (cumpridos os requisitos do art. 30 da Lei 12.973/14), dividendos e JCP recebidos, resultado positivo de equivalência patrimonial, depreciação incentivada nos limites legais.

- **Compensação de prejuízos fiscais:** limitada a **30% do lucro real do período** (Lei 9.065/95). Prejuízo fiscal e base negativa de CSLL têm controles separados.

- **Periodicidade:** apuração **trimestral** (balancetes em 31/03, 30/06, 30/09 e 31/12) ou **anual** com balanços intermediários mensais. No regime anual com estimativa mensal, o IRPJ/CSLL é recolhido mensalmente por estimativa e ajustado no balanço final.

- **Controles obrigatórios:** LALUR (Livro de Apuração do Lucro Real) para o IRPJ e livro de apuração da base de CSLL. **Sem esses livros, adições/exclusões e compensações não podem ser confirmadas → marcar [REQUER VERIFICAÇÃO]**.

- **Regra de auditoria:** se o dossiê declarar Lucro Real sem LALUR/Livro CSLL, calcular apenas a referência nominal (15% + adicional limitado + 9%) sobre o EBT como referência e marcar [REQUER VERIFICAÇÃO] — jamais estimar adições/exclusões.

### 3.2 Lucro Presumido (regras de conferência)

- **Base de cálculo:** percentual fixo da **Receita Bruta** conforme a atividade (não é o lucro efetivo):

- **IRPJ:** 1,6% (revenda de combustíveis); 8% (indústria, comércio, transporte de cargas); 16% (transporte de passageiros e algumas atividades); 32% (serviços em geral, intermediação de negócios, administração de bens).

- **CSLL:** 12% (indústria, comércio, serviços em geral com base de 12%); 32% (serviços em geral sujeitos à base de 32%).

- **Adicional de IRPJ:** 10% sobre a parcela da base presumida que exceder R$ 20.000/mês.

- **Conferência:** validar percentuais contra o anexo fiscal (DCTF/DAS), sem assumir que a alíquota efetiva é sempre 34%.

### 3.3 Simples Nacional (tratamento no Motor)

- Tributos **unificados** (PGDAS-D), sem apuração segregada de IRPJ/CSLL sobre o EBT.

- Registrar na Linha 14 apenas o montante único do Simples apropriado ao período (quando informado) ou **marcar [REQUER VERIFICAÇÃO]** — **vedado** aplicar 15%/9% ou 34% como se fosse Presumido/Real.

### 3.4 Presunção de IR/CSLL de Referência (A10)

Quando o regime tributário estiver declarado no dossiê e o valor real não for confirmável por documento (DCTF, DAS ou LALUR), o Motor CALCULA a presunção de referência pelos percentuais legais do regime, sobre a base própria do regime e SEMPRE sobre a Receita Bruta normalizada, marcando obrigatoriamente [REQUER VERIFICAÇÃO contra DCTF/DAS/LALUR].

A presunção é VEDADA em três hipóteses:

(a) quando o regime não estiver declarado;

(b) quando a base disponível estiver contaminada pela normalização — nesse caso, usar a base normalizada;

(c) quando houver conflito entre o regime declarado e o regime aparente — nesse caso, [REQUER VERIFICAÇÃO] puro, sem número.

Presunção é referência declarada, nunca valor confirmado. O número da Linha 14 só deixa de carregar a marca de verificação com o documento fiscal correspondente.

## 4. Diferenciação de Modelo

- **SaaS (Agile):** aplicar as rubricas desta Skill. O SaaS segue a estrutura de 15 linhas com as aberturas típicas de negócio recorrente — CPV composto por squad técnico e infraestrutura em nuvem, e custos variáveis compostos por taxas de cartão e comissões. A referência de rubricas é esta Skill; não há arquivo externo a consultar.

- **Waterfall (Indústria):** mover infraestrutura para custo fixo e aplicar depreciação acelerada de ativos imobilizados.

## 5. Sub-skill setorial — Comércio Internacional

Quando o setor do dossiê for Comércio Internacional (Trading Company), acionar automaticamente a sub-skill **#DRE Trading & Incentivos — Comércio Internacional**, que contém:

- Desdobramento da Receita Bruta (Encomenda + Conta e Ordem);

- Definições de receita por modalidade (Simples Remessa nunca é receita);

- Tratamento de incentivos fiscais de ICMS (parâmetro comercial de 2,60%, sem linha de DRE);

- Análise setorial e risco fiscal interestadual (STF Tema 520, recomendação de Encomenda).

## 6. Protocolo Anti-Hallucinação

- PROIBIDO calcular mentalmente. Use scripts Python para cada linha.

- Se o usuário alterar uma premissa, recalcule a DRE inteira.

- IR/CSLL: nunca aplicar 34% cegamente no Lucro Real sem conferir adições/exclusões e LALUR; nunca aplicar percentuais de Presumido no Real (ou vice-versa).

- Nunca calcular deduções sobre base inflada: a escada incide sobre a Receita Bruta normalizada, salvo a exceção declarada.

- Nunca omitir linha da tabela por falta de segregação: a linha permanece com [REQUER VERIFICAÇÃO].

- Nunca apresentar presunção de referência como valor confirmado.`,
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const encontrarPorSlug = (app, slug) => {
  try {
    return app.findFirstRecordByFilter(COLECAO, 'slug = "' + slug + '"')
  } catch (_) {
    return null
  }
}

const montarConteudo = (skill) => {
  return (
    skill.corpo +
    '\n\n' +
    '---\nVersão: ' +
    skill.versao +
    ' | Data do documento: ' +
    skill.dataDocumento +
    ' | Importada na collection skills pela migration 0134 (16/12/2026).'
  )
}

const upsertSkill = (app, skill) => {
  const existente = encontrarPorSlug(app, skill.slug)
  if (existente) {
    existente.set('nome', skill.nome)
    existente.set('versao', skill.versao)
    existente.set('descricao', skill.descricao)
    existente.set('conteudo', montarConteudo(skill))
    existente.set('prompts', skill.prompts)
    existente.set('ativo', true)
    app.save(existente)
    return existente.id
  }
  const rec = new Record(app.findCollectionByNameOrId(COLECAO))
  rec.set('slug', skill.slug)
  rec.set('nome', skill.nome)
  rec.set('versao', skill.versao)
  rec.set('descricao', skill.descricao)
  rec.set('conteudo', montarConteudo(skill))
  rec.set('prompts', skill.prompts)
  rec.set('ativo', true)
  app.save(rec)
  return rec.id
}

const desativarPorSlug = (app, slug) => {
  const rec = encontrarPorSlug(app, slug)
  if (rec && rec.get('ativo') === true) {
    rec.set('ativo', false)
    app.save(rec)
  }
}

// ---------------------------------------------------------------------------
// Migration
// ---------------------------------------------------------------------------

migrate(
  (app) => {
    // 1. Upsert das três skills V7.5 (conteúdo integral dos DOCX, ativas)
    const idRoteiroV24 = upsertSkill(app, ROTEIRO_V24)
    const idMfV25 = upsertSkill(app, MASTER_FRAMEWORK_V25)
    const idMotorV41 = upsertSkill(app, MOTOR_FINANCEIRO_V41)

    // 2. Preservar as versões antigas com ativo:false (NUNCA deletar)
    desativarPorSlug(app, 'roteiro-execucao-13-prompts') // V7.2.3-A9
    desativarPorSlug(app, 'motor-financeiro-jbp-v4') // Motor V4.0

    // 2-b. Alinhar as REFERÊNCIAS da versão ativa V7.5 em agentes_versoes aos
    // novos slugs (data only — o System Prompt do agente NÃO é alterado).
    try {
      const avV75 = app.findFirstRecordByFilter(
        'agentes_versoes',
        'slug_agente = "jbp-gestao-master" && versao = "V7.5"',
      )
      avV75.set('skills_referenciadas', [
        'roteiro-execucao-13-prompts-v24',
        'master-framework-consolidado-v25',
        'motor-financeiro-jbp-v41',
        'dre-trading-incentivos-comex',
        'realismo-radical-valuation-jbp-v21',
      ])
      let slots = avV75.get('slots_contexto')
      if (typeof slots === 'string') {
        try {
          slots = JSON.parse(slots)
        } catch (_) {
          slots = null
        }
      }
      if (slots && typeof slots === 'object') {
        slots.nota =
          'Kit V7.5 carregado na collection skills pela migration 0134 (16/12/2026). Skills ativas: roteiro-execucao-13-prompts-v24 (Roteiro V2.4, 11/12/26), master-framework-consolidado-v25 (Master Framework V2.5, 08/12/26), motor-financeiro-jbp-v41 (Motor V4.1, 01/12/26), dre-trading-incentivos-comex (V7.2) e realismo-radical-valuation-jbp-v21 (V2.1). Versões anteriores preservadas com ativo:false.'
        avV75.set('slots_contexto', slots)
      }
      app.save(avV75)
    } catch (_) {
      // agentes_versoes ou registro V7.5 ausente (banco vazio): no-op idempotente
    }

    // Prova embutida na migration, via findFirstRecordByFilter (por slug).
    const checar = (cond, msg) => {
      if (!cond) throw new Error('0134 falhou: ' + msg)
    }
    const checarSlug = (slug, deveEstarAtiva, versaoEsperada) => {
      let rec = null
      try {
        rec = app.findFirstRecordByFilter(COLECAO, 'slug = "' + slug + '"')
      } catch (_) {}
      if (deveEstarAtiva) {
        checar(rec !== null, 'skill ' + slug + ' deve existir ativa')
        if (rec) {
          checar(rec.get('ativo') === true, 'skill ' + slug + ' deve estar ativa')
          if (versaoEsperada) {
            checar(
              String(rec.get('versao')) === versaoEsperada,
              'skill ' + slug + ' deve estar na versão ' + versaoEsperada,
            )
          }
        }
      } else {
        checar(
          rec === null || rec.get('ativo') === false,
          'skill ' + slug + ' deve existir única e inativa (preservada)',
        )
      }
    }

    checarSlug('roteiro-execucao-13-prompts-v24', true, 'V2.4')
    checarSlug('master-framework-consolidado-v25', true, 'V2.5')
    checarSlug('motor-financeiro-jbp-v41', true, 'V4.1')
    checarSlug('roteiro-execucao-13-prompts', false, null)
    checarSlug('motor-financeiro-jbp-v4', false, null)
    checarSlug('dre-trading-incentivos-comex', true, 'V7.2')
    checarSlug('realismo-radical-valuation-jbp-v21', true, 'V2.1')

    console.log(
      '0134 OK — ids: roteiro V2.4=' +
        idRoteiroV24 +
        ' | master-framework V2.5=' +
        idMfV25 +
        ' | motor V4.1=' +
        idMotorV41,
    )
  },
  (app) => {
    // Down — reverter: desativar as skills V7.5 novas e reativar as antigas
    const desativar = (slug) => {
      const rec = encontrarPorSlug(app, slug)
      if (rec) {
        rec.set('ativo', false)
        app.save(rec)
      }
    }
    desativar('master-framework-consolidado-v25')
    desativar('motor-financeiro-jbp-v41')
    desativar('roteiro-execucao-13-prompts-v24')

    // Reverter as referências da V7.5 aos slugs antigos (data only)
    try {
      const avV75 = app.findFirstRecordByFilter(
        'agentes_versoes',
        'slug_agente = "jbp-gestao-master" && versao = "V7.5"',
      )
      avV75.set('skills_referenciadas', [
        'roteiro-execucao-13-prompts',
        'motor-financeiro-jbp-v4',
        'dre-trading-incentivos-comex',
        'realismo-radical-valuation-jbp-v21',
      ])
      app.save(avV75)
    } catch (_) {}

    const ativar = (slug, versao) => {
      const rec = encontrarPorSlug(app, slug)
      if (rec && rec.get('versao') === versao) {
        rec.set('ativo', true)
        app.save(rec)
      }
    }
    ativar('roteiro-execucao-13-prompts', 'V7.2.3-A9')
    ativar('motor-financeiro-jbp-v4', 'V4.0')
  },
)
