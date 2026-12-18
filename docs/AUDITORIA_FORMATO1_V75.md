# AUDITORIA — Formato 1 × Instrumento V7.5 (12 setores)

**Rodada:** Fase 2 · Etapa A · 18/12/2026 — comando do titular (modo Agente)
**Escopo:** somente LEITURA de hooks + escrita deste documento. SEM alterar hooks, SEM migration, SEM compilar dossiê, SEM disparar montagem, SEM alterar frontend.
**Lead de referência:** Aurora Trading (t8zia1qyovt9cof, origem site, questionário V7.5 cru via push). Referência de formato (não de alinhamento): Beatek (única lead com Formato 1 compilado, pré-V7.5, submetido 04/12).

---

## 0. Sumário executivo

O Formato 1 foi definido no snapshot R-N/R-O (fins de nov), ANTES do selo V7.5 (migrations 0133/0134/0139). A auditoria encontrou três fatos centrais:

1. **As "59 seções" NÃO são um contrato fechado no código — são um artefato de conversão.** O conversor site→Formato 1 (ponte E3-A-2) NÃO valida uma lista de 59 seções; ele recorta chaves de questionário por PADRÃO DE NOME `/_\d+_\d+/` (dois grupos numéricos, ex. `industria_1_1`) e grava tudo o que casar. O número 59 é o resultado que essa fronteira produziu na Beatek (prova Etapa 1: beatekteste2026 = 59 chaves, Aurora = 71 chaves, "mesma fronteira em ambas"). Ou seja: **o Formato 1 aceita qualquer número de seções** — a contagem do dossiê da Beatek não é um piso nem um teto.
2. **Toda a inteligência de setor vive fora do dossiê.** O instrumento V7.5 por setor (perguntas, hash, anexos recomendados) mora no frontend (`src/data/instrumento-v75.ts` + `setores-questionario.ts`, selo `migration 0133`) e NÃO entra no Formato 1 de forma verificável: o único traço que atravessa é `cliente.versao_questionario` (string livre, default `'V7.2'` no conversor) e `cliente.setor/segmento` como texto. **O hash do instrumento V7.5 NÃO é capturado em nenhum lugar do Formato 1 nem do pacote V2.0** (o `metadados_execucao` da montagem leva `versao_questionario: ident.versao_questionario || 'V7.2'` — nunca o hash).
3. **O portão `sem_dossie_submetido_formato1` trava hoje QUALQUER montagem sem dossiê — inclusive o modo CTA.** A lead Aurora (dossiê Formato 1 NÃO compilado) está reprovada nesse portão por desenho, e a regra do titular de 17/12 (CTA P3 para todo lead pré-conversão) cria a tensão: o Bloco CTA precisa de pouquíssimo dado (empresa, setor, faturamento, amostra de respostas) mas hoje é servido só depois do dossiê completo das 59 seções.

Veredicto: **o Formato 1 é retrocompatível com o V7.5 em estrutura, mas é CEGO ao V7.5 em conteúdo** — não distingue instrumento por setor, não carrega o hash do selo e não distingue o modo CTA (que não precisa de dossiê completo). Proposta de revisão: **Formato 1 Rev.2**, aditiva, mantendo a Beatek válida (seção 5).

---

## 1. Como o Formato 1 é montado hoje (fontes lidas)

Contrato de 1º nível (obrigatório, validado em `chavesFormato1Presentes` e no núcleo de montagem):

```
{ dossie: {id, protocolo, criado_em, formato_interesse},
  cliente: {razao_social, cnpj, respondente, cargo, email, whatsapp,
            setor, segmento, autorizacao_devolutiva, formato_interesse,
            versao_questionario},
  secoes: { "<chave_questionario>": {...respostas...} },   // padrão _setor_n_m
  anexos: { balanco_patrimonial, dre, fluxo_de_caixa,
            outras_empresas, titularidade } }
```

Cadeia de produção (todas as rotas lidas, nenhuma alterada):

