/**
 * RECEPTOR DE PUSH — E3-A (27/11/2026, rev.7 — R-C rev5)
 * Rota: POST /backend/v1/leads/push
 * Recebe, por iniciativa do Site, o questionário respondido. O App é passivo.
 *
 * REESCRITA ESTRUTURAL (R-C rev5) — a definição de "inline" foi CORRIGIDA:
 *   ACHADO CENTRAL da rev.4 (prova literal, erro real de deploy na QA): a plataforma
 *   RECUSA no deploy hooks com declarações de topo referenciadas dentro de callbacks
 *   ("Hook scoping error: top-level declarations are referenced inside callbacks —
 *   PocketBase's JSVM executes callbacks in a separate VM pool"). Logo:
 *     (a) inline NÃO significa "escrito no mesmo arquivo";
 *     (b) inline significa "declarado e executado dentro do próprio callback da rota";
 *     (c) toda função, constante, objeto ou variável usada pelo handler precisa
 *         existir dentro do corpo do callback, ou ser primitiva/nativa do ambiente;
 *     (d) nenhuma função auxiliar de topo pode ser chamada de dentro do callback,
 *         ainda que esteja no mesmo arquivo.
 *   Nesta rev.7 o handler é INTEGRALMENTE AUTOSSUFICIENTE: TODAS as funções e
 *   constantes que o callback usa estão declaradas DENTRO do corpo do callback
 *   (entre as marcações INICIO DO CALLBACK e FIM DO CALLBACK). Nenhuma declaração
 *   de topo é referenciada; nenhum require; nenhum binding globalThis.
 *
 * FUNÇÕES AUXILIARES MOVIDAS PARA DENTRO DO CALLBACK (todas já existiam inline no
 * arquivo em revs anteriores; nada de novo em lógica, apenas localização):
 *   limparTexto, lerJsonCampo, ehBytesJson, decodificarBytesJson,
 *   secoesFormato1Validas, converterPushParaFormato1 (cópia da rotina original
 *   leads_ponte_formato1_e3a2.js — ver marca no bloco), gravarSePresente.
 *
 * LÓGICA DE NEGÓCIO PRESERVADA (rev.5/rev.6):
 *   AUTENTICAÇÃO: SITE_PUSH_TOKEN via $os.getenv (fallback $secrets.get); sem valor
 *   ou divergente → 401 antes de ler o corpo (credencial_ausente / credencial_invalida).
 *   C1 — gravação condicional: campo ausente no corpo não altera o valor existente
 *   (na criação grava o que veio); 'protocolo' entra na mesma regra (C1b).
 *   C2 — VERSIONAMENTO inline em dossies_versoes (DENTRO do callback): busca a última
 *   versão por findRecordsByFilter('-versao', 1), próxima = última+1, new Record +
 *   $app.save; em falha ABORTA a gravação principal com 500 falha_ao_versionar —
 *   a lead NÃO é apagada e não fica escrita parcial.
 *   C3 — PONTE para Formato 1 (réplica inline AUTORIZADA nesta rodada pelo titular):
 *   status 'novo' + sem Formato 1 válido → conversão no próprio callback, gravada no
 *   MESMO save do espelho. CÓPIA de leads_ponte_formato1_e3a2.js (linhas ~789-920,
 *   converterSiteParaFormato1 do callback) — ver marca no bloco de cópia.
 *   PROTEÇÃO DE FORMATO 1 VÁLIDO: registro com Formato 1 válido (4 chaves + ≥20
 *   seções _n_n) = espelho PROTEGIDO — dados_completos e respostas NÃO são
 *   reescritos e a conversão NÃO executa (Aurora Trading t8zia1qyovt9cof intocada).
 *   PROTEÇÃO FALHA FECHADA: leitura do estado atual que falhe marca protegido=true
 *   (nada é tocado).
 *
 * CORREÇÃO 4 (R-C rev5) — TRÊS RESULTADOS DISTINTOS (o fallback único
 * "receptor_indisponivel" custou três rodadas):
 *   (a) SUCESSO — gravação concluída com criado/atualizado e versão gerada:
 *       marca de log '[LEADS_PUSH] resultado_a' (grava_concluida), 200 success com
 *       criado/atualizado, versao_criada e ponte;
 *   (b) FALHA ANTES da gravação — causa nomeada: 400 corpo_invalido / id_obrigatorio /
 *       respostas_invalidas; 401 credencial_ausente / credencial_invalida; 500
 *       falha_ao_versionar (versão não gravada, nada sobrescrito) e 500
 *       falha_antes_da_gravacao (catch geral) — marca de log
 *       '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao' com a causa literal;
 *   (c) GRAVAÇÃO concluída com falha POSTERIOR na conversão (ponte): espelho bruto
 *       gravado, 200 success com gravado=true e ponte.ok=false — causa nomeada em
 *       ponte.codigo_erro/ponte.motivo, confirmação 'espelho_gravado: true' e marca
 *       de log '[LEADS_PUSH] resultado_c_gravacao_concluida_falha_conversao'.
 *
 * RODADA R-H rev2 (27/11/2026) — CORREÇÕES 1 E 2 NESTE ARQUIVO (fonte de anexos
 * e titularidade por atribuição), bloco marcado "R-H rev2" dentro do callback.
 * A classificação de anexos funde o PAYLOAD com os CAMPOS DE ARQUIVO do registro
 * (contrato_social, certificacoes, documentacao_adicional) e atribui titularidade
 * declarada por arquivo (critério objetivo + sinal transcrito); documento de
 * empresa do grupo (Teksoar) vai para anexos.outras_empresas, nunca descartado.
 * Ver docs/REGISTRO_OPERACIONAL.md (seção R-H).
 *
 * PROTEÇÃO DA AURORA TRADING (t8zia1qyovt9cof) — INVIOLÁVEL.
 */

// ================= INICIO DO ARQUIVO — nenhuma declaração de topo usada pelo handler =================

// R-I (28/11/2026) — MARCA DE BOOT, PROVA DE DEPLOY (instrumentação de prova,
// não lógica de negócio): console.log em NÍVEL DE TOPO do arquivo — executa no
// boot da VM de carregamento, FORA de callback (permitido; callbacks de rota
// rodam em VM re-vinculada e não leem o topo — Fato 5 do Registro Operacional).
// A versão anterior (v0.0.271) NÃO tinha esta marca: se ela aparecer em execução
// após o deploy, prova que a versão nova está em execução.
console.log(
  '[LEADS_PUSH_RECEPTOR] carregado - versao R-I rev9 (TOKEN_DIAG temporario no caminho do 401)',
)

