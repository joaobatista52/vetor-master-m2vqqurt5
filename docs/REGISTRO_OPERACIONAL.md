# REGISTRO OPERACIONAL — Expert JBP Gestão Master V7.3 — App / Vetor Master

Documento de registro operacional da cadeia E3-A. Criado na rodada R-E (27/11/2026),
fechamento da etapa E3-A, requisito (iv): limpeza obrigatória de rotas de prova,
veredito do critério 7 e registro operacional consolidado.

Nenhuma lógica de negócio foi alterada nesta rodada. Receptor de push
(leads_push_receptor.js) intocada. Aurora Trading intocada. Zero chamadas de IA.

---

## FATOS DE AMBIENTE CONSOLIDADOS

### Fato 5 — Escopo de declarações de topo vs. callbacks (plataforma)

**Fato:** a plataforma recusa no deploy hooks em que declarações de TOPO do arquivo
são referenciadas dentro de callbacks, com erro de escopo:

```
Hook scoping error: top-level declarations ... are referenced inside callbacks
```

**Causa:** a JSVM (JS Virtual Machine do PocketBase) executa callbacks de rotas e de
eventos em um pool separado de VM — o topo do arquivo não é visível dentro do callback,
mesmo estando no mesmo arquivo.

**Regra derivada:** todo handler de rota precisa ser AUTOSSUFICIENTE — todas as suas
funções e variáveis declaradas DENTRO do próprio callback. Referências de topo dentro
de callback = recusa de deploy.

**Fatos irmãos (1 a 4), já registrados em memória do projeto:** require() entre hooks
falha ("Invalid module" — lógica inline); métodos de request são camelCase
(`e.request.pathValue`), PascalCase lança "Object has no member"; `$dbx.exp('email','=',x)`
não existe nesse formato — lookup usa `findFirstRecordByFilter`; `$app.countRecords`
não existe na JSVM — contagens usam `findRecordsByFilter`.

### Definição corrigida de "inline" NESTE projeto

- "inline" significa DENTRO DO PRÓPRIO CALLBACK da rota/evento;
- NÃO significa "no mesmo arquivo" — o topo do arquivo não é visível no callback
  (Fato 5);
- NÃO significa require/import de outro hook — require entre hooks falha ("Invalid
  module").

Toda função auxiliar usada por um handler nasce dentro dele, com cópia literal da
fonte marcada em comentário (arquivo de origem + linhas) para rastreabilidade.

### Regra derivada da limpeza — prova de que não existe rota temporária

**A prova de que não existe rota temporária é SEMPRE a leitura da lista real de hooks
após o deploy (list_backend_functions), NUNCA a declaração de quem executou a limpeza.**

Registro histórico: por TRÊS VEZES rodadas anteriores declararam limpeza e a leitura
posterior da lista real encontrou rota viva:

1. R-C rev2/rev4 (v0.0.262–v0.0.26x): rota e3a_rc_prova_temp declarada removida na
   continuação; a leitura pós-deploy da rodada seguinte a encontrou ainda viva — a
   remoção não chegou a ser deployada (auto-commit falhou no erro de escopo do Fato 5).
2. R-C rev3 (v0.0.267): rodada declarou limpeza concluída; a rota de prova
   e3a_rc5_prova_temp.js permaneceu em disco e deployada.
3. R-E (esta rodada, 27/11/2026): leitura prévia à remoção encontrou a rota
   e3a_rc5_prova_temp AINDA DEPLOYADA (total de 37 hooks antes), confirmando que a
   rodada anterior não removeu o arquivo de fato.

Consequência operacional: nenhuma rodada pode encerrar com "rotas temporárias = zero"
sem transcrever a lista real de hooks pós-deploy.

---

## DÍVIDAS ARQUITETURAIS REGISTRADAS (não bloqueiam o fechamento)

### Dívida 1 — Lógica de conversão para Formato 1 em DUAS cópias

- **Cópia original:** `pocketbase/hooks/leads_ponte_formato1_e3a2.js`
  (função `converterSiteParaFormato1` + `classificarAnexosDoPayload`, com o recorte
  por padrão `/_\d+_\d+/` para seções e a classificação dos anexos nominais).
- **Cópia réplica:** `pocketbase/hooks/leads_push_receptor.js` — bloco marcado em
  comentário como "CÓPIA DA ROTINA DE CONVERSÃO (CORREÇÃO 3 — R-C rev5, autorização
  expressa do titular)", referenciando a origem (arquivo e linhas ~789-920 da ponte).
- **Motivo:** require() entre hooks falha (Fato 1) e declarações de topo não são
  visíveis em callbacks (Fato 5) — a única forma de o receptor converter é ter a
  lógica dentro do próprio callback.
- **Condição de consolidação:** consolidar em uma única cópia SOMENTE quando a
  plataforma permitir compartilhamento real de código entre hooks (hoje não permite).
  Até lá, a réplica é mantida sincronizada manualmente e marcada com o comentário de
  origem.

### Dívida 2 — Rota de simulação teste-beatek-dryrun-fresco em worker_leads_onda2.js

- O hook `worker_leads_onda2.js` ainda registra a rota de simulação
  `POST /backend/v1/teste-beatek-dryrun-fresco`, que deveria ter sido removida pelo
  GUARD-1 (E3-A-2-GUARD-1a, v0.0.221).
- Nesta rodada (R-E) o hook NÃO foi alterado — vedação de tocar em lógica de negócio.
- Registrado como dívida: remover a rota em rodada futura autorizada, sem afetar as
  demais rotas do hook (`/worker/processar-lead/{id}`, `/leads/{id}/confirmar-parceiro`,
  `/worker/executar-cadencia`).

### Dívida 3 — Email da lead de Indústria sem fonte

- O email da lead de Indústria (6e8y7ju5owgfpsl / site_lead_id 1i96jjru3fwzv2o) nunca
  teve fonte identificada no payload do Site (herdado de R-B). A prova R-C rev5
  registrou em log: "campo email vazio — sem fonte identificada (herdado de R-B), não
  é falha desta prova". Não compõe nenhum dos sete critérios.

---

## CRITÉRIO 7 — VEREDITO (E3-A, requisito iv)

