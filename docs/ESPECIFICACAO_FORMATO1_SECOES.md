# ESPECIFICAÇÃO DO BLOCO `secoes` DO FORMATO 1

> **Espelho versionado** — V1.0, 18/12/26 — espelho — fonte: kit canônico, Comando 0.
> Transcrição integral de `Especificacao_Bloco_Secoes_FORMATO1_V1_0_18dez26.docx` (emitido no Adapta One), em markdown, sem alteração metodológica. As marcações [INSTRUMENTO]/[CONTRATO]/[ESPECIFICAÇÃO], a Tabela 5.1, as regras R18.1–R18.4 e a Seção 9 (Aurora) estão preservadas conforme o original. Este arquivo é espelho: a fonte é o kit canônico.

Dossiê de entrada do Pacote V2.0

Versão 1.0 — 18 de dezembro de 2026

Projeto: JBP Gestão Master / Vetor Master

Documento interno — complementa a Seção 6 do Comando 0

---

# SEÇÃO 0 — NATUREZA, ESCOPO E FONTES

## 0.1 O que este documento é

O Comando 0 especifica campo a campo o FORMATO 2 — o pacote de saída — nas Seções 5, 5-B e 6. O FORMATO 1, que é o dossiê de entrada, tinha até hoje quatro blocos nomeados e, de especificação real, apenas os três anexos nominais da Seção 5-B. O bloco `secoes`, que é onde ficam as respostas do cliente, era descrito em uma linha.

Este documento fecha essa assimetria. Ele especifica o bloco `secoes` no mesmo nível de detalhe que a Seção 6 do Comando 0 dá ao FORMATO 2: campo a campo, com tipo, obrigatoriedade, regra de preenchimento e regra de verificação.

## 0.2 A marcação de origem de cada regra

Toda regra deste documento declara a sua origem, e a marcação tem três valores possíveis:

\[INSTRUMENTO\] — o fato foi extraído do Questionário Consolidado 12 Setores V7.5, de 11 de dezembro de 2026. A numeração, a cardinalidade e os tipos de resposta vêm dele.

\[CONTRATO\] — o fato está declarado no Contexto Estratégico Global V7.5 (Seção 10.2, 10.3 e 10.4), no Comando 0 V2.4.0 (Seção 5-B e R18) ou no Núcleo V7.5 (trava 5.1).

\[ESPECIFICAÇÃO\] — a regra é uma definição deste documento, necessária para tornar verificável o que o contrato exige sem dizer como. Toda regra com esta marcação é uma decisão de especificação, e não um fato extraído.

A marcação existe para que nenhuma regra seja lida como se tivesse sido ditada pelo instrumento quando foi definida aqui.

## 0.3 Escopo

Este documento cobre: a arquitetura do bloco `secoes`, os campos do bloco de seção, os campos da pergunta, os tipos canônicos de resposta, a cardinalidade por setor do V7.5, as regras de preenchimento, as regras de verificação que operacionalizam a R18, e a regra de transição para dossiês anteriores.

Este documento não cobre: o bloco `dossie`, exceto nos dois campos de controle do instrumento; o bloco `cliente`, exceto na fronteira da Seção 9; o bloco `anexos`, já especificado na Seção 5-B do Comando 0; e a implementação — arquivo, função, biblioteca e ponto de inserção pertencem ao ambiente de execução, na forma da D43.

---

# SEÇÃO 1 — ARQUITETURA DO BLOCO `secoes`

## 1.1 Posição no FORMATO 1

O FORMATO 1 tem quatro chaves de primeiro nível: `dossie`, `cliente`, `secoes` e `anexos`. \[CONTRATO — Contexto 10.2\]

A chave `secoes` é um objeto cujas chaves são os blocos de seção. \[ESPECIFICAÇÃO — a forma "objeto de objetos" é deduzida da instância real do dossiê da Aurora, que usa exatamente essa forma\]

## 1.2 Cardinalidade do bloco

O bloco `secoes` contém exatamente NOVE blocos: um de identificação e oito de seção numerada, correspondentes às Seções 1 a 8 do instrumento. \[INSTRUMENTO — o Questionário V7.5 tem Seções 1 a 8 em todos os 12 setores\]

