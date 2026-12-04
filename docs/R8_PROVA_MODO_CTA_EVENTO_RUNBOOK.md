# R-8 — Runbook da prova do modo CTA pelo EVENTO (caminho de produção vivo)

Data: 03/12/2026 · Estado de referência: v0.0.305 (ed933ce) · Modo: preparação de prova
(por execução do titular — o agente é GET-only e o gatilho é PATCH)

## 1. Gatilho e por que é PATCH

O evento em `pocketbase/hooks/dossie_montar_pacote_evento.js` dispara em
`onRecordAfterUpdateSuccess` na collection `leads` (l.1861–1872), na PRIMEIRA entrada
da lead em `status='montagem_solicitada'`. Esse gatilho só é alcançado por uma
ATUALIZAÇÃO de registro (PATCH na API do PocketBase). Nenhuma rota existente define
o status de uma lead (todas as rotas de escrita do backend são POST — listagem de
hooks conferida em produção) e a rodada veda criar rota nova ou editar hooks.
Portanto o disparo é do titular, UMA ÚNICA VEZ:

```
PATCH {host}/api/collections/leads/records/beatekteste2026
Header: Authorization: <token admin>
Body:   {"status": "montagem_solicitada"}
```

Precedente em produção: log `E3A2_CLOSE8F_PROVA` (20/11 00:27, logs_auditoria id
`5b1v8s04g8foii8`) prova que o evento já capturou exatamente este disparo
(`status_antes: teste → montagem_solicitada` via escrita direta).
Após o disparo a própria lead muda para `montagem_em_execucao` e recebe
`processado_em` (trava de idempotência, l.1903–1905) — não repetir o PATCH.

## 2. Estado verificado por leitura em 03/12/2026 (produção)

Lead `beatekteste2026` — APTA (as 4 condições de `leadQualificaParaMontagem`,
l.162–181):

- `origem_tipo = 'teste'` ✓
- `site_lead_id` vazio ✓
- `processado_em` vazio ✓
- `dados_completos` com as 4 chaves Formato 1 (dossie/cliente/secoes/anexos) ✓

`formato_interesse = "Ainda não sei"` ⇒ fallback de nível ⇒ modo CTA (l.573–576).
`status = 'teste'` (aguardando o PATCH).

Baselines ANTES do disparo (consultas frescas em produção):

- `ia_consumo` dia 2026-12-03: **ZERO linhas** (teto 300 não alterado) — Δ esperado após o disparo = 0
- `pacotes_v2`: **5 registros** (4 da parte A, 1 da parte B, todos cs07-divergente-trading, importados 11/11)
- `diagnosticos`: **2 registros** (`wor27cnyubs22ot` 23/10, `gec8l4ng8v4go7c` 22/10)

## 3. O que transcrever depois do disparo (ordem)

1. `ia_consumo` dia 2026-12-03 → esperado ainda vazio (Δ=0) — prova `deterministico_sem_ia`.
   Se aparecer `FREIO_E3A2_GUARD1D` ou `IA_GATE_BLOQUEADO_E3A2_GUARD1CR`, transcrever e PARAR.
2. `pacotes_v2` (sort -created) → 6º registro:
   - `execucao_id`: **\_\_** (`exec-…`, derivado de dossie_id+protocolo+lead_id+nível, l.305–315)
   - `tipo_pacote`: esperado `cta` (l.606)
   - fases P1–P4: `pendente_execucao` com `campos: {}`; P5–P13: `nao_executada` (l.318–326 —
     P3/P4 vazio é resultado esperado por desenho, transcrever como vazio)
   - `parte_b`: nula (l.610) · `projetos_e_planos`: nulo (l.361)
   - `artefatos_financeiros`: presente, 4 subobjetos (dre_15_linhas/erec_a9/gabarito_a8/cs19, l.337–342)
3. `diagnosticos` → 3ª linha:
   - `custo_gateway_usd`, `tokens_entrada`, `tokens_saida`, `chamadas_ia`, `chamadas_medidas`:
     esperado 0 ou nulos com `medicao_status='ausente'` ⇒ **MEDIÇÃO HONESTA** (não é falha).
   - ATENÇÃO: a ramificação CTA retorna na l.1112, ANTES de
     `globalThis._instrumentarCustoDossie` (l.1644) — a linha de custo pode NÃO nascer
     no modo CTA. Se não nascer, declarar como MEDIÇÃO HONESTA com esse motivo.

## 4. Transcrição (a preencher pelo titular após o disparo)

- [ ] PATCH executado (1×) em: **\_\_** (data/hora)
- [ ] ia_consumo antes/depois: **\_\_** / **\_\_** (Δ=**\_\_**)
- [ ] 6º pacote: execucao_id **\_\_** tipo_pacote **\_\_** P1–P13 **\_\_**
- [ ] 3ª linha de custo: custo_gateway_usd **\_\_** tokens_entrada **\_\_** tokens_saida **\_\_**
      chamadas_ia **\_\_** chamadas_medidas **\_\_** medicao_status **\_\_**
- [ ] Contagens finais: pacotes\*v2 \*\*\*→*** · diagnosticos ***→\_\*\*

## 5. Integridade

Nenhum arquivo de código alterado nesta rodada; validador (16 regras), contrato de
anexos, gatilho e kit intocados. Este runbook é o único artefato.