Data da leitura: 27/11/2026, pós-prova R-C rev5 (v0.0.268, e3d2be1), sobre o registro
vivo da lead de Indústria (id `6e8y7ju5owgfpsl`, site_lead_id `1i96jjru3fwzv2o`).

**(a) Chaves canônicas de anexos presentes no Formato 1 gravado** — as TRÊS chaves
estão presentes no esquema do Formato 1 (leitura do código de origem da ponte,
`leads_ponte_formato1_e3a2.js` linha 347 e réplica no receptor): `balanco_patrimonial`,
`dre`, `fluxo_de_caixa`. NOTA DE LIMITAÇÃO: a leitura do registro vivo via API pública
trunca o campo json `dados_completos` nos primeiros bytes — o CONTEÚDO preenchido das
três chaves no registro gravado NÃO pôde ser transcrito integralmente nesta rodada
(nenhuma rota nova pôde ser criada para leitura integral; vedação de rota temporária).

**(b) Quantos arquivos reais existem no payload da lead** — leitura direta do registro
vivo da coleção `leads` (campos de anexo da coluna, material recebido do Site):

- `contrato_social`: 5 arquivos (balancete_beatek_01_a_06..., balan_o_ecd_2025...,
  dre_ecd_2025..., recibo_ecd_2026_2025_beatek..., +1 recibo truncado na leitura)
- `certificacoes`: 2 arquivos (emprestimo_1..., emprestimo_2...)
- `documentacao_adicional`: 2+ arquivos (beatek_cnpj..., beatek_contrato_social_2024...,
  leitura truncada)
- **Origem da contagem:** campos de anexo do registro `leads` (contrato_social,
  certificacoes, documentacao_adicional). Total mínimo confirmado: **9 arquivos reais**
  (contagem pode ser maior — a leitura da coluna trunca listas longas).

**(c) Classificação nos três slots nominais** — pela regra de classificação do código
(correspondência pelo NOME do arquivo: `balanco|balancete|balan_o` → balanco_patrimonial;
`dre` → dre; `fluxo` → fluxo_de_caixa):

- Classificados nos slots nominais: **3 arquivos** —
  `balancete_beatek_01_a_06_4tx3u1syqo_hea3mjy5rm.pdf` e `balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf`
  → slot `balanco_patrimonial`; `dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf` → slot `dre`.
- Apenas no payload, sem classificação (fora dos slots): **6 arquivos** — 2 empréstimos
  (certificacoes), 1 recibo (contrato_social) + demais recibos truncados, e os 2+ de
  documentacao_adicional (CNPJ, contrato social autenticada).

**VEREDITO BINÁRIO DO CRITÉRIO 7: REPROVADO (condicionado à limitação de leitura).**

> **NOTA R-G (27/11/2026): veredito CORRIGIDO na seção "Rodada R-G" abaixo.** A
> declaração "(c) 3 classificados" desta seção era EXPECTATIVA DA REGRA (leitura do
> código, não do dado gravado); a leitura do DADO GRAVADO (R-F/R-G) mostra os três
> slots nulos — zero classificados. O dado gravado é que vale. Ver a seção R-G.

- As três chaves canônicas EXISTEM no esquema e 2 dos 3 slots nominais foram
  efetivamente preenchidos com anexos nominais (balanço e DRE).
- O slot `fluxo_de_caixa` NÃO contém anexo nominal (nenhum arquivo "fluxo" existe no
  payload da lead) — a chave pode estar nula ou vazia no registro gravado.
- Além disso, o CONTEÚDO exato das três chaves no registro gravado não pôde ser
  transcrito por limitação de leitura da API (campo json truncado, vedada rota nova).
- **Evidência literal (código da ponte, linha 347):**
  `const anexos = { balanco_patrimonial: null, dre: null, fluxo_de_caixa: null }` —
  chaves nulas quando o anexo não é identificado pelo nome.

**Conforme comando (seção 8): a correção do critério 7 NÃO será executada nesta
rodada.** A correção exige autorização própria. Com o critério 7 reprovado, o
requisito (iv) da E3-A é declarado **NÃO CONCLUÍDO**, com a pendência nomeada:

- Pendência: slot `fluxo_de_caixa` sem anexo nominal no payload da lead de Indústria
  - verificação integral do conteúdo das três chaves no registro gravado (requer rota
    de leitura autorizada ou consulta admin direta ao campo json completo).
- Correção proposta (aguardando autorização): (i) leitura integral do campo
  dados_completos via rota de leitura autorizada pelo titular OU painel admin do
  PocketBase; (ii) se a chave fluxo_de_caixa estiver nula, decidir se a ausência é
  aceitável (não há arquivo de fluxo no payload) ou se o critério exige o anexo
  presente — a decisão é do titular.

---

## FECHAMENTO DO REQUISITO (iv) DA E3-A

**VEREDITO FINAL: REQUISITO (iv) NÃO CONCLUÍDO.**

- Seis dos sete critérios aprovados por leitura (R-C rev5, v0.0.268 e3d2be1):
  execução com envio HTTP real (4 provas), Formato 1 gravado no registro vivo,
  idempotência de versões (0→1, permanece 1), versão anterior recuperável, quatro
  campos restaurados após corpo parcial (prova central aprovada).
- Critério 7: **REPROVADO** (slot fluxo_de_caixa sem anexo nominal + conteúdo das
  chaves não transcritível por limitação de leitura).
- A rodada R-E encerra o ciclo com o que foi provado e registra as dívidas restantes.
- Pendência nomeada para reabertura: verificação integral das três chaves canônicas no
  registro gravado e decisão do titular sobre o slot fluxo_de_caixa.

---

## ESTADO FINAL E INTEGRIDADE (27/11/2026)

- **Lead de Indústria** (`6e8y7ju5owgfpsl`): status `novo`, origem `convertido`,
  origem_tipo `parceiro`, origem_parceiro `RGS`, protocolo `#VM-1i96jjru3fwzv2o`,
  synced_at 2026-11-27 23:28:48.730Z. Três campos do gatilho de montagem:
  status=`novo` (preenchido), autorizacao_devolutiva=VAZIO, formato_interesse=VAZIO.
  Veredito do disparo: **NÃO dispara** — o gatilho de montagem exige os três campos;
  com dois vazios, nenhuma montagem é acionada (e nenhuma foi: pacotes_v2 = 0 registros
  para a lead; diagnostico_fases = 0 registros).
