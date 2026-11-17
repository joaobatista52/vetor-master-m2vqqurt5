/// <reference path="../pb_data/types.d.ts" />

// COMANDO DE EMERGENCIA E3-A-2-STOP-1 (2026-11-17): ARQUIVO NEUTRALIZADO.
//
// Este hook continha o gatilho cron TEMPORARIO "e3a2_close3_montagem_completa"
// (a cada minuto) que executava a montagem do Pacote V2.0 com 4 chamadas de IA
// (agente jbp-gestao-master) a cada rodada. O projeto foi desativado pela
// plataforma por consumo excessivo de creditos de IA.
//
// TODO o conteudo foi removido a seco: NENHUM cronAdd, NENHUM routerAdd e
// NENHUM caminho de execucao permanece. A logica original de montagem existe
// como copia inline em dossie_formato1.js (POST /dossie/montar-pacote) e pode
// ser restaurada do historico de versoes (producao estava na v0.0.219 / f6fda20).
//
// NAO REATIVAR sem trava de idempotencia por lead e orcamento-teto declarado
// (decisao pos-CLOSE-7 REV02): montagem por EVENTO, nunca polling/cron.
