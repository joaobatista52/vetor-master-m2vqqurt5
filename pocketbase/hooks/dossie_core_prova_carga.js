/// <reference path="../pb_data/types.d.ts" />

/**
 * E3-A-2-CLOSE-8F-2 — rota de prova de carga do núcleo (migrada de
 * dossie_montar_pacote_core.js). Vive em arquivo PRÓPRIO porque o core é
 * módulo puro-biblioteca (module.exports sem routerAdd) e deve poder ser
 * require()ado de dentro de callbacks de rota sem re-registrar rotas.
 *
 * Sonda comparativa de canal (barata, sem IA): testa require() do helper
 * (padrão provado) e require() do core por duas formas de caminho.
 */
routerAdd('GET', '/backend/v1/dossie/core-prova-carga', (e) => {
  const prova = {
    helper_tpl: null,
    core_tpl: null,
    core_concat: null,
  }
  try {
    const h = require(`${__hooks}/dossie_versoes_helper.js`)
    prova.helper_tpl = h ? typeof (h.versionarDossieAntesDeSobrescrever || h) : 'falsy'
  } catch (errH) {
    prova.helper_tpl = 'ERRO: ' + String((errH && errH.message) || errH)
  }
  try {
    const m = require(`${__hooks}/dossie_montar_pacote_core.js`)
    prova.core_tpl = m ? typeof (m.executarMontagemPacoteE3A2 || m) : 'falsy'
  } catch (errC) {
    prova.core_tpl = 'ERRO: ' + String((errC && errC.message) || errC)
  }
  try {
    const m2 = require(__hooks + '/dossie_montar_pacote_core.js')
    prova.core_concat = m2 ? typeof (m2.executarMontagemPacoteE3A2 || m2) : 'falsy'
  } catch (errC2) {
    prova.core_concat = 'ERRO: ' + String((errC2 && errC2.message) || errC2)
  }
  return e.json(200, prova)
})