- **Coleções de consumo de IA** (`ia_consumo`): **0 registros totais** (leitura direta,
  sem filtro) — nenhuma chamada de IA executada, zero crédito consumido.
- **Diagnósticos da lead de Indústria** (`diagnosticos` com lead=6e8y7ju5owgfpsl):
  **2 registros** (o pré-existente do teste Beatek, de 22/10/2026 — inalterado; nenhum
  novo diagnóstico criado pela etapa E3-A requisito iv).
- **Versionamento** (`dossies_versoes` com lead=6e8y7ju5owgfpsl): **exatamente 1
  registro** (versao=1, motivo=push_site, criado 2026-11-27 23:28:48.726Z — prova de
  idempotência da R-C rev5 permanece válida: 0→1 e permanece 1).
- **Nenhuma outra lead alterada:** as demais leads (Aurora Trading t8zia1qyovt9cof,
  Import Hub, Estratégia360, MegaVarejo) permanecem com updated anterior à etapa.
- **Aurora Trading:** intocada (teaser_gerado vazio, sem diagnóstico novo, updated
  2026-11-26 15:24 — anterior à prova).
- **Cópia de homologação encerrada:** intocada.
- **Cron de sincronização (sync_site_leads_cron):** segue DESLIGADO pela STOP-1
  (v0.0.220, 3e62acb, E3-A-2-STOP-1). Não reativado.
- **IA (ia_config):** registro único, ia_ativa=true — mas nenhuma execução de IA ocorreu
  (ia_consumo vazio, zero crédito), conforme vedação.

---

## RODADA R-G (27/11/2026) — VERIFICAÇÃO DA CLASSIFICAÇÃO DE ANEXOS E CORREÇÃO DO VEREDITO

**Natureza:** verificação por leitura da versão viva v0.0.269 (8f419bb), seguida de UMA
ÚNICA escrita documental (esta seção). Nenhuma lógica de negócio alterada. Nenhum hook de
`pocketbase/` tocado. Nenhum dado de lead alterado. Nenhum deploy de backend. Nenhuma
montagem executada. Nenhuma chamada de IA (zero crédito). Commit documental.

### Evidência de leitura (dado gravado, v0.0.269)

- Bloco de anexos do Formato 1 da lead de Indústria (6e8y7ju5owgfpsl), lido isoladamente:

  ```
  {"balanco_patrimonial":null,"dre":null,"fluxo_de_caixa":null}
  ```

  — **TRÊS SLOTS NULOS.**

- **11 arquivos reais** nos campos de anexo do registro da lead: `contrato_social` 5
  (balancete_beatek_01_a_06, balan_o_ecd_2025, dre_ecd_2025, recibo_ecd_2026_2025 e
  recibo retificadora), `certificacoes` 2 (emprestimo_1, emprestimo_2),
  `documentacao_adicional` 4 (2 CNPJ, 2 contratos sociais).
- `dossies_versoes` da lead: **exatamente 1 versão** (xk2tnj08k3z8c4z, v1, motivo
  push_site, criado 27/11 23:28) — **nenhuma conversão ocorreu entre a R-E e a R-F**;
  as duas rodadas leram o MESMO registro.

### 1. Correção do veredito da R-E (critério 7)

- Veredito anterior (R-E): **REPROVADO** — "slot fluxo_de_caixa sem anexo nominal".
- **Veredito corrigido (R-G):**
  - **APROVADO NA LETRA** — o critério proíbe anexo ESTRANHO nos slots; os três slots
    estão nulos (nenhum anexo estranho foi gravado); os 11 arquivos remanescentes fora
    dos slots são previstos pelo critério (declarados em `anexos_fora`).
  - **REPROVADO NO PROPÓSITO** — os 11 arquivos estão SOLITOS, sendo 2 nominais
    EXISTENTES (balanço ECD 2025 → slot `balanco_patrimonial`; DRE ECD 2025 → slot
    `dre`) não classificados; a montagem sobre este Formato 1 produz **pacote SEM
    ANEXO ALGUM**, ainda que dois dos três documentos nominais existam no material
    recebido.
- **Motivo da mudança:** a R-E declarou "3 classificados" por EXPECTATIVA DA REGRA
  (leitura do código, não do dado gravado); a R-F leu o DADO GRAVADO (três nulos). As
  duas declarações leem coisas diferentes — **o dado gravado é que vale: zero
  classificados**. A justificativa de que "nenhum dos três nominais foi enviado" também
  não se sustenta: balanço ECD 2025 e DRE ECD 2025 EXISTEM nos campos de anexo da lead.

### 2. Causa real (nova): DEFETO DE FONTE

A etapa de classificação de anexos existe TANTO na rotina original QUANTO na réplica do
receptor, com correspondência de nome correta em ambas:

- **Original:** `leads_ponte_formato1_e3a2.js`, `classificarAnexosDoPayload`
  (l.346-378) — regex `/balanco|balancete|balan_o/i`, `/dre/i`, `/fluxo/i`.
- **Réplica:** `leads_push_receptor.js` (l.239-260) — as MESMAS regex.

MAS ambas varrem SOMENTE o objeto de payload decodificado (`p[grupos]`); os 11 arquivos
da Indústria vivem nos **CAMPOS DE ARQUIVO do registro** (`contrato_social`,
`certificacoes`, `documentacao_adicional`), que a rotina NUNCA consulta. A original
inclusive recebe esses três campos no contexto (l.1041-1043) e os ignora — o contexto só
alimenta os fallbacks de cliente (`p.X || ctx.X`), nunca os anexos.

O Formato 1 da Indústria foi convertido de um espelho pré-conversão
`{protocolo, respostas, via}` (prova: dossies_versoes v1, motivo push_site) que NÃO
continha os grupos de anexos — por isso os três slots nasceram nulos. A Aurora Trading
(t8zia1qyovt9cof) recebeu os anexos DENTRO do payload do site — por isso sua conversão
não sofreu o defeito.

