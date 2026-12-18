# R-6 bis rev.3 — PROVA DO MODO CTA (estado e roteiro de execução)

Data: 2026-12-03 · Referência: v0.0.300 (4d9d43a) · Modo: prova por execução (parcial — ver §5)

## 0. R-6 bis rev.3-f2 (segunda execução, mesma rodada — 2026-12-03)

Comando reexecutado verbatim com o mesmo KIT (nenhum anexo). Resultado idêntico
à rev.3 em todos os pontos checáveis; nenhuma condição de parada verificada.

- Estado deployado: v0.0.302 (dcd81a3) não negável pelo canal — `deploy_backend`
  da rev.3 concluiu sem erro de sintaxe; nenhum deploy pendente detectado (zero
  código novo nesta rodada, working tree imutado só em docs/).
- Lead confirmada por leitura do banco (db_query, produção): `id = beatekteste2026`
  (collectionId pbc_3705076665), campo de nível lido: `formato_interesse` =
  "Ainda não sei"; `nivel_assinatura` vazio; `status: teste`; dossiê Formato 1 em
  `dados_completos.dossie` (59 seções, snapshot R-N/R-O). Fallback em todas as
  fontes de precedência — apta para a Prova 1 (modo CTA).
- Prova 1 (POST /backend/v1/dossie/montar-pacote {"lead_id":"beatekteste2026"}):
  NÃO EXECUTADA — canal do agente executa só GET (fetch_url; list_logs confirma:
  nenhum POST no stream de requests de hoje). Tentativas transcritas:
  GET /backend/v1/dossie/montar-pacote → 404 "File not found." (método errado,
  provado); GET /backend/v1/dossie/montar-pacote-teste/beatekteste2026?r=2 → 200
  com o apontador literal:
  `{"ok":true,"lead_id":"beatekteste2026","mensagem":"Use POST /backend/v1/dossie/montar-pacote com { \"lead_id\": \"beatekteste2026\" } — o núcleo das Etapas 4+5 reside dentro do callback do POST (escopo JSVM)."}` — rota GET é APENAS apontador, não usada como prova.
- Prova 2 (POST /backend/v1/pacote-v2/validar, Caso 2 da R-5): NÃO EXECUTADA —
  mesma limitação de canal (POST). Caminho alternativo da R-5 (POST
  /pacote-v2/selftest com payload_custom) também é POST; tentativa GET
  /backend/v1/pacote-v2/selftest → 404 "File not found." (transcrito).
- r4_prova_temp.js — status real: existe no WORKING TREE (não removido, vedado);
  no backend deployado a ROTA existe e responde: GET
  /backend/v1/r4-prova-d30-temp/R4pR0vaD30-Kx7vR9mQ2wT5pZ8j → **403** (sem
  token = 403, comportamento documentado do próprio arquivo) — NÃO é 404; a
  rota está registrada e viva no deploy (404 só ocorreria em método/caminho
  errado, p.ex. POST a este caminho).
- Integridade (carimbo ANTES das provas, db_query produção): pacotes_v2 = **5**
  (todas dossie_id cs07-divergente-trading; ids ejr29abxfiv52d7, zt02ypsa32le12w,
  6awkxr2z7qm4d9x, fk32i0ftljdjqaw, bsjyeshx7w40l8y) · diagnosticos = **2**
  (wor27cnyubs22ot, gec8l4ng8v4go7c). Nenhuma prova executou → nenhuma gravação
  possível; recontagem pós-prova permanece devida ao titular após os POSTs.
- Marcadores de conflito: ZERO nos dois arquivos da montagem (varredura
  `<<<<<<<|=======|>>>>>>>` em pocketbase/hooks — só falsos positivos de
  comentários `====` decorativos). `CONTAGENS_POR_NIVEL_E3A2` = exatamente 2
  ocorrências em cada arquivo (core: l.78/l.178; evento: l.195/l.295).
- Gate de IA: ia_config íntegra (fast/reasoning habilitados, 0 chamadas hoje);
  nenhum gate atingido; nenhuma das condições de parada se verificou.
- Pendência declarada: as 2 provas POST seguem devidas ao titular (roteiro
  §3 e §4). Nada a commitar além deste arquivo de notas.

## 1. Estado confirmado por leitura integral (esta rodada)