A Seção 9 do instrumento — "Próximos Passos" — NÃO integra o bloco `secoes`. Seus itens estão mapeados em campos dedicados do bloco `cliente`: o item 9.2 em `autorizacao_devolutiva`, o 9.3 em `formato_interesse` e o 9.4 em `responsavel_documentos`. O item 9.1 é informativo e não gera registro de dado. \[CONTRATO — Contexto 10.4\]

Regra: dossiê que apresente Seção 9 dentro de `secoes` está em desacordo com esta especificação, e as respostas devem ser lidas dos campos dedicados de `cliente`, não do bloco de seção. \[ESPECIFICAÇÃO\]

## 1.3 Nomenclatura canônica das chaves

As nove chaves do objeto `secoes` são fixas e não variam por setor: `secao_identificacao`, `secao_1`, `secao_2`, `secao_3`, `secao_4`, `secao_5`, `secao_6`, `secao_7` e `secao_8`. \[ESPECIFICAÇÃO — a forma é a da instância real do dossiê da Aurora, fixada aqui como canônica\]

É vedado nomear a chave pelo título da seção, pelo número da pergunta ou por rótulo livre. A chave é estrutural; o título legível fica no campo `titulo`. \[ESPECIFICAÇÃO\]

---

# SEÇÃO 2 — CAMPOS DO BLOCO DE SEÇÃO

Cada um dos nove blocos de seção tem seis campos.

| Campo               | Definição                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                | Espelha a chave do bloco, com o mesmo valor. Obrigatório. \[ESPECIFICAÇÃO\]                                                                                                                                                                                                                                                                                                                                                |
| `numero`            | Inteiro de 1 a 9. O bloco `secao_identificacao` recebe 1, e cada `secao_N` recebe N+1, de modo que `secao_1` recebe 2 e `secao_8` recebe 9. O número é posicional na ordem do formulário e não coincide com o número da seção do instrumento. \[ESPECIFICAÇÃO — a regra de deslocamento é a observada na instância real e é fixada aqui para eliminar a ambiguidade entre "seção 1" do instrumento e "seção 1" do dossiê\] |
| `secao_instrumento` | Inteiro de 1 a 8, ou `null` no bloco de identificação. É o número da Seção do instrumento a que o bloco corresponde, e é este campo — não o `numero` — que ancora o bloco ao Questionário V7.5. Obrigatório. \[ESPECIFICAÇÃO\]                                                                                                                                                                                             |
| `titulo`            | Título legível do bloco, transcrito do instrumento. Obrigatório. \[INSTRUMENTO\]                                                                                                                                                                                                                                                                                                                                           |
| `subtitulo`         | Texto descritivo opcional do bloco. Pode ser nulo. \[ESPECIFICAÇÃO\]                                                                                                                                                                                                                                                                                                                                                       |
| `perguntas`         | Array de objetos de pergunta, na forma da Seção 3. Obrigatório; array vazio é ausência material e é tratado na forma da Seção 6.4. \[ESPECIFICAÇÃO\]                                                                                                                                                                                                                                                                       |

## 2.1 Campos de contagem

A instância real do dossiê da Aurora traz `total_perguntas` e `total_respondidas` em cada bloco. Este documento declara os dois como campos DERIVADOS, e não como campos de entrada. \[ESPECIFICAÇÃO\]

Regra: `total_perguntas` é sempre igual ao comprimento do array `perguntas`, e `total_respondidas` é a contagem de perguntas com `status` igual a `respondido`. É vedado gravar valor divergente do array: a contagem que não deriva do conteúdo é a segunda fonte de verdade, e duas fontes divergem — que é a lição da CS-85. O verificador recalcula ambos e rejeita o bloco cujo valor declarado difira do recalculado. \[ESPECIFICAÇÃO\]

---

# SEÇÃO 3 — CAMPOS DA PERGUNTA

Cada objeto do array `perguntas` tem os campos abaixo.

## 3.1 Identificação e origem

