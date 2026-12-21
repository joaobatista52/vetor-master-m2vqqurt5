# Prova final da Aurora — Etapa A (Formato 1 Rev.2)

Rodada de 2026-12-21 · v0.0.358 no ar · **Nenhum arquivo de código foi alterado nesta rodada.**

## O que foi executado

1. **Deploy e integração**: `deploy_backend` + `apply_migrations` executados — v0.0.358 (edições em
   `rev2_reconstruir_dossie.js` e `dossie_montar_pacote_evento.js`) confirmada no ar.
2. **Reconstrução do dossiê**: GET `/backend/v1/rev2/reconstruir-dossie/t8zia1qyovt9cof` → 200.
   Registro novo em `dossies_versoes` — **versão 7**, id `b7u80wlhoolqu8e`, motivo `reconstrucao_rev2`.
3. **Prova do selo no cabeçalho do bloco de seções**: `instrumento_versao: "V7.5"` +
   `instrumento_hash: "0bdbb4c5"`, `cabecalho_presente: true`, `versao_formato: "rev2"`.
   Observação: o selo veio do **fallback FNV-1a inline** (o nome do setor da Aurora não casou com o
   registro na coleção `setores`) — vale revisar a nomenclatura do setor.
4. **Beatek intocada**: `updated = 2026-12-04 19:37:30.286Z` e hash dos dados `4be326c9`
   idênticos antes e depois da operação (snapshot próprio, releitura pós-operação e snapshot
   interno da rota concordam). Nenhuma escrita na lead 6e8y7ju5owgfpsl.
5. **Tentativa de montagem CTA**: a rota reabriu a lead para `novo` e re-disparou a transição para
   `montagem_solicitada` — o evento respondido foi `trava_idempotencia_ja_processada`.

## Erro exato encontrado (sem correção, conforme comando do titular)

**A montagem CTA da Aurora não executou porque a trava anti-repetição está ocupada por uma
execução anterior que falhou.**

- A Aurora carrega `processado_em = 2026-12-19T00:32:10.056Z`, gravado pela execução
  interrompida de 19/12.
- Aquela execução terminou em falha registrada: `FALHA_UNICA_SEM_RETRY`, `ok=false`,
  `duracao_ms=0`, motivo nulo (log `7ey1t10d95rge1q` em `logs_auditoria`).
- O evento de montagem só roda com `processado_em` VAZIO e transição real para
  `montagem_solicitada`. Com a trava preenchida, todo disparo é bloqueado.
- Resultado em banco: `pacotes_v2` vazio para a lead e nenhum registro em `ia_consumo`.

## Criterios

| Critério                                                          | Situação                                                  |
| ----------------------------------------------------------------- | --------------------------------------------------------- |
| Selo V7.5 no cabeçalho do bloco de seções do dossiê da Aurora     | **Comprovado** (dossies_versoes v7, id `b7u80wlhoolqu8e`) |
| Montagem CTA provada: `tipo_pacote='cta'` + custo em `ia_consumo` | **Não comprovado** — bloqueada pela trava (erro acima)    |
| Beatek idêntica depois da operação                                | **Comprovado** (updated + hash idênticos)                 |

## O que falta para fechar a Etapa A (ação manual, fora do código)

1. No painel Skip Cloud, em `leads`, limpar o campo `processado_em` da lead
   `t8zia1qyovt9cof` (Aurora Trading).
2. Transitar o status para `montagem_solicitada` (do painel de leads, o gatilho canônico).
3. O hook já deployado roda e grava o pacote CTA + o custo em `ia_consumo` — reexecutar as
   consultas de prova.
4. Antes disso, investigar a causa da falha de 19/12 (`FALHA_UNICA_SEM_RETRY`, motivo nulo) nos
   logs daquela janela, para que a reexecução não falhe do mesmo jeito.