- **Push do Site** (`leads_push_receptor.js`, POST `/backend/v1/leads/push`): grava a lead com `dados_completos` cru, `respostas`, campos de arquivo `contrato_social/certificacoes/documentacao_adicional` (migration 0139: Word/PDF/Excel, 25MB, maxSelect 1). Classificação de anexos por nome já com as regras S1–S4 (réplica R-H, l.174–477).
- **Ponte para Formatо 1** (`leads_ponte_formato1_e3a2.js`, onRecordUpdateRequest status→'novo'): converte `dados_completos`/`respostas` em Formato 1 com **recorte por padrão** `_\d+_\d+` (59 chaves na Beatek, 71 na Aurora), seções válidas = objeto não vazio; **fusão R-I de anexos** (payload primeiro + campos de arquivo do registro, regras S1 nome próprio / S2 empresa estranha→`outras_empresas` / S3 co-presença / S4 payload próprio; slot canônico apenas por regex de nome: balanço/DRE/fluxo; sem sinal → `sem_slot_canonico`, fora).
- **Montagem por evento** (`dossie_montar_pacote_evento.js`, status→'montagem_solicitada'): portão de qualificação = (a) trava `processado_em` vazia; (b) **`chavesFormato1Presentes` → motivo `sem_dossie_submetido_formato1` se ausente**. Núcleo deriva nível (Bespoke>MaaS>SaaS, fallback SaaS Puro), normaliza as seções **por nome canônico em 9 áreas** (estrategia, financas, processos, mercado, pessoas, tecnologia, governanca, inovacao, sustentabilidade — case-insensitive, por conter o nome), monta Pacote V2.0; se não convertida (`conversoes`) → **modo CTA**: parte_b nula, P1–P4 `pendente_execucao`, P5–P13 `nao_executada`, 1 chamada `fast` com empresa/setor/faturamento/amostra de ≤12 respostas + portão de autorização de devolutiva antes da IA.
- **Normalizador** (`dossie_formato1.js`, POST `/dossie/normalizar`): só leitura/validação de chaves; anexos agrupados em `demonstrativos_financeiros/relatorios_gerenciais/sociedade_complementares` com aviso "ausente ou vazio (não bloqueia)".

### O que são as "59 seções" na prática

A contagem 59 (Beatek) e 71 (Aurora) vêm do mesmo recorte por padrão de nome, aplicado a questionários DIFERENTES (pré-V7.5 × V7.5 por setor). Logo:

- o dossiê da Beatek tem 59 seções **porque o questionário dela tinha 59 chaves `setor_n_m`** — não porque o formato exija 59;
- a Aurora, com instrumento V7.5 de trading, produziria um dossiê com **outra contagem** (71 chaves cruas → após recorte/validação, número próprio do instrumento de comércio internacional);
- **nenhum código compara o dossiê contra uma lista canônica de 59** — não há `SECOES_ESPERADAS` nem tabela de 59 entradas em nenhum hook lido (grep por `59` só acerta comentários da ponte).

**Consequência para a auditoria:** "seções sem fonte" e "campos sem seção" não podem ser respondidos contra o número 59 — devem ser respondidos contra as **fontes de seção** que o conversor reconhece: (i) chaves de 1º nível do payload fora de `CHAVES_NAO_SECAO`, (ii) `p.secoes`, (iii) chaves `_\d+_\d+` dentro de `p.respostas` / da coluna `respostas` (fallback v0.0.247). É contra essas três fontes que o V7.5 é medido abaixo.

---

## 2. Lista (a) — Seções do dossiê SEM FONTE no instrumento V7.5

O conversor aceita, como seção, qualquer chave fora de `CHAVES_NAO_SECAO = [autorizacao_devolutiva, cadastro, dossie, cliente, secoes, anexos, metadados, meta, consentimento_lgpd, membro_fundador, respostas]`. O instrumento V7.5 (12 setores, `setores-questionario.ts` + selo `instrumento-v75.ts`) não emite blocos com esses nomes — ele emite seções de questionário `setor_n_m` e blocos de cadastro. Divergências de FONTE:

| #   | Item do dossiê atual                                                  | Fonte esperada pelo conversor    | Situação no V7.5                                                                                                                                                                                                                                                                                                                      | Impacto                                                                                                                                                                                                                                                                                      |
| --- | --------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a1  | Qualquer chave de 1º nível fora da lista acima vira "seção"           | payload bruto do Site            | O V7.5 vem por push com estruturas novas (ex. bloco de anexos recomendados, metadados de instrumento) — qualquer chave nova do payload do Site que não seja adicionada a `CHAVES_NAO_SECAO` vira **seção falsa** no dossiê. Risco concreto: o Site evoluindo o payload do instrumento injeta lixo como seção.                         | Alto — é o único "guard-rail" de seção (lista de exclusão negativa; a ponte já documenta que exclusão negativa pura sobre `respostas` é VEDADA, mas sobre o payload de 1º nível ela É o mecanismo).                                                                                          |
| a2  | Seções canônicas de 9 áreas (estrategia…sustentabilidade) na montagem | mapeamento por `indexOf` do nome | O instrumento V7.5 é organizado por SETOR + fases do Master Framework, não por essas 9 áreas. Dossiês V7.5 com chaves `trading_1_1`, `trading_2_3`… não contêm os nomes canônicos → **todas as seções caem com `nome = chave original`** (a canonicalização só troca o nome quando ele CONTÉM a palavra, ex. `industria_financas_2`). | Médio — a montagem não falha (seções seguem com `total_perguntas` correto), mas a CHAMADA 1 de IA ("Respostas da seção Estratégia") lê `secaoEstrategia` por nome === 'estrategia' → **em dossiê V7.5 puro, essa seção não existe e a causa raiz sai de uma seção vazia** ('(seção vazia)'). |
| a3  | `secoes` com objetos por pergunta `{resposta: valor}`                 | fallback coluna `respostas`      | V7.5 mantém `respostas` plano — compatível. Porém perguntas condicionais/ramificadas do V7.5 (dependem de resposta anterior) podem não ter a chave `_n_m` do ramo não percorrido → o dossiê fica com buracos silenciosos, contados como "respostas = 0" sem marca de "não se aplica".                                                 | Baixo/Médio — sem quebra, mas o bloco IA não distingue "em branco" de "não se aplica".                                                                                                                                                                                                       |
| a4  | `anexos.titularidade` / `anexos.outras_empresas`                      | rotina R-I da ponte              | Mantidas e compatíveis; porém o slot canônico é decidido SÓ por regex de NOME do arquivo (balanço/DRE/fluxo). O V7.5/0139 declara os anexos recomendados por SETOR (balanço, DRE, fluxo RECOMENDADOS) — essa declaração não entra no dossiê, então **não há como conferir, no dossiê, se o anexo recomendado do instrumento chegou**. | Médio — ver seção 4.                                                                                                                                                                                                                                                                         |
| a5  | `metadados`/`meta` fora das seções                                    | `CHAVES_NAO_SECAO`               | O V7.5 carrega selo/hash do instrumento (frontend, `instrumentoHashDoSetor`). Como `metadados` é descartado das seções e o hash não tem campo próprio, **o selo V7.5 se perde na conversão** (só sobrevive se o Site o mandar dentro de `cliente.versao_questionario`, que hoje é string).                                            | Alto — sem o hash, "dossiê V7.5" e "dossiê pré-V7.5" são indistinguíveis no banco.                                                                                                                                                                                                           |

**Seções SEM FONTE (resposta direta):** o Formato 1 não tem seções fixas; portanto não existem "59 seções sem fonte". O que existe e está sem fonte no V7.5 é: **(i)** qualquer chave nova de payload não listada em `CHAVES_NAO_SECAO` (vira seção falsa — a1); **(ii)** as 9 áreas canônicas da montagem, que nenhum instrumento V7.5 emite com esses nomes (a2); **(iii)** o selo/hash do instrumento, sem campo de destino (a5).

---

## 3. Lista (b) — Campos/estados novos do V7.5 SEM seção/destino no dossiê

Campos introduzidos pelo selo V7.5 e pela regra de anexos 0139 que o Formato 1 NÃO captura:

| #   | Campo/estado V7.5                                                                                                                        | Onde vive hoje                                                                                          | Destino no Formato 1                                                                                                                                            | Problema                                                                                                                                                                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| b1  | `instrumentoHashDoSetor(setor)` — hash do instrumento (selo)                                                                             | frontend `instrumento-v75.ts`; "selo do usuário vem do frontend, não do banco" (memória/migration 0133) | **nenhum**                                                                                                                                                      | Sem campo em `dossie`/`metadados`/`anexos`. Impossível provar depois que o dossiê foi compilado do instrumento V7.5 correto.                                                                                                                               |
| b2  | `versao_questionario = 'V7.5'` (default no Questionário)                                                                                 | `cliente.versao_questionario` no conversor, default `'V7.2'`                                            | chega só se o Site mandar a string; o conversor **defaulta para 'V7.2' quando vazia** — silenciosamente rebaixa o V7.5 para pré-V7.5 quando o campo vier vazio. | Médio/Alto — inverte o default seguro: deveria defaultar desconhecido, não V7.2.                                                                                                                                                                           |
| b3  | Anexos RECOMENDADOS por setor (0139: `setores.questionario.instrumento.anexos`, com regra V7.5)                                          | banco (setores) + frontend                                                                              | **nenhum** — o dossiê só tem slots preenchidos/vazios + `fora`                                                                                                  | Não há campo `anexos.recomendados`/`esperados` para conferência; a regra "balanço/DRE/fluxo recomendados" não é auditable no dossiê.                                                                                                                       |
| b4  | Restrição de formato dos anexos (Word/PDF/Excel, 25MB, maxSelect 1)                                                                      | migration 0139 (collection leads)                                                                       | o dossiê guarda só NOMES de arquivo (strings)                                                                                                                   | Sem registro de tipo/tamanho no dossiê — não há como auditar no dossiê se o arquivo respeitou a regra.                                                                                                                                                     |
| b5  | Estados de resposta "Ainda não sei" (formato_interesse default) e `requer_verificacao` do instrumento (`PERGUNTA_ID_REQUER_VERIFICACAO`) | frontend; campo `requer_verificacao` existe no Pacote V2.0                                              | **nenhum** — seções de dossiê levam a resposta crua `{resposta: valor}`                                                                                         | A marca "requer verificação" da pergunta V7.5 morre na conversão; o pacote só a reconstrói quando a IA falha.                                                                                                                                              |
| b6  | `formato_interesse` V7.5 (opções novas `FORMATO_INTERESSE_OPCOES_V75`, rotulagem em `conversoes.ts`)                                     | lead.formato_interesse                                                                                  | `dossie.formato_interesse` + `cliente.formato_interesse` como string crua                                                                                       | A derivação de nível (`derivarNivel`) casa por substring: 'SaaS'→SaaS Puro etc. Valores novos do V7.5 que não contenham as substrings caem no fallback SaaS Puro — hoje é o caso da Aurora (fallback marcado). **Compatível por acaso, não por contrato.** |
| b7  | `nivel_assinatura`                                                                                                                       | campo de lead                                                                                           | lido ANTES do formato_interesse na precedência — ok                                                                                                             | Sem problema, mas nunca entra no dossiê; só no `metadados_execucao` do pacote.                                                                                                                                                                             |
| b8  | `autorizacao_devolutiva` (portão de documentos da devolutiva, Fase 2 Etapa A)                                                            | lead + portão de IA do modo CTA                                                                         | `cliente.autorizacao_devolutiva` presente; mas é lido da LEAD na montagem (`leadRec.getString('autorizacao_devolutiva')`), não do dossiê                        | OK funcional; risco menor de divergência lead × dossiê se o Site atualizar depois da conversão.                                                                                                                                                            |

**Resposta direta (b):** sem destino no Formato 1 ficam, no mínimo: **hash do instrumento (b1), default de versão questionário (b2), anexos recomendados por setor (b3), restrições de arquivo (b4) e a marca `requer_verificacao` por pergunta (b5)**. Nenhum desses quebra a montagem hoje; todos reduzem a auditabilidade e a fidelidade do dossiê ao instrumento selado.

---

## 4. Lista (c) — Divergências de anexos × regra V7.5 (0139 + regra do titular 14/12)

Regra V7.5 vigente: balanço, DRE e fluxo de caixa são **RECOMENDADOS** (não obrigatórios); se faltarem, o objetivo é obtê-los na devolutiva; **slot vazio = OK, VEDADO inventar conteúdo**; arquivos Word/PDF/Excel até 25MB, maxSelect 1.

O que o Formato 1/ponte fazem hoje vs a regra:

| #   | Ponto                                  | Regra V7.5                                                                       | Formato 1 hoje                                                                                                | Divergência                                                                                                                                                                                  |
| --- | -------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| c1  | Slot vazio                             | OK, vedado inventar                                                              | `anexos.balanco_patrimonial/dre/fluxo_de_caixa` iniciam `null` e só recebem arquivo por regex de NOME         | **Compatível.** Slot vazio permanece null; nada inventa conteúdo. (Prova R-I/REGISTRO: Indústria 6e8y7ju5owgfpsl tem slots vazios e não classificados, sem erro.)                            |
| c2  | Classificação em slot                  | balanço/DRE/fluxo recomendados, por setor                                        | regex `/balanco                                                                                               | balancete                                                                                                                                                                                    | balan_o/i`, `/dre/i`, `/fluxo/i`sobre o NOME do arquivo; sem sinal →`sem_slot_canonico` (fora) | **Divergente por desenho:** a recomendação V7.5 é POR SETOR (0139), mas a classificação é por nome, independente de setor. Um anexo recomendado pelo instrumento com nome não-casável (ex. "DRE-2026 final.xlsx" casa; "Resultados.xlsx" não) cai em `fora` mesmo sendo o anexo recomendado do setor. |
| c3  | Documento de outra empresa             | participação de sócio: preservar, JAMAIS em slot da lead                         | regra S2 → `anexos.outras_empresas` com sinal/justificativa                                                   | **Compatível** (prova Beatek/REGISTRO §R-I).                                                                                                                                                 |
| c4  | maxSelect 1 (0139)                     | 1 arquivo por campo                                                              | slots de dossiê aceitam ARRAY (`if (!anexos[slot]) anexos[slot] = []` → push)                                 | Divergência leve: slots podem acumular >1 nome vindos de fontes diferentes (payload + registro). Não viola a regra do banco (campo lead é 1), mas o dossiê não declara cardinalidade.        |
| c5  | Word/PDF/Excel 25MB                    | tipos/limite no upload                                                           | dossiê guarda só o nome; sem tipo/tamanho                                                                     | Sem como auditar a regra no dossiê (b4).                                                                                                                                                     |
| c6  | Faltantes → objetivo na devolutiva     | regra do titular 14/12                                                           | aviso "anexos.X: ausente ou vazio (não bloqueia)" no normalizador; NADA no dossiê marca "obter na devolutiva" | Divergência de semântica: ausência é tratada como aviso de leitura, não como objetivo de devolutiva — não há campo `pendente_devolutiva`.                                                    |
| c7  | Anexos e o portão de documentos do CTA | devolutiva só com IA após autorização; anexos recomendados obtidos na devolutiva | a montagem CTA lê `autorizacao_devolutiva` da LEAD; o dossiê não participa do portão de documentos            | Compatível no fluxo, mas reforça o achado da seção 5: no modo CTA o dossiê completo (59/71 seções) é excessivo — o CTA precisa de empresa/setor/faturamento/amostra + portão de autorização. |

**Resposta direta (c):** as divergências reais são **c2** (classificação por nome ≠ recomendação por setor — anexo recomendado pode cair em `fora`), **c4** (cardinalidade não declarada), **c5** (sem tipo/tamanho), **c6** (ausência sem marca de objetivo-de-devolutiva). Os comportamentos VEDADOS pela regra do titular (inventar conteúdo em slot vazio; usar documento de outra empresa) estão **corretamente vedados** no código atual — c1 e c3 conformes.

---

## 5. (d) Impacto no portão `sem_dossie_submetido_formato1` e na montagem CTA pré-conversão

**Estado atual (código lido, `dossie_montar_pacote_evento.js` l.192–212):** a qualificação exige (1) trava `processado_em` vazia e (2) `chavesFormato1Presentes(dados_completos)` — dossiê com as 4 chaves. Sem o dossiê → `motivo: 'sem_dossie_submetido_formato1'` e a montagem NÃO dispara. É exatamente o estado da Aurora (push cru do Site, sem dossiê compilado): reprovada no portão.

**Tensão com a regra de 17/12:** o modo CTA (P3) é para TODO lead pré-conversão; a Aurora é o caso de prova. Mas o CTA consome do dossiê apenas: razão social, setor, faturamento mensal (da LEAD, não do dossiê), artefatos financeiros (estrutura vazia no CTA — `linhas: []`, `itens: []`) e uma amostra de ≤12 respostas `setor_n_m`. Ou seja: **o portão exige o artefato mais pesado (dossiê de 59/71 seções) para servir o bloco que menos o usa.** O dado que o CTA realmente usa (amostra de respostas) já está na coluna `respostas` da lead, ANTES de qualquer conversão.

**Análise das opções (decisão é do titular):**