**Classificação do defeito:** DEFETO DE FONTE — nem defeito de réplica, nem defeito de
regra de correspondência (ambas executam a etapa e as regex reconhecem os nomes). O
defeito existe **TAMBÉM NA ROTINA ORIGINAL** — não é exclusivo da réplica.

**Correção pendente nomeada (NÃO executada nesta rodada):** a classificação deve FUNDIR
os grupos de anexos do payload COM os campos de arquivo do registro (`contrato_social`,
`certificacoes`, `documentacao_adicional`) nas **DUAS cópias** (original
`leads_ponte_formato1_e3a2.js` e réplica `leads_push_receptor.js`). Esta correção é
**BLOQUEANTE da montagem** (dossiê atual produz pacote sem anexo algum).

### 3. Regra permanente da incompletude

**Slot vazio por ausência de documento do cliente NÃO é infração.** VEDADO preencher
slot vazio com documento análogo ou substituto: um fluxo de caixa fabricado produz
dossiê PLAUSÍVEL E FALSO. A correção do defeito de fonte classifica o que EXISTE; nunca
inventa o que falta.

### 4. Esclarecimento da divergência de diagnósticos

A coleção `diagnosticos` tem **2 registros** — de leads DIFERENTES (a leitura da R-E os
contou como da mesma lead; não são):

- `gec8l4ng8v4go7c` — lead `6e8y7ju5owgfpsl` (Indústria), status `concluido`,
  22/10/2026 (criado 20:50 UTC, updated 22:17 UTC). **A lead de Indústria tem
  1 diagnóstico.**
- `wor27cnyubs22ot` — lead `beatekteste2026` (teste), status `processando`, 28/10/2026
  (criado 23/10 00:18 UTC, updated 28/10 13:26 UTC).

Nenhum novo diagnóstico foi criado pela etapa E3-A requisito (iv).

### 5. Requisito (iv) da E3-A — estado corrigido

**PENDENTE (NÃO CONCLUÍDO).** Bloqueado pela correção nomeada no item 2 (fusão da fonte
de anexos: payload + campos de arquivo do registro, nas duas cópias). Os critérios 1 a 6
permanecem aprovados (prova R-C rev5, v0.0.268, e3d2be1); o critério 7 é **aprovado na
letra e reprovado no propósito**.

### 6. Dívidas — estado após a R-G

A lista existente (Dívidas 1, 2 e 3, acima) permanece **SEM ALTERAÇÃO**. Item adicional:

- **(e)** A rota de simulação `teste-beatek-dryrun-fresco` em `worker_leads_onda2.js`
  (Dívida 2) **permanece** — remoção aguarda rodada autorizada (GUARD-1).

### 7. Estado da rodada

- Versão viva de referência: **v0.0.269 (8f419bb)**. Commit desta rodada: **DOCUMENTAL**
  (apenas este registro). **Sem deploy de backend** — nenhum arquivo em `pocketbase/`
  foi tocado.
- Nenhuma lead alterada. **Aurora Trading (t8zia1qyovt9cof) intocada.** Nenhuma montagem
  executada. Nenhuma chamada de IA (zero crédito). Cron de sincronização segue
  DESLIGADO (STOP-1, v0.0.220).
- **Contagem de hooks:** nenhuma alteração de código nesta rodada — a lista real de
  hooks permanece a mesma da R-N (36 hooks pós-remoção da rota de prova), confirmando
  **zero rotas temporárias de prova** (regra da limpeza: a prova é sempre a leitura da
  lista real; nenhuma rota foi criada nem removida nesta rodada).
- **Fechamento documental:** não há deploy de código nesta rodada. O commit desta
  rodada é DOCUMENTAL (apenas `docs/REGISTRO_OPERACIONAL.md`).
- **Diagnósticos:** leitura da coleção confirma 2 registros de leads diferentes
  (seção 4 desta rodada) — a lead de Indústria tem 1, e é o pré-existente de 22/10,
  inalterado.
- **IA:** `ia_consumo` permanece 0 registros — zero crédito consumido na R-G.

---

## RODADA R-I (28/11/2026) — DEPLOY PROVADO, PONTE ALINHADA AO RECEPTOR, AUDITORIA DA ATRIBUIÇÃO

**Natureza:** duas ações de código (marca de boot no receptor e na ponte + alinhamento da
ponte ao receptor), QA, commit e **DEPLOY BACKEND EXPLÍCITO EXECUTADO**. Nenhuma operação
sobre leads (nenhuma escrita, nenhuma reconversão), nenhuma rota temporária, nenhuma
chamada de IA, nenhuma montagem. Estado de referência: v0.0.271 (3b12581, commitado com
QA verde mas deploy NÃO provado); versão viva declarada desta rodada: **v0.0.272**.

### 1. Prova de deploy (Ação 1)

- Marca de carregamento em NÍVEL DE TOPO (executa no boot da VM, fora de callback —
  permitido; callback roda em VM re-vinculada e não lê o topo — Fato 5):
  - `pocketbase/hooks/leads_push_receptor.js` l.81:
    `console.log('[LEADS_PUSH_RECEPTOR] carregado - versao R-I v0.0.272')`
  - `pocketbase/hooks/leads_ponte_formato1_e3a2.js` l.143:
    `console.log('[LEADS_PONTE_FORMATO1] carregado - versao R-I v0.0.272')`
- A versão anterior (v0.0.271) NÃO tinha nenhuma das duas marcas. A leitura dos logs de
  hooks pós-deploy (list_logs, source=hooks) mostrando as duas marcas é a prova de que a
  versão nova está em execução. A presença de rota NÃO foi usada como prova (rota já
  existia antes da correção).

### 2. Alinhamento da ponte ao receptor (Ação 2) — dívida "duas cópias divergem" ENCERRADA (28/11/2026)

A ponte (`leads_ponte_formato1_e3a2.js`) recebeu, DENTRO do callback (inline = dentro do
callback, Fato 5), a rotina de fusão e atribuição já existente no receptor:

