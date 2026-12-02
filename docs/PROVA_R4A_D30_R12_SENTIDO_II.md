# R-4a — RELATÓRIO DE PROVA POR EXECUÇÃO: D30 (SENTIDO (ii) DA R12)

**Data:** 02 de dezembro de 2026
**Natureza:** RODADA DE PROVA — zero código alterado, zero deploy, zero commit, zero IA, zero gravação.
**Estado de referência:** v0.0.293 (bcefbba) — rodada anterior criou e deployou a rota de prova
`pocketbase/hooks/r4_prova_temp.js` (37 hooks); a prova em si não tinha rodado.

---

## 1. VERIFICAÇÃO DE ESTADO (Lição 15 — antes de qualquer ação)

| Item                         | Estado real                                                                                                                 | Fonte da prova                                                           |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Versão viva                  | **não determinado literalmente** (plataforma não expõe por consulta); estado observável coerente com v0.0.293 (bcefbba)     | Lição 11 — declarado, não presumido                                      |
| Última migração aplicada     | **0131** (`e3a_ro_atribuicao_copresenca_anexos_industria`); próxima disponível 0132                                         | `list_migrations`                                                        |
| Rota de prova na LISTA REAL  | **SIM** — `r4_prova_temp: GET /backend/v1/r4-prova-d30-temp/R4pR0vaD30-Kx7vR9mQ2wT5pZ8j`                                    | `list_backend_functions` (Lição 6 — não confiei no cabeçalho do arquivo) |
| `pacotes_v2` antes           | **5 registros**, todos de 11/11/2026 (`cs07-divergente-trading`); zero após 12/11                                           | `db_query`                                                               |
| Histórico da rodada abortada | 403 sem token (prova de deploy); 1 execução com POST à /validar 403 em 44 ms; 2 travadas de 30 s no loopback 127.0.0.1:8090 | `list_logs` (requests, 19:19–19:24 UTC)                                  |

## 2. MECANISMO DE EXECUÇÃO

