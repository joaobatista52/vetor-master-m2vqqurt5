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
na coleção `leads` (campos de anexo da coluna, material recebido do Site):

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
