# Registro Operacional — Fatos de Ambiente

Projeto: Expert JBP Gestão Master V7.3 — App / Vetor Master.
Este arquivo consolida os fatos de ambiente provados por execução ou leitura, com a regra derivada de cada um.

## Fato 4 (R-C rev4, 27/11/2026) — binding global entre VMs de hooks não é visível na VM fria do callback de rota

**Fato:** o binding global (`globalThis.$leadsPushReceptorE3A`), registrado por um hook no boot do receptor
(`leads_push_receptor.js`), NÃO é visível na VM fria do callback de rota. Um receptor que dependa desse
binding para ser invocado falha com a mensagem de indisponibilidade que ele mesmo emite
(`receptor_indisponivel`, antes da rev.6, l.609/610).

**Prova:** rev.3 (v0.0.267, d75c158) — a rota atravessou roteador e middleware, alcançou o receptor, e o
receptor devolveu 500 `receptor_indisponivel` exatamente no ponto de fallback que lia o canal global.

**Regra derivada:** todo caminho de invocação precisa ser determinístico e não pode depender de estado
global entre VMs. O caminho de invocação deve ser resolvido por closure do escopo do próprio arquivo
(função declarada no mesmo arquivo do `routerAdd`), nunca por registro/leitura em `globalThis`.

**Aplicação:** rev.6 (R-C rev4) — `executarReceptorPush` declarada no escopo do arquivo e capturada por
closure no callback de `routerAdd('POST', '/backend/v1/leads/push', ...)`; zero leitura de `globalThis`
no caminho de invocação.
