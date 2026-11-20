# E3-A-2-CLOSE-8F — Log da Prova (incompleta)

## Estado

- v0.0.233 (ddfcfa3): lead beatekteste2026 preparada (origem_tipo=teste, status=teste, processado_em vazio), rota prova-close8f via gatilho por evento puro (sem plano B — UMA execução garantida), deploy e commit ok.
- Temp hooks em vigor (remover após a prova): pocketbase/hooks/e3a2_prova_close8f_temp.js, pocketbase/hooks/e3a2_fixlead_close8f_temp.js (rota /backend/v1/prova-close8f/preparar-lead).

## Execuções desta rodada (todas SEM IA)

- disparar=1 e disparar=2 (versão antiga com plano B): "nenhuma lead de teste elegível" — o callback do evento (VM re-vinculada) lê dados_completos BYTES crus e `JSON.parse(byteArray)` falha; a rota de prova usa outra decodificação e não vê FORMATO 1.
- disparar=3 (v0.0.233, gatilho por evento puro): save ok (status→montagem_solicitada, processado_em gravado, log E3A2_CLOSE8F_PROVA id=5b1v8s04g8foii8), mas NENHUM console.log do evento, nenhum log E3A2_CLOSE7REV02, nenhum ia_consumo, nenhum pacotes_v2 — a lead ficou 'montagem_solicitada' com trava gravada.
- disparar=1 (agora via gatilho): status 200 em 0.95ms — o callback nem roda (guard de transição bloqueia: status já é montagem_solicitada).

## Causa provável

- Primeira entrada por transição de status: $app.save no callback de rota pode não disparar onRecordAfterUpdateSuccess (ou o guard de transição consome o re-save da trava).
- Fila assíncrona: montagens reais levam ~1min (52.6s). Logs 'requests' sem nenhuma chamada de rota em execução indica fila do gateway parada ou processamento que não grava log.

## Próximo passo (rodada futura)

- Chamar `globalThis.$dossieEventoE3A2GUARD1B.executarMontagemPacoteE3A2('beatekteste2026', rec)` de UMA rota de prova (chamada de IA autorizada: 1×, ~60 créditos, sob freio de 300), re-preparando a lead antes (processado_em vazio, status=teste) via rota preparar-lead.
- Se o payload vier ok, coletar blocos_ia e ia_consumo; senão, listar erros e investigar a fila do Skip AI Gateway ($ai.chat).

## Trava de idempotência — COMO LIBERAR (rodada futura)

- NÃO dá via db_query (só-leitura). Usar a rota temp /backend/v1/prova-close8f/preparar-lead (deployada em v0.0.233; GET limpo reseta: origem_tipo=teste, status=teste, processado_em=''), ou criar hook temp equivalente.
- host público goskip.app NÃO serve backend — usar https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev/backend/v1/...

## MOVIDO em E3-A-2-CLOSE-8F-2 (de pocketbase/hooks/ para docs/)

- A plataforma tenta deployar todo arquivo de hooks/ como JS — este .md dentro de hooks/ causava erro de sintaxe a cada deploy. Caminho da prova desta rodada: rota temp chama DIRETO o núcleo com instrumentação CLOSE-8F (dossie_montar_pacote_core.js — origem parse_ok/fallback_bruto/vazio, 4 chamadas reasoning ≈ 60 créditos), não o gatilho por evento (que falha nesta VM).
