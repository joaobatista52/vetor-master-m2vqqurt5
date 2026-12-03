# PROVA D30 / R12 — REEXECUÇÃO POR EXECUÇÃO (03 DEZ 2026)

Registro de prova da reexecução da D30 (sentido (ii) da R12: recusa de entrega
declarada `completo` sem a Parte B emitida) pela rota GET temporária existente,
`pocketbase/hooks/r4_prova_temp.js`. Nada foi persistido, nenhuma chamada de IA
foi feita (dry-run integral), nenhuma collection foi alterada.

---

## 1. Data e hora da execução

- **2026-12-03**, três execuções via GET (horários conforme runtime logs do
  backend, UTC):
  - `modo=ping` → 22:56:01.281Z — HTTP 200;
  - `modo=exec&caso=1` → 22:56:04.668Z — HTTP 200;
  - `modo=exec&caso=2` → 22:56:08.431Z — HTTP 200.
- Também executadas às 22:41:09Z (caso 1), 22:41:13Z (caso 2) e 22:40:59Z
  (sem `modo`, resposta de instrução, HTTP 200).

## 2. Versão viva no momento — divergência resolvida

**Versão viva: v0.0.303 (99bc129).**

Justificativa em uma linha: a v0.0.303 é commit posterior à v0.0.302
(dcd81a3, deploy da implementação CTA) e só acrescentou notas de prova
(969f1e2), sendo o último estado efetivo do repositório — confirmado por
leitura do `git log` do repo (`git_revert_info.json`, primeiro commit
etiquetado: `99bc129 v0.0.303`) e pelo `package.json` `"version":
"0.0.303"`.

## 3. Host usado e supressão do token

- Host da execução:
  `https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev`
- Rota: `GET /backend/v1/r4-prova-d30-temp/...?token=<SUPRIMIDO>&modo=<ping|exec>&caso=<1|2>`
- **O TOKEN FOI SUPRIMIDO DESTE REGISTRO EM TODOS OS LUGARES ONDE A URL É
  CITADA.** O valor do token nunca é escrito neste arquivo; ele foi lido
  diretamente do código do hook (`r4_prova_temp.js`) e usado apenas na query
  da requisição GET.
- O ping confirmou deploy da rota e login admin interno
  (`admin_login_ok: true`).

## 4. Retorno literal INTEGRAL do Caso 1 (completo, só Parte A, sem Parte B)

Query usada (token suprimido): `GET
/backend/v1/r4-prova-d30-temp/...?token=<SUPRIMIDO>&modo=exec&caso=1` — HTTP 200. JSON integral, sem truncar:

```json
{
  "resposta_validar_literal": {
    "contagens": {
      "planos_acao": 0,
      "etapas": 0,
      "okrs": 0,
      "hoshin": 0,
      "rituais": 0,
      "fases": 13,
      "projetos": 0
    },
    "blocos": [
      {
        "status": "erro",
        "erros": [
          {
            "mensagem": "Pacote declarado como completo não contém a Parte B (instrumento de execução): projetos_e_planos não emitido — recusado pela R12.",
            "componente_validado": "projetos_e_planos",
            "status_regra": "bloqueante",
            "detalhe": {
              "encontrado": "Parte B não emitida (parte = \"A\")",
              "esperado": "Parte B emitida na entrega declarada tipo_pacote=completo"
            },
            "codigo": "PACOTE_V2_PARTE_B_VAZIA_419"
          }
        ],
        "avisos": [
          {
            "status_regra": "informativa",
            "detalhe": {
              "itens_por_secao": "{\"eliminar\":4,\"reduzir\":5,\"elevar\":5,\"criar\":6}",
              "encontrado": "20 itens (eliminar · reduzir · elevar · criar)",
              "esperado": "contagem informativa (referência Aurora = 20 itens: 4+5+5+6)"
            },
            "codigo": "PACOTE_V2_EREC_INVALIDO_405",
            "mensagem": "Contagem de itens do EREC (informativa, não bloqueia).",
            "componente_validado": "artefatos_financeiros.erec_a9"
          }
        ],
        "bloco": "Parte A (R1–R6: fases P1..P13, DRE, EREC A9, gabarito A8, não-tráfega)"
      }
    ],
    "erros": [
      {
        "componente_validado": "projetos_e_planos",
        "status_regra": "bloqueante",
        "detalhe": {
          "encontrado": "Parte B não emitida (parte = \"A\")",
          "esperado": "Parte B emitida na entrega declarada tipo_pacote=completo"
        },
        "codigo": "PACOTE_V2_PARTE_B_VAZIA_419",
        "mensagem": "Pacote declarado como completo não contém a Parte B (instrumento de execução): projetos_e_planos não emitido — recusado pela R12."
      }
    ],
    "dry_run": true,
    "ok": true,
    "parte": "A",
    "dossie_id": "r4-prova-d30-caso1",
    "avisos": [
      {
        "detalhe": {
          "encontrado": "20 itens (eliminar · reduzir · elevar · criar)",
          "esperado": "contagem informativa (referência Aurora = 20 itens: 4+5+5+6)",
          "itens_por_secao": "{\"eliminar\":4,\"reduzir\":5,\"elevar\":5,\"criar\":6}"
        },
        "codigo": "PACOTE_V2_EREC_INVALIDO_405",
        "mensagem": "Contagem de itens do EREC (informativa, não bloqueia).",
        "componente_validado": "artefatos_financeiros.erec_a9",
        "status_regra": "informativa"
      }
    ],
    "motivo": "Validação somente leitura (não persiste).",
    "metodo_deteccao": "campo_parte",
    "valido": false,
    "parte_detectada": "A",
    "regras_aplicadas": ["R1", "R2", "R3", "R4", "R5", "R6"]
  },
  "payload_resumo": {
    "parte": "A",
    "nivel_profundidade": "profundo",
    "projetos_e_planos": null,
    "tipo_pacote": "completo"
  },
  "persistiu_dados": false,
  "dry_run": true,
  "modo": "exec",
  "host_usado": "https://saas-pme-estrategico-10019.shrd00.internal.goskip.dev",
  "admin_login_ok": true,
  "admin_login_erro": null,
  "erro_http_interno": null,
  "status_http_validar": 200,
  "ok": true,
  "caso": "Caso 1 — completo, so Parte A, sem Parte B"
}
```

