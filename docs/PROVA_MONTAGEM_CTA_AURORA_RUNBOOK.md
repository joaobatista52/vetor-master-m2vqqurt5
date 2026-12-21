# PROVA FINAL — MONTAGEM CTA AURORA (runbook da rodada 21/12/26)

Lead alvo: **Aurora Trading** — `t8zia1qyovt9cof` (site_lead_id z9ujo741orkxf61, sem registro em `conversoes` ⇒ sai `tipo_pacote='cta'` pelo critério 0.0.333).
Lead intocada por regra do titular: **Beatek** — `6e8y7ju5owgfpsl`.

## Estado provado em banco nesta rodada (db_query, só-leitura)

| Item                  | Resultado                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `leads` Aurora        | `status='montagem_solicitada'`, `processado_em` VAZIO (limpeza manual do titular confirmada), dossiê com selo V7.5 |
| `dossies_versoes`     | versão 7, `versao_formato='rev2'`, hash `0bdbb4c5` (prova anterior, válida)                                        |
| `pacotes_v2` (Aurora) | **0 registros** — montagem ainda não executada                                                                     |
| `ia_consumo` (Aurora) | **0 registros** — nenhum crédito consumido nesta rodada                                                            |
| Beatek                | intocada por construção (nenhum instrumento de escrita acionado)                                                   |

## Bloqueio exato (SEM correção — instrução da tarefa)

- O evento `dossie_montar_pacote_evento.js` (v0.0.358, no ar) escuta `onRecordAfterUpdateSuccess` em `leads` e dispara **só na transição real**: `statusNovo === 'montagem_solicitada' && statusAntes !== 'montagem_solicitada'` (l. 2284).
- A Aurora **já está** em `montagem_solicitada`, então:
  - `POST /backend/v1/dossie/montar-pacote` (gatilho fino, `dossie_formato1.js` l. 626) recusa com `JA_EM_MONTAGEM_SOLICITADA`;
  - e mesmo se gravasse, save interno de rota não dispara evento (nota l. 590 do próprio hook).
- Nenhuma rota GET grava status em `leads` via evento; `db_query` do builder é só-leitura.

## Procedimento de disparo (titular, painel Skip Cloud — 1 passo)

1. PATCH na lead `t8zia1qyovt9cof`: gravar `status` = qualquer outro valor (ex.: `novo`) e, em seguida, gravar `status` = `montagem_solicitada`. A transição de VOLTA dispara o evento (a trava `processado_em` está vazia — o evento grava a trava, executa e persiste o pacote).

## Verificação após o disparo (queries de prova)

1. `pacotes_v2` com `lead='t8zia1qyovt9cof'` ⇒ registro com `tipo_pacote='cta'` (dentro de `payload.raiz`), `status_validacao='valido'`, idempotente por `execucao_id`.
2. `ia_consumo` com `lead_id='t8zia1qyovt9cof'` ⇒ linha `funcao='fase2_etapa_a.bloco_cta'`, `tipo='fast'` (fonte da medição; `logs_auditoria` espelha em `CTA_IA_EXECUTADO_F2_ETAPA_A`).
3. `logs_auditoria` ⇒ aviso `FORMATO1_LEGADO` (dossiê legado qualifica com aviso, nunca bloqueado) + `MONTAGEM_EVENTO_EXECUTADA`.
4. Beatek `6e8y7ju5owgfpsl` ⇒ `updated` e `dados_completos` idênticos ao snapshot anterior (intocada).
5. Hooks log: `[E3A2_CLOSE7REV02] pacote persistido em pacotes_v2 … tipo_pacote=cta`.

## Pêndencia herdada (observar no disparo real)

Na execução de 19/12 o evento chegou a disparar mas o núcleo devolveu `ok=false duracao_ms=0` sem motivo (log de hooks). A causa só é observável no instante do disparo real; capturar o log de hooks na sequência. Em caso de falha nova: relatar o erro exato sem corrigir (regra da prova).