| Campo                | Definição                                                                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pergunta_id`        | Identificador da pergunta do instrumento a que a resposta corresponde. Obrigatório. Formato canônico na Seção 3.2. \[CONTRATO — o BLOCO DE CONTROLE DO INSTRUMENTO do Questionário V7.5 exige "pergunta_id, por resposta"\] |
| `enunciado`          | Enunciado literal da pergunta, transcrito do instrumento. Obrigatório. \[INSTRUMENTO\]                                                                                                                                      |
| `tipo`               | Tipo canônico de resposta, na forma da Seção 4. Obrigatório. \[ESPECIFICAÇÃO — os tipos do instrumento são inferidos da forma da pergunta e fixados aqui\]                                                                  |
| `status`             | Estado da resposta: `respondido` ou `nao_respondido`. Obrigatório. \[CONTRATO — Contexto 10.3\]                                                                                                                             |
| `resposta`           | Valor da resposta. Nulo quando `status` é `nao_respondido`. Obrigatório como campo, ainda que nulo. \[CONTRATO — Contexto 10.3, que veda preencher campo omitido\]                                                          |
| `opcoes`             | Array de opções quando `tipo` é de escolha. Nulo nos demais tipos. \[ESPECIFICAÇÃO\]                                                                                                                                        |
| `requer_verificacao` | Booleano. Verdadeiro quando a resposta é ausente, ilegível, sem pergunta de origem ou declarada inaplicável. \[CONTRATO — Contexto 10.3 e trava 5.1 do Núcleo\]                                                             |
| `subitens`           | Array de objetos, presente apenas nos tipos compostos da Seção 4.5. Ausente nos tipos simples. \[ESPECIFICAÇÃO\]                                                                                                            |

## 3.2 Formato canônico do `pergunta_id`

O instrumento numera as perguntas no padrão `seção.item` — 1.1, 3.11, 6.9 — e essa numeração é a oficial do instrumento. \[INSTRUMENTO — nota final do bloco de Comércio Internacional: "a numeração segue o padrão seção.item (1.1 a 9.4) e é a numeração oficial do instrumento: qualquer referência a questões por número sequencial corrido é imprópria"\]

Doze setores compartilham a mesma numeração, de modo que `1.1` isolado é ambíguo. O `pergunta_id` é, por isso, composto por três segmentos separados por ponto:

`<setor_slug>.<secao>.<item>`

Exemplos: `comercio_internacional.1.15`, `saude.2.1`, `industria.6.5`.

Regras:

(a) `setor_slug` é o valor de `dossie.setor`, em minúsculas e com sublinhado no lugar do espaço. \[ESPECIFICAÇÃO\]

(b) `secao` é o inteiro de 1 a 8 da Seção do instrumento. \[INSTRUMENTO\]

(c) `item` é o número do item dentro da seção, sem zero à esquerda. \[INSTRUMENTO\]

(d) O bloco de identificação não tem número de seção no instrumento; seus itens recebem `secao` igual a 0, na forma `<setor_slug>.0.<item>`, com os itens numerados de 1 a 6 na ordem da Seção 5.2. \[ESPECIFICAÇÃO\]

(e) O identificador é opaco para o consumidor: a leitura é feita por comparação com o instrumento em vigor, e não por decomposição da string. A decomposição só é admitida em rotina de auditoria. \[ESPECIFICAÇÃO\]

## 3.3 Versão e hash do instrumento — onde ficam

A R18 exige que o dossiê declare `instrumento_versao` e `instrumento_hash`. \[CONTRATO — R18, Tabela 9.1 do Comando 0 V2.4.0\]

Este documento declara que os dois campos residem no CABEÇALHO do bloco `secoes`, uma única vez, e não em cada resposta. \[ESPECIFICAÇÃO, com justificativa\]

A justificativa é direta: a versão e o hash do instrumento são propriedade do instrumento aplicado, e não da resposta. Duplicá-los em cada uma das 57 a 76 respostas de um dossiê cria 57 a 76 fontes de verdade para um fato único, e a primeira divergência entre elas torna o dossiê inauditável — que é exatamente o defeito que a CS-85 registrou. Um fato, uma declaração.

O cabeçalho `secoes` passa a ter, além das nove chaves de seção, dois campos de controle:

| Campo                | Definição                                                                                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instrumento_versao` | Versão do instrumento aplicado, no formato do próprio questionário — `V7.5`. Obrigatório. \[CONTRATO — R18\]                                                |
| `instrumento_hash`   | Hash do texto do instrumento aplicado, que permite detectar alteração posterior do formulário. Obrigatório. \[CONTRATO — BLOCO DE CONTROLE DO INSTRUMENTO\] |