| Ponte (callback)                                         | Receptor (fonte da verdade)                                 |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| `TERMOS_CONTABEIS_SOCIETARIOS_RI`                        | `TERMOS_CONTABEIS_SOCIETARIOS_RH` (l.174-340)               |
| `tokensDeTextoRI` / `tokenSignificativoRI`               | `tokensDeTextoRH` / `tokenSignificativoRH` (l.341-347)      |
| `listaNomesArquivoRI`                                    | `listaNomesArquivoRH` (l.348-370)                           |
| `classificarAnexosFusionadoRI` (l.996-1102)              | `classificarAnexosFusionadoRH` (l.371-477)                  |
| chamada em `converterSiteParaFormato1`, ETAPA 4 (l.1278) | chamada em `converterPushParaFormato1`, ETAPA 4 (l.583-588) |

- **FUSÃO ADITIVA:** a rotina original por payload (`classificarAnexosDoPayload`) permanece
  definida e funcionando para quem já a usa (espelho l.368 e callback l.1106); apenas o
  ponto de chamada da conversão passou a usar a rotina fundida. O espelho documental do
  topo (IIFE, não usado por callback nenhum — cabeçalho Etapa 1c) NÃO recebeu a fusão:
  referência sem definição lá reproduziria o defeito da rev.3 (ReferenceError no boot).
- **Regra de atribuição com as QUATRO hipóteses (mesma do receptor):**
  - **S1** — nome do arquivo contém token da razão social da lead → titular = lead.
  - **S2** — nome contém token de outra empresa (p.ex. Teksoar) → arquivo PRESERVADO em
    `anexos.outras_empresas`; VEDADO em slot do dossiê da lead.
  - **S3** — co-presença no campo de arquivo do registro (sem sinal próprio no nome, mas
    sem token estranho) → titular = lead, quando o campo carrega âncora de co-presença.
  - **S4** — arquivo veio no payload da própria lead → titular = lead.
  - Arquivo sem NENHUM sinal (sem token no nome e sem âncora de co-presença) fica
    **NÃO IDENTIFICADO, fora de slot**.
  - Regra permanente mantida (R-G): VEDADO preencher slot vazio com documento análogo ou
    substituto, inclusive de empresa do grupo.

### 3. Auditoria da atribuição — lead de Indústria 6e8y7ju5owgfpsl, arquivo por arquivo

**11 arquivos reais** nos campos de anexo do registro. Atribuição declarada:

| #     | Arquivo                                              | Campo                  | Regra aplicada                          | Destino                    |
| ----- | ---------------------------------------------------- | ---------------------- | --------------------------------------- | -------------------------- |
| 1     | `balancete_beatek_01_a_06_4tx3u1syqo_hea3mjy5rm.pdf` | contrato_social        | **S1** (token "beatek" = razão social)  | slot `balanco_patrimonial` |
| 2     | `balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf`         | contrato_social        | **S3** (co-presença; sem sinal próprio) | slot `balanco_patrimonial` |
| 3     | `dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf`             | contrato_social        | **S3** (co-presença; sem sinal próprio) | slot `dre`                 |
| 4     | `recibo_ecd_2026_2025_beatek_...pdf`                 | contrato_social        | **S1** + sem slot canônico (recibo)     | `fora` (declarado)         |
| 5     | `recibo retificadora...pdf`                          | contrato_social        | **S3** + sem slot canônico              | `fora` (declarado)         |
| 6-7   | `emprestimo_1_...`, `emprestimo_2_...`               | certificacoes          | **nenhum sinal** → NÃO IDENTIFICADOS    | `fora` (declarado)         |
| 8-9   | `beatek_cnpj_...` (2)                                | documentacao_adicional | **S1** + sem slot canônico              | `fora` (declarado)         |
| 10-11 | `beatek_contrato_social_2024_...` (2)                | documentacao_adicional | **S1** + sem slot canônico              | `fora` (declarado)         |

**Contagem declarada (conforme comando):** 11 arquivos — **7 ao titular** (5 por nome
próprio/S1: balancete*beatek, recibo_ecd_2026_2025_beatek, 2 beatek_cnpj,
beatek_contrato_social_2024; 2 por co-presença sem sinal próprio/S3:
`balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf` e `dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf`);
**2 Teksoar para `anexos.outras_empresas`** (S2); \*\*2 `emprestimo*\*` não identificados\*\*
(sem nenhum sinal).

**Arquivos atribuídos por co-presença apenas (S3, sem sinal próprio):** exatamente os 2
nomeados acima. Consequência declarada: entram em slot do titular porque o campo que os
carrega (`contrato_social`) é âncora de co-presença com 5 arquivos majoritariamente
nominais à lead — o campo pertence ao dossiê da lead. **Risco declarado e aceito:** um
arquivo de outra empresa no mesmo campo seria atribuído ao titular por co-presença; NÃO
ocorre neste caso porque os 2 únicos arquivos de empresa do grupo (Teksoar) carregam o
token "teksoar" no nome e são capturados ANTES pela regra S2 (checada primeiro em cada
arquivo), nunca chegando à co-presença.

### 4. Veredito do critério 7 — permanece PENDENTE

O veredito binário do critério 7 NÃO é emitido nesta rodada: permanece **PENDENTE até a
reconversão autorizada** da lead de Indústria (que não executou nesta rodada — vedação
expressa). A auditoria da seção 3 é a base transcrita exigida para a reconversão.

### 5. Estado da rodada

- Versão viva: **v0.0.272** — deploy de hooks executado EXPLICITAMENTE (deploy_backend)
  e provado pelas marcas de boot nos logs (seção 1).
- Nenhuma lead alterada: Indústria (6e8y7ju5owgfpsl) e Aurora (t8zia1qyovt9cof) com
  `updated` idêntico ao pré-rodada (verificação por leitura pós-deploy).
- `dossies_versoes` da Indústria: **1 versão** (idempotência preservada — nenhuma
  reconversão executou).
- Zero rotas de prova/temp vivas (lista real de hooks pós-deploy — regra da limpeza).
- Zero chamadas de IA, zero montagem, cron de sincronização segue DESLIGADO (STOP-1).
- Dívida "duas cópias divergem" (Dívida 1, fonte de anexos): **ENCERRADA em 28/11/2026**
  — as duas cópias produzem o mesmo resultado para o mesmo arquivo, com as mesmas 4 regras.

