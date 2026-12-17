// 0137-B — Kit V7.5 parte 2/3: conteúdo integral da skill "Instrução de Comando 0" V2.4.0
// Fonte de verdade: Instrucao_Comando_0_Expert_JBP_GM_V2.4.0_11dez26.docx (anexo do titular, 11/12/2026).
// Reprodução INTEGRAL e fiel — sem resumo, sem paráfrase. Importado como módulo pela 0137.

// @ts-nocheck
/* eslint-disable */
const COMANDO0_V240 = `INSTRUÇÃO DE COMANDO 0 — VERSÃO 2.4.0

Contrato de Saída Estruturada — Pacote V2.0 e os Três Níveis de Profundidade

Projeto: Expert JBP Gestão Master V7.3 — pré-requisito dos comandos de App

Data de criação desta versão: 11 de dezembro de 2026

Versões substituídas: V2.3.9 (09/12/2026), V2.3.8 (09/12/2026), V2.3.7 (08/12/2026), V2.3.6 (07/12/2026), V2.3.5 (04/12/2026), V2.3.4 (04/12/2026), V2.3.3 (02/12/2026)

Documento Confidencial — Uso Interno

# Nota de reemissão (V2.4.0)

Esta é a Versão 2.4.0, de 11 de dezembro de 2026. É uma reemissão de emenda aditiva, e nasce da auditoria de fidelidade do dossiê da Aurora Trading contra o Questionário Consolidado. A auditoria apurou três fatos que nenhuma regra anterior alcançava. O primeiro: o dossiê declarava a versão V7.2 do instrumento e respondia a outro formulário — 12 respostas sem pergunta de origem, 15 com enunciado alterado e 11 perguntas sem resposta —, e nada no validador acusou a divergência. O segundo: o pacote somou R$ 5,75 milhões de fee ao EBITDA sob a premissa de que era receita sem custo, quando o fee é Receita Bruta que paga todos os custos do full service. O terceiro: o cenário plano era apresentado como projeção, quando é limite superior obtido na hipótese de que o fee não tenha custo deduzido.
Esta versão cria três dispositivos e corrige um. Cria a regra R18, de fidelidade do dossiê ao instrumento, com os campos instrumento_versao, instrumento_hash e pergunta_id por resposta; a contagem de regras de validação passa de 17 para 18. Cria a Seção 8-E, com a Regra de Leitura Financeira de Trading, vinculante para o setor de Comércio Internacional. Corrige a Seção 8-D, que passa a exigir piso demonstrável e teto declarado em lugar de duas curvas simétricas. E acrescenta o item de auditoria correspondente na Seção 7.3. O arquivo da V2.3.9 deve ser descartado.

# Nota de reemissão (V2.3.9)

Esta é a Versão 2.3.9, de 09 de dezembro de 2026, emitida no mesmo dia da V2.3.8. É uma reemissão de emenda à QUALIDADE DO CONTEÚDO ENTREGUE. A auditoria do pacote V2 da Aurora Trading apurou um defeito que nenhuma regra anterior alcançava: as sete dimensões do 5W2H estavam todas preenchidas e, ainda assim, não estavam resolvidas. As seis etapas de cada um dos 24 planos repetiam literalmente o mesmo texto no campo 'Por que', que era a justificativa do plano e não a finalidade da etapa; e o campo 'Como' era colado pela posição da etapa, produzindo instruções incoerentes — a etapa 'Aprovar em reunião de sócios com ata' recebeu como método 'comunicação oficial, treinamento e lista de presença'. É a Lição 30 aplicada ao nível da etapa: validar presença de campo não é validar conteúdo. Esta versão amplia a R10 para exigir as sete dimensões RESOLVIDAS, com vedação de repetição de texto entre etapas do mesmo plano e de 'Como' incoerente com a natureza da ação; cria a Seção 8-D, que institui o cenário duplo no Motor e a rotulagem obrigatória de cenário descritivo e cenário condicional; cria a Seção 6.5.11, que fixa a precedência do critério de entrada sobre a janela temporal na definição de onda; acrescenta o quarto plano de verificação da Seção 7.3; amplia a vedação da camada cliente do Plano Diretor para alcançar a citação de calibração pelo código ou pelo nome; e ajusta a Nota 7.1.6 para tratar uniformidade absoluta de etapas como indício de template. A contagem de regras de validação permanece em 17. O arquivo da V2.3.8 deve ser descartado.

# Nota de reemissão (V2.3.8)

Esta é a Versão 2.3.8, de 09 de dezembro de 2026. É uma reemissão de emenda pontual, com dois objetos. O primeiro é a correção de duas linhas da Tabela 7.1 — OKRs e Linhas de Hoshin — que a V2.3.7 manteve ancoradas na matriz de referência da V2.3.5 sem observar que a Regra de Cobertura Integral da Seção 6.5.9 havia removido a premissa que as justificava. O segundo é a declaração expressa do princípio que separa, na matriz de profundidade, as linhas DEPENDENTES das linhas INDEPENDENTES, para que o defeito não se repita em nenhuma linha futura. A emenda alcança exclusivamente essas duas linhas, a Nota 7.1.1, a Seção 7.2 e o registro de vigência. A contagem de regras de validação permanece em 17, e nenhuma outra linha da matriz é alterada. O arquivo da V2.3.7 deve ser descartado.

# Nota de reemissão (V2.3.7)

Esta é a Versão 2.3.7, de 08 de dezembro de 2026. É uma reemissão de emenda estrutural que corrige três defeitos apurados em revisão do próprio titular. O primeiro é a inversão de profundidade: a V2.3.6 atribuía ao nível Completo um teto de planos de ação superior ao do nível Profundo, o que tornava o nível mais raso potencialmente mais volumoso que o mais profundo. O segundo é a ausência de âncora: os intervalos da V2.3.6 elevavam tetos acima do que a matriz de referência da V2.3.5 já praticava, sem que houvesse decisão que autorizasse fazê-lo. O terceiro é a natureza da contagem de etapas: tratada como faixa a ser cumprida, ela forçava o gerador a cortar ou inflar etapas para caber no número. Esta versão resolve os três pela mesma via — preserva integralmente os valores da matriz da V2.3.5 e converte cada um em FAIXA, sem elevar teto, e retira do total de etapas a natureza de critério de validação. Acrescenta a Regra de Cobertura Integral de um projeto por objetivo estratégico, os campos onda_execucao e dependencias, a regra R17 e o Plano Diretor de Execução como terceiro artefato, na forma da D39. A contagem de regras de validação passa de 16 para 17. O arquivo da V2.3.6 deve ser descartado.

# Nota de reemissão (V2.3.6)

Esta é a Versão 2.3.6, de 07 de dezembro de 2026. É uma reemissão de emenda estrutural, motivada por três decisões do titular tomadas entre 04 e 07 de dezembro. A D36 confirma que o modo CTA entrega P1, P2 e P3 com conteúdo, e que essa entrega é mais ampla que a do Expert por decisão comercial declarada, e não por descuido de implementação. A D37 substitui as contagens fixas da matriz de profundidade por intervalos, porque o Vetor Master opera como sistema especialista sobre casos setoriais distintos: o pacote da Aurora Trading é um caso de referência de um setor, e não uma matriz universal. A D38 especifica, na Seção 6.5, os campos de cada um dos seis arrays da Parte B — lacuna que permitia a uma Parte B oca atravessar as 16 regras de validação sem ser rejeitada. A Seção 7.1 é integralmente reescrita; a R5 e a R15 passam a operar por faixa; a Seção 6.6 recebe a regra de não correspondência um para um entre objetivos estratégicos e projetos. A contagem de regras de validação permanece em 16, sem alteração de numeração. O arquivo da V2.3.5 deve ser descartado.

# Nota de reemissão (V2.3.5)

Esta é a Versão 2.3.5, de 04 de dezembro de 2026, emitida no mesmo dia da V2.3.4. É uma reemissão de emenda à origem dos valores financeiros do diagnóstico, motivada pela D34 da Rastreabilidade V2.8. A implementação vinha declarando, em comentário de código, que os quatro subobjetos de artefatos_financeiros seriam 'estrutura vazia, valores na E3-B'. Essa leitura contraria os critérios de aceite da Seção 11 da Rastreabilidade, que exigem DRE de 15 linhas e gabarito de 7 ou 8 indicadores no pacote. Esta versão resolve o conflito em favor do contrato: os valores são produzidos pelo transformador, a partir dos demonstrativos do cliente, e o Motor determinístico da E3-B passa a recalcular e comparar, na forma da D6. A calibração A4 não é afrouxada em nenhum ponto: sem demonstrativo, projeção, valuation, conclusão de margem e de lucro e os indicadores que dependem de balanço continuam bloqueados e marcados, e nada é preenchido por inferência. A contagem de 16 regras de validação, as matrizes de contagem, a estrutura da DRE e o contrato de anexos não são alterados. O arquivo da V2.3.4 deve ser descartado.

# Nota de reemissão (V2.3.4)

Esta é a Versão 2.3.4, de 04 de dezembro de 2026. É uma reemissão de emenda ao conteúdo do modo de entrega CTA e ao escopo das travas de consumo. Três decisões de 04 de dezembro a motivam. A D31 restabelece o conteúdo gerado por IA no modo CTA: a implementação determinística, que devolvia P1 a P4 com campos vazios, passa a ser defeito, e o contrato, que sempre previu conteúdo desde a V2.3, é que estava correto. A D32 declara que o freio de 300 créditos por dia é instrumento da fase de desenvolvimento e não limite de produção, e exige que o teto seja parâmetro configurável. A D33 separa o identificador de execução da chave de idempotência, para preservar histórico entre reprocessamentos. A substância das 16 regras, das matrizes de contagem, da DRE flexível, do escopo da A4 e do contrato de anexos não é alterada, e a contagem de regras permanece em 16. O arquivo da V2.3.3 deve ser descartado.

# Nota de reemissão (V2.3.3)

Esta é a Versão 2.3.3, de 02 de dezembro de 2026. É uma reemissão de emenda à integridade da entrega. A V2.3.2 fechou o contrato de anexos; esta versão fecha uma lacuna distinta, apurada em auditoria no mesmo período: a entrega do modo Completo podia ser aprovada contendo apenas a leitura da empresa, sem o instrumento de execução, porque nenhuma das 16 regras exigia a existência da Parte B — a regra existente exigia o preenchimento da Parte B quando ela fosse declarada, e não a sua existência. A decisão D30 da Rastreabilidade V2.6 declara a entrega completa indivisível, e esta versão a operacionaliza pela ampliação da R12 nos dois sentidos. A contagem de regras permanece em 16, sem alteração de numeração. Nada do contrato de anexos é alterado: as Seções 5-B.1 e 5-B.6 e o escopo da R16 permanecem como na V2.3.2. O arquivo da V2.3.2 deve ser descartado.

# Nota de reemissão (V2.3.2)

Esta é a Versão 2.3.2, de 30 de novembro de 2026. É uma reemissão de emenda ao contrato de anexos. A V2.3.1 declarava, na Seção 5-B.1, que não haveria anexo livre, categoria adicional nem quantidade variável. A auditoria de 30 de novembro mostrou que essa vedação contrariava o uso já existente no negócio: o próprio formulário de captação pede Contrato Social, organograma, relatórios gerenciais e acordos societários, e documentos com esses conteúdos já foram usados para provar titularidade de anexos financeiros. Esta versão cria a área de documentos complementares, com catálogo fechado e limite de 10 itens, preserva os três slots nominais como únicos pontos de cálculo, reescreve a regra R16 para aplicar-se por slot, e declara expressamente que documento complementar não entra no contexto de IA por padrão. O arquivo da V2.3.1 deve ser descartado.

# Base documental

- Ata de Deliberação nº 001/2026
- Plano de Ajustes Site e App V2
- System Prompt JBP GM V7.3 (04/11/2026)
- Schema em produção (validador do Pacote V2.0, commit 0.0.205)
- Pacote real da Aurora Trading — Bespoke CaaS (Partes A e B, 08/11/2026) — golden de referência do critério de aceite
- Auditoria técnica do pipeline de entrada (12/11/2026)
- Auditoria E3-A-2-AUD-1 — inventário e mapa de consumo de IA (17/11/2026)
- Auditoria E3-A-2-AUD-2 — reconstrução do consumo e linha de base de custo (19/11/2026)
- Comando E3-A-2-STOP-1 — parada imediata (17/11/2026), v0.0.220
- Comando E3-A-2-GUARD-1 — proteção contra consumo descontrolado (19/11/2026), v0.0.228
- Relatório de Definições — Adequação do App ao Modelo de Negócio CaaS, v1.1 (29/10/2026)
- Matriz de profundidade por nível aprovada pelo titular em 13/11/2026
- Decisões D19 a D26, de 22/11/2026

# Sumário

Base documental
Sumário
Seção 1 — Razão e escopo desta versão
Seção 2 — Princípio fundante: as 13 fases em todos os níveis
2.1 O princípio é absoluto
2.2 Justificativa registrada
2.3 O que varia por nível
2.4 O que NÃO varia por nível
2.5 Regime Lista de Espera e Fase Fundadora (D24, D26)
Seção 3 — Modelo de negócio e os três níveis
3.1 O diagnóstico do nível Essencial não é superficial
3.2 O porte da empresa NÃO é critério
3.3 Interferência humana
3.4 Dossiê uniforme e nível definido na devolutiva
Seção 4 — Os três conceitos que não se confundem (D16)
4.1 A confusão produz erro de implementação
4.2 Cascata e versionamento
Seção 5 — Arquitetura do Pacote V2.0
Seção 5-B — Schema canônico de anexos do FORMATO 1 (D20, D21)
Seção 6 — Parte A e Parte B: especificação campo a campo
6.1 conteudo_fases
6.2 artefatos_financeiros
6.3 metadados_execucao
6.4 nao_trafega
6.5 projetos_e_planos
6.6 Regras de integridade referencial (FKs)
Seção 7 — Matriz de profundidade por fase e por nível (D17)
7.1 Tabela 7.1 — Contagens e entregas por nível
7.2 Tabela 7.2 — Matriz detalhada fase a fase
7.3 Regra de coerência
7.4 Regra de suficiência para execução
Seção 8 — Regra DRE flexível
Seção 8-B — Escopo da calibração A4 (D22)
Seção 8-C — Origem dos valores financeiros do diagnóstico (D34)
Seção 8-D — Cenário duplo no Motor (V2.3.9)
Seção 8-E — Regra de Leitura Financeira de Trading (V2.4.0)
Seção 9 — Regras de validação (18 regras)
Seção 9-B — Os dois modos de entrega: CTA e Completo (D23, D25)
Seção 10 — O que o App faz com o pacote
Seção 11 — Regra de uso do conhecimento e Clean Text (D12)
Seção 12 — Registro de mudanças da V2.3
Seção 13 — Registro e vigência

# Seção 1 — Razão e escopo desta versão

A V2.3 consolida os três níveis de profundidade (Essencial, Completo e Profundo), a matriz de entrega por fase e por nível, e a evolução do modelo de negócio ocorrida entre 13 e 22 de novembro de 2026. Este documento é AUTOSSUFICIENTE: nenhuma seção remete a versão anterior e todo conteúdo necessário para implementação está incorporado nesta versão. Ele substitui integralmente as versões 2.2, 2.1, 2.0 e 1.0.

Tabela 1 — Mudanças da V2.3 em relação à V2.2

Item | V2.2 | V2.3 | Impacto

Modelo de ingestão do Site externo | pull por cron a cada minuto | push — o Site envia cada questionário respondido (D19) | Elimina o cron como canal de produção e suprime a sobrescrita de dados_completos

Anexos do FORMATO 1 | campo livre, sem limite nem schema | três anexos nominais, três anos cada, com schema canônico (D20, D21) | Reduz contexto por chamada e fecha a CS-27

Calibração A4 | Motor bloqueado sem demonstrativos, binário | bloqueia projeção, valuation e conclusão de margem e lucro; não bloqueia estrutura nem demais cálculos (D22) | Lead sem anexo recebe as 13 fases com F6 parcial

Pacote P1 a P4 | exceção transitória do regime Lista de Espera (D13) | CTA permanente de todos os níveis (D23) | A D13 fica REVOGADA; dois modos de entrega

Bloco Solução Executivo (P4) | produzido junto com o CTA | produzido quando a devolutiva é marcada (D25) | Custo do P4 só para lead com devolutiva

Regime Lista de Espera | fase "Em breve" do SaaS Puro | fase transitória de teste, com benefícios comerciais da Fase Fundadora (D24) | Nenhum nível tem automação total enquanto durar (D26)

Schema do pacote | chaves de raiz sem nivel_profundidade no golden de 08/11 | golden deve ser reemitido com as chaves da V2.3 | Corrige a base de comparação do critério de aceite

# Seção 2 — Princípio fundante: as 13 fases em todos os níveis

## 2.1 O princípio é absoluto

O princípio é absoluto e não admite exceção.

EM QUALQUER NÍVEL, A ENTREGA RESPEITA O NÍVEL, MAS SÓ OCORRE DE FORMA CORRETA SE TODAS AS FASES DO JBP GM V7.3 FOREM EXECUTADAS. O nível define a PROFUNDIDADE de cada fase, nunca a QUANTIDADE de fases.

## 2.2 Justificativa registrada

Sem dados, análises, estratégias, projetos e planos, não existe diagnóstico — existe palpite. Um pacote que omite fases produz LTV baixo e churn alto.

## 2.3 O que varia por nível

A profundidade dentro de cada fase; a quantidade de entregas (projetos, planos, etapas); a presença ou ausência de instrumentos de longo prazo (valuation, conselho de administração, benchmark); o horizonte da entrega; e a cadência de curadoria.

## 2.4 O que NÃO varia por nível

As 13 fases existem sempre; a DRE de 15 linhas é canônica; a EREC tem as 4 seções; o gabarito A8 tem 7 ou 8 indicadores; o bloco nao_trafega é obrigatório; a fonte é obrigatória em cada linha de artefato. A partir da V2.3, também não varia por nível o schema de anexos do FORMATO 1: são sempre os três anexos nominais da Seção 5-B.

## 2.5 Regime Lista de Espera e Fase Fundadora (D24, D26)

A "Fase Fundadora" NÃO é um regime técnico distinto: é o nome comercial dos benefícios oferecidos ao lead que se inscreve na Lista de Espera. O regime técnico é um só — o regime de Lista de Espera — e ele é transitório, com data de encerramento a determinar.

Enquanto durar a fase da Lista de Espera: (i) o lead de qualquer nível recebe o CTA (P1 a P4) e é encaminhado ao SDR; (ii) NENHUM nível tem automação total — nem o SaaS Puro, nem o MaaS Híbrido, nem o Bespoke CaaS (D26); (iii) as fases seguintes à conversão rodam sob comando de consultor em MaaS e CaaS, e permanecem suspensas no SaaS Puro.

Encerrada a fase da Lista de Espera, o SaaS Puro passa ao regime de automação total após a conversão feita na devolutiva, e todo plano SaaS Puro roda as 13 fases automaticamente com profundidade Essencial. A data de encerramento é a determinar.

A decisão D10 permanece vigente quanto aos três objetivos da Lista de Espera: não perder o lead, tentar conversão para nível superior e servir de caso de teste do transformador sob comando de Admin ou Consultor.

# Seção 3 — Modelo de negócio e os três níveis

Tabela 3.1 — Definição dos três níveis (D15)

Nível | Plano | Profundidade | Composição do serviço | Curadoria | Diferencial exclusivo

Essencial | SaaS Puro | Essencial | Assinatura mensal; Portal do Cliente com Consultor Digital em autoatendimento; entrega por etapas — o que é prioritário agora | Curadoria Virtual Trimestral de 60 min, com dois objetivos: atualização do diagnóstico (LTV) e atuação do SDR para conversão em MaaS | Ciclo contínuo de execução: conclui a etapa, volta na curadoria, recebe a próxima.

Completo | MaaS Híbrido | Completo | Assinatura mensal; automação + Consultor Virtual, para o cliente e interno ao fluxo; entrega com horizonte de 12 a 24 meses | Duas reuniões mensais de 90 min, sendo uma delas a curadoria; R$ 890,00 por reunião extra | Profundidade metodológica ampliada.

Profundo | Bespoke CaaS | Profundo | Automação + Consultor + Presencial; entrega com horizonte de 12 a 36 meses | Curadoria Virtual de 90 min/mês + Curadoria Presencial de 12 horas/mês com Consultor Executivo; R$ 790,00 por hora adicional | As 12 horas presenciais mensais com Consultor Executivo.

## 3.1 O diagnóstico do nível Essencial não é superficial

O diagnóstico do nível Essencial não é um diagnóstico superficial. É o diagnóstico do que é prioritário naquele momento, na profundidade adequada para permitir execução imediata. A profundidade reduzida é compensada pela cadência: a curadoria trimestral repõe a próxima etapa.

## 3.2 O porte da empresa NÃO é critério

O porte da empresa NÃO é critério de enquadramento. A escolha do plano é do cliente. Se o plano escolhido não sustentar a decisão, o fato é registrado como requer_verificacao no pacote, sem arbítrio automático.

## 3.3 Interferência humana

SaaS Puro é automação total, sem interferência humana em qualquer etapa — ressalvado o disposto na Seção 2.5 quanto à fase da Lista de Espera. MaaS Híbrido e Bespoke CaaS admitem consultor APENAS A PARTIR do processamento dos prompts. Não existe interferência humana na entrada de dados, em nenhuma modalidade.

## 3.4 Dossiê uniforme e nível definido na devolutiva

O dossiê produzido no CTA é o MESMO para os três níveis: a estrutura não varia com o nível declarado. A diferenciação por nível só existe a partir da Fase 2, depois da conversão. O nível final do cliente é definido na devolutiva, por decisão registrada, e não no questionário. Consequência para o código: nenhuma rotina de montagem pode exigir plano_pretendido ou formato_interesse como condição; a resposta "Ainda não sei" é estado válido e esperado.

# Seção 4 — Os três conceitos que não se confundem (D16)

Tabela 4.1 — Conceito, definição e pertencimento

Conceito | Definição | Pertencimento

Modo de execução | Define se o motor roda completo ou pausado, aguardando curadoria. Valores: completo ou pausado | Pertence ao DIAGNÓSTICO

Curadoria | Evento humano de revisão periódica, com cadência definida pelo nível do cliente | Pertence ao CLIENTE

Cascata | Regra de invalidação aplicada no reprocessamento — pode ser total, seletiva ou nenhuma | Parâmetro DO EVENTO de reprocessamento

## 4.1 A confusão produz erro de implementação

A confusão entre os três produz erro de implementação. Tratar cadência como parâmetro do diagnóstico, ou cascata como configuração do cliente, altera o comportamento do sistema de forma indevida.

## 4.2 Cascata e versionamento

A cascata é parâmetro da rota de reprocessamento, decidida a cada evento. O versionamento é por fase, permitindo reabrir qualquer fase individualmente. A atualização de respostas do cliente cria nova versão do dossiê. O histórico de evolução da empresa nunca é apagado.

# Seção 5 — Arquitetura do Pacote V2.0

5.1 O pacote é dividido em DUAS PARTES (A e B), com o mesmo execucao_id e o mesmo dossie_id.

5.2 Campo obrigatório na raiz: nivel_profundidade, com valores "essencial", "completo" ou "profundo".

5.3 Campo tipo_pacote, com valores "completo" (padrão) ou "cta". A partir da V2.3, o valor "cta" designa o pacote de conversão — P1 a P4 válidas, P5 a P13 com status nao_executada, projetos_e_planos null. O tipo_pacote "cta" é o modo NORMAL de todos os níveis durante a fase da Lista de Espera e após ela, para o lead ainda não convertido; deixa de existir apenas quando o lead converte e o pacote completo é emitido.

5.4 Campo origem_pacote, com valores "automatico" (transformador do App) ou "manual_admin" (comando de Admin/Consultor).

Tabela 5.1 — Estrutura por parte e por tipo

Parte | Campos obrigatórios na raiz | Aplicável a

Parte A | schema_versao, parte (ausente ou "A"), execucao_id, dossie_id, nivel_profundidade, tipo_pacote, origem_pacote, conteudo_fases, artefatos_financeiros, projetos_e_planos (null), metadados_execucao, nao_trafega | Todos os níveis, em ambos os modos de entrega.

Parte B | schema_versao, parte ("B"), execucao_id, dossie_id, nivel_profundidade, projetos_e_planos | Apenas no modo completo, isto é, após a conversão. Não existe no modo CTA.

5.5 schema_versao deve iniciar com "2.".

5.7 Regra do golden. O pacote de referência da Aurora Trading, de 08/11/2026, é anterior a esta versão e não contém os campos de raiz nivel_profundidade, tipo_pacote, origem_pacote e parte. Para que sirva de base de comparação do critério de aceite, deve ser reemitido com os campos desta versão. Enquanto não for reemitido, a comparação é de conteúdo, não de schema.

5.7.1 Natureza do golden (D37). O pacote da Aurora Trading é um CASO DE REFERÊNCIA, e não uma matriz fixa e padrão. Ele é a entrega de um dossiê sintético internamente consistente, de um único setor — Comércio Internacional, Trading Company — e de um único nível — Bespoke CaaS. Sua função é demonstrar estrutura, profundidade e qualidade de conteúdo alcançáveis, e não fixar contagens que todo cliente deva reproduzir. Todo critério de aceite derivado dele deve ser lido como verificação de faixa e de conformidade às regras, nunca como exigência de coincidência numérica. Cada setor e cada nível exigirão casos de referência próprios, na medida em que forem produzidos.

5.8 Identificador de execução e chave de idempotência (D33). O campo execucao_id identifica uma execução e é único por execução. A idempotência não se apoia nele: usa chave própria, composta de dossie_id, intenção, versão de schema e versão de motor. Reprocessar a mesma lead produz execução nova, com execucao_id novo, e preserva o pacote anterior. A regeneração do mesmo pacote é ato explícito, nunca efeito de reprocessamento. A regra existe para que o histórico de evolução não seja apagado, na forma do que o projeto já veda desde a CS-59, e para que duas execuções possam ser comparadas — o que é condição da verificação do modo CTA.

# Seção 5-B — Schema canônico de anexos do FORMATO 1 (D20, D21)

5-B.1 Estrutura de anexos. O campo anexos é um objeto com exatamente três chaves nominais: balanco_patrimonial, dre e fluxo_de_caixa. Cada chave recebe um único arquivo que cobre os três últimos anos no mesmo documento, ou o valor null quando o documento não foi enviado. A chave nunca é omitida: o slot não enviado é declarado como null. Dentro do objeto anexos não existe anexo livre, categoria adicional nem quantidade variável. Documentos que não sejam balanço patrimonial, demonstração de resultado ou fluxo de caixa não entram nesse objeto — vão para a área de documentos complementares definida em 5-B.6, que não preenche slot e não participa de cálculo. A distinção é funcional: os três slots são obrigação financeira de cálculo; os complementares são contexto de negócio, titularidade e evidência.

Tabela 5-B.1 — Os três anexos nominais

Slot | Documento | Horizonte | Obrigatoriedade

1 | Balanço Patrimonial | últimos 3 anos, no mesmo arquivo | Obrigatório para o modo completo

2 | DRE — Demonstração do Resultado do Exercício | últimos 3 anos, no mesmo arquivo | Obrigatório para o modo completo

3 | Fluxo de Caixa — DFC | últimos 3 anos, no mesmo arquivo | Obrigatório para o modo completo

5-B.2 Estrutura canônica da chave anexos no FORMATO 1: objeto com as chaves balanco_patrimonial, dre e fluxo_de_caixa. Cada chave contém um objeto com nome_arquivo, tipo, periodo (texto, indicando os três anos cobertos), moeda, url_download (quando houver) e hash_sha256 (quando houver). As três chaves são SEMPRE declaradas; quando o anexo não for enviado, a chave existe com valor null e o item entra em requer_verificacao.

5-B.3 Regra de transição. A limitação vale para NOVAS submissões. Dossiês já recebidos não retroagem: aqueles com estrutura anterior permanecem válidos e são marcados como legado no campo de origem, sem reclassificação retroativa.

5-B.4 Efeito no custo. O dossiê com três anexos é mais barato por chamada do que o dossiê com onze. A auditoria AUD-2 mediu US$ 0,2341 em um diagnóstico com onze anexos; a faixa estimada para três anexos é de 70% a 80% daquele valor.

5-B.5 A calibração A4 (Seção 8-B) lê a presença dos três anexos: sem eles, o modo completo é emitido com a Fase 6 em status parcial, e não bloqueado.

5-B.6 Área de documentos complementares

Todo dossiê pode conter uma área de documentos complementares, declarada na chave documentos_complementares. Ela é opcional e não substitui, não completa e não supre nenhum dos três slots nominais.

a) Catálogo fechado e limite. Máximo de 10 itens por versão do dossiê, distribuídos por tipo:

— contrato_social_estatuto: 1 item. Contrato Social ou Estatuto, último consolidado.
— organograma: 1 item.
— acordo_socios: 1 item. Acordo de Cotistas ou Acordo de Acionistas.
— relatorio_gerencial: até 4 itens. Relatório de vendas, custos operacionais, margem por linha, fluxo de caixa gerencial orçado versus realizado, e balancete.
— outro: até 3 itens. Exige o campo descricao preenchido em texto livre, obrigatório.

A soma dos limites é de 10 itens. Item que exceda o limite do seu tipo é recusado na origem, com mensagem que informe o limite ao lead.

b) Estrutura de cada item: id, nome_arquivo, tipo, tipo_detalhe, periodo, moeda, titular_cnpj, titular_razao_social, origem, data_entrada, hash_sha256, url_download, status_atribuicao, declarado_por e descricao.

O campo origem assume submissao, curadoria ou atualizacao_assinatura. O campo status_atribuicao assume complementar, sustenta_slot, sem_titularidade ou nao_identificado.

c) Formatos e tamanho: os mesmos das demais entradas — .doc, .docx, .pdf, .xls e .xlsx, até 100 MB por arquivo. Imagens não são aceitas.

d) Vedação de descarte por titularidade. Documento cuja titularidade não possa ser provada é preservado e declarado como sem_titularidade. Nunca é descartado. Documento cujo conteúdo não possa ser identificado é preservado e declarado como nao_identificado.

e) Usos autorizados. Documento complementar serve a quatro finalidades, e a nenhuma outra: (1) provar titularidade e co-atribuição de um slot, assumindo o status sustenta_slot; (2) ser lido sob demanda declarada na curadoria, em contexto nomeado e restrito àquele documento; (3) ser citado em seção própria do dossiê, intitulada documentos de suporte, com nome, tipo, período e origem; (4) servir de evidência de auditoria para a conferência entre pacote e realidade na E3-B.

f) Freio de custo. Documento complementar NÃO entra no contexto de inteligência artificial por padrão, em nenhuma montagem. Ele entra em três situações apenas: quando o lead o declara como sustento de um slot; quando a curadoria o solicita nominalmente; ou quando uma regra de validação precisa daquela evidência específica. Sem esse freio, o ganho de custo que motivou os três slots desaparece na primeira lead organizada.

g) Vedação de promoção automática. Documento complementar nunca preenche slot por inferência de nome, conteúdo ou semelhança. Promoção a slot exige decisão registrada, com autor, data e justificativa, e gera nova versão do dossiê.

h) Anexação fora da submissão. A entrada de documento complementar ao longo da assinatura, nas curadorias e nas atualizações periódicas é prevista por esta subseção, mas depende do versionamento por fase, que pertence à etapa E4. Até essa etapa, a entrada ocorre apenas no momento da submissão.

# Seção 6 — Parte A e Parte B: especificação campo a campo

## 6.1 conteudo_fases

Cada fase P1 a P13.

Campo | Tipo | Regra

fase_id | string | "P1" a "P13"

fase_titulo | string | título da fase

status | enum | completo, parcial, bloqueado, nao_executada

fonte_prompt | string | prompt de origem

campos | objeto | conteúdo da fase

requer_verificacao | array | itens pendentes

Regra: no modo CTA, P1 a P4 têm status válido e P5 a P13 têm status nao_executada. No modo completo, todas as 13 fases têm status válido.

## 6.2 artefatos_financeiros

Quatro subobjetos: dre_15_linhas, erec_a9, gabarito_a8, cs19.

6.2.1 EREC A9: objeto com chave "secoes" contendo 4 seções com inicial maiúscula — Eliminar, Reduzir, Elevar, Criar. Cada item: item, base_conclusiva (obrigatória, com referência à seção do questionário), dimensao (Financeiro, Operacional, Organizacional, Comercial, Gestão, Tecnológico), fonte. Presença das 4 seções é BLOQUEANTE; contagem de itens é INFORMATIVA e varia por nível conforme a Seção 7.

6.2.2 gabarito_a8 — Stress Test de Buffett: campos titulo, indicadores, total_indicadores, veredito. Cada indicador: indicador, valor, referencia, status_validacao. Indicadores canônicos: Margem EBITDA; ROIC vs WACC + 5%; Dívida Líquida / EBITDA; Margem de Segurança; LTV / CAC; FCF > 0 em Y2; ROE. Regra harmonizada nesta versão: a contagem é de 7 ou 8 indicadores nos níveis Completo e Profundo, e de 4 indicadores essenciais no nível Essencial, em conformidade com a regra R5. Contagem fora dessas faixas é BLOQUEANTE.

6.2.3 cs19 — Confirmação de Carga dos 5 Slots: campos titulo, questionario_versao, dossie_id, slots (5 objetos: slot, descricao, status), declaracao_carga, autorizacao_devolutiva_cs20, slots_carregados, slots_pendentes.

## 6.3 metadados_execucao

Campos: timestamp_inicio, timestamp_fim, custo_gateway_usd, tokens_entrada, tokens_saida, schema_versao, questionario_versao, motor_versao, nivel_assinatura (SaaS Puro | MaaS Híbrido | Bespoke CaaS | indefinido). A V2.3 acrescenta o valor "indefinido", que é o estado válido do lead que respondeu "Ainda não sei" no questionário.

## 6.4 nao_trafega

Campos: prompts_sintese (true), regras_orquestracao (true), curadoria_base (true), raciocinio_interno (true), observacao.

## 6.5 projetos_e_planos

SEIS arrays: objetivos_estrategicos, projetos, planos_acao, okrs, matriz_hoshin, rituais_desdobramento. A PARTIR DESTA VERSÃO, os campos de cada array são especificados abaixo. A especificação de campo é BINÁRIA — o campo existe ou não existe — e não varia por nível. O que varia por nível é a QUANTIDADE de itens e a QUANTIDADE de elementos dentro de cada item, conforme a Seção 7.

6.5.1 objetivos_estrategicos. Campos obrigatórios: objetivo_id (string, único); perspectiva_bsc (enum: Financeira, Clientes, Processos Internos, Aprendizado e Crescimento); descricao (string, com referência à seção do dossiê ou à fase de origem); ancora (string, indicando de onde o objetivo deriva na cadeia causal); indicadores (array de strings, com pelo menos um item; a quantidade varia por nível conforme a Seção 7).

6.5.2 projetos. Campos obrigatórios, na forma do template do Roteiro de Execução: projeto_id (string, único); objetivo_estrategico_id (FK para 6.5.1, obrigatória e única por objetivo — ver 6.5.9); projeto_nome (string); sponsor (string, com identificação nominal ou marcação de verificação); escopo (string, descrevendo o que entrega); objetivos (string, justificando o porquê, ancorada em dado do dossiê); melhorias_esperadas (array de objetos com indicador, baseline e meta); aplicacao_abrangencia (string, indicando áreas, unidades ou processos); planos_acao_ids (array de FKs para 6.5.3, com no mínimo dois itens); fundamentacao (objeto com area, subtema e conceito, na forma da Seção 11, sendo area obrigatoriamente um dos oito nomes do domínio canônico do Master Framework V2.5, Seção 0); prazo (string); onda_execucao (inteiro, valor 1, 2 ou 3, obrigatório — ver 6.5.10); dependencias (array de projeto_id dos quais este projeto depende diretamente; vazio apenas quando não depender de nenhum outro). Campo opcional declarado, que não bloqueia: benchmark_setorial. Campo opcional declarado: criterio_aceite.

6.5.3 planos_acao. Campos obrigatórios: plano_id (string, único); projeto_id (FK para 6.5.2); objetivo_estrategico_id (FK para 6.5.1); plano_nome (string); sponsor (string); escopo (string); objetivos (string); melhorias_esperadas (array de objetos com indicador, baseline e meta); aplicacao_abrangencia (string); etapas (array de objetos, na forma de 6.5.4).

6.5.4 Etapas 5W2H. Cada etapa tem as sete dimensões obrigatórias mais o identificador e o objeto de risco: etapa_id (string, único); o_que; por_que; onde; quem; quando; como; quanto (com marcação de verificação quando o dossiê não declarar recurso); risco (objeto com descricao, probabilidade, impacto e mitigacao). Nenhuma das sete dimensões pode ser omitida. A quantidade mínima de etapas por plano varia por nível conforme a Seção 7.

6.5.5 okrs. Campos obrigatórios: okr_id (string, único); objetivo_estrategico_id (FK para 6.5.1); projeto_id (FK para 6.5.2); plano_id (FK para 6.5.3, ou null quando o OKR derivar do projeto e não de um plano específico); objetivo (string); key_results (array de objetos com kr_id, descricao, meta e prazo, com pelo menos um item); prazo (string).

6.5.6 matriz_hoshin. Campos obrigatórios: objetivo_estrategico_id (FK para 6.5.1); area (string); meta (string, quantificada); responsavel (string); prazo (string).

6.5.7 rituais_desdobramento. Campos obrigatórios: ritual_nome (string); frequencia (string); objeto (string, indicando o que se revisa); saida (string, indicando o que se produz).

6.5.8 Regra de preenchimento material. A presença do array não é suficiente: campo obrigatório com string vazia, lista vazia sem justificativa de verificação, ou objeto presente sem conteúdo é tratado como ausência. A verificação de presença de campo é da R7, R8 e R11; a verificação de preenchimento material é da R12, no sentido (i).

6.5.9 Regra de Cobertura Integral — relação de um para um. Todo objetivo estratégico declarado em 6.5.1 exige UM projeto de execução próprio, e a relação é de 1 para 1. É vedado deixar objetivo sem projeto. É vedado atribuir dois objetivos ao mesmo projeto quando pertençam a perspectivas diferentes do BSC ou não tenham adjacência causal direta na cadeia Aprendizado e Crescimento → Processos Internos → Clientes → Financeira. A consolidação só é admitida entre objetivos da mesma perspectiva com relação causal direta, e nesse caso o projeto declara os dois objetivos de origem e a cobertura é contada uma única vez. A razão entre o número de objetivos estratégicos e o número de projetos é exatamente 1,0, e a verificação é bloqueante pela R17.

6.5.9.1 Fundamento da regra. Um objetivo sem projeto é objetivo declarado e não instrumentado: existe no mapa e não existe na execução. A versão anterior admitia esse estado como válido por derivação do silêncio do Roteiro de Execução, que lista três proibições — projeto sem objetivo, plano sem projeto e OKR fora de projeto ou plano — e não lista objetivo sem projeto. Silêncio em lista de proibições não é autorização. A regra de 1 para 1 substitui a permissão tácita pela exigência expressa.

6.5.9.2 Efeito no caso de referência. O pacote da Aurora Trading, de 08/11/2026, viola esta regra: declara sete objetivos estratégicos e seis projetos, e o objetivo OE6 — Eficiência operacional, da perspectiva Processos Internos — ficou sem projeto de origem, aninhado informalmente no PRJ-03, cujo objetivo declarado é OE2 — Proteção cambial, da perspectiva Financeira. A reemissão do pacote deve corrigir o defeito, e não apenas o schema.

6.5.10 Onda de execução e caminho crítico. Todo projeto declara onda_execucao, com valor 1, 2 ou 3, que expressa a ordem de prioridade da execução e formaliza o cronograma elástico exigido pela regra de cobertura.

Onda 1 — horizonte de 0 a 6 meses. Critério de entrada: o projeto não depende de capital externo nem de liderança madura.

Onda 2 — horizonte de 6 a 18 meses. Critério de entrada: o projeto depende do resultado da Onda 1.

Onda 3 — horizonte de 18 a 36 meses. Critério de entrada: o projeto depende de estrutura ainda inexistente.

6.5.10.1 O campo dependencias declara a relação entre projetos, e não apenas a ordem. Um projeto da Onda 2 não depende de toda a Onda 1: depende de um projeto específico. Sem esse campo o mapa de dependências não pode ser construído.

6.5.10.2 O pacote declara, ao final da Parte B, o caminho crítico: a sequência de projetos que não pode atrasar sem arrastar o restante.

6.5.10.3 No nível Essencial, apenas as Ondas 1 e 2 são admitidas, por coerência com o horizonte de entrega da Seção 7.1.

6.5.11 Dupla acepção do termo onda — regra de precedência. O termo onda carrega dois sentidos no método, e a confusão entre eles produz cronograma incoerente. O primeiro sentido é CRITÉRIO DE ENTRADA: define por que um projeto pode começar, e é o sentido fixado na Seção 6.5.10. O segundo sentido é JANELA TEMPORAL: define quando o projeto começa e termina.

REGRA: o critério de entrada PREVALECE sobre a janela temporal. A onda é definida pelo critério de entrada, e não pela data.

Consequência obrigatória: o cronograma de uma onda não pode conter marco fora do intervalo de meses que ela abrange. Marco que recaia fora da janela é erro de cronograma, e o projeto deve ser reclassificado de onda ou o marco remanejado. É vedado rotular de Onda 1 um projeto cujo marco principal cai em M9, e é vedado rotular de Onda 2 um projeto cujo marco principal cai em M24.

## 6.6 Regras de integridade referencial (FKs)

As regras a seguir são BLOQUEANTES:

- projetos[].objetivo_estrategico_id aponta para objetivos_estrategicos[].objetivo_id
- planos_acao[].projeto_id aponta para projetos[].projeto_id
- planos_acao[].objetivo_estrategico_id aponta para objetivos_estrategicos[].objetivo_id
- okrs[].projeto_id aponta para projetos[].projeto_id
- okrs[].plano_id, quando não null, aponta para planos_acao[].plano_id
- matriz_hoshin[].objetivo_estrategico_id aponta para objetivos_estrategicos[].objetivo_id

6.6.1 Além das seis chaves estrangeiras acima, a integridade referencial alcança a coerência de nível: o pacote não pode declarar nivel_profundidade diferente daquele usado na verificação de faixa da R15. Um pacote que declara 'profundo' e entrega contagens da faixa 'completo' é rejeitado por insuficiência, na forma da Seção 7.3. A integridade alcança também a relação de cobertura: um projeto sem objetivo é rejeitado pela R11, e um objetivo sem projeto é rejeitado pela R17, na forma da 6.5.9.

# Seção 7 — Matriz de profundidade por fase e por nível (D17)

Esta é a seção central. A matriz define, para cada Prompt/Fase, o que cada nível entrega.

## 7.1 Tabela 7.1 — Contagens e entregas por nível

Elemento | Essencial | Completo | Profundo

Objetivos do BSC | 3 a 4 | 7 a 8 | 12 a 14

Projetos (PRJ) | 3 a 4 | 7 a 8 | 12 a 14

Planos de Ação por projeto (mínimo) | 2 | 2 | 2

Total de Planos de Ação (PAC) | 6 a 8 | 14 a 16 | 24 a 28

Etapas 5W2H por plano (mínimo) | 5 | 5 | 6

Total de Etapas 5W2H | registro, não validado | registro, não validado | registro, não validado

OKRs | 3 a 4 | 8 a 12 | 12 a 18

Itens da EREC | 8 (dois por ação) | 12 (três por ação) | 20 (4+5+5+6)

Linhas de Hoshin | não se aplica | 7 a 8 | 12 a 14

Early Warning Signals | 2 | 4 a 5 | 7 a 8

Indicadores Buffett | 3 a 4 | 7 ou 8 | 7 ou 8 com veredito

Linhas preenchidas da DRE | 8 a 10 | 15 | 15 com aberturas

Horizonte do FCF | 3 anos | 5 anos | 5 anos com perpetuidade

Valuation | não se aplica | sim | sim com stress test

Conselho Consultivo | não se aplica | sim | sim com atribuições

Conselho de Administração | não se aplica | não se aplica | sim

Benchmark setorial | não se aplica | não se aplica | sim

Micro-epifanias (F1) | 2 a 3 | 4 a 5 | 4 a 5

Cobertura objetivo para projeto | 100% | 100% | 100%

Ondas de execução admitidas | 1 e 2 | 1, 2 e 3 | 1, 2 e 3

Horizonte da entrega | o próximo passo | 12 a 24 meses | 12 a 36 meses

Nota 7.1.1 — Base preservada e a distinção entre linha dependente e linha independente.

Os valores desta tabela não elevam nenhum teto por decisão autônoma. A matriz de referência da V2.3.5 fixava, por nível: projetos 3, 4 e 6; planos de ação 6, 8 e 12; etapas 45 a 55, 60 a 80 e 116; OKRs 3, 7 e 7; objetivos do BSC 4, 8 e 14; EREC 8, 12 e 20; Hoshin não se aplica, 4 e 7; Early Warning Signals 2, 5 e 8; indicadores Buffett 4, 7 ou 8 e 7 ou 8 com veredito; micro-epifanias 3, 5 e 5. Cada um desses valores permanece nesta versão como teto da faixa do seu nível, e a tolerância é descendente.

(a) LINHAS INDEPENDENTES. EREC, Early Warning Signals, Indicadores Buffett, micro-epifanias, linhas preenchidas da DRE, horizonte do FCF, Valuation, Conselho Consultivo, Conselho de Administração, benchmark setorial e horizonte da entrega não são função do número de projetos nem do número de objetivos. Nessas linhas, a matriz da V2.3.5 é a âncora definitiva, e o teto não sobe sem decisão registrada que altere simultaneamente a régua do Expert.

(b) LINHAS DEPENDENTES. Objetivos do BSC decorrem do diagnóstico e da cadeia causal. Projetos decorrem dos objetivos, um para um, pela Regra de Cobertura Integral da Seção 6.5.9. Planos de ação decorrem do número de projetos, com mínimo de dois por projeto. OKRs decorrem dos objetivos estratégicos. Linhas de Hoshin decorrem dos objetivos estratégicos. Nessas cinco linhas, o número é consequência da variável que ele mede, e não pode ser congelado independentemente dela.

(c) REGRA DE DERIVAÇÃO. Quando uma regra nova alterar a variável de uma linha dependente, as linhas dela derivadas acompanham a alteração na mesma versão. Congelar a linha derivada e atualizar a variável produz incoerência interna — e foi o que ocorreu na V2.3.7: com objetivos e projetos elevados a 12 a 14 no nível Profundo, os 7 OKRs e as 7 linhas de Hoshin da matriz de referência passaram a significar menos de um OKR por objetivo e menos de uma linha de Hoshin por objetivo, quando a própria matriz original tinha 14 objetivos e 7 OKRs apenas porque admitia consolidação de objetivos em projetos — consolidação essa que a Seção 6.5.9 vedou.

(d) JUSTIFICATIVA DOS NOVOS TETOS. OKRs: 3 a 4 no Essencial, 8 a 12 no Completo e 12 a 18 no Profundo, com piso de um OKR por objetivo estratégico e teto de 1,5 por objetivo. Linhas de Hoshin: 7 a 8 no Completo e 12 a 14 no Profundo, com piso de uma linha por objetivo estratégico. Não é elevação de régua por conveniência: é a régua mínima que o desdobramento exige depois que a cobertura passou a ser de um para um.

Nota 7.1.2 — Natureza dos intervalos. As contagens são INTERVALOS, e não números fixos, por decisão D37. O Vetor Master opera como sistema especialista sobre casos setoriais distintos: o pacote da Aurora Trading, de 08/11/2026, é um caso de referência de um setor e de um nível, e não uma matriz universal aplicável a qualquer cliente. A variedade decorre do setor, do porte, da maturidade e dos dados disponíveis em cada dossiê.

Nota 7.1.3 — Piso e teto. O limite inferior é o mínimo aceitável e o limite superior é o máximo aceitável para o nível declarado. Pacote abaixo do piso é rejeitado por insuficiência; pacote acima do teto é rejeitado por excesso. É vedado elevarem-se os tetos desta tabela sem decisão registrada que altere também a matriz de referência do Expert: a régua do App e a régua do gerador precisam ser a mesma, sob pena de o Expert produzir o que o App rejeita.

Nota 7.1.4 — Cobertura integral. A quantidade de projetos é igual à quantidade de objetivos estratégicos, e a razão é exatamente 1,0. A verificação é bloqueante pela R17, e não admite exceção por nível, setor ou porte. A razão existe porque objetivo sem projeto é objetivo não instrumentado, e porque a consolidação de objetivos de perspectivas diferentes em um único projeto quebra a verificabilidade da cadeia causal do BSC — que é o que o cliente compra. A derivação das linhas dependentes está declarada na Nota 7.1.1, alíneas (b) e (c), e é a razão pela qual OKRs e Linhas de Hoshin acompanham a elevação de objetivos e projetos neste mesmo ato de emenda.

Nota 7.1.5 — Planos de ação por projeto. O mínimo é de dois planos por projeto, e é bloqueante. Um projeto com um único plano não configura decisão de caminho: não há alternativa se a primeira rota falhar, não há paralelismo entre frentes independentes e não há dependência interna a sequenciar. O plano de ação é o único nível do desdobramento com liberdade real de decisão; os níveis acima decorrem do diagnóstico e o nível abaixo decorre da complexidade da rota.

Nota 7.1.6 — Etapas por plano e total de etapas. Exige-se um mínimo de cinco etapas por plano nos níveis Essencial e Completo e de seis no Profundo, porque um plano com menos de cinco não cobre o ciclo mínimo de implantação. O TOTAL DE ETAPAS NÃO É CRITÉRIO DE VALIDAÇÃO, e sim registro: decorre do número de planos multiplicado pelo número de etapas que a rota de cada plano efetivamente exigir. É vedado reduzir etapas para caber em faixa e é vedado criar etapas para atingir mínimo. Uniformidade absoluta — todos os planos com exatamente o mesmo número de etapas, com a mesma estrutura e os mesmos instrumentos — é indício de template e não de desenho, e deve ser justificada ou corrigida.

Nota 7.1.7 — Indicadores Buffett. O gabarito A8 tem sete indicadores canônicos: Margem EBITDA, ROIC contra WACC mais 5%, Dívida Líquida sobre EBITDA, Margem de Segurança, LTV sobre CAC, FCF maior que zero em Y2 e ROE. A faixa de 7 ou 8 decorre da inclusão opcional de um oitavo indicador setorial, e nunca da supressão de um canônico. No nível Essencial, a faixa de 3 a 4 corresponde aos indicadores essenciais à decisão de curto prazo, na forma da R5.

Nota 7.1.8 — Objetivos do BSC e a vedação de cota por perspectiva. A quantidade de objetivos decorre das quatro perspectivas do BSC e da profundidade do nível. Nenhuma rotina de validação pode exigir número fixo de objetivos por perspectiva, porque isso induziria a criação de objetivo sem lastro para cumprir cota, o que colide com a calibração A4. O total por nível é verificado; a distribuição entre perspectivas, não.

## 7.2 Tabela 7.2 — Matriz detalhada fase a fase

Prompt | Fase | Essencial | Completo | Profundo

P1 | Ingestão | Confirmação de carga dos 5 documentos, modalidade, regime e base de receita normalizada | Acrescenta auditoria documental e nota de triangulação | Acrescenta verificação documental completa das divergências

P2 | F1 Diagnóstico | Causa raiz; 3 micro-epifanias; os 3 maiores vazamentos quantificados; Canvas As-Is em 3 blocos críticos; síntese | 5 micro-epifanias; todos os vazamentos; Canvas As-Is com 9 blocos | Acrescenta nota de triangulação e achados de controle interno

P3 | Bloco CTA | Micro-epifanias comerciais; leitura executiva | Acrescenta ponto de atenção documental e vetor de conversão | Idem

P4 | Bloco Solução | Conversão recomendada; 3 entregas; escopo em 3 fases | 5 entregas; escopo em 5 fases; fora de escopo | 7 entregas; escopo em 7 fases; fora de escopo

P5 | F2 Foresight | STEEP em 3 dimensões críticas; 2 Early Warning Signals | STEEP em 6 dimensões; Cone de 4 futuros; Roda de Futuros; Matriz 2x2; 4 a 5 Early Warning Signals; Backcasting em 3 marcos; SWOT com cruzamentos | STEEP em 6 dimensões; Cone; Roda; Matriz 2x2; 7 a 8 Early Warning Signals; Backcasting em 6 marcos; SWOT com cruzamentos; benchmark comparativo

P6 | F3 Estratégia | 1 tese; 2 fundamentos; Curva de Valor em 3 fatores; Canvas To Be em 3 blocos; BSC com 3 a 4 objetivos; EREC com 8 itens (2 por ação); fluxo causal em 4 elos; 3 a 4 OKRs | 3 fundamentos; Curva de Valor em 6 fatores; Canvas To Be em 9 blocos; BSC com 7 a 8 objetivos; EREC com 12 itens; 8 a 12 OKRs | 3 fundamentos; Curva de Valor em 9 fatores; Canvas To Be em 9 blocos; BSC com 12 a 14 objetivos; EREC com 20 itens; 12 a 18 OKRs

P7 | F4 Capacidade | Hackman nas 2 condições mais críticas; design organizacional em 2 dimensões; 2 prioridades de intervenção | Hackman nas 5 condições; Tiers A/B/C; 7 dimensões; 3 prioridades | Idem completo, com 5 prioridades

P8 | F5 Execução | Roadmap apenas de curto prazo; 2 rituais essenciais | Roadmap em curto, médio e longo prazo; Regra Camaleão; 5 rituais | Idem com pautas detalhadas por ritual

P9 | F5-BIS Desdobramento | 3 a 4 projetos; 6 a 8 planos de ação; 5 etapas no mínimo por plano; risco simplificado por etapa; fundamentação na área principal; 2 rituais | 7 a 8 projetos; 14 a 16 planos; 5 etapas no mínimo por plano; risco por etapa; Hoshin com 7 a 8 linhas; fundamentação em todas as áreas; 4 rituais | 12 a 14 projetos; 24 a 28 planos; 6 etapas no mínimo por plano; risco por etapa; Hoshin com 12 a 14 linhas; fundamentação com área, subtema e conceito; benchmark setorial; 5 rituais

P10 | F6 Validação Financeira | Mapa de Conversão; DRE com 8 a 10 linhas preenchidas; WACC simplificado; FCF em 3 anos; 4 indicadores Buffett essenciais | DRE com 15 linhas; WACC no Regime B completo; FCF em 5 anos; Valuation por FCD e Gordon; 7 ou 8 indicadores Buffett | Acrescenta aberturas na DRE, stress test com veredito, análise de sensibilidade, triangulação financeira e perpetuidade no FCF

P11 | F7 Governança | Calibração de porte; diagnóstico em 3 dimensões críticas | 11 dimensões; Conselho Consultivo com 5 assentos e atribuições; estrutura de código de conduta; sucessão em 2 horizontes | Código de conduta em 7 blocos; sucessão em 3 horizontes; compliance e ESG completos; Conselho de Administração (Etapa 2)

P12 | F8 Inovação | Maturidade digital em 3 dimensões críticas; 3 lacunas; 5 iniciativas de curto prazo | 7 dimensões; 7 lacunas; 14 iniciativas em 3 horizontes | Acrescenta impacto no Moat competitivo e ROI por iniciativa

P13 | Consolidação | Consolidação documental; auditoria de aderência com 30 itens essenciais; relatório de entregas com fonte | Auditoria com 80 itens | Auditoria com 120 itens em 13 blocos

## 7.3 Regra de coerência

7.3 Regra de coerência. O pacote deve ser internamente consistente com o nivel_profundidade que declara. Um pacote que declara 'essencial' e apresenta 12 projetos é inválido por excesso; um que declara 'profundo' e apresenta 3 projetos é inválido por insuficiência. Os intervalos da Tabela 7.1 são limites, não sugestões. A verificação é INCONDICIONAL e opera nos dois sentidos. Coincidir com o pacote de referência não dispensa a verificação de faixa, e divergir dele não gera reparo enquanto a faixa for respeitada. A coerência é verificada em QUATRO planos simultâneos: (i) contagem dentro da faixa; (ii) cobertura de 100% dos objetivos por projeto, na forma da R17; (iii) mínimo de dois planos por projeto e de etapas por plano, na forma das Notas 7.1.5 e 7.1.6; (iv) ausência de marco fora da janela da própria onda, na forma da Seção 6.5.11. Além dos quatro planos, a coerência alcança duas verificações da V2.4.0: (v) em Comércio Internacional, nenhum efeito de fee é apresentado como demonstrado sem dedução do custo do full service, e nenhuma alavanca dependente de custo ausente entra no piso demonstrável, na forma das Seções 8-D e 8-E; e (vi) o dossiê de origem confere com o instrumento em vigor, na forma da R18, e a divergência impede o uso do dossiê como caso de referência.

## 7.4 Regra de suficiência para execução

Cada nível deve entregar material suficiente para o cliente executar os próprios Projetos, Planos de Ação e OKRs. No nível Essencial, os 3 projetos são os prioritários do momento, desdobrados em 6 planos acionáveis, com BSC e EREC mínimos que explicam os 3 OKRs. A entrega do Essencial é por etapas, reposta a cada curadoria trimestral.

# Seção 8 — Regra DRE flexível

8.1 A DRE do Motor tem estrutura canônica de QUINZE linhas. É a estrutura padrão.

8.2 O número de linhas NÃO é fixo em todas as situações: contas de custo e/ou de despesa PODEM ter aberturas ou especificações próprias, SOMENTE quando tiverem origem ou fonte nos anexos dos demonstrativos do cliente.

8.3 Sem fonte documental, a abertura NÃO é criada. O item é marcado com requer_verificacao: true — nunca preenchido por inferência.

8.4 Nenhuma das 15 linhas canônicas pode ser omitida. Aberturas são adicionais, nunca substitutivas.

8.5 Cada linha tem: linha, conta, valor, fonte (obrigatória), requer_verificacao, valores projetados de Y1 a Y5.

Tabela 8.1 — As 15 linhas canônicas

Linha | Conta

1 | Receita Bruta

2 | (-) Deduções/Impostos

3 | (=) Receita Líquida

4 | (-) CPV/COGS

5 | (=) Margem Bruta

6 | (-) Custos Variáveis

7 | (=) Margem de Contribuição

8 | (-) OPEX

9 | (=) EBITDA

10 | (-) D&A

11 | (=) EBIT

12 | (+/-) Resultado Financeiro Líquido

13 | (=) EBT

14 | (-) IR/CSLL

15 | (=) Lucro Líquido

8.7 sublinhas_receita por setor. Comércio Internacional: 1.1 Importação por Encomenda (NF de venda); 1.2 Importação por Conta e Ordem (fee); NF de Simples Remessa informativa e EXCLUÍDA da receita. Indústria: Receita Indústria + Serviços + Revenda na Linha 1; CPV com Matéria-prima + Mão de Obra Direta + CIF + Refugo/Retrabalho. Demais setores: fallback genérico de 15 linhas até existir caso real.

8.8 No nível Essencial, a DRE é entregue com 8 a 10 linhas preenchidas — as linhas que sustentam a decisão de curto prazo. As linhas não preenchidas por ausência de dado são marcadas com requer_verificacao, nunca inventadas.

8.9 Precedente verificado no golden. O pacote de referência da Aurora Trading, de 08/11/2026, atende integralmente a esta seção: as linhas 6, 7, 10 e 11 constam com valor nulo, fonte declarada "não segregada no demonstrativo" e requer_verificacao verdadeiro, exatamente como a regra 8.3 exige. O golden NÃO viola a §8.4 — ele a cumpre. E a base de Receita Bruta está normalizada em R$ 53.000.000, com a NF de Simples Remessa de R$ 25.000.000 excluída conforme a §8.7 e a calibração A5. Este parágrafo é o registro formal de que o critério de aceite da etapa E3-A é alcançável nos termos desta versão.

8.10 DRE setorial sem segregação. Quando o demonstrativo do cliente não segregar custos variáveis ou depreciação e amortização, as linhas 6, 7, 10 e 11 são preenchidas com valor nulo, fonte "não segregada no demonstrativo" e requer_verificacao verdadeiro, e as linhas 8, 9, 12, 13 e 15 são calculadas sobre as linhas efetivamente disponíveis. A ausência de segregação NÃO autoriza omitir a linha nem inventar valor.

# Seção 8-B — Escopo da calibração A4 (D22)

8-B.1 A calibração A4 deixa de ser binária. Ela não bloqueia o diagnóstico: bloqueia apenas o que depende de demonstrativo.

Tabela 8-B.1 — Escopo da A4

Bloqueado sem demonstrativo | NÃO bloqueado sem demonstrativo

projeções de Y1 a Y5 | a estrutura da DRE de 15 linhas

FCF — Fluxo de Caixa Livre | todos os cálculos possíveis sobre os dados do questionário

valuation por FCD, Gordon, TV e margem de segurança | análise de capacidade e design organizacional (F4)

WACC aplicado ao valuation | governança e liderança (F7)

conclusões de margem e de lucro líquido | inovação e tecnologia (F8)

análise de sensibilidade e stress test | diagnóstico, causa raiz e micro-epifanias (F1)

indicadores que dependem de balanço (ROIC, ROE, Dívida Líquida / EBITDA, Margem de Segurança, LTV / CAC) | foresight (F2)

estratégia, BSC, EREC e OKRs (F3)

execução e desdobramento PRJ/PAC (F5)

consolidação e auditoria de aderência (P13)

comparações e razões calculadas sobre dado com fonte declarada

8-B.2 Consequência operacional. A lead que responde integralmente o questionário e não envia os três anexos recebe as 13 fases com status válido, e a Fase 6 em status parcial. Os itens da tabela 8-B.1 marcados como bloqueados são registrados com requer_verificacao verdadeiro — nunca com valor inventado e nunca com a fase suprimida.

8-B.3 A A4 não substitui a validação de entrada. Ela opera DEPOIS da validação do FORMATO 1; não converte, não completa e não corrige dado ausente.

# Seção 8-C — Origem dos valores financeiros do diagnóstico (D34)

8-C.1 Princípio. Os valores financeiros do pacote nascem no transformador, a partir dos demonstrativos do cliente. O Motor determinístico da etapa E3-B não é a origem do cálculo: ele recalcula o que o pacote declara, compara e gera alerta na divergência, na forma da D6. A distinção importa porque é ela que define o que o cliente recebe: um pacote do modo completo sem número financeiro é leitura qualitativa, e não diagnóstico — e o cliente do nível Completo e do Profundo compra diagnóstico.

8-C.2 O que o transformador produz. Os quatro subobjetos de artefatos_financeiros são preenchidos com valores e com fonte: a DRE de 15 linhas com valor e fonte por linha, o gabarito A8 com 7 ou 8 indicadores nos níveis Completo e Profundo e 4 no Essencial, a EREC A9 com as quatro seções e os itens do nível, e a confirmação de carga CS19 com os cinco slots. A estrutura declarada sem valor é defeito, e não desenho. O critério de aceite da Seção 11 da Rastreabilidade V2.8 é explícito: a prova do nível Profundo exige DRE de 15 linhas com valores e fonte por linha.

8-C.3 O que a A4 continua vedando. A D34 não afrouxa a A4 em nenhum ponto. Sem demonstrativo, permanecem bloqueados a projeção de Y1 a Y5, o FCF, o valuation por FCD, Gordon, TV e margem de segurança, o WACC aplicado ao valuation, as conclusões de margem e de lucro líquido, a análise de sensibilidade e o stress test, e os indicadores que dependem de balanço — ROIC, ROE, Dívida Líquida por EBITDA, Margem de Segurança e LTV por CAC. O item bloqueado é registrado com requer_verificacao verdadeiro, e nunca com valor inventado e nunca com a fase suprimida, na forma da Seção 8-B.

8-C.4 Linha sem segregação. Quando o demonstrativo do cliente não segregar custos variáveis ou depreciação e amortização, aplica-se a Seção 8.10: a linha entra com valor nulo, fonte 'não segregada no demonstrativo' e requer_verificacao verdadeiro, e as linhas calculáveis são calculadas sobre as linhas efetivamente disponíveis. Este é o mecanismo que permite ao transformador preencher sem inventar: ele preenche o que tem fonte e marca o resto. O golden da Aurora Trading é a prova de que o critério é alcançável — as linhas 6, 7, 10 e 11 constam com valor nulo, fonte declarada e requer_verificacao, na forma da Seção 8.9.

8-C.5 No modo CTA. O CTA é emitido antes da devolutiva, quando os três anexos ainda não foram obtidos, e por isso opera na regra da Seção 9-B.7: os quatro subobjetos são declarados na estrutura, com os contadores do nível preenchidos e as listas vazias. A D34 não alcança o CTA, e a razão é a A4, não a conveniência de custo: sem demonstrativo, não há valor a preencher. A obtenção dos três anexos é objetivo declarado da devolutiva, na forma da D25, e é ela que habilita o pacote completo com número.

8-C.6 O que o Motor faz. O Motor da E3-B recalcula a partir dos mesmos dados e compara com o que o pacote declara, item a item, e a divergência gera alerta, na forma da D6. O Motor é auditor, não origem. Esta separação preserva as duas propriedades que o projeto exige: o pacote entregue ao cliente já nasce completo, e o número entregue é verificável por recálculo independente.

# Seção 8-D — Cenário duplo no Motor (V2.3.9)

8-D.1 Princípio. O Motor projeta DOIS cenários e os apresenta lado a lado no mesmo demonstrativo, com o mesmo ano-base de partida. O cenário BASE reproduz as proporções do ano-base e cresce pela premissa declarada; é descritivo, e mostra o que acontece se nada além do crescimento for feito. O cenário PLANO incorpora as alavancas que o próprio instrumento de execução declara; é condicional, e mostra o que acontece se o plano for executado.

8-D.2 Regra de rotulagem — obrigatória. O cenário base é DESCRITIVO. O cenário plano é CONDICIONAL, e é declarado como TETO. É vedado apresentar o cenário plano como previsão, projeção ou expectativa. É vedada a expressão 'cenário provável' em qualquer dos dois. As duas frases que amarram os cenários são obrigatoriamente declaradas no documento: 'a distância entre as curvas é o valor do plano' e 'o plano é um teto, e o teto só se confirma quando o custo que o separa do piso for apurado'.

8-D.3 Decomposição da ponte e separação entre piso e teto. Cada alavanca do cenário plano declara, em tabela própria, cinco elementos: o projeto que a entrega, o número de partida, o número de chegada, o efeito calculado em EBITDA e o STATUS do efeito — demonstrado, teto ou requer verificação. A soma dos efeitos demonstrados, adicionada ao ponto de partida, produz o PISO DEMONSTRÁVEL. A soma de todos os efeitos, incluídos os de status teto, produz o TETO TEÓRICO. O documento declara os dois números, a margem correspondente a cada um e a distância entre eles. É vedado apresentar alavanca sem número, e é vedado somar ao EBITDA alavanca que dependa de custo não apurado sem declará-la como teto.

8-D.4 Origem das alavancas. É vedado introduzir alavanca que não esteja declarada em projeto ou plano do próprio instrumento de execução. Alavanca é a meta que um projeto já persegue, e não premissa nova do analista. Alavanca sem projeto de origem é rejeitada na auditoria.

8-D.5 Relação com a margem meta. A meta declarada em OKR e em Hoshin é conferida contra o cenário plano, e não contra o cenário base. É vedado declarar meta que o cenário plano não alcance — seria impossível — e é vedado declarar meta que o cenário base já alcance — seria trivial. Quando o cenário plano for teto, a meta só pode ser fixada se o piso demonstrável a alcançar; caso contrário, a meta é declarada como em definição, e a razão é registrada. É vedado transformar folga sobre teto em folga sobre piso.

8-D.6 Limite do cenário duplo. O cenário duplo NÃO desbloqueia o valuation. O valuation permanece bloqueado pela A4 enquanto faltarem CAPEX, ΔWG e D&A segregada, e o documento declara expressamente que o cenário plano fornece EBITDA, que é linha acima do fluxo de caixa livre. É vedado sugerir que o cenário duplo supre a ausência de demonstrativo.

8-D.7 Harmonia com a A11. Antes de projetar, o Motor verifica se os tributos já estão embutidos no resultado contábil do ano-base. Quando estiverem, a escada de deduções NÃO é sobreposta: aplica-se a alíquota real declarada como convenção do motor, e o fato é registrado. Projetar com escada sobre base já líquida de tributos é dupla contagem, e é vedada.

# Seção 8-E — Regra de Leitura Financeira de Trading (V2.4.0)

8-E.1 Por que esta seção existe. A auditoria do caso de referência apurou que uma ponte de alavancas somou R$ 5,75 milhões de receita de fee ao EBITDA sem deduzir custo nenhum, e fechou aritmeticamente correta e economicamente inválida. A seção existe para que a leitura financeira de uma trading seja declarada, e não presumida.

8-E.2 Natureza da receita por modalidade. Na Importação por Encomenda, a Receita Bruta é o valor do produto acrescido de todos os custos de importação e financeiro — é passagem, com todos os custos e despesas embutidos, e o que resta é margem bruta, nada mais. Na Importação por Conta e Ordem, a Receita Bruta é o FEE, que deve pagar e remunerar todos os custos do full service. Na Operação por Conta Própria, a Receita Bruta é o valor bruto da venda dos produtos, e o que resta é o lucro líquido final.

8-E.3 O que entra e o que não entra no EBITDA. O fee ou comissão de trading é remuneração do serviço e ENTRA no EBITDA, líquido do custo do full service. O repasse de variação cambial é neutro, pass-through, e NÃO entra. O ganho ou perda cambial descasada é risco de tesouraria e NÃO entra. O encargo por prazo de pagamento é crédito e capital de giro e NÃO entra no padrão. O benefício fiscal, quando capturado no preço, aparece na margem bruta e ENTRA.

8-E.4 Vedação do ajuste inflado. É vedado somar ao EBITDA qualquer receita financeira sem o custo de funding correspondente. A razão é objetiva: subir a receita financeira para dentro do EBITDA e deixar o custo de funding abaixo dele infla o resultado e distorce a alavancagem, porque a dívida usada para carregar a operação está no numerador do múltiplo.

8-E.5 Regras de leitura, vinculantes. Primeira: trocar receita bruta por margem líquida da operação, porque na Encomenda a nota fiscal sai cheia e derruba artificialmente o percentual. Segunda: tratar a operação como agência e não como distribuidor de estoque, porque quando o risco de preço e obsolescência é do encomendante, o valor está no fee recorrente e na retenção de clientes. Terceira: se o spread de crédito for apresentado, apresentá-lo casado, em visão gerencial que separa o resultado de serviço do resultado líquido de financiamento a clientes, este último já abatido de funding, tributos sobre a receita financeira e perda esperada.

8-E.6 Condição para apresentar spread de crédito. O spread só pode ser apresentado perto da operação quando três condições valem juntas: o encargo está previsto no contrato da encomenda; existe casamento exato com o custo de funding daquela operação; e o capital de giro financiado entra integralmente na dívida ajustada usada no múltiplo. Fora dessas três, a apresentação é vedada.

8-E.7 Vedações de apresentação. É vedado apresentar margem EBITDA calculada sobre receita bruta como medida isolada de rentabilidade de uma trading, sem declarar, na mesma peça, o que ficou no resultado financeiro operacional. É vedado apresentar percentual de fee sobre valor de operação como se fosse margem. É vedado usar rótulo de juro ou reembolso financeiro em documento ao cliente sem alinhamento contratual e fiscal.

8-E.8 Métrica-alvo e os dois custos ausentes. A meta do setor não é expressa em margem EBITDA sobre receita bruta, e seu valor só é fixado após a apuração do custo direto e indireto do full service e do custo de funding. Enquanto não apurados, a meta é declarada em definição, e é vedado substituí-los por estimativa, percentual de mercado ou analogia com outra trading.

8-E.9 Alcance. Esta seção é vinculante para o setor de Comércio Internacional e não altera a regra dos demais setores. Ela alcança todo documento que apresente resultado de trading: pacote, Bloco Solução, Plano Diretor e relatório gerencial.

# Seção 9 — Regras de validação (18 regras)

Tabela 9.1 — As 18 regras de validação e o estado de implementação em 11/12/2026

R1 | schema_versao inicia com "2." e dossie_id presente | Bloqueante | A | Todos os níveis | Implementada

R2 | conteudo_fases com P1 a P13 presentes | Bloqueante | A | Modo completo: 13 fases com status válido. Modo CTA: P1 a P4 válidas e P5 a P13 com status nao_executada | Implementada

R3 | DRE com as 15 linhas canônicas | Bloqueante | A | Profundo: 15 preenchidas ou com requer_verificacao. Completo: 15. Essencial: 8 a 10 preenchidas, o restante com requer_verificacao | Implementada

R4 | EREC com as 4 seções canônicas | Bloqueante | A | Todos; contagem de itens conforme a Seção 7 | Implementada

R5 | Gabarito A8 com a faixa de indicadores do nível. Essencial: 4 a 6 indicadores essenciais. Completo e Profundo: 7 ou 8, sendo os sete canônicos obrigatórios. Contagem fora da faixa é bloqueante. A supressão de indicador canônico é bloqueante em qualquer nível. | Bloqueante | A | Completo e Profundo: 7 ou 8. Essencial: 4 indicadores essenciais aceitos | Implementada

R6 | nao_trafega com os 4 campos obrigatórios | Bloqueante | A | Todos os níveis | Implementada

R7 | projetos: array presente com projeto_id e projeto_nome | Informativa na contagem | B | Conforme a Seção 7 | Implementada; contagem passou a ser bloqueante por faixa em 30/11/2026

R8 | planos_acao: array presente com plano_id ou pac_id | Informativa na contagem | B | Conforme a Seção 7 | Implementada

R9 | Soma de etapas 5W2H | Informativa na contagem | B | Conforme a Seção 7 | Implementada

R10 | As SETE DIMENSÕES do 5W2H resolvidas em cada etapa, com conteúdo próprio. É vedado repetir o texto de uma dimensão entre etapas do mesmo plano. O 'Por que' declara a finalidade daquela etapa, e não a justificativa do plano. O 'Como' declara o instrumento daquela ação — reunião, análise documental, negociação, sistema, comunicação, contratação — e não pode ser o mesmo em etapas de naturezas diferentes. Etapa cujo 'Como' não corresponda à natureza da ação é rejeitada. | Bloqueante | B | Todos os níveis | Ampliada na V2.3.9 — a implementar

R11 | FKs da Seção 6.6 | Bloqueante | B | Todos os níveis | Implementada

R12 | A Parte "B" exige projetos_e_planos preenchido, e a entrega do modo completo exige a Parte B. A verificação opera nos dois sentidos: (i) Parte B declarada com projetos_e_planos nulo ou vazio é rejeitada; (ii) entrega declarada como completa, sem Parte B emitida, é rejeitada. Nenhum dos dois sentidos depende da declaração do outro. | Bloqueante | A e B | Aplicável apenas no modo completo. O modo CTA não é alcançado: nele a ausência da segunda metade é o desenho, não a falta. | Implementada em v0.0.288 (b2cf410) no sentido (i), com prova de execução pendente. O sentido (ii) foi acrescentado por esta versão e depende de implementação e de prova. A prova só é aceita quando a recusa vier pela própria R12, e não por efeito de outra verificação.

R13 | matriz_hoshin: aceita array ou objeto; contagem informativa | Informativa | B | Completo e Profundo | Ausente, tolerável — a regra é informativa no contrato

R14 | tipo_pacote "cta" não pode ter projetos_e_planos preenchido | Bloqueante | A | Modo CTA | Implementada e provada por execução nas duas portas

R15 | Coerência de profundidade: o pacote deve respeitar os INTERVALOS de contagem e as presenças da matriz da Seção 7 para o nivel_profundidade declarado. A verificação de faixa é INCONDICIONAL e opera nos dois sentidos: abaixo do piso, rejeição por insuficiência; acima do teto, rejeição por excesso. A verificação alcança o número de objetivos, o número de projetos, o número de planos, o número de OKRs e as demais linhas da Tabela 7.1, e NÃO alcança o total de etapas 5W2H, que é registro e não critério, na forma da Nota 7.1.6. Coincidir com as contagens do pacote de referência não dispensa a verificação, e divergir dele não gera reparo enquanto a faixa for respeitada. Alcança também a ausência de marco fora da janela da própria onda, na forma da Seção 6.5.11. | Bloqueante | A e B | Essencial, Completo e Profundo. Quando o nível não tiver faixa definida na matriz, a verificação permanece informativa. | Implementada e provada por execução nas duas portas

R16 (nova na V2.3) | Correspondência por slot: o conteúdo de cada um dos três slots nominais — balanco_patrimonial, dre e fluxo_de_caixa — deve corresponder ao seu próprio slot. Aplica-se exclusivamente ao conteúdo da chave anexos. Documento da área complementar não passa por esta regra: é preservado e declarado. Quando a identificação do documento for clara e não corresponder ao slot, o pacote é rejeitado. Quando a identificação for ambígua, o anexo é aceito com status nao_identificado e declarado no dossiê. | Bloqueante | A | Aplica-se aos três slots, nos três níveis. Não se aplica aos documentos complementares. | PARCIAL — a classificação por nome e a declaração de documentos fora do padrão existem no conversor e no receptor, com os status fora e sem_slot_canonico; a trava de que cada slot recebe o documento correto não existe. Localização feita em 30/11/2026 nos três arquivos de conversão e recepção. Documento da área complementar não é alcançado por esta regra.

R17 | Cobertura integral: todo objetivo estratégico de 6.5.1 tem exatamente um projeto de 6.5.2 como origem, e a razão entre objetivos e projetos é 1,0. Objetivo sem projeto é rejeitado. Projeto que declara dois objetivos de perspectivas diferentes ou sem adjacência causal é rejeitado. A verificação é item a item, com evidência por objetivo, e não por contagem agregada. | Bloqueante | B | Todos os níveis | Nova nesta versão — a implementar.

R18 (nova na V2.4.0) | Fidelidade do dossiê ao instrumento. O dossiê deve declarar instrumento_versao e instrumento_hash, e cada resposta deve carregar pergunta_id que exista no instrumento em vigor. Três verificações, todas bloqueantes: (i) a versão declarada corresponde à versão do instrumento em vigor; (ii) toda resposta tem pergunta_id válido; (iii) toda pergunta do instrumento está respondida ou registrada como ausente. Resposta sem pergunta de origem é registrada como requer_verificacao e não conta como resposta válida. Dossiê cuja versão não confere é rejeitado para uso como caso de referência, e o fato é declarado. | Sim. | A e B. | Todos os níveis. | NOVA — a implementar. Exige o campo instrumento_versao, o campo instrumento_hash e o pergunta_id por resposta no FORMATO 1, no conversor e no receptor.

Balanço de implementação em 02 de dezembro de 2026, na versão viva v0.0.292 (22f7698): 14 regras implementadas, sendo a R12 implementada em v0.0.288 (b2cf410) com prova de execução pendente; 1 tolerável por ser informativa no contrato (R13); 1 parcial (R16). A R14 e a R15 foram implementadas e provadas por execução nas duas portas de validação, com o selftest passando a avaliar pelo mesmo código da rota. A R16 tem a metade da preservação e da declaração resolvida no código, e a metade da trava por slot ainda pendente: hoje um documento aceito e declarado como fora do padrão é preservado, o que é o comportamento correto para os complementares e insuficiente para os slots. A R12 opera, a partir desta versão, nos dois sentidos da D30.

Balanço de implementação em 04 de dezembro de 2026, na versão viva v0.0.310 (9060520): 14 regras implementadas, com a R12 provada nos dois sentidos por execução em 03/12/2026; 1 tolerável, a R13; 1 parcial, a R16. Observação registrada como CS-83: o pacote CTA persistido em 04/12/2026 traz status_validacao 'valido' com a DRE sem nenhuma linha, as fases sem campos e os quatro subobjetos de artefatos_financeiros sem itens, quando a R3 exige DRE de 15 linhas e a R2 exige as fases com status válido. O fato indica que a validação, no caminho CTA, ou não é aplicada, ou tolera estrutura vazia. A verificação é obrigatória na rodada de conteúdo da D31, e a prova da regra de conteúdo deve ser feita contra um pacote vazio, de propósito: validar presença de estrutura não é validar conteúdo.

# Seção 9-B — Os dois modos de entrega: CTA e Completo (D23, D25)

9-B.1 O transformador produz dois modos, e o modo é determinado pelo estado da lead, não pelo nível contratado.

Tabela 9-B.1 — Os dois modos

Modo | Conteúdo | Quando é emitido | Custo de referência

CTA | P1 a P4 com status válido e conteúdo gerado; P5 a P13 com status nao_executada; artefatos_financeiros presentes na estrutura, com os valores produzidos na etapa E3-B; projetos_e_planos null; Parte B não emitida | Todo questionário respondido, para os três níveis | cerca de 17 créditos, com P1 e P2 em Fast e P3 em Raciocínio

Completo | P1 a P13 com status válido; projetos_e_planos preenchido; Parte B emitida | Após a conversão registrada na devolutiva | cerca de 13 a 18 créditos adicionais na montagem do pacote

9-B.2 O P4 — Bloco Solução Executivo — é gerado quando a devolutiva é marcada, e não na submissão do questionário. Consequência: o lead que nunca agenda devolutiva não consome a chamada de raciocínio do P4. Quando a devolutiva ocorre, o P4 já existe e tem dois destinos possíveis: se houve conversão, é enviado ao cliente como Relatório Solução Executivo; se não houve, é entregue ao SDR como material de nova tentativa de conversão.

9-B.3 A devolutiva tem dois objetivos, e ambos são registrados: converter o lead e OBTER OS TRÊS ANEXOS COMPLETOS da Seção 5-B. A obtenção dos demonstrativos é o que permite ao pacote completo produzir resultados com fonte e dado reais, em vez de marcas de verificação.

9-B.4 A transição de CTA para Completo é idempotente: uma emissão por lead, e a regeneração somente por comando explícito.

9-B.5 Integridade da entrega completa (D30). A entrega completa é indivisível e compreende duas metades: (a) a leitura da empresa — as 13 fases, do diagnóstico à consolidação; e (b) o instrumento de execução — projetos, planos de ação, etapas 5W2H, OKRs, desdobramento e rituais. A entrega declarada completa que não contenha o instrumento de execução é inválida, ainda que a leitura esteja íntegra e bem escrita. A verificação é bloqueante e aplica-se aos três níveis, no modo completo, na forma da R12 ampliada. O modo CTA permanece fora do alcance desta regra: nele, a ausência da segunda metade é o desenho, não a falta. Fundamento: o princípio fundante exige que todas as 13 fases sejam executadas em qualquer nível, e o nível define profundidade, nunca quantidade; o instrumento de execução integra os três níveis, inclusive o menor.

9-B.6 Conteúdo do modo CTA (D31). O modo CTA entrega conteúdo, e não apenas estrutura. O P1 traz a confirmação de carga, a modalidade, o regime e a base de receita normalizada. O P2 traz a causa raiz, as micro-epifanias, os vazamentos quantificados e o Canvas As-Is nos blocos críticos. O P3 traz as micro-epifanias comerciais, a leitura executiva, o ponto de atenção documental e o vetor de conversão. O nível de conteúdo do P3 é uniforme nos três níveis, por força da Seção 3.4 e da D23: o lead está com nível indefinido no momento do CTA, e a diferenciação por nível só existe a partir da Fase 2. O P4 permanece fora do CTA, nos termos da D25, e é gerado quando a devolutiva é marcada. A ausência de conteúdo num pacote CTA é defeito, e não desenho: um bloco de conversão sem leitura executiva não converte, e chamá-lo de CTA passa a ser erro de nomenclatura. A verificação numérica do modo CTA é o contador de blocos da montagem — quatro blocos, dos quais o CTA deve apresentar preenchidos o de causa raiz e o de conversão, isto é, dois de quatro; o de estratégia e o de desdobramento pertencem ao modo completo.

9-B.6.1 Divergência declarada em relação ao Expert (D36). O CTA do App entrega MAIS que o CTA do Expert, e isso é decisão registrada, não descuido de implementação. A Skill 'JBP — Roteiro de Execução' determina, no prompt 3, que o CTA traz micro-epifanias e vazamentos objetivos SEM causa raiz, solução, plano ou Canvas; e o System Prompt V7.3, item 6.1, repete a vedação. No Expert, a Fase 1 é executada integralmente antes do CTA, e o bloco de conversão apenas filtra o que já existe e fica retido. No App, o P2 carrega a causa raiz e o Canvas porque o dossiê é ferramenta de conversão e porque a demonstração de competência diagnóstica é condição da conversão. A consequência verificável: o critério numérico do CTA permanece em dois de quatro blocos preenchidos — f1_causa_raiz e bloco_cta —, e a proteção do valor não é afetada, porque o que se vende está em P4 e nas fases F2 a F8, e nada disso integra o CTA em nenhuma das duas leituras.

9-B.7 Artefatos financeiros no modo CTA. Os quatro subobjetos — dre_15_linhas, erec_a9, gabarito_a8 e cs19 — são sempre declarados no pacote CTA, com os contadores do nível preenchidos e as listas vazias, porque os valores pertencem à etapa E3-B. A palavra 'presentes', no critério de aceite do modo CTA, significa presentes na estrutura. A exigência de valores é da etapa E3-B, e não deste modo. Fica assim resolvida a ambiguidade que permitiu a leitura de que um pacote com estrutura vazia satisfazia o critério.

9-B.8 Plano Diretor de Execução (D39). O terceiro artefato do pacote. Não substitui o Bloco Solução Completo e não é versão dele: o Bloco consolida o conteúdo e permanece interno; o Plano Diretor ordena a execução, e nasce do desdobramento da Parte B.

a) Produzido em DUAS camadas. A camada INTERNA acompanha o Bloco Solução Completo e não transita ao cliente. A camada CLIENTE é documento autônomo, destinado ao patrocinador e à diretoria, e contém exclusivamente sete blocos: painel de abertura com os projetos por onda, sponsor, prazo e status; mapa de dependências e caminho crítico; cobertura do BSC, com o projeto que executa cada objetivo; matriz Hoshin; cronograma por onda com marcos e critérios de aceite; riscos materializados com dono e mitigação; e cadência de governança com rituais, pauta e saída esperada.

b) Vedação da camada cliente: não contém metodologia, fundamentação conceitual, matriz EREC, Curva de Valor, Canvas, análise de sensibilidade, WACC, valuation, nem qualquer conteúdo classificável como 'o como'. A vedação alcança também a citação de calibração do método pelo seu código ou pelo seu nome: é vedado escrever 'calibração de porte', 'A4', 'A5', 'A7' ou 'A11' na camada cliente. O conceito pode ser usado; o nome da calibração, não.

c) Dependência de dados: o mapa de dependências e o caminho crítico exigem os campos onda_execucao e dependencias de 6.5.10. Sem eles, o Plano Diretor nasce cego e não deve ser emitido.

d) O Resumo Executivo Consolidado não integra o Plano Diretor e não é produzido pelo transformador: é artefato vivo da curadoria, alimentado pela execução real, e nasce na primeira reunião de curadoria após a entrega.

# Seção 10 — O que o App faz com o pacote

10.1 Valida contra as 18 regras da Seção 9, aplicando a condição por nível e por modo. Pacote inválido é rejeitado e nunca exibido parcialmente. A validação alcança as duas pontas: a fidelidade do dossiê ao instrumento, na forma da R18, e a integridade do pacote de saída, na forma das R1 a R17.

10.1.1 O validador aplica as 18 regras da Seção 9 ao conteúdo dos três slots nominais. Os documentos complementares da subseção 5-B.6 não são objeto de validação de conteúdo, apenas de validação de catálogo, de limite por tipo e de campos obrigatórios.

10.2 Persiste no cofre isolado por cliente (LGPD).

10.3 Produção: o App transforma o .json FORMATO 1 em Pacote FORMATO 2 internamente. O validador é a trava de qualidade da transformação. Os valores financeiros do pacote são produzidos pelo transformador, na forma da Seção 8-C, e não diferidos para o Motor: o Motor recalcula e compara, e a divergência gera alerta, na forma da D6.

10.4 Homologação: /admin/ingestao recebe pacotes produzidos para validar evoluções antes de chegar ao Motor. Não é canal de produção.

10.5 Exibe as fases no Dashboard e no Bloco Solução, sem alteração de conteúdo.

10.6 Exibe os artefatos financeiros com a fonte por linha.

10.7 Registra os metadados para auditoria e medição de custo. A medição de custo por execução é requisito, não opção, e alcança o modo CTA a partir da D31: o ramo CTA não pode retornar antes do escritor de custo. Uma execução sem linha em diagnosticos com o seu execucao_id é defeito de instrumentação, ainda que não tenha havido chamada de IA — a ausência de medição deve ser registrada como medição ausente, com os campos nulos, e nunca como ausência de registro. A auditoria AUD-2 demonstrou que a instrumentação esteve inoperante — custo_gateway cobria dois dias e diagnostico_fases estava vazia —, e o defeito está nomeado como CS-70.

10.8 NUNCA gera, completa ou corrige conteúdo analítico por inferência. Se o dado for incompleto, exibe o status declarado e o marcador de verificação. A regra não impede o cálculo sobre dado com fonte: calcular a margem bruta a partir de receita e custo declarados nos demonstrativos é produzir o diagnóstico, e é o que a D34 determina. O que a regra veda é preencher por ausência de evidência — e a distinção entre as duas coisas é a fonte: há cálculo quando há fonte, e há requer_verificacao quando não há. A mesma distinção governa a leitura financeira de trading, na forma da Seção 8-E: há cálculo quando há custo com fonte, e há requer_verificacao quando o custo que dá margem ao fee não foi apurado. É vedado apresentar como demonstrado o efeito de uma alavanca cujo custo não existe no dossiê.

10.9 O Motor consome os três níveis, aplicando a profundidade declarada. Motor e profundidade são conceitos distintos: o Motor é sempre o mesmo; o que varia é o conjunto de dados que ele recebe.

10.10 Antes de qualquer chamada de IA, o caminho de execução consulta o interruptor geral e o guard de orçamento, com a consulta replicada inline no corpo do callback — não por helper de boot, que não é alcançado no runtime atual. O consumo descontrolado de 27 de outubro de 2026 — entre 780 e 884 créditos em um dia, atribuído pela AUD-2 a quatro execuções do pipeline de 13 prompts sem teto — é o evento que esta cláusula existe para tornar impossível. O valor do teto é parâmetro da fase de desenvolvimento, na forma da D32, e deve ser configurável e não constante no código: a prova do bloqueio se faz baixando o parâmetro, nunca inserindo consumo artificial no contador, porque inserir valor no contador contamina o instrumento que se quer provar. Os limites da fase de produção serão definidos quando os valores e regras de custo estiverem apurados, e não decorrem do teto atual.

# Seção 11 — Regra de uso do conhecimento e Clean Text (D12)

11.1 Todo agente de síntese que produzir o Pacote V2.0 deve utilizar SEMPRE todos os documentos vigentes do Expert como base de conhecimento, conceitos e suporte — inclusive os conteúdos conceituais e as ferramentas da Biblioteca Profissional JBP, e o Histórico Profissional Detalhado JBP (05/05/2026).

11.2 Regra do Clean Text, aplicável em todo texto produzido: voz direta, assertiva e sem adjetivação desnecessária.

11.3 Proibição absoluta: nenhuma citação acadêmica ou teórica no corpo do texto. Foco total em pragmatismo executivo e autoridade JBP.

11.4 A fundamentação dos projetos e planos é declarada apenas por Área e Subtema, com um conceito em uma frase, sem referência bibliográfica nominal.

11.5 Regra de redação do 5W2H. A etapa não se preenche por molde. O 'Por que' responde à pergunta 'para que serve esta etapa', e não à pergunta 'por que este plano existe'. O 'Como' responde 'com que instrumento esta ação se executa', e é vedado usar o mesmo instrumento em etapas de naturezas diferentes. É vedado que duas etapas do mesmo plano tenham o mesmo texto em 'Por que' ou em 'Como'. A verificação é da R10.

# Seção 12 — Registro de mudanças da V2.3

Tabela 12.1 — Registro de mudanças da V2.3

Item | V2.2 | V2.3 | Observação

nivel_profundidade | obrigatório na raiz | mantido; acrescido da regra 5.7 sobre reemissão do golden |

tipo_pacote | completo ou parcial (Lista de Espera) | completo ou cta, como dois modos normais de entrega (D23) |

Regra de fases | 13 fases em todos os níveis; exceção da Lista de Espera | mantida; a exceção passa a ser o modo CTA, permanente enquanto o lead não converte |

P4 | gerado com o CTA | gerado na devolutiva (D25) |

Anexos | campo livre | três anexos nominais com schema canônico (D20, D21); nova Seção 5-B e nova regra R16 |

Calibração A4 | binária | escopo delimitado entre o que depende e o que não depende de demonstrativo (D22); nova Seção 8-B |

Lista de Espera | fase "Em breve" do SaaS Puro | fase transitória de teste, com benefícios comerciais da Fase Fundadora (D24); nenhum nível tem automação total enquanto durar (D26) |

Regras de validação | 15 | 16 (nova R16) |

Gabarito A8 | conflito entre §6.2.2 e R5 | harmonizado: 7 ou 8 nos níveis Completo e Profundo, 4 no Essencial |

Dossiê por nível | não declarado | uniforme nos três níveis; nível definido na devolutiva (§3.4) |

metadados_execucao.nivel_assinatura | três valores | acrescido o valor "indefinido" |

DRE §8 | 8 itens | acrescidos 8.9 (precedente do golden) e 8.10 (DRE setorial sem segregação) |

Instrumentação de custo | não tratada | exigida na §10.7 e na §10.10 |

Formatação | cabeçalho repetido em quebra de página | mantido; sumário passa a trazer a página de cada item |

Contagem de regras de validação | 15 | 15 no título e no sumário; 16 na Tabela 9.1 | Corrigido na V2.3.1: 16 em todo o documento

R15 — texto da regra | não existia | bloqueante, sem declarar o curto-circuito por coincidência | V2.3.1 declara a verificação de faixa como incondicional

Estado de implementação das regras | não registrado | não registrado | V2.3.1 acrescenta a coluna de estado na Tabela 9.1, com base na versão viva v0.0.287 (fb1db9b)

Anexos — anexo livre e categoria adicional | vedados expressamente na Seção 5-B.1 | vedados dentro da chave anexos; criada a área de documentos complementares na Seção 5-B.6 | Emenda aprovada em 30/11/2026 após auditoria do formulário de captação

Catálogo de documentos complementares | não existia | catálogo fechado de cinco tipos com limite total de 10 itens | contrato_social_estatuto 1, organograma 1, acordo_socios 1, relatorio_gerencial 4, outro 3

R16 — escopo da regra | todo anexo declarado | por slot; complementares fora do escopo | Evita que a regra rejeite o Contrato Social que o próprio formulário pede

Entrega do modo completo | exigia o preenchimento da Parte B quando declarada, sem exigir a sua existência | a entrega completa exige a Parte B e o instrumento de execução (D30), por ampliação da R12 nos dois sentidos | fecha a lacuna pela qual o critério de aceite da etapa não era verificável pelo sistema

R12 — escopo da regra | parte "B" exige projetos_e_planos preenchido | opera nos dois sentidos: Parte B declarada exige planos; entrega completa exige Parte B | contagem de regras mantida em 16, sem nova numeração

Versão de referência do estado das regras | v0.0.288 (b2cf410) | v0.0.292 (22f7698) | alinhada ao carimbo da rodada de auditoria de 02/12/2026

Conteúdo do modo CTA | Determinístico: P1 a P4 com campos vazios | Conteúdo gerado por IA (D31), com P1 e P2 em Fast e P3 em Raciocínio; P4 fora do CTA pela D25 | Emenda de código ao contrato, que já previa conteúdo desde a V2.3

Artefatos financeiros no CTA | Não especificado | Sempre declarados na estrutura, com os valores produzidos na E3-B | Fecha a ambiguidade da palavra 'presentes' no critério de aceite do modo CTA

Freio de 300 créditos | Tratado como limite de consumo | Trava da fase de desenvolvimento (D32); produção definida com custos apurados; teto configurável | Corrige leitura que transformava contenção de obra em parâmetro de negócio

Identificador de execução | Não especificado | Único por execução, separado da chave de idempotência (D33) | Preserva histórico e permite comparar execuções

Instrumentação de custo | Exigida na Seção 10.7 | Exigida também no ramo CTA, que não pode retornar antes do escritor | Torna a medição obrigatória também no produto de volume

Origem dos valores financeiros | Não especificada; a implementação declarava 'estrutura vazia, valores na E3-B' | Os valores nascem no transformador, a partir dos demonstrativos, com fonte por linha (D34); o Motor recalcula e compara | Fecha o conflito entre o desenho de código e os critérios de aceite da Seção 11 da Rastreabilidade

DRE do pacote completo | Estrutura de 15 linhas, sem definição de origem do valor | 15 linhas com valor e fonte por linha; linha sem segregação com valor nulo e requer_verificacao | Aplica a Seção 8.10 ao pacote de produção, e não apenas ao golden

Modo CTA e valores financeiros | Ambíguo | Declarado na estrutura, com listas vazias, porque a A4 veda valor sem demonstrativo | A distinção é da A4, não de custo; a devolutiva obtém os três anexos e habilita o pacote com número

# Seção 13 — Registro e vigência

13.1 Este documento substitui integralmente as versões 2.2, 2.1, 2.0 e 1.0 do Comando 0.

13.2 As versões anteriores permanecem como arquivo histórico e não devem ser usadas como referência de implementação.

13.3 Este comando é pré-requisito da etapa E3-A (Transformador FORMATO 1 → FORMATO 2) e da etapa E3-B (Motor Determinístico).

13.4 Não há alocação temporal neste documento. A sequência é dada pela ordem das seções e pelos pré-requisitos declarados.

13.5 Regra capital do projeto: o App não inventa, não cria, não altera e não dissimula. Dado ausente é sempre requer_verificacao. Ausência de fonte é ausência de abertura.

13.7 Esta é a versão 2.3.2, de 30 de novembro de 2026. Ela substitui a V2.3.1, que deve ser descartada. A substância das regras R1 a R15, dos níveis de profundidade, das matrizes de contagem e dos dois modos de entrega não foi alterada. A emenda alcança exclusivamente o contrato de anexos: a estrutura da chave anexos na Seção 5-B.1, a nova área de documentos complementares na Seção 5-B.6 e o escopo da regra R16.

13.8 Esta é a versão 2.3.3, de 02 de dezembro de 2026. Ela substitui a V2.3.2, que deve ser descartada. A substância das regras R1 a R11, R13 a R16, dos níveis de profundidade, das matrizes de contagem, da DRE, do escopo da A4 e do contrato de anexos não foi alterada. A emenda alcança exclusivamente o escopo da regra R12, a nova subseção 9-B.5, o balanço de implementação e a versão de referência do estado das regras.

13.9 Esta é a versão 2.3.4, de 04 de dezembro de 2026. Ela substitui a V2.3.3, que deve ser descartada. A substância das 16 regras, das matrizes de profundidade, da DRE flexível, do escopo da A4 e do contrato de anexos não foi alterada, e a contagem de regras permanece em 16. A emenda alcança o conteúdo do modo CTA (D31), o escopo do freio de orçamento (D32), a separação entre identificador de execução e chave de idempotência (D33) e a obrigatoriedade de instrumentação de custo no ramo CTA.

13.10 Esta é a versão 2.3.5, de 04 de dezembro de 2026. Ela substitui a V2.3.4, que deve ser descartada. A substância das 16 regras de validação, das matrizes de profundidade, da estrutura da DRE, do escopo da A4 e do contrato de anexos não foi alterada, e a contagem de regras permanece em 16. A emenda alcança exclusivamente a origem dos valores financeiros do diagnóstico, na forma da nova Seção 8-C, e as cláusulas 10.3 e 10.8, que passam a declarar que o transformador calcula e o Motor audita.

13.11 Esta é a versão 2.3.6, de 07 de dezembro de 2026. Ela substitui a V2.3.5, que deve ser descartada. A substância das 16 regras, da estrutura da DRE, do escopo da A4, do contrato de anexos, das calibrações A1 a A12 e dos dois modos de entrega não foi alterada, e a contagem de regras permanece em 16. A emenda alcança: (i) a substituição das contagens fixas por intervalos na Seção 7.1, com as cinco notas que a acompanham; (ii) a especificação dos campos dos seis arrays da Parte B na Seção 6.5, com a regra de preenchimento material e a regra de não correspondência um para um; (iii) a adaptação da R5 e da R15 à verificação por faixa; (iv) a confirmação do conteúdo do modo CTA pela D36, com a divergência em relação ao Expert declarada; e (v) a declaração de que o pacote da Aurora Trading é caso de referência setorial, e não matriz universal.

13.12 Esta é a versão 2.3.7, de 08 de dezembro de 2026. Ela substitui a V2.3.6, que deve ser descartada. A substância da estrutura da DRE, do escopo da A4, do contrato de anexos, das calibrações A1 a A12 e dos dois modos de entrega não foi alterada. A emenda alcança: (i) a substituição integral da Tabela 7.1, que passa a preservar os valores da matriz de referência da V2.3.5 como teto de faixa, sem elevar nenhum limite, e corrige a inversão que atribuía ao nível Completo teto de planos superior ao do Profundo; (ii) a substituição das cinco notas da Seção 7.1 por oito notas, que declaram a base preservada, a natureza dos intervalos, a regra de piso e teto, a cobertura integral, o mínimo de planos por projeto e a natureza registral do total de etapas; (iii) a substituição da Seção 6.5.9 pela Regra de Cobertura Integral de um para um, com o registro de que silêncio em lista de proibições não é autorização; (iv) a criação das Seções 6.5.10, sobre onda de execução e caminho crítico, e 9-B.8, sobre o Plano Diretor de Execução; (v) a inclusão dos campos onda_execucao e dependencias no projeto, em 6.5.2; e (vi) a criação da regra R17, com a contagem de regras de validação passando de 16 para 17.

13.13 Esta é a versão 2.3.8, de 09 de dezembro de 2026. Ela substitui a V2.3.7, que deve ser descartada. A emenda é pontual e alcança apenas cinco pontos: (i) os valores das linhas OKRs e Linhas de Hoshin da Tabela 7.1, que passam a 3 a 4, 8 a 12 e 12 a 18, e a não se aplica, 7 a 8 e 12 a 14; (ii) a reescrita da Nota 7.1.1, que declara a distinção entre linha dependente e linha independente e a regra de derivação; (iii) a remissão acrescentada à Nota 7.1.4; (iv) as contagens correspondentes na Seção 7.2; e (v) este registro. Nenhuma outra linha da Tabela 7.1, nenhuma regra de validação e nenhuma seção da Parte B é alterada. A contagem de regras de validação permanece em 17.

13.14 Registro de antecipação. O titular consignou que a elevação dos tetos de OKRs e de Linhas de Hoshin antecipa, em parte, a análise futura sobre os limites superiores da matriz, que havia sido reservada para momento posterior. O registro é feito para que não se leia a emenda como elevação autônoma de régua: a elevação é derivada da Regra de Cobertura Integral da Seção 6.5.9, que recolocou objetivos e projetos em relação de um para um, e não de decisão de reposicionamento comercial ou de profundidade.

13.15 Esta é a versão 2.3.9, de 09 de dezembro de 2026. Ela substitui a V2.3.8. A substância das regras R1 a R9, R11 a R14, R16 e R17, da estrutura da DRE, do escopo da A4, do contrato de anexos, das calibrações A1 a A12 e dos dois modos de entrega não é alterada, e a contagem de regras permanece em 17. A emenda alcança: (i) a R10, que passa a exigir as sete dimensões RESOLVIDAS, com vedação de repetição de texto entre etapas do mesmo plano e de 'Como' incoerente com a natureza da ação; (ii) a criação da Seção 8-D, que institui o cenário duplo no Motor, a decomposição aritmética da ponte, a precedência do cenário plano sobre a meta e a harmonia com a A11; (iii) a criação da Seção 6.5.11, que fixa a precedência do critério de entrada sobre a janela temporal e veda marco fora da janela da própria onda; (iv) o acréscimo do quarto plano de verificação da Seção 7.3 e a correspondente remissão na R15; (v) a ampliação da vedação da camada cliente do Plano Diretor para alcançar a citação de calibração pelo código ou pelo nome; e (vi) a Nota 7.1.6, que passa a tratar uniformidade absoluta de etapas como indício de template.

13.16 Esta é a versão 2.4.0, de 11 de dezembro de 2026. Ela substitui a V2.3.9. A substância das regras R1 a R17, da estrutura da DRE, do escopo da A4, do contrato de anexos, das calibrações A1 a A12 e dos dois modos de entrega não é alterada. A emenda alcança: (i) a criação da regra R18, de fidelidade do dossiê ao instrumento, com a contagem passando de 17 para 18; (ii) a criação da Seção 8-E, com a Regra de Leitura Financeira de Trading; (iii) a correção da Seção 8-D, que passa a exigir piso demonstrável e teto declarado, com o status de cada alavanca declarado na própria ponte; (iv) a ampliação da Seção 7.3 com as verificações (v) e (vi); e (v) a Tabela 9.1, que recebe a linha da R18. A R18 é a regra que faltava: sem ela, um dossiê que declara uma versão do instrumento e responde a outra atravessa a validação sem ser rejeitado.
`