O modo CTA (D30 sentido (ii) da R12) está íntegro nos DOIS arquivos da montagem:

- `pocketbase/hooks/dossie_montar_pacote_core.js` l.446–498:
  `ehModoCtaE3A2 = !!(normalizado.nivel && normalizado.nivel.fallback === true)`;
  retorno `tipo_pacote: 'cta'`, `raiz.parte: 'A'`, `parte_b: null`,
  P1–P4 `pendente_execucao`, P5–P13 `nao_executada`,
  `artefatos_financeiros` presente, contagens Parte B zeradas.
- `pocketbase/hooks/dossie_montar_pacote_evento.js` l.565–573 (mesmo gatilho na
  cópia inline) e l.1096–1135 (resposta consolidada do modo CTA: `modo: 'cta'`,
  `codigo: 'PACOTE_V2_MONTADO_CTA'`, `parte_b: null`, `blocos_ia.bloco_cta`
  preenchido=false/requer_verificacao=true — zero chamada de IA).

Marcadores de conflito (`<<<<<<<`/`>>>>>>>`): ZERO nos dois arquivos.
`CONTAGENS_POR_NIVEL_E3A2`: exatamente 2 ocorrências por arquivo (tabela no
núcleo + referência no cabeçalho — padrão inline R4/R5: 1 tabela por cópia).

`deploy_backend` concluiu SEM erro de sintaxe nesta rodada — o par de hooks está
deployável; o erro de sintaxe das rodadas R-6 anteriores não existe mais.
Versão exata do backend deployado: não verificável pelo canal desta rodada.

## 2. Lead apta localizada (para a Prova 1)

**lead_id = `beatekteste2026`** — campo de nível lido: `formato_interesse`
= "Ainda não sei" (as 5 fontes de precedência caem em fallback;
`derivarNivelE3` → `{ nivel: 'SaaS Puro', fallback: true }`), com dossiê
Formato 1 gravado (59 seções, snapshot R-N/R-O).

## 3. Retorno esperado da Prova 1 (POST /backend/v1/dossie/montar-pacote,

corpo `{"lead_id": "beatekteste2026"}`)

`codigo: 'PACOTE_V2_MONTADO_CTA'`, `modo: 'cta'`, `raiz.tipo_pacote: 'cta'`,
`raiz.parte: 'A'`, `parte_b: null`, `artefatos_financeiros` presente
(dre_15_linhas 15 linhas previstas, erec_a9 20 itens, gabarito_a8, cs19),
`contagens` zeradas (0/0/0/0/0/0/0), `normalizacao.fallback_nivel: true`,
`duracao_ms` presente. Em seguida, o pacote retornado em
POST /backend/v1/pacote-v2/validar (Partes A+B, B nula) → `valido: true`.

## 4. Prova 2 (não-regressão do Completo)

Repetir o Caso 2 da R-5 na POST /backend/v1/pacote-v2/validar: completo com
6 projetos, 12 planos, 116 etapas, 7 OKRs, 7 Hoshin, 5 rituais →
esperado `valido: true, erros: []`. Caminho alternativo provado na R-5:
POST /backend/v1/pacote-v2/selftest com `payload_custom` (relaya à /validar
pelo mesmo código; dry_run, nada persiste).

## 5. Limitação da rodada e pendência de execução

O canal de execução do agente nesta rodada é SOMENTE GET (fetch_url). As rotas
de prova das Etapas 1 e 2 são POST — não disparáveis pelo agente; criar rota
GET nova é vedado pelo comando. As duas provas ficam pendentes de disparo pelo
titular (2 execuções POST, roteiro nos §3 e §4). Gate de IA não foi atingido
(nenhuma execução chegou à IA); nenhuma das condições de parada do comando se
verificou.

## 6. Integridade (carimbo ANTES das provas)

pacotes_v2 = 5 (todas dossie_id cs07-divergente-trading) · diagnosticos = 2
(wor27cnyubs22ot, gec8l4ng8v4go7c). A rota de montagem não persiste nessas
coleções pela via de leitura; diferença após as provas = falha (conferir).

## 7. Três declarações