- Disparo por **GET** (o hook foi criado com método GET de propósito, "para permitir o disparo
  pelo canal de leitura da prova"), com query `?token=<TOKEN>&modo=ping|exec&caso=1|2`.
- Host real do backend: `https://saas-pme-estrategico-10019.shrd03.internal.goskip.dev`
  (padrão registrado em `docs/E3A2_CLOSE8F_PROVA_NOTES.md` l.27). A URL pública `goskip.app`
  NÃO serve `/backend/v1` (responde "Produção não publicada").
- Prova de deploy: `modo=ping` → HTTP 200, `admin_login_ok:true`, `host_usado` shrd00 (interno).
- A validação roda pelo MESMO CÓDIGO da rota real: o relay faz `$http.send` POST para
  `/backend/v1/pacote-v2/validar` com Authorization de login admin interno (Lição 17).
- Zero gravação: `/validar` é dry-run por desenho; `persistiu_dados:false` nos dois casos.

## 3. CASO 1 — ENTREGA DECLARADA "COMPLETA" APENAS COM A LEITURA (13 FASES), SEM PARTE B

Payload sintético: `tipo_pacote:"completo"`, `parte:"A"`, `nivel_profundidade:"profundo"`,
13 fases válidas, DRE 15 linhas, EREC 4 seções (4+5+5+6), gabarito 7 indicadores, cs19,
`projetos_e_planos:null`, sem Parte B emitida.

**RETORNO LITERAL (POST interno à /validar, status HTTP 200, 45,7 ms):**

```json
{
  "ok": true, "dry_run": true, "valido": true, "parte": "A",
  "parte_detectada": "A", "metodo_deteccao": "campo_parte",
  "contagens": {"fases": 13, "projetos": 0, "planos_acao": 0, "etapas": 0, "okrs": 0, "hoshin": 0, "rituais": 0},
  "regras_aplicadas": ["R1","R2","R3","R4","R5","R6"],
  "erros": [],
  "avisos": [{"codigo": "PACOTE_V2_EREC_INVALIDO_405", "status_regra": "informativa",
              "mensagem": "Contagem de itens do EREC (informativa, não bloqueia).", ...}],
  "blocos": [{"bloco": "Parte A (R1–R6: fases P1..P13, DRE, EREC A9, gabarito A8, não-tráfega)",
              "status": "ok", "erros": [], ...}],
  "motivo": "Validação somente leitura (não persiste).",
  "dossie_id": "r4-prova-d30-caso1"
}
```

**VEREDITO: ACEITA.** A entrega "completa" apenas com a leitura passou SEM QUALQUER RECUSA
(`valido:true, erros:[]`). Nenhum código de bloqueio emitido — nem 419, nem 416, nem 418.

## 4. CASO 2 — ENTREGA COMPLETA COM AS DUAS METADES (LEITURA + INSTRUMENTO DE EXECUÇÃO)

Mesma Parte A + Parte B emitida, com as contagens do profundo: 14 objetivos de BSC,
6 projetos, 12 planos, 116 etapas 5W2H (com as 7 dimensões + risco), 7 OKRs, 7 linhas Hoshin,
5 rituais. `parte:"AB"`.

**RETORNO LITERAL (POST interno à /validar, status HTTP 200):**

```json
{
  "ok": true,
  "valido": true,
  "dry_run": true,
  "parte": "AB",
  "parte_detectada": "AB",
  "metodo_deteccao": "campo_parte",
  "contagens": {
    "fases": 13,
    "projetos": 6,
    "planos_acao": 12,
    "etapas": 116,
    "okrs": 7,
    "hoshin": 7,
    "rituais": 5
  },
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
  "erros": [],
  "blocos": [
    {
      "bloco": "Parte A (R1–R6: fases P1..P13, DRE, EREC A9, gabarito A8, não-tráfega)",
      "status": "ok",
      "erros": []
    },
    {
      "bloco": "Parte B (R1, R7–R12, R14, R15 + bônus: projetos, planos de ação, etapas/5W2H, FKs, okrs/hoshin/rituais)",
      "status": "ok",
      "erros": []
    }
  ],
  "motivo": "Validação somente leitura (não persiste).",
  "dossie_id": "r4-prova-d30-caso2"
}
```

**VEREDITO: ACEITA** — `valido:true, erros:[]`. Apenas o aviso informativo 405 (EREC,
não bloqueante). O caso 2 prova também que R12 sentido (i), R14 e R15 rodam pelo mesmo
código da rota real.

## 5. ITEM 4 — A RECUSA DO CASO 1 VEIO DA R12 (SENTIDO (ii))?

**NÃO HOUVE RECUSA — a prova da D30 FALHOU no critério de aceite do titular.**

- No Caso 1, `regras_aplicadas` contém apenas **R1–R6**: R12 não chegou a ser aplicada.
  O validador, ao detectar `parte:"A"` (via `campo_parte`), executa somente o bloco da
  Parte A — a entrega declarada `tipo_pacote:"completo"` SEM Parte B não aciona nenhuma
  verificação que nomeie a ausência do instrumento de execução.
- A recusa também não veio por efeito de outra verificação (416/418/etc.): `erros:[]`.
- **Fundamento (Comando 0 V2.3.3, Tabela 9.1, R12):** a prova só é aceita quando a recusa
  vier pela própria R12. A recusa não aconteceu. Portanto o sentido (ii) da R12 —
  "entrega declarada como completa, sem Parte B emitida, é rejeitada" — **NÃO ESTÁ
  IMPLEMENTADO** na rota real `/validar` nesta versão do backend.
- Consequência contratual: pela própria D30 ("nenhuma etapa pode ser declarada concluída
  sem que a recusa da entrega completa sem o instrumento de execução esteja provada por
  execução"), a etapa E3-A permanece **NÃO CONCLUÍDA**.

## 6. INTEGRIDADE E VEDAÇÕES

- `pacotes_v2`: **0 → 0** (contagem por filtro `created > '2026-11-12'` = 0 antes e depois;
  os 5 registros de 11/11 intocados).
- Zero chamada de IA (validação determinística); `dry_run:true`; nada persistido.
- Nenhuma lead tocada; nenhum snapshot; nenhum arquivo de código alterado; nenhuma rota
  criada; nenhum commit; nenhum deploy. A rota `r4_prova_temp` permanece no backend
  (remoção é rodada futura, por ordem do titular).
- Logs de request confirmam a execução: ping 20:32:28 (200, 0,5 ms); Caso 1 20:32:33
  (GET 200 + POST /validar 200, 45,7 ms); Caso 2 20:32:41 (GET 200 + POST /validar 200, 2,4 ms).

## 7. O QUE NÃO PÔDE SER EXECUTADO

- **Versão viva e hash literais:** não determináveis por consulta (Lição 11 — declarado).
- Nada além disso: os dois casos rodaram integralmente dentro do orçamento da rodada.

## 8. PENDENTE PARA RODADA FUTURA (com autorização do titular)

1. **Implementar a R12 sentido (ii)** em `pocketbase/hooks/pacote_v2.js`: pacote com
   `tipo_pacote:"completo"` sem Parte B emitida → recusa 419 (PACOTE_V2_PARTE_B_VAZIA_419),
   no bloco da Parte A, ANTES do portão de parte (para não cair em outra verificação).
2. Reexecutar esta mesma prova (Caso 1 deve virar `valido:false` com 419 vindo da própria R12).
3. Remover a rota `r4_prova_temp` após a prova bem-sucedida.
