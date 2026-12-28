# Diário de prova runtime — montagem CTA inline (v0.0.399)

## 2026-12-28 — rodada da prova

- Host real do backend: `https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev`
  (URL pública `*.goskip.app` NÃO serve `/backend/v1` — devolve o SPA).
- Rota de prova: `GET /backend/v1/prova/cta/montar-pacote-inline?token=<PROVA_RECONSTRUCAO_TOKEN>`
  (hook `pocketbase/hooks/prova_cta_montar_pacote_inline.js`; guarda por env;
  faz 2× `POST /backend/v1/dossie/montar-pacote` com Bearer da lead Santa Beatriz).
- Token `PROVA_RECONSTRUCAO_TOKEN` setado via `set_env`.
- **Bloqueio encontrado:** mesmo após 2× `deploy_backend`, a rota segue respondendo
  `403 {"ok":false,"erro":"ROTA_DE_PROVA_SEM_TOKEN_CONFIGURADO"}` — a rota NÃO enxerga o
  env recém-setado (enquanto a rota irmã `prova/cta/disparo-transicao`, que usa a MESMA
  guarda, responde 200 sem token, comportamento coerente com `$os.getenv` vazio).
  Logs de requests confirmam os 403 e a rota irmã a 200.
- Sem `PROVA_RECONSTRUCAO_TOKEN` definido no runtime, a guarda devolve
  ROFA_DE_PROVA_SEM_TOKEN_CONFIGURADO e a execução nunca chega às 2 chamadas POST.
- Próximo passo (rodada seguinte): conferir no Skip Cloud panel se o env aparece na
  instância; se necessário, trocar a guarda da rota de env para arquivo/collection
  read-only (correção de 1 linha) e redeployar antes de reexecutar a prova.
- A 2ª chamada POST é a prova de idempotência (esperado: `PACOTE_CTA_EXISTENTE`).
- Snapshots antes/depois de Aurora (t8zia1qyovt9cof) e Beatek (6e8y7ju5owgfpsl) via
  hash FNV-1a de `dados_completos` + `updated` (função `snapshotProtegida` da rota).