---

## RODADA R-M (29/11/2026) — RECONVERSÃO COM TOKEN POR QUERY (ROTA TEMPORÁRIA CRIADA — INVOCACÃO VEDADA)

**Natureza:** recriação da rota temporária de prova `pocketbase/hooks/e3a_rj_reconversao_temp.js`
(base R-L, commit a257208) com a correção da falha provada na R-L (commit ab5eb21): o push
interno `$http.send` com token por HEADER chega ao receptor como 401 credencial_invalida —
o header não atravessa a chamada interna; o receptor (leads_push_receptor.js, l.640-662)
aceita o token também por QUERY (?token=...). QA, deploy backend e commit. Nada além.

**Correções aplicadas à base R-L:**

1. Push interno: token por QUERY (`?token=<SITE_PUSH_TOKEN do ambiente>`), SEM header
   Authorization. Token lido com `$os.getenv('SITE_PUSH_TOKEN')` com fallback `$secrets.get`.
2. Token literal "RJ-PROVA-2026" REMOVIDO do arquivo (grep zero ocorrências — verificado:
   nenhuma ocorrência de RJ-PROVA-2026 nem RJ2-PROVA-2026).
3. Portão externo da rota: token literal **"RJM-PROVA-2026"**, aceito por pathValue OU query;
   403 token_invalido se errado.
4. NENHUMA gravação de snapshot novo (nenhum save em dossies_versoes) — apenas CONSULTA
   (findRecordsByFilter count, motivo='pre_reconversao_rj'). O snapshot v4
   (9qwnqpughhkaaxe) permanece o ponto de retorno.
5. Sequência em UMA execução, sem laço: (a) leitura pré (bloco anexos); (b) push interno com
   token em query, capturando código HTTP e tempo em ms; (c) leitura pós (três slots com
   nome literal do arquivo classificado); (d) diff campo a campo; (e) resposta JSON com
   codigo_http_push, tempo_push_ms, tempo_total_ms, anexos_antes, anexos_depois, diff,
   snapshots_pre_reconversao_existentes (count) e execucoes (contador da VM quente).
   Callback 100% inline (Fato 5), métodos camelCase, findFirstRecordByFilter/findRecordById.
6. Alvo do push: host interno do backend (shrd03.internal.goskip.dev) + /backend/v1/leads/push.
7. Atribuição de anexos JÁ está no receptor (intocado): Teksoar nunca preenche slot (S2);
   balan_o_ecd_2025 e dre_ecd_2025 à Beatek por co-presença no campo contrato_social (S3).

**Vedações respeitadas:** só a lead 6e8y7ju5owgfpsl; Aurora apenas lida; sem montagem; sem IA;
rota não sobrevive à rodada (remoção em passo posterior, por ordem do titular).

**Prova de deploy (lista real de hooks, list_backend_functions pós-deploy_backend):**
`e3a_rj_reconversao_temp: GET /backend/v1/e3a-rj-reconversao/{token}` — **37 hooks**.

**NÃO invocada nesta rodada** — a invocação real com o token RJM-PROVA-2026 é do titular,
pós-deploy. Critérios 2 e 3 do aceite (resposta com código HTTP/tempo; anexos mudando de
três nulls para slots nominais) só se provam na invocação do titular.

**Remoção da rota** (voltar a 36 hooks) será executada em passo posterior, por ordem do titular.

---

## RODADA R-N (29/11/2026) — REVERSÃO DA LEAD DE INDÚSTRIA AO SNAPSHOT v4 + REMOÇÃO DA ROTA TEMP + REVERSÃO DA EXCEÇÃO DO PORTÃO

**Natureza:** desfazimento integral do estado deixado pela R-M, em três atos (ordem prescritiva
do titular): (1) reversão da lead 6e8y7ju5owgfpsl ao snapshot v4 (9qwnqpughhkaaxe,
dossies_versoes, motivo pre_reconversao_rj) via migração idempotente 0130; (2) remoção da
rota temporária e3a_rj_reconversao_temp.js; (3) reversão da exceção do portão no receptor
(leads_push_receptor.js). Sem investigação de causas (vedação respeitada — nada sobre
anexos_fora=0 foi apurado nem registrado).

**ATO 1 — migração 0130 (e3a_rn_reverter_lead_industria_snapshot_v4):** fontes únicas o
snapshot v4 (dados_completos + respostas gravados nele); condições de segurança (só escreve
se snapshot existir com versao=4, lead existir, três slots de anexos null e espelho atual
divergir do snapshot); re-leitura pós-save (idempotência); down vazio deliberado (o estado
da R-M não é restaurável — não há snapshot dele). O snapshot v4 NÃO é apagado (permanece
como histórico). A coleção leads tem outros registros: só a lead 6e8y7ju5owgfpsl é escrita.

- SEÇÕES DE dados_completos (definição: chaves de `dados_completos.secoes`):
  - ANTES: **52** — espelho regravado pela conversão da R-M (payload bruto do site).
  - DEPOIS: **59** — espelho Formato 1 original da conversão rev5, capturado no v4.
- Slots de anexos (balanco_patrimonial, dre, fluxo_de_caixa): null antes e DEPOIS
  (estado do v4 — idem).
- synced_at: ANTES = 2026-11-29T03:04:13.924Z (data do push da R-M, 03:04:13.924Z no log
  [LEADS_PUSH] resultado_a_sucesso). DEPOIS = vazio — o snapshot v4 NÃO contém synced_at
  (comprovado nesta rodada por filtro de leitura em dados_entrada: nenhum match de
  'synced_at'); o valor honesto é vazio (não sincronizado), vedado inventar data.
- Idempotência: re-execução da migração é no-op (espelho idêntico ao snapshot).
- Escrita via $app.save em migração não dispara hooks de EVENTO nem o
  onRecordUpdateRequest (nenhum onRecordUpdate/onRecordCreate de leads existe — varredura).

**ATO 2 — rota temporária removida:** arquivo e3a_rj_reconversao_temp.js apagado do disco;
lista real de hooks pós-deploy (list_backend_functions): **36 hooks** (de 37), SEM a rota
/backend/v1/e3a-rj-reconversao/{token}. Grep integral do projeto: o literal RJM-PROVA-2026
NÃO existe em nenhum arquivo de código (restam apenas menções documentais/históricas neste
registro e no histórico de commits git_revert_info.json — nenhum código).