## 5. Retorno literal INTEGRAL do Caso 2 (completo, Parte A + Parte B)

Query usada (token suprimido): `GET
/backend/v1/r4-prova-d30-temp/...?token=<SUPRIMIDO>&modo=exec&caso=2` — HTTP 200. JSON integral, sem truncar:

```json
{
  "ok": true,
  "modo": "exec",
  "erro_http_interno": null,
  "resposta_validar_literal": {
    "dossie_id": "r4-prova-d30-caso2",
    "dry_run": true,
    "motivo": "Validação somente leitura (não persiste).",
    "ok": true,
    "parte": "AB",
    "parte_detectada": "AB",
    "contagens": {
      "fases": 13,
      "projetos": 6,
      "planos_acao": 12,
      "etapas": 116,
      "okrs": 7,
      "hoshin": 7,
      "rituais": 5
    },
    "avisos": [
      {
        "codigo": "PACOTE_V2_EREC_INVALIDO_405",
        "mensagem": "Contagem de itens do EREC (informativa, não bloqueia).",
        "componente_validado": "artefatos_financeiros.erec_a9",
        "status_regra": "informativa",
        "detalhe": {
          "encontrado": "20 itens (eliminar · reduzir · elevar · criar)",
          "esperado": "contagem informativa (referência Aurora = 20 itens: 4+5+5+6)",
          "itens_por_secao": "{\"eliminar\":4,\"reduzir\":5,\"elevar\":5,\"criar\":6}"
        }
      }
    ],
    "regras_aplicadas": [
      "R1",
      "R2",
      "R3",
      "R4",
      "R5",
      "R6",
      "R7",
      "R8",
      "R9",
      "R10",
      "R11",
      "R12",
      "R14",
      "R15",
      "BONUS"
    ],
    "blocos": [
      {
        "status": "ok",
        "erros": [],
        "avisos": [
          {
            "status_regra": "informativa",
            "detalhe": {
              "esperado": "contagem informativa (referência Aurora = 20 itens: 4+5+5+6)",
              "itens_por_secao": "{\"eliminar\":4,\"reduzir\":5,\"elevar\":5,\"criar\":6}",
              "encontrado": "20 itens (eliminar · reduzir · elevar · criar)"
            },
            "codigo": "PACOTE_V2_EREC_INVALIDO_405",
            "mensagem": "Contagem de itens do EREC (informativa, não bloqueia).",
            "componente_validado": "artefatos_financeiros.erec_a9"
          }
        ],
        "bloco": "Parte A (R1–R6: fases P1..P13, DRE, EREC A9, gabarito A8, não-tráfega)"
      },
      {
        "status": "ok",
        "erros": [],
        "avisos": [],
        "bloco": "Parte B (R1, R7–R12, R14, R15 + bônus: projetos, planos de ação, etapas/5W2H, FKs, okrs/hoshin/rituais)"
      }
    ],
    "erros": [],
    "valido": true,
    "metodo_deteccao": "campo_parte"
  },
  "payload_resumo": {
    "projetos_e_planos": "preenchido",
    "tipo_pacote": "completo",
    "parte": "AB",
    "nivel_profundidade": "profundo"
  },
  "caso": "Caso 2 — completo, Parte A + Parte B",
  "host_usado": "https://saas-pme-estrategico-10019.shrd00.internal.goskip.dev",
  "admin_login_ok": true,
  "admin_login_erro": null,
  "status_http_validar": 200,
  "persistiu_dados": false,
  "dry_run": true
}
```

## 6. Declaração sobre a recusa do Caso 1

**A recusa do Caso 1 veio com o código `PACOTE_V2_PARTE_B_VAZIA_419`, único
erro bloqueante do retorno** (elemento único do array `erros`, com
`status_regra: "bloqueante"` e `componente_validado:
"projetos_e_planos"`). O único aviso adicional é informativo (contagem de
itens do EREC, código `PACOTE_V2_EREC_INVALIDO_405`, `status_regra:
"informativa"`) e não bloqueia.

## 7. Observação sobre `regras_aplicadas` do Caso 1

**Observação (registro, sem correção):** a lista `regras_aplicadas` do Caso 1
traz apenas R1–R6; a R12 é a autora da recusa por definição do código do erro
(`PACOTE_V2_PARTE_B_VAZIA_419`), e não aparece no array. Registre-se como
observação — nada foi corrigido.

---

## Versão e hash ao fim

- Versão viva declarada: **v0.0.303** (commit **99bc129**, primeiro commit
  etiquetado no `git log` do repositório, lido em `git_revert_info.json`;
  divergência com v0.0.302/dcd81a3 resolvida no item 2 acima).
- Arquivo: `docs/PROVA_D30_R12_REEXECUCAO_03DEZ26.md`
- Fonte dos retornos: **reexecução fresca por execução** (GET na rota
  `r4-prova-d30-temp` em 03 dez 2026, ~22:56 UTC), não transcrição de
  conversa anterior.
