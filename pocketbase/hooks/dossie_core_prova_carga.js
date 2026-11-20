/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F-4 — SONDA DE CANAL (barata, sem IA). Prova qual canal de
 * acesso ao núcleo funciona DENTRO de callback de rota nesta instância:
 *   v1: require template ${__hooks} + concat (falhou 11/20: "Invalid module")
 *   v2: require relativo './x.js' e 'x.js' + visibilidade de globalThis.
 */
routerAdd('GET', '/backend/v1/dossie/core-prova-carga', (e) => {
  const prova = {
    hooks_path: String(__hooks || ''),
    helper_tpl: null,
    helper_rel: null,
    eval_core: null,
    eval_helper: null,
    globalthis_canal: null,
    globalthis_keys: null,
  }
  try {
    const h = require(`${__hooks}/dossie_versoes_helper.js`)
    prova.helper_tpl = h ? typeof (h.versionarDossieAntesDeSobrescrever || h) : 'falsy'
  } catch (errH) {
    prova.helper_tpl = 'ERRO: ' + String((errH && errH.message) || errH)
  }
  try {
    const h2 = require('./dossie_versoes_helper.js')
    prova.helper_rel = h2 ? 'ok' : 'falsy'
  } catch (errH2) {
    prova.helper_rel = 'ERRO: ' + String((errH2 && errH2.message) || errH2)
  }
  // (specifer sem './' removido — o deployer o trata como dependência npm e
  //  quebra o pnpm install do hook)
  try {
    prova.eval_core = eval('typeof executarMontagem' + 'PacoteE3A2')
    prova.eval_helper = eval('typeof versionarDossie' + 'AntesDeSobrescrever')
  } catch (errE) {
    prova.eval_core = 'ERRO: ' + String((errE && errE.message) || errE)
  }
  try {
    const host = typeof globalThis !== 'undefined' ? globalThis : this
    prova.globalthis_canal =
      host && host.$e3a2MontarPacoteCore
        ? typeof host.$e3a2MontarPacoteCore.executarMontagemPacoteE3A2
        : 'ausente'
    const chaves = []
    for (const k in host) {
      chaves.push(k)
      if (chaves.length > 40) break
    }
    prova.globalthis_keys = chaves.join(',')
  } catch (errG) {
    prova.globalthis_canal = 'ERRO: ' + String((errG && errG.message) || errG)
  }
  return e.json(200, prova)
})