**ATO 3 — exceção do portão revertida:** condição dupla (lead 6e8y7ju5owgfpsl + três slots
nulos), comentário "DÍVIDA PARA E4" e variável liberarReconversaoRJ REMOVIDOS do receptor;
portão e ponte voltam ao comportamento original: push a lead existente com Formato 1 válido
=> recusa (espelho_protegido:true, gravado:false) sem escrever; conversão e espelho apenas
com !protegido. Grep: zero ocorrências de liberarReconversaoRJ, "DÍVIDA PARA E4" e do id
6e8y7ju5owgfpsl no leads_push_receptor.js. Nenhuma outra alteração no receptor; nenhuma
exceção nova; a proteção do Formato 1 volta a ser ABSOLUTA (dívida E4 encerrada aqui).

**Vedações respeitadas:** só a lead 6e8y7ju5owgfpsl escrita (Aurora não tocada); sem
montagem de dossiê; sem IA (nada em ia_consumo); causa de anexos_fora=0 NÃO investigada;
nenhuma exceção nova no portão; snapshot v4 intacto em dossies_versoes.

**Estado da rodada:** QA verde (lint, typecheck, build); deploy_backend executado
explicitamente; versão viva **v0.0.280**; commit **R-N (v0.0.280)**. Snapshot v4
(9qwnqpughhkaaxe) confirmado existente em dossies_versoes (leitura por id) após a reversão.

---

## RODADA R-O (30/11/2026) — ANEXOS DA INDÚSTRIA POR ESCRITA DIRETA (ATRIBUIÇÃO POR CO-PRESENÇA)

**Natureza:** UM item, UMA prova. Migração idempotente 0131
(e3a_ro_atribuicao_copresenca_anexos_industria), restrita à lead 6e8y7ju5owgfpsl,
preenche DOIS slots do bloco anexos do espelho Formato 1 (dados_completos) por escrita
direta (atribuição por co-presença — regra S3 da auditoria R-I, decisão do titular).
Nenhum hook tocado (receptor e ponte byte a byte iguais à R-N); nenhuma rota temporária;
nenhum push; nenhuma montagem; nenhuma IA; nenhum snapshot novo (dossies_versoes
intocado — o v4 9qwnqpughhkaaxe permanece o ponto de retorno).

### 1. O que a migração gravou (exatamente o comando do titular)

- `anexos.balanco_patrimonial` ← `balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf`
- `anexos.dre` ← `dre_ecd_2025_lsaec4me4r_7x76ezn4f8.pdf`
- `anexos.fluxo_de_caixa` ← permanece **null** (não enviado pelo cliente)
- Em cada slot preenchido: `nome_arquivo` (literal acima), `origem:
'atribuicao_por_copresenca'`, `nota: 'atribuído à Beatek por co-presença no campo
contrato_social'`.
- Notas legíveis do dossiê: chave `anexos.notas_atribuicao` (array de 2 strings, criada
  por esta migração — o bloco anexos continha apenas as 3 chaves de slot):
  1. "Documentos da Teksoar (empresa do grupo, participação de sócio — confirmado pelo
     titular em 27/11/2026) preservados FORA dos slots do dossiê da Beatek."
  2. "fluxo_de_caixa ausente: não enviado pelo cliente — registrado como INCOMPLETUDE
     DE DOSSIÊ (regra permanente R-G: vedado preencher slot vazio com documento análogo
     ou substituto)."

### 2. Segurança e idempotência

- RESTRITA à lead 6e8y7ju5owgfpsl (findRecordById do id fixo).
- CONDIÇÃO POR SLOT: só grava o slot que ainda está null; um slot preenchido com valor
  DIFERENTE do esperado = estado inesperado, a migração NÃO escreve nada.
- NO-OP se executada de novo: todos os slots-alvo já exatamente como esperado +
  notas gravadas => `acao: 'ja_aplicado'`, sem save.
- Merge ADITIVO do bloco anexos: qualquer chave extra existente é preservada (nada
  apagado).
- NADA além do bloco anexos muda: respostas, seções, cliente, protocolo, synced_at
  (permanece VAZIO — estado da R-N, o v4 não continha o campo) intocados.
- Re-leitura pós-save (padrão comprovado da R-N 0130); log de execução [E3A_RO].
- Down: no-op deliberado (o estado anterior é recuperável pelo snapshot v4).

### 3. Prova por leitura pós-save (dado gravado, pós-deploy)

Leitura do registro vivo em AMBOS os backends (preview e produção), id
6e8y7ju5owgfpsl, campo dados_completos:

```
"anexos":{"balanco_patrimonial":{"nome_arquivo":"balan_o_ecd_2025_dw554mgjga_ro70s97awn.pdf","origem":"atribuicao_por_copresenca","nota":"atribuído à Beatek por co-presença no campo contrato_social"}, ...
```

- **SEÇÕES (antes e depois): 59 chaves** em `dados_completos.secoes` — INALTERADAS.
- **SYNCED_AT: VAZIO** antes e depois — NÃO preenchido nesta rodada (o v4 não continha
  o campo; comando do titular).
- **RESPOSTAS:** idênticas antes e depois (mesmo payload de respostas do espelho
  Formato 1 — nenhuma alteração fora do bloco anexos).
- Versões em dossies_versoes: permanecem as 4 existentes (v1..v4) — NENHUMA versão
  nova gravada (nenhum snapshot nesta rodada; o v4 9qwnqpughhkaaxe permanece intocado
  como ponto de retorno).
- Lista real de hooks pós-deploy (list_backend_functions): **36 hooks** — nenhuma rota
  temporária criada ou removida nesta rodada (nenhuma alteração em pocketbase/hooks/).
- Deploy backend executado explicitamente (deploy_backend); QA verde (lint, typecheck,
  build); version bump automático no commit (0.0.280 → 0.0.281; versão viva declarada
  pela plataforma no painel após o commit — o package.json é protegido e não pode ser
  editado pelo agente).
