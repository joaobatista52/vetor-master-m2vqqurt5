# PROVA R-X — R12 (PACOTE_V2_PARTE_B_VAZIA_419): ORDEM DE DISPARO NO VALIDADOR VIVO

Etapa E3-A · validador de pacote · rodada de PROVA (nenhum código escrito, nenhuma regra ou ordem alterada)

## Estado de partida

- Versão alvo: **v0.0.288 (b2cf410)** — R12 já implementada em `pocketbase/hooks/pacote_v2.js` nas três cópias exigidas:
  - `/validar` → `bloqueiaParteBVazia(pacote, erros)` chamada na **linha 1443**, dentro de `validarParteB` (linha 1425);
  - `/ingestar` → mesma chamada na **linha 3423** (`bloqueiaParteBVaziaIng`), corpo idêntico (linhas 3438–3455);
  - `selftest` → casos **R-X1..R-X4** (linhas 2140–2177), com `CODIGOS_RW.R12` na linha 2079.
- Código e mensagem literais confirmados por leitura do arquivo vivo:
  - código: `PACOTE_V2_PARTE_B_VAZIA_419` (definido na linha 155);
  - mensagem: `R12: parte B com projetos_e_planos nulo ou vazio — pacote rejeitado.` (linhas 1417, 2079, 3455).
- **Deploy**: a prova por comportamento disponível nos logs (selftest de 2026-11-30 18:49, `total_casos:4`, `regras_aplicadas_parte_b` sem R12) mostrava build pré-R-X na instância. `deploy_backend` foi **executado com sucesso nesta rodada**, publicando o arquivo commitado. Hash b2cf410 não verificável por este agente (sem acesso git); a prova de deploy POR COMPORTAMENTO (selftest 8/8 com R-X1/R-X2 = 419) fica pendente de POST com token admin (ver Pendências).

## Ordem real de disparo — leitura do código vivo (achado da rodada)

Na rota `/validar` (e, por espelhamento, na `/ingestar`):

1. Portão de autenticação (403) — linha 1570.
2. Extração do corpo (400) — linhas 1578–1599.
3. **Detecção de parte em 4 níveis (E2-E) — linhas 1601–1640:**
   - 415 `PACOTE_V2_PARTE_INDETERMINADA_415` quando a parte não pode ser determinada (linha 1616);
   - **416 `PACOTE_V2_PARTE_INCOERENTE_416` quando `mensagemIncoerencia(parte, deteccao)` retorna mensagem (linha 1630)** — para parte declarada "B" com `projetos_e_planos` ausente/vazio: "Campo 'parte' indica B, mas 'projetos_e_planos' não está presente." (linha 1559).
4. **Só depois** da detecção: `validarParteB` (linha 1646) — onde vive a R12 (linha 1443).

### Conclusão de alcançabilidade (obrigatória)

**R12/419 é INALCANÇÁVEL via HTTP na ordem atual** em `/validar` e `/ingestar`:

- **Caso (a) com `parte:"B"` explícito e `projetos_e_planos: null`** → dispara **416 `PACOTE_V2_PARTE_INCOERENTE_416`** com a mensagem "Campo 'parte' indica B, mas 'projetos_e_planos' não está presente." — o portão 416 roda na linha 1630, antes de `validarParteB` (linha 1646). A R12 não é alcançada.
- **Variante (a) sem o campo `parte`** → `analisarDeteccao` (linhas 1480–1494) só atribui parte "B" quando `tem_planos` (bloco `projetos_e_planos` presente e NÃO vazio) — exatamente a condição em que a R12 não bloqueia. Com `projetos_e_planos: null`, nenhum dos 4 níveis devolve "B" → dispara **415 `PACOTE_V2_PARTE_INDETERMINADA_415`** ("Não foi possível determinar a parte do pacote"). A R12 não é alcançada.
- **Caso (b)** (0 projetos, `projetos_e_planos: null`) → mesmo caminho dos casos acima: **416** (com `parte:"B"`) ou **415** (sem `parte`) — nunca 419.
- **Caso (c)** (6 projetos estruturalmente válidos) → com `planos_acao` ausente no bloco, `validarR8` (linha 1006) bloquearia com **409 `PACOTE_V2_PAC_INVALIDO_409`** ("Bloco \"planos_acao\" ausente ou não é array."); válido de verdade (bloco B completo: 6 projetos + planos_acao 8–12 + etapas + FKs coerentes) → **200/`valido:true`**.

O 419 **só dispara hoje no selftest** (casos R-X1/R-X2, chamada direta de `avaliarR14R15RW` → `bloqueiaParteBVaziaRW`, linha 2093), que bypassa a detecção de parte.

> Interpretação (sem correção, conforme comando): para a R12 ser alcançável via HTTP, a chamada de `bloqueiaParteBVazia` precisaria ocorrer antes do portão de incoerência (416) — ou o portão 416 teria de tolerar `projetos_e_planos` vazio quando `parte:"B"` é declarado. **Nenhuma das duas alterações foi feita nesta rodada** (vedação absoluta).

## Integridade de pacotes_v2 (ITEM 3)

- ANTES: **5 registros reais** (todos `dossie_id = cs07-divergente-trading`, criados em 2026-11-11; `status_validacao: valido`; importados por 56r96tnoumhph2z). Nenhum registro sintético: filtros `dossie_id~'prova'` e `dossie_id~'rx-prova'` retornaram **0 linhas**.
- POSTs executados nesta rodada: **nenhum** (ver Pendências) → nenhum registro criado.
- DEPOIS: **0 registros sintéticos** — integridade **0→0→0**, zero residual.

## Vedações cumpridas

- Nenhum código escrito; nenhuma regra ou ordem alterada; nenhuma lead tocada; Aurora apenas leitura; sem montagem; sem IA; zero crédito; nenhuma rota temporária criada.

## Pendências

1. **Prova por execução dos POSTs** — este agente não dispõe de ferramenta de POST HTTP autenticado (rota temporária vedada pela tarefa; `db_query` é somente leitura). Execução manual pendente, com token admin, contra `POST /backend/v1/pacote-v2/validar`:
   - (a) `tipo_pacote:'completo'`, `nivel_profundidade:'profundo'`, 6 projetos, `parte:'B'`, `projetos_e_planos:null` → **esperado pelo achado estático: 416**;
   - (a′) idem **sem** campo `parte` → **esperado: 415**;
   - (b) idem (a) com 0 projetos → **esperado: 416/415**;
   - (c) 6 projetos + bloco B completo estruturalmente válido → **esperado: 200/valido:true** (sem `planos_acao` completo, bloqueia 409 R8);
   - e `POST /backend/v1/pacote-v2/selftest` → **esperado: 8/8** (`r14_r15_resumo` 8/8; R-X1/R-X2 = 419), que é a prova por comportamento do deploy da v0.0.288.
2. Se a prova por execução confirmar o achado, decidir (rodada futura, com autorização do titular) mover `bloqueiaParteBVazia` para antes do portão 416 — hoje a R12 é inalcançável na esteira HTTP.
