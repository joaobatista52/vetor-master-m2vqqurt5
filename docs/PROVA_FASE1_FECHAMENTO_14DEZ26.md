# PROVA DE FECHAMENTO — FASE 1 (Conversão + Pagamento Manual) — 14/12/2026

Rodada de fechamento da Fase 1, continuação direta de v0.0.311. Nenhum arquivo de
código foi alterado nesta rodada: o objetivo era aplicar/verificar infraestrutura e
provar por execução (GET-only). Provas executadas pelo agente em 14/12/2026.

## 1. Migration 0132 — aplicada

`list_migrations`: `0132_fase1_conversoes_pagamentos.js (applied)`.

`db_describe_object('conversoes')` — schema confirmado:

- Campos: lead (required), nivel (select: SaaS Puro | MaaS Híbrido | Bespoke CaaS,
  required), valor (required), fase_origem (select: lista_espera | pos_devolutiva),
  registrado_por, observacao, nivel_liberado, nivel_liberado_em, pagamento_id,
  devolutiva_realizada, devolutiva_em, devolutiva_registrada_por, doc_balanco,
  doc_dre, doc_fluxo_caixa, proposta_gerada, proposta_gerada_em, proposta_documento (json).
- Índices: idx_conversoes_lead, idx_conversoes_nivel_liberado.
- Regras: list/view/create/update admin|consultor; delete somente admin.

`db_describe_object('pagamentos')` — schema confirmado:

- Campos: conversao (required), valor (required), meio (select: pix | boleto | link |
  transferencia), comprovante, data_pagamento, registrado_por, liberou_nivel, liberado_em.
- Índice: idx_pagamentos_conversao.
- Regras: idênticas às de conversoes.

## 2. Hook conversao_fase1.js — deployado e vivo

`list_backend_functions`:
`conversao_fase1: GET /backend/v1/fase1/ping, GET /backend/v1/fase1/exec/{leadId}`.

`deploy_backend()` executado explicitamente nesta rodada (exigência do projeto:
hooks não deployam via commit).

## 3. Prova por execução — GET, host real do backend (preview)

Host: `https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev`
(a URL goskip.app pública NÃO serve /backend/v1).

### GET /backend/v1/fase1/ping → 200

```json
{
  "marca": "FASE1_CONVERSAO_PAGAMENTO_MANUAL",
  "zero_ia": true,
  "versao": "v1",
  "agora": "2026-12-14T16:55:05.375Z",
  "ok": true,
  "fase": "1"
}
```

### GET /backend/v1/fase1/exec/beatekteste2026 → 200

```json
{
  "ok": true,
  "nivel_assinatura": "",
  "valor_contratado": 0,
  "conversoes": [],
  "lead_id": "beatekteste2026",
  "status": "montagem_em_execucao",
  "data_conversao": "",
  "pagamentos": [],
  "proposta": null,
  "zero_ia": true
}
```

## 4. Linha de base (db_query, 14/12/2026)

- conversoes: 0 registros
- pagamentos: 0 registros
- ia_consumo: 0 registros (dia = 0)
- pacotes_v2: 6 registros (última: beatekteste2026, modo CTA, 04/12/2026) — inalterado

## 5. Intocabilidade do núcleo

Grep por `FASE1|fase1|conversoes` — zero ocorrências em:

- pocketbase/hooks/dossie_montar_pacote_evento.js (núcleo inline)
- pocketbase/hooks/pacote_v2.js (validador)
- pocketbase/hooks/ia_gate.js (gate de IA)

## 6. Pendente para o titular (POST é canal exclusivo dele)

1. Registrar conversão (auth admin/consultor) e registrar pagamento manual →
   conferir liberação automática: pagamentos.liberou_nivel=true, conversoes.nivel_liberado=true,
   lead.status='convertido' + nivel_assinatura + valor_contratado + data_conversao,
   log FASE1_NIVEL_LIBERADO em logs_auditoria.
2. Marcar devolutiva realizada COM os 3 documentos (balanço, DRE, fluxo) →
   conferir proposta executiva determinística em conversoes.proposta_documento (sem IA).
   Sem os 3 documentos: devolutiva volta a false com observação — proposta NÃO gerada.