a) Critério CTA × Completo (REV.5 — regra do titular, 17/12/26): estado de
CONVERSÃO, não derivação de nível. TODO lead PRÉ-CONVERSÃO (sem registro em
`conversoes` com `lead = <id>`) sai **CTA** — inclusive as que declararam
formato_interesse (MaaS/CaaS); a conversão só ocorre na devolutiva, e o
pacote **completo** só é montado APÓS a conversão (portão P4 pós-assinatura),
conforme o nível fechado em `conversoes.nivel`. A precedência de 5 fontes
continua valendo APENAS para escolher as contagens e a P1–P4 do nível
(Bespoke/MaaS/SaaS) — nunca para escolher CTA × completo. Exceção única: em
modo_prova (normalizado sintético, sem lead consultável) o gatilho antigo por
fallback é preservado p/ prova do pacote completo no core.
b) REVOGADO (era: "lead que DECLAROU nível e não converteu sai Completo").
A partir de 17/12/26 essa lead sai **CTA** (P3), sem Parte B — a montagem
completa fica para depois da conversão (portão P4). A Parte B continua só com
nível decidido (tabela CONTAGENS_POR_NIVEL_E3A2) — sem nível decidido, emitir
6/12/116/7/7/5 seria fabricar dado.
c) `processado_em`: zero ocorrências no core (módulo puro-biblioteca — nunca
grava); 5 no evento, que é o escritor real: trava de idempotência gravada na
lead ANTES da execução (l.1903), lida na qualificação (l.170), citada na
evidência (l.1974).

(Nota E3-A-3, 17/12/26: linhas de referência acima pertencem à cópia ANTERIOR
do evento; nesta rodada a qualificação mudou de lugar — ver §8.)

## 8. E3-A-3 — LIBERADA (comando do titular, 17/12/26: "libera E3-A-3")

- Estado: **LIBERADA** em 17/12/26. O filtro `origem_tipo='teste'` da
  qualificação de montagem foi REMOVIDO do gatilho de evento
  (dossie_montar_pacote_evento.js, função `leadQualificaParaMontagem`) — leads
  de TODAS as origens válidas (site, parceiro, direto e teste) qualificam para
  a montagem pelo gatilho PATCH de status → `montagem_solicitada`. O motivo de
  rejeição `origem_tipo_diferente_de_teste` está EXTINTO.
- Intactos (requisitos do comando): trava de idempotência (`processado_em`),
  guarda de transição de status, lead existente, dossiê Formato 1 obrigatório
  e o gatilho CTA×completo por conversão (REV.5, item 7a / commit 0.0.333).
- Núcleo (dossie_montar_pacote_core.js): NUNCA filtrou por origem — sem
  mudança de lógica; cabeçalho documentado.
- Prova pendente do titular (runtime): PATCH de status para
  `montagem_solicitada` na tela de leads, em uma lead SEM `site_lead_id`
  (origem direta/parceiro) e SEM registro em `conversoes` → esperado: montagem
  disparada e `tipo_pacote = 'cta'` (P3, sem Parte B), NÃO pacote completo.
- ADVERTÊNCIA HONESTA — a Aurora Trading NÃO dispara a montagem nesta rodada:
  ela TEM `site_lead_id = z9ujo741orkxf61` preenchido e o 2º bloqueio da
  qualificação (imune à réplica do sync do Site, intacto por exigência do
  comando) a rejeita como `lead_do_site_imune_regra_sync`. Isto é um achado
  de banco (db_query leads), não conjectura. Com a E3-A-3 liberada, a única
  barreira entre a Aurora e a montagem é esse 2º bloqueio — removê-lo é
  decisão do titular (impacta a imunidade à réplica do sync), fora do escopo.
- Como provar a Aurora em runtime SEM tocar no banco: se o titular quiser
  exercer o critério CTA×completo (0.0.333) com a Aurora, o caminho é a
  devolutiva/conversão normal (o pacote completo pós-conversão sai pelo nível
  CaaS) — ou a liberação explícita do 2º bloqueio em rodada futura.

## 9. Vedacões cumpridas

Nenhuma regra alterada (16 regras e contagem intactas); R12 nos dois sentidos,
R14, R15, R16 intactos; contrato de anexos (5-B.1 e 5-B.6) intocado; documentos
do kit intocados; nenhuma rota removida; `r4_prova_temp.js` apenas declarado
(existe no working tree; rota GET com token literal; nem removido nem usado
como porta).