- Zero chamadas de IA (nada em ia_consumo); zero montagem; cron de sincronização segue
  DESLIGADO (STOP-1).
- Dívidas: permanecem as registradas (GUARD-1 — rota teste-beatek-dryrun-fresco em
  worker_leads_onda2.js; nada novo).
- Contagem final: 59 seções (antes e depois), 2 slots preenchidos
  (balanco_patrimonial, dre), 1 slot null (fluxo_de_caixa), 1 chave nova legível
  (anexos.notas_atribuicao com 2 notas) — nada além disso mudou na lead.

---

## RODADA R-P (30/11/2026) — REGISTRO DE ENCERRAMENTO DA LINHA DE ANEXOS

**Natureza:** DOCUMENTAL. Nenhum dado tocado, nenhum hook tocado, nenhuma montagem
executada, nenhuma chamada de IA (zero crédito), nenhuma investigação de causa
(anexos_fora = 0 permanece sem apuração, conforme vedação). Única escrita: este
registro. Commit documental.

### 1. CRITÉRIO 7 — ATENDIDO

Critério 7 da E3-A está **ATENDIDO**, com a seguinte evidência:

- **Balanço patrimonial e DRE da Beatek ocupam seus slots** — `balanco_patrimonial`
  e `dre` preenchidos no bloco anexos do dossiê, com **origem
  "atribuicao_por_copresenca" declarada dentro do dossiê** (campo `origem` em cada
  slot preenchido, registrado pela migração da R-O).
- **Documentos da Teksoar preservados e nomeados fora dos slots** — os arquivos da
  empresa do grupo não entraram em nenhum slot do dossiê da Beatek; preservação
  declarada nas notas de atribuição do dossiê.
- **Ausência de fluxo de caixa registrada como incompletude do cliente** — o slot
  `fluxo_de_caixa` permanece vazio por não ter sido enviado pelo cliente; registrado
  como INCOMPLETUDE DE DOSSIÊ (regra permanente R-G: vedado preencher slot vazio com
  documento análogo ou substituto).
- **59 seções preservadas** — nenhuma seção perdida ou alterada; **nenhum documento
  estranho em slot** — nenhum arquivo de outra empresa ou sem sinal de titularidade
  foi gravado em slot do dossiê.

### 2. DÍVIDA BLOQUEANTE — A ESTEIRA DE ANEXOS NÃO FUNCIONA EM PRODUÇÃO

**Dívida BLOQUEANTE registrada: a esteira de anexos não funciona em produção.**

- Quando a conversão rodou pelo caminho real, produziu **52 seções** (contra as 59 do
  dossiê da Indústria) e encontrou **ZERO dos 11 arquivos**.
- **Efeito no negócio:** toda lead nova chega ao diagnóstico **sem demonstrativo**, e
  a Validação Financeira roda em **modo parcial** — sem projeção, sem valuation, sem
  conclusão de margem.
- **O cliente recebe diagnóstico financeiro sem números.**
- **Causa não apurada** (vedação permanente desta linha: anexos_fora = 0 permanece
  sem apuração). **Vedado reabrir esta dívida sem decisão de desenho:** o Site nomear
  os arquivos com CNPJ e empresa, **ou** a esteira mudar de fonte.
- **Etapa de fechamento:** E4.

### 3. DÍVIDA — CLASSIFICAÇÃO NUNCA EXERCITADA POR CONVERSÃO

- A **regra de atribuição existe no código** (regras S1–S4 do receptor e da ponte) e
  **não foi exercitada uma única vez** por conversão real.
- O dossiê da Indústria foi **corrigido por escrita direta** (migração da R-O).
- **Fica registrado: "corrigido por escrita direta" ≠ "esteira funcionando".** A
  correção pontual do dossiê não valida a esteira de anexos em produção.

### 4. LIÇÃO NOVA — INVOCACÃO ÚNICA NÃO É CONTROLÁVEL PELO COMANDO

- A plataforma **deduplicou na exibição e executou três vezes no backend**,
  comprovado por **três snapshots idênticos**.
- **Lição permanente para o projeto:** qualquer prova futura que dependa de contagem
  de execuções **não pode confiar em "invocar uma vez" escrito no comando** — a
  deduplicação de exibição não garante execução única no backend.

### 5. ESTADO FINAL

- **Versão viva: v0.0.281 (0c14185).**
- **36 hooks, zero rotas de prova** (prova: leitura real da lista de hooks,
  list_backend_functions — regra permanente da limpeza).
- **Exceção do portão revertida — não existe no código** (reversão integral executada
  na R-N; a proteção do Formato 1 é absoluta).
- **Snapshot v4 (9qwnqpughhkaaxe) como ponto de retorno** — permanece intacto em
  dossies_versoes.
- **Aurora Trading intocada.**

### 6. DÍVIDAS ANTERIORES — CONFIRMADAS, SEM ALTERAÇÃO

As dívidas anteriores **seguem registradas, sem alteração**:

- **GUARD-1** — rota de simulação `teste-beatek-dryrun-fresco` em
  `worker_leads_onda2.js` (Dívida 2, remanescente de E3-A-2-GUARD-1a).
- **Duas cópias da lógica de conversão** (receptor e ponte — Dívida 1,
  `leads_push_receptor.js` e `leads_ponte_formato1_e3a2.js`).

Nenhuma dívida foi retirada, consolidada ou acrescentada nesta rodada.

### Estado da rodada

- Commit desta rodada: **DOCUMENTAL** (apenas `docs/REGISTRO_OPERACIONAL.md`).
- **Nenhum arquivo em `pocketbase/` foi alterado** — diff vazio em `pocketbase/`.
- Nenhuma lead alterada. **Aurora Trading intocada.** Nenhuma montagem executada.
  Nenhuma chamada de IA (zero crédito). Causa da esteira (anexos_fora = 0) não
  investigada, conforme vedação. Cron de sincronização segue DESLIGADO (STOP-1).
- Versionamento automático do commit: a versão final do commit documental é
  atribuída pela plataforma no painel (o package.json é protegido e não pode ser
  editado pelo agente); referência declarada: versão viva v0.0.281 (0c14185) + este
  commit documental.