routerAdd('POST', '/backend/v1/leads/push', (e) => {
  // ===== INICIO DO CALLBACK (autossuficiente; nada fora dele é referenciado) =====
  try {
    const inicioMs = new Date().getTime()

    // ---------- CONSTANTES DO CALLBACK (antes de topo; mesmos valores das revs 5/6) ----------
    const PADRAO_PERGUNTA = /_\d+_\d+/
    const MIN_PERGUNTAS_FORMATO1_VALIDO = 20
    const CHAVES_FORMATO1 = ['dossie', 'cliente', 'secoes', 'anexos']

    // ---------- CORREÇÃO 1 — funções auxiliares AGORA DENTRO DO CALLBACK ----------
    const limparTexto = (s) => (s || '').toString().trim()

    // ---------- LEITURA DE CAMPO JSON (string, bytes ou objeto) ----------
    // Falha lança exceção; o chamador decide (falha fechada).
    const ehBytesJson = (v) => {
      if (typeof v.length === 'number') return true
      const chaves = Object.keys(v)
      if (chaves.length === 0) return false
      for (let i = 0; i < chaves.length; i++) {
        if (chaves[i] !== String(i)) return false
        const x = v[chaves[i]]
        if (typeof x !== 'number' || Math.floor(x) !== x || x < 0 || x > 255) return false
      }
      return true
    }
    const decodificarBytesJson = (v) => {
      const n = typeof v.length === 'number' ? v.length : Object.keys(v).length
      if (n < 1) throw new Error('bytes_vazios')
      let hex = ''
      for (let i = 0; i < n; i++) {
        const b = v[i]
        if (typeof b !== 'number' || Math.floor(b) !== b || b < 0 || b > 255) {
          throw new Error('byte_invalido')
        }
        const h = b.toString(16)
        hex += h.length < 2 ? '0' + h : h
      }
      return JSON.parse(decodeURIComponent(hex.replace(/(.{2})/g, '%$1')))
    }
    const lerJsonCampo = (rec, nome) => {
      const v = rec.get(nome)
      if (v === null || v === undefined || v === '') return null
      if (typeof v === 'string') return JSON.parse(v)
      if (typeof v !== 'object') throw new Error('tipo_inesperado:' + typeof v)
      if (ehBytesJson(v)) return decodificarBytesJson(v)
      return v
    }

    // Aurora: Formato 1 válido = 4 chaves + ≥20 seções no padrão _n_n.
    // FORMATO 1 Rev.2: seção no padrão pergunta_id composto (setor.secao.item)
    // TAMBÉM conta como pergunta válida; chaves de cabeçalho (instrumento_versao/
    // instrumento_hash) são metadados e nunca contam como seção. Dossiê legado
    // (padrão _n_n) continua válido — nada aqui reescreve dados armazenados.
    const CHAVES_CABECALHO_REV2 = ['instrumento_versao', 'instrumento_hash']
    const PADRAO_PERGUNTA_ID_REV2 = /^[^.]+\.[^.]+\.[^.]+$/
    const secoesFormato1Validas = (fc) => {
      if (!fc || typeof fc !== 'object' || Array.isArray(fc)) return false
      for (let i = 0; i < CHAVES_FORMATO1.length; i++) {
        if (!(CHAVES_FORMATO1[i] in fc)) return false
      }
      if (!fc.secoes || typeof fc.secoes !== 'object' || Array.isArray(fc.secoes)) return false
      const chavesSecoes = Object.keys(fc.secoes)
      let perguntas = 0
      for (let j = 0; j < chavesSecoes.length; j++) {
        const chaveS = chavesSecoes[j]
        if (CHAVES_CABECALHO_REV2.indexOf(chaveS) !== -1) continue // Rev.2: metadados
        if (PADRAO_PERGUNTA.test(chaveS) || PADRAO_PERGUNTA_ID_REV2.test(chaveS)) perguntas++
      }
      return perguntas >= MIN_PERGUNTAS_FORMATO1_VALIDO
    }

    // ---------- R-H rev2 (27/11/2026) — FONTES FUNDIDAS + TITULARIDADE POR ATRIBUIÇÃO ----------
    // CORREÇÃO 1 — FONTE DE ANEXOS: a classificação funde DUAS fontes:
    //   (a) grupos do payload (certificacoes, contrato_social, documentacao_adicional,
    //       demonstrativos, relatorios, complementares);
    //   (b) campos de arquivo do REGISTRO (contrato_social, certificacoes,
    //       documentacao_adicional) — nomes normalizados por listaNomesArquivoRH.
    //   Causa-raiz dos três slots nulos na lead de Indústria (6e8y7ju5owgfpsl): as
    //   rotinas varriam SOMENTE (a); os 11 arquivos reais viviam em (b).
    // CORREÇÃO 2 — TITULARIDADE POR ATRIBUIÇÃO (revoga a regra de exclusão): todo
    //   arquivo recebe titularidade declarada (anexos.titularidade) com critério
    //   objetivo + sinal TRANSCRITO; NENHUM arquivo é descartado; documento de uma
    //   empresa NUNCA preenche slot de dossiê de outra. Critérios:
    //     S1 — nome contém token da razao_social da lead → titular = lead;
    //     S2 — nome contém token de OUTRA empresa (≥4 letras, fora dos termos
    //          contábeis/societários e fora dos tokens da razao_social) → titular =
    //          essa empresa; NÃO entra em slot; vai para anexos.outras_empresas com
    //          vínculo declarado (Teksoar — empresa do mesmo grupo com participação
    //          de sócio, confirmado pelo titular em 27/11/2026);
    //     S3 — nome SEM sinal de empresa (ex.: "Balanço ECD 2025", "DRE ECD 2025")
    //          vindo de campo de arquivo do registro → titular = lead POR
    //          CO-PRESENÇA: está no MESMO campo (contrato_social) que os demais
    //          documentos cujo nome carrega a empresa da lead. Critério declarado
    //          aqui e no Registro Operacional (seção R-H);
    //     S4 — nome sem sinal de empresa vindo do payload do próprio push →
    //          titular = lead (o payload pertence à própria lead).
    //   Regras permanentes preservadas: vedado preencher slot vazio com documento
    //   análogo/substituto; vedado descartar documento por pertencer ao grupo.
    const TERMOS_CONTABEIS_SOCIETARIOS_RH = [
      'ltda',
      'limitada',
      'eireli',
      'epps',
      'sociedade',
      'anonima',
      'companhia',
      'empresa',
      'balanco',
      'balancos',
      'balancete',
      'balancetes',
      'balan',
      'dre',
      'ecd',
      'ecf',
      'efd',
      'sped',
      'dctf',
      'demonstracao',
      'demonstracoes',
      'demonstrativo',
      'demonstrativos',
      'financeiro',
      'financeira',
      'financeiros',
      'financeiras',
      'contabil',
      'contabeis',
      'contabilidade',
      'contrato',
      'contratual',
      'social',
      'consolidado',
      'consolidada',
      'consolidados',
      'consolidadas',
      'condensado',
      'condensada',
      'condensados',
      'condensadas',
      'certificacao',
      'certificacoes',
      'certificado',
      'certificados',
      'digital',
      'digitais',
      'documentacao',
      'adicional',
      'complementar',
      'complementares',
      'societario',
      'societaria',
      'alteracao',
      'alteracoes',
      'registro',
      'junta',
      'comercial',
      'receita',
      'federal',
      'anual',
      'exercicio',
      'relatorio',
      'relatorios',
      'gerencial',
      'gerenciais',
      'gestao',
      'tributario',
      'tributarios',
      'guia',
      'guias',
      'darf',
      'simples',
      'nacional',
      'nota',
      'notas',
      'fiscal',
      'fiscais',
      'faturamento',
      'folha',
      'pagamento',
      'ponto',
      'atestado',
      'capacidade',
      'tecnica',
      'tecnicas',
      'socio',
      'socios',
      'participacao',
      'participacoes',
      'cotas',
      'acoes',
      'capital',
      'subscricao',
      'pessoa',
      'juridica',
      'cnae',
      'inscricao',
      'estadual',
      'municipal',
      'ficha',
      'cadastral',
      'modelo',
      'mensal',
      'mensais',
      'trimestral',
      'patrimonial',
      'patrimonio',
      'resultado',
      'atos',
      'assembleia',
      'diretoria',
      'procuracao',
      'qualificacao',
      'responsabilidade',
      'administrador',
      'administradores',
      'consultoria',
      'assessoria',
      'engenharia',
      'servicos',
      'comercio',
      'industria',
      'distribuidora',
      'transportes',
      'construtora',
      'fluxo',
      'caixa',
      'conciliacao',
      'bancaria',
      'bancarias',
      'extrato',
      'extratos',
      'banco',
      'cnpj',
      'cpf',
      'comprovante',
      'declaracao',
      'declaracoes',
      'irpj',
      'irpf',
      'resumo',
      'planilha',
      'controle',
      'lancamento',
      'lancamentos',
      'lev levantamento',
      'levantamento',
      'encerramento',
      'pdf',
      'xlsx',
      'xls',
      'docx',
      'doc',
      'odt',
      'txt',
      'csv',
      'ods',
      'zip',
      'rar',
      'ofx',
      'xml',
      'jpg',
      'jpeg',
      'png',
    ]
    const tokensDeTextoRH = (texto) =>
      String(texto || '')
        .toLowerCase()
        .replace(/\.[a-z0-9]{2,5}$/, '')
        .split(/[^a-zà-ú0-9]+/)
    const tokenSignificativoRH = (t) =>
      t && t.length >= 4 && !/^[0-9]+$/.test(t) && TERMOS_CONTABEIS_SOCIETARIOS_RH.indexOf(t) === -1
    const listaNomesArquivoRH = (v) => {
      if (v === null || v === undefined || v === '') return []
      if (Array.isArray(v)) {
        const out = []
        for (let i = 0; i < v.length; i++) {
          const s = v[i]
          if (typeof s === 'string' && s.trim()) out.push(s.trim())
        }
        return out
      }
      if (typeof v === 'string') {
        const t = v.trim()
        if (!t) return []
        if (t.charAt(0) === '[') {
          try {
            const j = JSON.parse(t)
            if (Array.isArray(j)) return listaNomesArquivoRH(j)
          } catch (_) {}
        }
        return [t]
      }
      return []
    }
    const classificarAnexosFusionadoRH = (p, ctx) => {
      const anexos = {
        balanco_patrimonial: null,
        dre: null,
        fluxo_de_caixa: null,
        outras_empresas: null,
        titularidade: {},
      }
      const fora = []
      const vistos = {}
      const ctxObj = ctx && typeof ctx === 'object' ? ctx : {}
      const razaoTokens = []
      const toksRazao = tokensDeTextoRH(ctxObj.razao_social)
      for (let i = 0; i < toksRazao.length; i++) {
        const t = toksRazao[i]
        if (tokenSignificativoRH(t) && razaoTokens.indexOf(t) === -1) razaoTokens.push(t)
      }
      const atribuir = (nome, campoFonte) => {
        if (typeof nome !== 'string' || !nome || vistos[nome]) return
        vistos[nome] = true
        const toksNome = tokensDeTextoRH(nome)
        let outroToken = null
        let tokenProprio = false
        for (let i = 0; i < toksNome.length; i++) {
          const t = toksNome[i]
          if (!tokenSignificativoRH(t)) continue
          if (razaoTokens.indexOf(t) !== -1) {
            tokenProprio = true
            continue
          }
          outroToken = t
          break
        }
        const sinal =
          'arquivo="' +
          nome +
          '"; campo=' +
          campoFonte +
          '; tokens_razao_social=[' +
          razaoTokens.join(', ') +
          ']'
        if (outroToken) {
          anexos.titularidade[nome] = {
            titular: outroToken,
            outra_empresa: true,
            criterio: 'S2_nome_contem_token_de_outra_empresa',
            sinal: sinal + '; token_nao_vinculado="' + outroToken + '"',
            slot: null,
            vinculo:
              'empresa do mesmo grupo — participação de sócio (declarado pelo titular, 27/11/2026); arquivo PRESERVADO em área própria (anexos.outras_empresas); vedado usar em slot do dossiê da lead',
          }
          if (!anexos.outras_empresas) anexos.outras_empresas = []
          anexos.outras_empresas.push({
            arquivo: nome,
            empresa: outroToken,
            campo_fonte: campoFonte,
            criterio: 'S2_nome_contem_token_de_outra_empresa',
            sinal: sinal + '; token_nao_vinculado="' + outroToken + '"',
            vinculo: 'mesmo grupo — participação de sócio (declarado pelo titular)',
          })
          return
        }
        const criterio =
          campoFonte.indexOf('registro:') === 0
            ? tokenProprio
              ? 'S1_nome_contem_token_da_razao_social'
              : 'S3_copresenca_no_campo_do_registro'
            : tokenProprio
              ? 'S1_nome_contem_token_da_razao_social'
              : 'S4_payload_da_propria_lead'
        let slot = null
        if (/balanco|balancete|balan_o/i.test(nome)) slot = 'balanco_patrimonial'
        else if (/dre/i.test(nome)) slot = 'dre'
        else if (/fluxo/i.test(nome)) slot = 'fluxo_de_caixa'
        anexos.titularidade[nome] = {
          titular: 'lead',
          outra_empresa: false,
          criterio: criterio,
          sinal: sinal,
          slot: slot || 'sem_slot_canonico',
        }
        if (slot) {
          if (!anexos[slot]) anexos[slot] = []
          anexos[slot].push(nome)
        } else {
          fora.push(nome)
        }
      }
      const grupos = [
        'certificacoes',
        'contrato_social',
        'documentacao_adicional',
        'demonstrativos',
        'relatorios',
        'complementares',
      ]
      for (let g = 0; g < grupos.length; g++) {
        const arr = Array.isArray(p[grupos[g]]) ? p[grupos[g]] : []
        for (let k = 0; k < arr.length; k++) atribuir(arr[k], 'payload:' + grupos[g])
      }
      const camposArquivo = ['contrato_social', 'certificacoes', 'documentacao_adicional']
      for (let c = 0; c < camposArquivo.length; c++) {
        const nomes = listaNomesArquivoRH(ctxObj[camposArquivo[c]])
        for (let k = 0; k < nomes.length; k++) atribuir(nomes[k], 'registro:' + camposArquivo[c])
      }
      return { anexos: anexos, fora: fora }
    }
    // Compatibilidade de assinatura (payload apenas) — usada quando não há campos
    // de arquivo no contexto (mesma semântica da ponte).
    const classificarAnexosDoPayload = (p) => classificarAnexosFusionadoRH(p, {})

    // ---------- CÓPIA DA ROTINA DE CONVERSÃO (CORREÇÃO 3 — R-C rev5, autorização expressa do titular) ----------
    // CÓPIA de pocketbase/hooks/leads_ponte_formato1_e3a2.js — converterSiteParaFormato1
    // (callback do onRecordUpdateRequest, ~linhas 789-920 do arquivo original; base
    // v0.0.247 + correções rev.2 Etapas 1-4). VEDADO alterar o ORIGINAL nesta rodada;
    // apenas copiar. DÍVIDA ARQUITETURAL registrada: existem DUAS cópias da mesma
    // lógica; consolidação quando a plataforma permitir chamada entre hooks.
    // Regras transcritas (fidelidade auditável):
    //  (i)  mapeamento das seções: chaves de pergunta no padrão _\d+_\d+ do objeto
    //       respostas ANINHADO no payload; cada seção gravada como { resposta: valor };
    //       chaves de controle (sem o padrão) NÃO viram seção — lista de exclusão
    //       (cadastro, autorizacao_devolutiva, certificacoes, contrato_social,
    //       documentacao_adicional, respostas, metadados, consentimento_lgpd) cumprida
    //       por construção, nenhuma seção com chave puramente numérica;
    //  (ii) regra provada: os dados do CLIENTE vêm do REGISTRO gravado (ctx, lido de
    //       rec via lead já salva), NUNCA do payload — payload prevalece APENAS
    //       quando o campo estiver presente nele (p.X || ctx.X);
    //  (iii) proteção de Formato 1 válido: se o registro JÁ contém Formato 1 válido,
    //       a conversão NÃO executa (bloco de proteção do espelho, abaixo);
    //  (iv) ETAPA 2 — validação de conteúdo: seção com chave puramente numérica ou
    //       valor não-objeto é REJEITADA (a ponte original filtra; aqui o recorte por
    //       PADRAO_PERGUNTA já garante chaves não numéricas e empacotamento objeto);
    //  (v)  ETAPA 4 — anexos classificados do payload nos 3 slots canônicos
    //       (balanco_patrimonial, dre, fluxo_de_caixa); demais → anexos_fora;
    //  (vi) dossie.id e dossie.criado_em: nunca inventados — sem fonte, gravam NULO
    //       com marca de log e motivo.
    const converterPushParaFormato1 = (p, ctx) => {
      const str = (v) => (v === undefined || v === null || typeof v === 'object' ? '' : String(v))
      const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
      const meta = obj(p.metadados || p.meta)
      // (vi) dossie.id — cai para site_lead_id/lead_id; sem nenhuma fonte → nulo com marca.
      const dossieId = str(p.id_dossie || meta.dossie_id || ctx.site_lead_id || ctx.lead_id)
      if (!dossieId) {
        console.log(
          '[E3A2_PONTE_F1] dossie.id NULO — nenhuma fonte disponível (site_lead_id da coluna e id da lead ausentes) — lead=' +
            (ctx.lead_id || '(sem id)') +
            ' — gravado nulo (vedado inventar identificador).',
        )
      }
      const dossieCriadoEm = str(
        p.site_created || p.criado_em || p.created || ctx.site_created || ctx.created_registro,
      )
      if (!dossieCriadoEm) {
        console.log(
          '[E3A2_PONTE_F1] dossie.criado_em NULO — nenhuma fonte disponível (payload.created/site_created e created do registro ausentes) — lead=' +
            (ctx.lead_id || '(sem id)') +
            ' — gravado nulo (vedado inventar data).',
        )
      }
      // (i) Seções = chaves de pergunta _n_n do objeto respostas. Chaves de controle e
      // cadastro NÃO viram seção (lista de exclusão cumprida por construção).
      // FORMATO 1 Rev.2: instrumento_versao/instrumento_hash (cabeçalho do bloco
      // secoes, uma declaração única) e chaves de pergunta_id composto
      // (setor.secao.item) são lidos como metadados — nunca viram seção; dossiê
      // sem cabeçalho/pergunta_id é LEGADO, marcado a jusante em tempo de
      // leitura/compilação — o dados_completos armazenado NUNCA é reescrito
      // (Beatek legado/intocada, idempotência 0→1).
      const CHAVES_CABECALHO_REV2 = ['instrumento_versao', 'instrumento_hash']
      const PADRAO_PERGUNTA_ID_REV2 = /^[^.]+\.[^.]+\.[^.]+$/
      const secoes = {}
      const resp = obj(p.respostas)
      const chavesResp = Object.keys(resp)
      for (let r = 0; r < chavesResp.length; r++) {
        const k = chavesResp[r]
        if (CHAVES_CABECALHO_REV2.indexOf(k) !== -1) continue // Rev.2: metadados de cabeçalho
        if (!PADRAO_PERGUNTA.test(k) && !PADRAO_PERGUNTA_ID_REV2.test(k)) continue
        if (resp[k] === undefined || resp[k] === null) continue
        secoes[k] = { resposta: resp[k] }
      }
      if (Object.keys(secoes).length === 0) {
        return {
          ok: false,
          codigo_erro: 'FORMATO1_SECOES_VAZIAS',
          motivo: 'Payload sem nenhuma seção de pergunta no padrão _n_n.',
        }
      }
      // (iv) ETAPA 2 — validação de conteúdo (chave puramente numérica / valor não-objeto).
      let rejeitadasNumerica = 0
      let rejeitadasNaoObjeto = 0
      const chavesSec = Object.keys(secoes)
      for (let v = 0; v < chavesSec.length; v++) {
        const chaveV = chavesSec[v]
        if (/^\d+$/.test(chaveV)) {
          delete secoes[chaveV]
          rejeitadasNumerica++
          continue
        }
        const valV = secoes[chaveV]
        if (
          valV === null ||
          valV === undefined ||
          typeof valV !== 'object' ||
          Array.isArray(valV)
        ) {
          delete secoes[chaveV]
          rejeitadasNaoObjeto++
          continue
        }
      }
      if (Object.keys(secoes).length === 0) {
        return {
          ok: false,
          codigo_erro: 'FORMATO1_SECOES_INVALIDAS',
          motivo:
            'Validação de conteúdo das seções falhou — nenhuma seção válida no padrão de pergunta (_n_n). Rejeitadas por chave puramente numérica: ' +
            rejeitadasNumerica +
            '; por valor não-objeto: ' +
            rejeitadasNaoObjeto +
            '.',
        }
      }
      // (v) ETAPA 4 — anexos FUSÃO R-H rev2: payload + campos de arquivo do
      // registro (ctx carrega contrato_social, certificacoes e
      // documentacao_adicional lidos do registro gravado). Ver bloco R-H acima.
      const classificacaoRH = classificarAnexosFusionadoRH(p, ctx)
      const anexos = classificacaoRH.anexos
      const fora = classificacaoRH.fora
      // FORMATO 1 Rev.2: cabeçalho (instrumento_versao + instrumento_hash)
      // transportado UMA vez no nível do objeto formato1 — fonte: chave de topo
      // do payload ou dentro do bloco secoes. Ausente ⇒ dossiê legado (sem
      // invenção de versão/hash; nada reescreve dados armazenados).
      const secoesPayloadRev2 = p.secoes && typeof p.secoes === 'object' ? p.secoes : {}
      const instrumentoVersaoRev2 =
        (typeof p.instrumento_versao === 'string' && p.instrumento_versao.trim() !== ''
          ? p.instrumento_versao.trim()
          : undefined) ||
        (typeof secoesPayloadRev2.instrumento_versao === 'string' &&
        secoesPayloadRev2.instrumento_versao.trim() !== ''
          ? secoesPayloadRev2.instrumento_versao.trim()
          : undefined)
      const instrumentoHashRev2 =
        (typeof p.instrumento_hash === 'string' && p.instrumento_hash.trim() !== ''
          ? p.instrumento_hash.trim()
          : undefined) ||
        (typeof secoesPayloadRev2.instrumento_hash === 'string' &&
        secoesPayloadRev2.instrumento_hash.trim() !== ''
          ? secoesPayloadRev2.instrumento_hash.trim()
          : undefined)
      const formato1Rev2 = {
        dossie: {
          id: dossieId,
          protocolo: str(p.protocolo || meta.protocolo || ctx.protocolo),
          criado_em: dossieCriadoEm || null,
          formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
        },
        // (ii) cliente: REGISTRO gravado prevalece sobre o payload — o payload é
        // consultado APENAS quando o campo estiver presente nele (p.X || ctx.X).
        cliente: {
          razao_social: str(p.razao_social || ctx.razao_social),
          cnpj: str(p.cnpj || ctx.cnpj),
          respondente: str(p.nome_completo || p.responsavel_envio || ctx.nome_completo),
          cargo: str(p.cargo || ctx.cargo),
          email: str(p.email || ctx.email),
          whatsapp: str(p.whatsapp || ctx.whatsapp),
          setor: str(p.setor || ctx.setor),
          segmento: str(p.segmento || ctx.segmento),
          autorizacao_devolutiva: str(p.autorizacao_devolutiva || ctx.autorizacao_devolutiva),
          formato_interesse: str(p.formato_interesse || ctx.formato_interesse),
          versao_questionario: str(p.versao_questionario || meta.versao_questionario || 'V7.2'),
        },
        secoes: secoes,
        anexos: anexos,
      }
      if (instrumentoVersaoRev2 || instrumentoHashRev2) {
        formato1Rev2.instrumento_versao = instrumentoVersaoRev2 || null
        formato1Rev2.instrumento_hash = instrumentoHashRev2 || null
      }
      return { ok: true, formato1: formato1Rev2, anexos_fora: fora }
    }

    // ---------- AUTENTICAÇÃO (401 antes de ler o corpo) ----------
    // TOKEN_DIAG (TEMPORÁRIO — remover numa rodada futura): a LEITURA das fontes
    // foi movida para ANTES da checagem do segredo para alimentar o log de
    // diagnóstico no caminho do 401. A VALIDAÇÃO abaixo é idêntica à de sempre:
    // mesma concatenação (Authorization + X-Site-Token + query), mesma ordem,
    // mesmos regexes, mesma comparação — nenhum comportamento muda.
    let authRawDiag = ''
    let siteTokHeaderDiag = ''
    let xSitePushPresenteDiag = false
    let queryTokenDiag = ''
    try {
      const hs = e.request.headers
      if (hs) {
        authRawDiag = '' + (hs['Authorization'] || hs['authorization'] || '')
        siteTokHeaderDiag = '' + (hs['X-Site-Token'] || hs['x-site-token'] || '')
        xSitePushPresenteDiag = Boolean(hs['X-Site-Push-Token'] || hs['x-site-push-token'])
      }
    } catch (_) {}
    try {
      const info = e.requestInfo()
      if (info && info.query) {
        queryTokenDiag = '' + (info.query['token'] || '')
      }
    } catch (_) {}
    const authHeader = authRawDiag + ' ' + siteTokHeaderDiag + ' ' + queryTokenDiag

    let tokenRecebido = ''
    const mBearer = authHeader.match(/(?:Bearer|Token|Key)\s+([^\s"']+)/i)
    if (mBearer && mBearer[1]) {
      tokenRecebido = mBearer[1]
    } else {
      const mRaw = authHeader.trim().match(/^([^\s]+)\s*$/)
      if (mRaw && mRaw[1]) tokenRecebido = mRaw[1]
    }

    // TOKEN_DIAG (TEMPORÁRIO — remover junto com os logs abaixo): classificação
    // da fonte do token recebido, somente para o log — nunca usada na validação.
    const prefixoTokenDiag = (t) => {
      const s = String(t || '')
      return s ? s.slice(0, 8) : 'VAZIO'
    }
    const fonteTokenDiag = (token, authRaw, siteTok, qTok, veioDeBearer) => {
      const t = String(token || '').trim()
      if (!t) return 'nenhuma'
      const authSemScheme = String(authRaw || '')
        .replace(/^\s*(?:Bearer|Token|Key)\s+/i, '')
        .trim()
      if (authSemScheme === t) return 'authorization_bearer'
      if (String(siteTok || '').trim() === t) return 'x-site-token'
      if (String(qTok || '').trim() === t) return 'query'
      if (veioDeBearer) return 'authorization_bearer_concatenado'
      return 'nenhuma'
    }
    const linhaTokenDiag = (codigo401) => {
      return (
        '[LEADS_PUSH] TOKEN_DIAG 401 ' +
        codigo401 +
        ' recebido_prefixo=' +
        prefixoTokenDiag(tokenRecebido) +
        ' recebido_len=' +
        String(tokenRecebido || '').length +
        ' esperado_prefixo=' +
        (tokenEsperadoDiag ? String(tokenEsperadoDiag).slice(0, 8) : 'SEGREDO_VAZIO') +
        ' esperado_len=' +
        String(tokenEsperadoDiag || '').length +
        ' fonte=' +
        fonteTokenDiag(
          tokenRecebido,
          authRawDiag,
          siteTokHeaderDiag,
          queryTokenDiag,
          Boolean(mBearer && mBearer[1]),
        ) +
        ' x_site_push_token_header_presente=' +
        (xSitePushPresenteDiag ? 'true' : 'false')
      )
    }

    let tokenEsperadoDiag = $os.getenv('SITE_PUSH_TOKEN') || ''
    if (!tokenEsperadoDiag) {
      try {
        tokenEsperadoDiag = $secrets.get('SITE_PUSH_TOKEN') || ''
      } catch (_) {}
    }
    if (!tokenEsperadoDiag) {
      console.log(linhaTokenDiag('credencial_ausente'))
      $app
        .logger()
        .error('[LEADS_PUSH] resultado_b — SITE_PUSH_TOKEN ausente — endpoint indisponível')
      return e.json(401, { success: false, message: 'credencial_ausente' })
    }
    const tokenEsperado = tokenEsperadoDiag
    if (!limparTexto(tokenRecebido) || limparTexto(tokenRecebido) !== limparTexto(tokenEsperado)) {
      console.log(linhaTokenDiag('credencial_invalida'))
      $app.logger().warn('[LEADS_PUSH] resultado_b — token ausente ou inválido')
      return e.json(401, { success: false, message: 'credencial_invalida' })
    }

    // ---------- CORPO ----------
    let corpo = null
    try {
      const info = e.requestInfo()
      corpo = info && info.body ? info.body : null
    } catch (_) {}
    if (!corpo || typeof corpo !== 'object') {
      try {
        corpo = JSON.parse((e.request.body || '').toString())
      } catch (_) {}
    }
    if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
      return e.json(400, { success: false, message: 'corpo_invalido' })
    }

    // ---------- VALIDAÇÕES OBRIGATÓRIAS ----------
    const siteId = (corpo.id || corpo.site_lead_id || '').toString().trim()
    if (!siteId) {
      return e.json(400, { success: false, message: 'id_obrigatorio' })
    }

    const itemRespostas = corpo.respostas
    if (!itemRespostas || typeof itemRespostas !== 'object' || Array.isArray(itemRespostas)) {
      return e.json(400, {
        success: false,
        message: 'respostas_invalidas',
        detalhe: 'respostas deve chegar como objeto JSON já decodificado (nunca texto)',
      })
    }

    // ---------- IDEMPOTÊNCIA POR site id ----------
    let localRecord = null
    try {
      localRecord = $app.findFirstRecordByData('leads', 'site_lead_id', siteId)
    } catch (_) {
      localRecord = null
    }
    const isNew = !localRecord

    let atualRespostas = null
    let atualDados = null
    let protegido = false
    if (!isNew) {
      try {
        atualRespostas = lerJsonCampo(localRecord, 'respostas')
        atualDados = lerJsonCampo(localRecord, 'dados_completos')
        protegido = secoesFormato1Validas(atualDados)
      } catch (errLeitura) {
        // Falha fechada: se o estado atual não pode ser lido, o espelho NÃO é tocado.
        protegido = true
        console.log(
          '[LEADS_PUSH] leitura do estado atual falhou — espelho protegido (falha fechada): lead=' +
            localRecord.id +
            ' — ' +
            ((errLeitura && errLeitura.message) || String(errLeitura)),
        )
      }
    }
    // Comparável com o que o receptor grava: payload dentro do espelho e respostas.
    const dadosComparaveis =
      atualDados && typeof atualDados === 'object' && atualDados.payload !== undefined
        ? atualDados.payload
        : null
    const mesmoConteudo =
      !isNew &&
      JSON.stringify(atualRespostas === undefined ? null : atualRespostas) ===
        JSON.stringify(itemRespostas) &&
      JSON.stringify(dadosComparaveis) ===
        JSON.stringify(corpo.dados_completos === undefined ? null : corpo.dados_completos)

    // ---------- CORREÇÃO 3 (iii) — PROTEÇÃO DE FORMATO 1 VÁLIDO (a conversão NÃO executa) ----------
    // R-N (29/11/2026): a exceção de proteção temporária da R-J rev2 (condição dupla
    // lead 6e8y7ju5owgfpsl + três slots de anexos nulos, dívida E4) foi REVERTIDA
    // integralmente — a proteção do Formato 1 válido volta a ser ABSOLUTA.
    if (!isNew && protegido) {
      console.log('[LEADS_PUSH] Formato 1 válido (proteção): nada escrito — lead=' + localRecord.id)
      return e.json(200, {
        success: true,
        duplicado: mesmoConteudo,
        criado: false,
        atualizado: false,
        espelho_protegido: true,
        gravado: false,
        conversao_executada: false,
        leadId: localRecord.id,
      })
    }

    // ---------- CORREÇÃO 2 — VERSIONAMENTO, DENTRO DO CALLBACK ----------
    // Trecho: deste comentário até o fim do bloco try/catch abaixo (versão prévia em
    // dossies_versoes ANTES de sobrescrever espelho/respostas de uma lead existente).
    // Comportamento: busca a última versão (findRecordsByFilter -versao, limit 1),
    // próxima = última+1, new Record + $app.save com motivo 'push_site'; em falha,
    // ABORTA a gravação principal com 500 falha_ao_versionar (código próprio) — a
    // lead NÃO é apagada e nenhuma escrita parcial acontece.
    if (!isNew && !protegido && !mesmoConteudo) {
      const snapshotPush = {}
      if (atualRespostas !== null && atualRespostas !== undefined) {
        snapshotPush.respostas = atualRespostas
      }
      if (atualDados !== null && atualDados !== undefined) {
        snapshotPush.dados_completos = atualDados
      }
      try {
        // findFirstRecordByFilter NÃO aceita sort na JSVM — findRecordsByFilter
        // com '-versao', limit 1 (a chamada anterior podia quebrar o versionamento).
        let ultimaVersaoPush = null
        try {
          const versoesAnteriores = $app.findRecordsByFilter(
            'dossies_versoes',
            'lead = {:lead}',
            '-versao',
            1,
            0,
            { lead: localRecord.id },
          )
          ultimaVersaoPush =
            versoesAnteriores && versoesAnteriores.length > 0 ? versoesAnteriores[0] : null
        } catch (_) {}
        const proximaVersaoPush = ultimaVersaoPush
          ? Number(ultimaVersaoPush.getInt('versao') || 0) + 1
          : 1
        const colVersPush = $app.findCollectionByNameOrId('dossies_versoes')
        const regVersPush = new Record(colVersPush)
        regVersPush.set('lead', localRecord.id)
        regVersPush.set('versao', proximaVersaoPush)
        regVersPush.set('dados_entrada', snapshotPush)
        regVersPush.set('motivo', 'push_site')
        $app.save(regVersPush)
        console.log('[LEADS_PUSH] versão prévia criada: ' + proximaVersaoPush)
      } catch (errVers) {
        // C2 falha fechada: sem cópia da versão anterior, NÃO sobrescreve.
        // CORREÇÃO 4 (b) — falha ANTES da gravação, com a causa nomeada.
        console.log(
          '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao — falha ao versionar (gravação abortada): ' +
            ((errVers && errVers.message) || String(errVers)),
        )
        return e.json(500, {
          success: false,
          message: 'falha_ao_versionar',
          detalhe: (errVers && errVers.message) || String(errVers),
        })
      }
    }

    // ---------- GRAVAÇÃO ----------
    const leadsCol = $app.findCollectionByNameOrId('leads')
    const rec = isNew ? new Record(leadsCol) : localRecord
    const cad = corpo.cadastro || {}
    const brutoRecebido = corpo.dados_completos
      ? {
          protocolo: corpo.protocolo || '#VM-' + siteId,
          recebido_em: new Date().toISOString(),
          via: 'push_site',
          payload: corpo.dados_completos,
          respostas: itemRespostas,
        }
      : {
          protocolo: corpo.protocolo || '#VM-' + siteId,
          respostas: itemRespostas,
          via: 'push_site',
        }

    rec.set('site_lead_id', siteId)
    if (isNew) {
      rec.set('status', (corpo.status || 'novo').toString().toLowerCase())
    }
    // C1 — campo AUSENTE no corpo não altera o valor existente (na criação grava o que veio).
    const gravarSePresente = (campo, valor, presenteNoCorpo) => {
      if (isNew || presenteNoCorpo) rec.set(campo, valor)
    }
    gravarSePresente(
      'autorizacao_devolutiva',
      corpo.autorizacao_devolutiva || '',
      corpo.autorizacao_devolutiva !== undefined,
    )
    gravarSePresente(
      'formato_interesse',
      corpo.formato_interesse || '',
      corpo.formato_interesse !== undefined,
    )
    gravarSePresente(
      'nome_completo',
      corpo.nome_completo || corpo.respondente || cad.nomeCompleto || cad.nome || '',
      corpo.nome_completo !== undefined ||
        corpo.respondente !== undefined ||
        cad.nomeCompleto !== undefined ||
        cad.nome !== undefined,
    )
    gravarSePresente(
      'razao_social',
      corpo.razao_social || cad.empresa || cad.razao_social || '',
      corpo.razao_social !== undefined ||
        cad.empresa !== undefined ||
        cad.razao_social !== undefined,
    )
    gravarSePresente(
      'cnpj',
      corpo.cnpj || cad.cnpj || '',
      corpo.cnpj !== undefined || cad.cnpj !== undefined,
    )
    gravarSePresente(
      'cargo',
      corpo.cargo || cad.cargo || '',
      corpo.cargo !== undefined || cad.cargo !== undefined,
    )
    gravarSePresente(
      'email',
      corpo.email || corpo.email_corporativo || cad.email || cad.emailCorporativo || '',
      corpo.email !== undefined ||
        corpo.email_corporativo !== undefined ||
        cad.email !== undefined ||
        cad.emailCorporativo !== undefined,
    )
    gravarSePresente(
      'whatsapp',
      corpo.whatsapp || cad.whatsapp || cad.telefone || '',
      corpo.whatsapp !== undefined || cad.whatsapp !== undefined || cad.telefone !== undefined,
    )
    gravarSePresente('setor', corpo.setor || '', corpo.setor !== undefined)
    gravarSePresente('segmento', corpo.segmento || '', corpo.segmento !== undefined)
    gravarSePresente(
      'faturamento_mensal',
      corpo.faturamento_mensal || cad.faturamento || '',
      corpo.faturamento_mensal !== undefined || cad.faturamento !== undefined,
    )
    gravarSePresente(
      'plano_interesse',
      corpo.plano_interesse || '',
      corpo.plano_interesse !== undefined,
    )
    gravarSePresente(
      'responsavel_envio',
      corpo.responsavel_envio || cad.nomeCompleto || '',
      corpo.responsavel_envio !== undefined || cad.nomeCompleto !== undefined,
    )
    if (corpo.membro_fundador !== undefined) {
      rec.set('membro_fundador', Boolean(corpo.membro_fundador))
    }
    if (isNew) {
      rec.set('origem', corpo.origem || 'Site Institucional')
      rec.set('origem_tipo', corpo.origem_tipo || corpo.origemTipo || 'site')
      if (corpo.origem_parceiro) rec.set('origem_parceiro', corpo.origem_parceiro)
      if (corpo.parceiro_email) rec.set('parceiro_email', corpo.parceiro_email)
      // FECHAMENTO DE BRECHA (Fase 2-A): lead criada por push nasce no MESMO padrão
      // de pagamento das leads do App — aguardando o comprovante do diagnóstico
      // estratégico (R$ 290; decisão comercial do titular — o valor é constante do
      // App, VALOR_DIAGNOSTICO, não há campo de valor gravado por lead). Em
      // ATUALIZAÇÕES de lead existente, NENHUM campo de pagamento é tocado (regra
      // C1: campo ausente no corpo não altera o valor existente — por construção,
      // este bloco só roda quando isNew).
      if (!corpo.pagamento_status) {
        rec.set('pagamento_status', 'aguardando_comprovante')
      }
    }

    // ---------- CORREÇÃO 3 — PONTE/CONVERSÃO INLINE (status 'novo' + sem Formato 1 válido) ----------
    let dadosFinal = JSON.stringify(brutoRecebido)
    let respostasFinal = JSON.stringify(itemRespostas)
    let ponte = { executada: false }
    if (!protegido && String(rec.get('status') || '') === 'novo') {
      const tPonte = new Date().getTime()
      ponte = { executada: true, ok: false }
      try {
        const dcCorpo =
          corpo.dados_completos &&
          typeof corpo.dados_completos === 'object' &&
          !Array.isArray(corpo.dados_completos)
            ? corpo.dados_completos
            : {}
        const pBody = Object.assign({}, dcCorpo, {
          respostas: itemRespostas,
          protocolo: corpo.protocolo || '#VM-' + siteId,
        })
        // (ii) ctx lido do REGISTRO gravado (rec) — payload prevalece apenas se presente.
        const ctxP = {
          lead_id: rec.id,
          site_lead_id: siteId,
          protocolo: String(rec.get('protocolo') || ''),
          site_created: String(rec.get('site_created') || corpo.created || ''),
          created_registro: String(rec.get('created') || ''),
          formato_interesse: String(rec.get('formato_interesse') || ''),
          razao_social: String(rec.get('razao_social') || ''),
          cnpj: String(rec.get('cnpj') || ''),
          nome_completo: String(rec.get('nome_completo') || ''),
          cargo: String(rec.get('cargo') || ''),
          email: String(rec.get('email') || ''),
          whatsapp: String(rec.get('whatsapp') || ''),
          setor: String(rec.get('setor') || ''),
          segmento: String(rec.get('segmento') || ''),
          autorizacao_devolutiva: String(rec.get('autorizacao_devolutiva') || ''),
          // R-H rev2 — campos de arquivo do registro como FONTE de anexos.
          contrato_social: rec.get('contrato_social'),
          certificacoes: rec.get('certificacoes'),
          documentacao_adicional: rec.get('documentacao_adicional'),
        }
        const conv = converterPushParaFormato1(pBody, ctxP)
        if (conv.ok && secoesFormato1Validas(conv.formato1)) {
          dadosFinal = JSON.stringify(conv.formato1)
          // Bruto preservado em respostas.payload_original_site (mesma regra da ponte).
          respostasFinal = JSON.stringify(
            Object.assign({}, itemRespostas, { payload_original_site: brutoRecebido }),
          )
          rec.set('origem', 'convertido')
          ponte.ok = true
          ponte.secoes = Object.keys(conv.formato1.secoes).length
          ponte.anexos_fora = conv.anexos_fora.length
        } else {
          ponte.codigo_erro = conv.codigo_erro || 'FORMATO1_INCOMPLETO'
          ponte.motivo =
            conv.motivo || 'Formato 1 não atingiu o critério de 4 chaves + ≥20 seções _n_n'
        }
      } catch (errPonte) {
        // CORREÇÃO 4 (c) — gravação concluída com falha POSTERIOR na conversão:
        // espelho bruto é gravado, causa nomeada vai na resposta (nunca reverte).
        ponte.codigo_erro = 'EXCECAO_PONTE'
        ponte.motivo = (errPonte && errPonte.message) || String(errPonte)
        ponte.espelho_bruto_gravado = true
      }
      ponte.duracao_ms = new Date().getTime() - tPonte
      console.log(
        '[E3A2_PONTE_F1] ponte inline no receptor: lead=' +
          rec.id +
          ' ok=' +
          ponte.ok +
          ' codigo=' +
          (ponte.codigo_erro || '-') +
          ' duracao_ms=' +
          ponte.duracao_ms,
      )
    }

    // ---------- ESPELHO (apenas quando o Formato 1 não é válido — proteção absoluta R-N) ----------
    if (!protegido) {
      // C1b — protocolo ausente no corpo NÃO sobrescreve o protocolo existente.
      gravarSePresente(
        'protocolo',
        corpo.protocolo || '#VM-' + siteId,
        corpo.protocolo !== undefined,
      )
      rec.set('dados_completos', dadosFinal)
      rec.set('respostas', respostasFinal)
      gravarSePresente('site_created', corpo.created || '', corpo.created !== undefined)
      gravarSePresente('site_updated', corpo.updated || '', corpo.updated !== undefined)
      rec.set('synced_at', new Date().toISOString())
    }

    try {
      $app.save(rec)
    } catch (errSave) {
      // CORREÇÃO 4 (b) — falha ANTES da gravação (a gravação NÃO aconteceu), causa nomeada.
      console.log(
        '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao — falha ao gravar lead: ' +
          errSave.message,
      )
      return e.json(500, { success: false, message: 'falha_ao_gravar', detalhe: errSave.message })
    }

    const fimMs = new Date().getTime()
    // CORREÇÃO 4 (a) — SUCESSO: criado/atualizado + versão gerada + estado da ponte.
    if (ponte.executada && !ponte.ok) {
      // CORREÇÃO 4 (c) — gravação concluída com falha POSTERIOR na conversão:
      // espelho gravado, causa nomeada, confirmação explícita.
      console.log(
        '[LEADS_PUSH] resultado_c_gravacao_concluida_falha_conversao — lead=' +
          rec.id +
          ' causa=' +
          (ponte.codigo_erro || '-') +
          ' espelho_gravado=true',
      )
    } else {
      console.log(
        '[LEADS_PUSH] resultado_a_sucesso — ' +
          (isNew ? 'criada' : 'atualizada') +
          ' lead=' +
          rec.id +
          ' siteId=' +
          siteId +
          ' protegido=' +
          protegido +
          ' tempoMs=' +
          (fimMs - inicioMs),
      )
      console.log(
        '[LEADS_PUSH] grava_concluida — lead=' + rec.id + ' tempoMs=' + (fimMs - inicioMs),
      )
    }
    return e.json(200, {
      success: true,
      criado: isNew,
      atualizado: !isNew,
      duplicado: false,
      espelho_protegido: protegido,
      espelho_gravado: true,
      conversao_executada: ponte.executada,
      conversao_ok: ponte.ok === true,
      conversao_codigo_erro: ponte.executada && !ponte.ok ? ponte.codigo_erro || '-' : null,
      leadId: rec.id,
      tempo_ms: fimMs - inicioMs,
      ponte: ponte,
    })
  } catch (err) {
    // CORREÇÃO 4 (b) — handler executou e falhou ANTES da gravação: erro literal,
    // sem máscara. Marca de log própria.
    console.log(
      '[LEADS_PUSH] resultado_b_falha_antes_da_gravacao — ' +
        (err && err.message ? err.message : String(err)),
    )
    return e.json(500, {
      success: false,
      message: 'falha_antes_da_gravacao',
      erro_literal: err && err.message ? err.message : String(err),
    })
  }
  // ===== FIM DO CALLBACK (tudo acima é escopo local do callback; nada de topo) =====
})
// ================= FIM DO ARQUIVO — nenhuma declaração de topo além do routerAdd =================