- **Opção 1 — manter o portão único (status quo):** a Aurora só monta CTA depois de o Site/ponte compilar o Formato 1. Prós: zero mudança de código, idempotência intacta, um só caminho. Contras: o portão segue bloqueando a prova da Fase 2 Etapa A sem necessidade funcional; o gatilho de montagem fica refém da conversão (que é falha-fechada: qualquer falha de decodificação aborta a promoção para 'novo'); lead pré-conversão espera por um artefato cujo conteúdo o CTA não usa.
- **Opção 2 — portão CTA próprio mais leve (recomendação):** no modo pré-conversão, qualificar a montagem CTA com um portão reduzido: trava `processado_em` + presença de respostas válidas (padrão `_\d+_\d+`) na lead + origem conhecida — SEM exigir as 4 chaves do Formato 1; o portão do Formato 1 continua ABSOLUTO para o pacote completo (pós-conversão). A amostra de respostas do prompt CTA passaria a ler `respostas` da lead (fallback: seções do dossiê). Prós: destrava a prova da Aurora imediatamente; alinha o custo do portão ao consumo real do bloco; mantém a proteção do Formato 1 onde ela importa (Parte B pós-conversão). Contras: novo caminho de qualificação (precisa da mesma disciplina de trava de idempotência — que já existe e é independente de dossiê); a seção `estrategia` da CHAMADA 1 de IA continua dependendo de dossiê (na prática o CTA de evento usa a chamada `fast` dedicada, não a CHAMADA 1 — ver l.1154: o modo CTA retorna ANTES das 2 chamadas consolidadas).
- **Opção 3 — compilar o Formato 1 da Aurora antes (via ponte):** a ponte hoje roda na transição para 'novo'. Se a Aurora for re-promovida/re-salva passando pelo gatilho, a conversão tenta compilar o dossiê do payload V7.5 cru (71 chaves). Prós: usa o fluxo existente, sem novo portão. Contras: NÃO é garantido — a conversão é falha-fechada e o recorte depende do payload bruto do Site; e mesmo que compile, o dossiê resultante sofre os achados a1/a2/a5 (sem selo, sem áreas canônicas).

**Recomendação ao titular:** Opção 2 (portão CTA leve com trava própria), por três razões objetivas: (i) a regra 17/12 diz que CTA é para TODO lead pré-conversão — um portão que exige dossiê completo contradiz a regra na letra; (ii) o risco de dado inventado é zero — o prompt CTA já opera com "ausência => requer verificação"; (iii) o portão do Formato 1 permanece intacto para o pacote completo, que é onde o dossiê é de fato consumido. Se o titular preferir não tocar em hook nesta fase, a Opção 3 (re-promover a lead pela ponte) é o caminho de menor risco imediato, com o custo de carregar os achados a1/a2/a5 para dentro da prova.

**Nota de rodada:** nada disso foi implementado — a escolha e a eventual mudança de hook são rodada futura.

---

## 6. PROPOSTA — Formato 1 **Rev.2** (versionada, retrocompatível)

Versionamento: nova entrada **`formato1_rev2`** na coleção `dossies_versoes` (campo de versão do dossiê), com as garantias: **idempotência 0→1 preservada** (uma conversão por lead, via ponte com trava; re-conversão vedada), **retrocompatibilidade total com a Beatek** (um dossiê Rev.1 — 4 chaves canônicas — continua válido e legível por todo o código atual: os campos novos são ADITIVOS e o leitor ignora chave que não conhece).

### 6.1 Esquema proposto (mudanças em negrito)

```
{
  dossie: { id, protocolo, criado_em, formato_interesse,
            **versao_formato: 2,                 // marcador da Rev.2 (Rev.1 = ausente)**
            **versao_instrumento: 'V7.5'|null,   // b2 — explicitado, sem default mentiroso**
            **instrumento_hash: '<fnv1a>'|null }**, // b1 — selo do instrumento do setor
  cliente: { ...igual Rev.1...
             **nivel_assinatura }**,             // b7 — espelho explícito
  secoes: { "<setor_n_m>": {
              resposta: <valor>,
              **requer_verificacao: true|false,  // b5 — marca do instrumento V7.5
              aplicavel: true|false }** },       // a3 — distingue "em branco" de "não se aplica"
  anexos: { balanco_patrimonial, dre, fluxo_de_caixa, outras_empresas, titularidade,
            **recomendados: ['balanco_patrimonial','dre','fluxo_de_caixa'], // b3/c2 — do instrumento do setor (0139)
            **pendentes_devolutiva: [...],       // c6 — ausência vira OBJETIVO da devolutiva (regra 14/12)
            **arquivos: [{nome, campo_fonte, tipo, tamanho_bytes, criterio_s1_s4, slot}] }** // c4/c5 — cardinalidade e metadados
}
```