## 3.4 A exceção do dossiê misto

Um dossiê pode ter sido aberto com uma versão do instrumento e completado com outra. Para esse caso, e apenas para ele, a pergunta admite um terceiro campo de controle, opcional:

| Campo                         | Definição                                                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instrumento_versao_resposta` | Presente apenas quando a resposta foi capturada sob versão diferente da declarada no cabeçalho. Ausente em todos os demais casos. \[ESPECIFICAÇÃO\] |

Regra: quando `instrumento_versao_resposta` existe, a resposta é marcada com `requer_verificacao` verdadeiro, porque a conferência da R18.2 passa a ser feita contra a versão da resposta e não contra a do cabeçalho. É vedado preencher o campo por rotina, e é vedado preenchê-lo com o mesmo valor do cabeçalho. \[ESPECIFICAÇÃO\]

---

# SEÇÃO 4 — TIPOS CANÔNICOS DE RESPOSTA

## 4.1 A lista fechada

Nove tipos, e nenhum outro. \[ESPECIFICAÇÃO — derivados da forma das perguntas do Questionário V7.5\]

| Tipo                | Forma da resposta                                 | Ocorrência no instrumento                                                    |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| `text`              | String curta                                      | razão social, CNPJ, data, contagens, prazos, percentuais declarados em texto |
| `textarea`          | String longa                                      | descrições, políticas, justificativas                                        |
| `select`            | String, uma das `opcoes`                          | estrutura de propriedade, regime tributário, segmento, escala de maturidade  |
| `escala_3`          | String da lista fixa `Sim`, `Não`, `Parcialmente` | Seções 5 e 6 de todos os setores                                             |
| `escala_sim_nao`    | String da lista fixa `Sim`, `Não`                 | itens 1.9 a 1.13 do Comércio Internacional e 9.2                             |
| `escala_maturidade` | String `1`, `2` ou `3`                            | item 8.6, com rótulo por setor                                               |
| `escala_disposicao` | String `Alto`, `Médio` ou `Baixo`                 | item 7.4                                                                     |
| `moeda`             | Número decimal, em reais                          | itens em R$, como 3.9, 3.10, 3.11 e 6.9 do Comércio Internacional            |
| `composto`          | Objeto com `subitens`                             | itens com mais de um campo de resposta, na forma da Seção 4.5                |

## 4.2 Regra da escala de três estados

`escala_3` é a forma de todas as perguntas das Seções 5 e 6 que indagam existência ou suficiência de uma condição. As três opções são fixas e não variam por setor: `Sim`, `Não`, `Parcialmente`. \[INSTRUMENTO\]

É vedado converter `Parcialmente` em `Não` ou em `Sim` na normalização. O valor declarado é preservado, e a conversão para booleano, quando a fase analítica exigir, é feita no consumo e declarada como convenção, nunca gravada no dossiê. \[ESPECIFICAÇÃO\]

## 4.3 Regra da moeda

O tipo `moeda` grava número decimal em reais, sem símbolo, sem separador de milhar e com ponto como separador decimal. O valor `R$ 40.000.000,00` do instrumento é gravado como `40000000.00`. \[ESPECIFICAÇÃO\]

A pergunta 3.9 do Comércio Internacional admite a resposta textual "não se aplica". Nesse caso, `status` é `respondido`, `resposta` é nula, `requer_verificacao` é falso e o subitem de texto recebe o valor declarado. A ausência de operação não é ausência de dado. \[INSTRUMENTO — o enunciado declara "se não houver, informe não se aplica"\] + \[ESPECIFICAÇÃO\]

## 4.4 Regra do percentual declarado em texto

Percentuais que o instrumento pede dentro de frase — "qual o percentual de decisões...", "qual % do faturamento..." — são do tipo `text`, e não do tipo numérico, porque o respondente escreve a unidade e a base na mesma resposta. \[ESPECIFICAÇÃO\]

É vedado extrair número de resposta textual na gravação. A extração, quando a fase analítica a exigir, é feita no consumo, com a fonte declarada e a marcação de verificação quando a leitura não for inequívoca. \[ESPECIFICAÇÃO — coerente com a trava 5.1, que veda preencher por inferência\]

## 4.5 Regra do tipo composto

Cinco perguntas do instrumento exigem mais de um campo de resposta, e recebem `tipo` igual a `composto`, com `subitens` preenchido. \[INSTRUMENTO\]

| Pergunta                                      | Subitens                                                                                       | Regra                                                                                                                                                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.15 do Comércio Internacional                | quatro: `encomenda`, `conta_e_ordem`, `conta_propria`, `total`                                 | os três primeiros são percentuais numéricos; `total` é fixo em 100 e é VERIFICADO, não declarado; a soma dos três deve fechar 100, e a divergência marca `requer_verificacao` |
| 6.9 do Comércio Internacional                 | dois: `valor_capturado` (moeda), `vigencia_legal` (text)                                       | ambos obrigatórios; resposta que traga um só dos dois recebe `requer_verificacao`                                                                                             |
| 1.9 do Comércio Internacional                 | dois: `repassa` (escala_sim_nao), `politica` (textarea)                                        | `politica` só é exigível quando `repassa` é `Sim`; quando `Não`, `politica` é nula e `requer_verificacao` é falso                                                             |
| 1.13 do Comércio Internacional                | dois: `possui_filial_no_estado` (escala_sim_nao), `estruturada_por_encomenda` (escala_sim_nao) | a segunda pergunta é condicional à primeira e só é exigível quando a primeira é `Não`                                                                                         |
| 3.5 da Saúde, 1.1 da Indústria e equivalentes | dois: `valor` e `lista`                                                                        | perguntas que pedem valor e identificação nominal na mesma frase                                                                                                              |

Regra geral do composto: subitem condicional não preenchido não gera `requer_verificacao` quando a condição que o exigiria não se verificou. \[ESPECIFICAÇÃO\]

---

# SEÇÃO 5 — CARDINALIDADE POR SETOR

## 5.1 A tabela de cardinalidade

A tabela abaixo é a contagem de perguntas por seção, em cada um dos 12 setores, extraída do Questionário Consolidado V7.5. A Seção 9 não consta da tabela porque não integra o bloco `secoes`, na forma da Seção 1.2. \[INSTRUMENTO\]

| Setor                     | Ident. | S1  | S2  | S3  | S4  | S5  | S6  | S7  | S8  | Total |
| ------------------------- | ------ | --- | --- | --- | --- | --- | --- | --- | --- | ----- |
| 1 Saúde                   | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 2 Serviços Profissionais  | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 3 Indústria               | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 4 Varejo                  | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 5 Agronegócio             | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 6 Tecnologia e Startups   | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 7 Construção Civil        | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 8 Transporte e Logística  | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |
| 9 Educação                | 6      | 9   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 58    |
| 10 Academias e Fitness    | 6      | 9   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 58    |
| 11 Comércio Internacional | 8      | 15  | 6   | 11  | 6   | 6   | 10  | 5   | 9   | 76    |
| 12 Facilities             | 6      | 8   | 6   | 7   | 6   | 6   | 6   | 5   | 7   | 57    |

## 5.2 Os seis campos canônicos de identificação

O bloco `secao_identificacao` tem seis campos em todos os setores: item 1 Razão Social, item 2 CNPJ, item 3 Data, item 4 Segmento, item 5 Respondente, item 6 Cargo. \[INSTRUMENTO — "IDENTIFICAÇÃO DA EMPRESA" de cada setor\]

E-mail e telefone NÃO pertencem a este bloco. Eles são campos do bloco `cliente`, junto com nome, cargo e telefone do respondente. \[CONTRATO — Contexto 10.2\]

Regra: dossiê que grave e-mail e telefone dentro de `secoes.secao_identificacao` está duplicando campo de `cliente`, e a duplicação é registrada como campo acrescentado na auditoria de fidelidade. \[ESPECIFICAÇÃO — ver a Seção 9.3, que documenta o caso real\]

## 5.3 O Comércio Internacional é o setor divergente em dois campos

O bloco de identificação do Comércio Internacional tem oito campos, e não seis: aos seis canônicos somam-se `Modalidade de atuação` e `Modalidade pretendida para os próximos 24 meses`. \[INSTRUMENTO — V7.5\]

As duas são perguntas do instrumento e integram `secoes`, ao contrário dos itens 9.2 a 9.4, que vão para `cliente`. A distinção é que 9.2 a 9.4 são próximos passos comerciais, e a modalidade é dado de perfil da operação. \[ESPECIFICAÇÃO\]

A modalidade declarada é o gatilho do CTA e é distinta da pretendida; confundi-las produz discurso incoerente. \[CONTRATO — Contexto 7.4\]

---

# SEÇÃO 6 — REGRAS DE PREENCHIMENTO

## 6.1 Regra do dado ausente

Resposta ausente, vazia, ilegível ou não coletada recebe `status` igual a `nao_respondido`, `resposta` nula e `requer_verificacao` verdadeiro. \[CONTRATO — Contexto 10.3 e trava 5.1\]

É vedado preencher por média setorial, analogia, memória, suposição ou versão anterior do documento. É vedado inventar resposta para compensar ausência. \[CONTRATO — trava 5.1\]

## 6.2 Regra do valor nulo literal

Quando o respondente declara "não se aplica", "não possuo" ou equivalente, `status` é `respondido`, `resposta` preserva o texto declarado e `requer_verificacao` é falso. A inaplicabilidade declarada não é ausência de dado. \[INSTRUMENTO + ESPECIFICAÇÃO — coerente com Contexto 10.3, que trata a inaplicabilidade como conteúdo textual regular na V1\]

## 6.3 Regra da preservação do enunciado

O campo `enunciado` transcreve literalmente o texto do instrumento em vigor, sem paráfrase, sem correção e sem resumo. \[ESPECIFICAÇÃO\]

A razão é auditável: a CS-85 apurou 15 respostas com enunciado alterado, e todas seriam detectáveis por comparação literal entre o campo e o instrumento. Enunciado parafraseado é enunciado que não confere.

## 6.4 Regra do preenchimento material

A presença do array não é suficiente. Array `perguntas` vazio, pergunta sem `pergunta_id`, ou pergunta com `status` válido e `resposta` nula sem o correspondente `requer_verificacao` verdadeiro é tratado como ausência material. \[ESPECIFICAÇÃO — espelha a regra de preenchimento material da Seção 6.5.8 do Comando 0\]

## 6.5 Regra da ordem

O array `perguntas` preserva a ordem do instrumento: por seção crescente e, dentro da seção, por item crescente. \[ESPECIFICAÇÃO\]

## 6.6 Regra da não conversão de tipo

É vedado converter o tipo da resposta na gravação. Um percentual declarado em frase permanece `text`; uma escala permanece `escala_3`; uma moeda permanece `moeda`. A conversão para o tipo que a fase analítica exige é feita no consumo, com a fonte declarada. \[ESPECIFICAÇÃO\]

---

# SEÇÃO 7 — REGRAS DE VERIFICAÇÃO

## 7.1 A R18 decomposta

A R18 exige três verificações, todas bloqueantes. \[CONTRATO — Tabela 9.1 do Comando 0 V2.4.0\] Este documento as decompõe em quatro verificações operacionais, para que cada uma tenha ponto de execução próprio.

| Regra | Verificação                                                                                            | Efeito da falha                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| R18.1 | O `instrumento_versao` declarado no cabeçalho de `secoes` corresponde à versão do instrumento em vigor | dossiê rejeitado para uso como caso de referência; divergência declarada                          |
| R18.2 | Todo `pergunta_id` existente no dossiê existe no instrumento daquela versão, para aquele setor         | a resposta correspondente recebe `requer_verificacao` verdadeiro e não conta como resposta válida |
| R18.3 | Toda pergunta do instrumento está respondida ou registrada como ausente                                | pergunta ausente é registrada como ausência; contagem declarada na confirmação de carga           |
| R18.4 | Nenhuma resposta existe sem `pergunta_id`                                                              | a resposta recebe `requer_verificacao` verdadeiro e é declarada como resposta sem origem          |

## 7.2 Regra do hash

O `instrumento_hash` é gravado no cabeçalho de `secoes` e é comparado com o hash do instrumento em vigor. Divergência de hash com versão igual indica alteração do texto do formulário sem mudança de versão, e o fato é registrado como divergência de instrumento, não como erro de resposta. \[CONTRATO — BLOCO DE CONTROLE\] + \[ESPECIFICAÇÃO\]

## 7.3 Regra da contagem declarada

A confirmação de carga declara o número de respostas e o número de respostas com marcação de verificação. \[CONTRATO — Contexto 10.7\]

O verificador recalcula os dois números a partir do conteúdo e rejeita a declaração divergente. A contagem que não fecha é o primeiro sintoma de dossiê corrompido, e é mais barato detectá-la na entrada do que no pacote. \[ESPECIFICAÇÃO\]

## 7.4 Regra da cobertura por setor

O verificador confere a cardinalidade do dossiê contra a linha correspondente da Tabela 5.1. Seção com número de perguntas diferente do instrumento é registrada como divergência, com a diferença nomeada item a item. \[ESPECIFICAÇÃO\]

É vedado tratar a diferença como perda de dado sem antes verificar se a pergunta existe no instrumento em vigor: pergunta que não existe é resposta sem origem, e pergunta que existe e falta é ausência de resposta. As duas falham de formas diferentes e exigem ações diferentes. \[ESPECIFICAÇÃO\]

---

# SEÇÃO 8 — REGRA DE TRANSIÇÃO PARA DOSSIÊS ANTERIORES

## 8.1 O que muda com esta especificação

Dossiês anteriores a esta especificação não têm `pergunta_id` nem os campos de controle do instrumento. Eles não retroagem. \[CONTRATO — princípio da não retroatividade, na forma da Seção 5-B.3 do Comando 0, aplicado aqui por analogia declarada\]

## 8.2 A marcação de legado

Dossiê sem `pergunta_id` é marcado com `legado` verdadeiro no cabeçalho de `secoes` e permanece válido como registro histórico. \[ESPECIFICAÇÃO\]

Regra: dossiê marcado como legado não é usado como caso de referência. A marca de legado é a diferença entre "não confere com o instrumento" e "não é conferível contra o instrumento", e a segunda é pior, porque não se sabe o que falta. \[ESPECIFICAÇÃO\]

## 8.3 A regra da migração

A migração de dossiê legado para o padrão desta especificação é uma reconstrução, e não uma conversão. Ela exige três atos, na ordem: reconstruir o enunciado contra o instrumento em vigor, atribuir `pergunta_id` a cada resposta por correspondência literal de enunciado, e declarar as respostas que não encontraram correspondência como respostas sem origem. \[ESPECIFICAÇÃO — espelha as etapas (a) a (f) da Seção 10-B.8 da Rastreabilidade\]

É vedado atribuir `pergunta_id` por semelhança, por posição no array ou por heurística. Correspondência aproximada foi o método que produziu o dossiê divergente, e repeti-lo na migração produziria uma segunda geração do mesmo defeito. \[ESPECIFICAÇÃO\]

---

# SEÇÃO 9 — O CASO DA AURORA: VALIDAÇÃO EMPÍRICA DESTA ESPECIFICAÇÃO

## 9.1 O que a instância real contém

O dossiê da Aurora Trading, de 08 de outubro de 2026, é a única instância real de FORMATO 1 em poder do projeto. Sua estrutura é: `schema_versao` 1.0; bloco `dossie` com `id`, `setor`, `setor_exibido`, `segmento`, `questionario_versao` igual a V7.2, `data_download`, `data_submissao` e `origem`; bloco `cliente` completo; bloco `secoes` com nove blocos; e bloco `anexos` com um demonstrativo condensado. \[INSTÂNCIA REAL\]

## 9.2 O que ele NÃO tem

O dossiê não tem `instrumento_versao`, não tem `instrumento_hash` e não tem `pergunta_id`. Os identificadores das perguntas são internos, no formato `ci_1_1` e `ci_razaoSocial`, e não correspondem à numeração oficial do instrumento. \[INSTÂNCIA REAL\]

É exatamente o estado que a CS-85 descreve: o dossiê tem forma válida e fonte não verificada.

## 9.3 A especificação reproduz os três números da CS-85

Aplicada ao dossiê real, esta especificação encontra, sem ajuste e sem heurística:

**Primeiro — 11 perguntas do instrumento sem resposta.** O dossiê declara 65 perguntas; o Questionário V7.5, para o setor de Comércio Internacional, exige 76. A diferença é de 11, e se decompõe em: 1 na Seção 1 (o item 1.15, de participação por modalidade), 4 na Seção 3 (itens 3.9, 3.10, 3.11 e um item de base), 4 na Seção 6 (itens 6.7, 6.8, 6.9 e 6.10) e 2 na Seção 8 (itens 8.8 e 8.9).

**Segundo — 2 campos acrescentados.** O bloco `secao_identificacao` do dossiê tem 8 campos, e o instrumento V7.5 exige 6. Os dois excedentes são e-mail e telefone, que pertencem ao bloco `cliente` e foram duplicados dentro da seção.

**Terceiro — 15 respostas com enunciado alterado.** Várias perguntas do dossiê não existem com aquele texto no instrumento: o item 2.1 do dossiê pergunta sobre operar 30 dias sem os sócios, e o 2.1 do V7.5 pergunta qual percentual do faturamento depende da presença do titular; toda a Seção 3 do dossiê trata de ociosidade e perda cambial, e a do V7.5 trata de créditos tributários, ciclo de caixa e exposição cambial. A comparação literal de enunciado detecta a divergência, e é por isso que a Seção 6.3 desta especificação exige transcrição literal.

## 9.4 O que isso demonstra

A especificação não foi escrita a partir do dossiê nem para justificá-lo. Ela foi escrita a partir do instrumento V7.5, e, aplicada ao dossiê, reproduz exatamente os três números que a auditoria da CS-85 apurou por outro caminho: 11 perguntas faltando, 2 campos acrescentados e 15 enunciados alterados.

Essa convergência é a validação da especificação. Se ela tivesse sido escrita por dedução do dossiê, teria reproduzido o dossiê e não teria encontrado nada.

---

# SEÇÃO 10 — O QUE ESTA ESPECIFICAÇÃO NÃO COBRE

## 10.1 O bloco `cliente`

Os campos `autorizacao_devolutiva`, `formato_interesse` e `responsavel_documentos` residem em `cliente` e têm sua origem na Seção 9 do instrumento. \[CONTRATO — Contexto 10.4\] A especificação deles exige documento próprio, porque o bloco tem também qualificação cadastral e os campos de faturamento e plano pretendido, que não são perguntas do instrumento.

## 10.2 O bloco `anexos`

Já especificado na Seção 5-B do Comando 0 V2.4.0, com os três slots nominais e a área complementar. \[CONTRATO\]

## 10.3 A implementação

Este documento declara o dado, não o código. Arquivo, função, ponto de inserção, biblioteca e estratégia de migração pertencem ao ambiente de execução, na forma da D43 da Rastreabilidade V3.3.

## 10.4 A cardinalidade futura

A Tabela 5.1 é válida para o Questionário V7.5, de 11 de dezembro de 2026. Versão posterior do instrumento altera a tabela, e a alteração é registrada na própria versão, não por emenda a este documento.

---

# ENCERRAMENTO

Este documento especifica o bloco `secoes` do FORMATO 1 com a mesma estrutura que a Seção 6 do Comando 0 usa para o FORMATO 2: campo a campo, com tipo, origem, regra de preenchimento e regra de verificação. Ele fecha a assimetria que deixava o dado de entrada sem contrato enquanto o dado de saída tinha três seções de especificação, e é a condição para que a R18 seja verificável — uma regra que exige `pergunta_id` não é executável sobre um schema que não o define.

A validação está na Seção 9: aplicada ao único dossiê real do projeto, a especificação reproduz os três números que a auditoria da CS-85 apurou por caminho independente.

Versão 1.0, de 18 de dezembro de 2026.