### 6.2 Regras de migração de conteúdo (sem inventar — mesma doutrina do conversor)

1. **Beatek (Rev.1) permanece válida:** nenhum dado dela é reescrito. Um dossiê sem `versao_formato` é tratado como Rev.1; a montagem continua aceitando as 4 chaves canônicas (o `chavesFormato1Presentes` atual NÃO muda). Rev.2 é lida pelo mesmo caminho + campos extras ignorados pelo código antigo.
2. **`versao_instrumento`/`instrumento_hash`:** preenchidos SOMENTE com o que o Site mandar (payload V7.5). Se ausentes → `null` + entrada em `dossie.avisos` — **vedado defaultar 'V7.2'** (corrige b2: o default atual do conversor rebaixa silenciosamente).
3. **`requer_verificacao`/`aplicavel`:** derivados da resposta (ex.: "Requer verificação"/"Ainda não sei"/pergunta não percorrida) — nunca inferidos por IA na conversão.
4. **`anexos.recomendados`:** cópia literal da recomendação do instrumento do setor (0139). **`pendentes_devolutiva`:** recomendação − slots preenchidos, calculada na conversão. **Nada é movido de `fora` para slot** — a regra de classificação por nome (c2) fica documentada como limitação da Rev.1 e, na Rev.2, o selo do instrumento passa a informar o slot esperado SEM sobrescrever a classificação S1–S4 (coexistem).
5. **`arquivos[]`:** metadados declarados pelo Site no push; ausência de tipo/tamanho → `null`, sem estimativa.
6. **Idempotência:** a primeira conversão que grava Rev.2 grava `dossies_versoes` {lead, versao: 'formato1_rev2', criado_em}; segunda conversão da mesma lead continua bloqueada pela trava existente (0→1 inalterado).

### 6.3 O que a Rev.2 NÃO muda

- Nada na montagem do Pacote V2.0 (contagens, Parte A/B, modo CTA, guardas de IA/custo).
- Nada nas regras S1–S4 de titularidade (R-I/R-H seguem a fonte da verdade no receptor).
- Nada no portão `sem_dossie_submetido_formato1` (a decisão do portão CTA leve, seção 5, é rodada própria, independente da Rev.2).
- Nada no frontend (selo segue do frontend; a Rev.2 apenas REGISTRA o que o Site enviar).

---

## 7. Provas de leitura desta rodada (rastreabilidade)

- `pocketbase/hooks/dossie_montar_pacote_evento.js` — portão de qualificação (l.192–212), portão CTA×completo por conversão (l.600–664), prompt e portão de documentos do Bloco CTA (l.1154–1507), persistência em `pacotes_v2` (l.2158+).
- `pocketbase/hooks/leads_ponte_formato1_e3a2.js` — `CHAVES_NAO_SECAO`, `PADRAO_PERGUNTA`, validação/filtro de seções, fallback `respostas` (recorte 59/71 chaves), fusão R-I S1–S4 (l.782–1103), conversor (l.1142–1283), callback falha-fechada (l.1296–1539).
- `pocketbase/hooks/dossie_formato1.js` — rotas `/dossie/normalizar` e `/dossie/montar-pacote` (gatilho fino), canonicalização de 9 áreas, grupos de anexos com aviso não-bloqueante.
- `pocketbase/hooks/leads_push_receptor.js` — gravação do push, campos de arquivo (0139), classificação R-H S1–S4 (fonte da verdade).
- `src/data/instrumento-v75.ts` — selo/hash do instrumento no frontend (`instrumentoHashDoSetor`, `PERGUNTA_ID_REQUER_VERIFICACAO`, opções V7.5).
- `docs/REGISTRO_OPERACIONAL.md`, `docs/R6_BIS_REV3_PROVA_NOTES.md` — 59 seções como resultado do recorte (Beatek 59 / Aurora 71), provas R-N/R-O, dívidas do Formato 1.

Nenhum hook, migration, dossiê ou arquivo de frontend foi alterado nesta rodada. Único arquivo escrito: `docs/AUDITORIA_FORMATO1_V75.md`.
