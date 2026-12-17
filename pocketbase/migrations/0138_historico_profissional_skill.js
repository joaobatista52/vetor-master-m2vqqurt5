/// <reference path="../pb_data/types.d.ts" />
// 0138 — Alinhamento V7.5 parte 3 de 3: grava a skill 'Histórico Profissional'
// (documento 'Histórico Profissional Detalhado - JBP - 05mai26') com o conteúdo
// integral do DOCX enviado pelo titular (fonte de verdade). Data do documento:
// 05/05/26. NÃO desativa skill nenhuma: a base vai a 11 registros com esta nova,
// e as 10 anteriores (3 do Chat 1, 3 do Chat 2 e 4 pré-existentes) permanecem
// INALTERADAS. Arquivo ÚNICO: conteúdo inline no corpo/callback, sem
// import/require entre migrations (não funciona na JSVM do PocketBase) e sem
// crases/${ no conteúdo. Idempotente: upsert por slug (slug é UNIQUE).

const COLECAO = 'skills'

const HISTORICO_PROFISSIONAL_JBP = {
  slug: 'historico-profissional-jbp-05mai26',
  nome: 'Histórico Profissional Detalhado de João Batista de Paula (05/05/26)',
  versao: '05/05/26',
  dataDocumento: '2026-05-05',
  descricao:
    'Histórico Profissional Detalhado de João Batista de Paula (05/05/26) — perfil C-Level: formação acadêmica, 19 experiências profissionais de 1967 a hoje (Huawei, QG Assist, OtorrinoDF, APC, GEOCORP, Sainte Marie, DGT, Gocil, Modulare, Grupo União, Origene, Sab Company, Coimex, Acesita, Mannesmann, ICLA, Inafer, Método, TV Globo, Lorenzetti, UNIBANCO), habilidades, realizações, certificações e reconhecimentos.',
  prompts: [
    { id: 'S1', titulo: '1. Formação Acadêmica (inclui cursos complementares)' },
    { id: 'S2', titulo: '2. Experiências Profissionais (19 cargos, 1967 a hoje)' },
    { id: 'S3', titulo: '3. Habilidades e Competências' },
    { id: 'S4', titulo: '4. Projetos e Realizações' },
    { id: 'S5', titulo: '5. Certificações e Reconhecimentos' },
  ],
  corpo:
    'João Batista de Paula\n\n' +
    'CEO | Presidente | Conselheiro Administrativo | Conselheiro Consultivo | Expert em M&A e Inovação | Líder em Desenvolvimento de Negócios | Planejamento Estratégico | Mentoring | Palestrante\n\n' +
    'Elevando Negócios a Novos Patamares: Liderança Estratégica, Crescimento Acelerado e Inovação Disruptiva\n\n' +
    'Contato\n\n' +
    '+55 11 99954-5600\n' +
    'joao.batista@vetormaster.com.br\n' +
    'linkedin.com/in/joaobatistadepaula\n\n' +
    'Histórico Profissional Detalhado de João Batista\n\n' +
    'João Batista de Paula é um executivo C-Level com mais de 40 anos de experiência comprovada em liderança e gestão, atuando em empresas nacionais e multinacionais. Sua trajetória é marcada por um foco em resultados exponenciais, construção de equipes de alto desempenho e cultura de excelência operacional. Ele é reconhecido por sua expertise em diversas áreas estratégicas, incluindo Planejamento Estratégico, Desenvolvimento de Novos Negócios, Comércio Internacional, Reestruturação Organizacional, Fusões e Aquisições (M&A), Gestão de Mudanças, Governança Corporativa e Sucessão em Empresas Familiares.\n\n' +
    '1. Formação Acadêmica\n\n' +
    'João Batista possui uma sólida formação acadêmica que complementa sua vasta experiência executiva:\n\n' +
    '- Mestrado em Finanças e Controladoria — Instituição: Universidade de São Paulo (USP) — Período: 1976 - 1977 (CVJB Versão Original, Formação Acadêmica) — Área de especialização: Estratégia de Negócios, planejamento estratégico, finanças e controladoria (JBP - Currículo - LinkedIn, Formação acadêmica)\n' +
    '- MBA em Gestão Empresarial — Instituição: Fundação Getúlio Vargas (FGV) (João Batista de Paula - Novo Currículo, Formação Acadêmica)\n' +
    '- MBA em Planejamento Estratégico — Instituição: Fundação Getúlio Vargas (FGV) — Período: 2010 - 2013 (JBP - Currículo - LinkedIn, Formação acadêmica) (João Batista de Paula - Novo Currículo, Formação Acadêmica)\n' +
    '- Graduação em Administração de Empresas — Instituição: Universidade Capital — Período: 1971 - 1974 (CVJB Versão Original, Formação Acadêmica) — Área de especialização: Econômico/Financeiro e Controladoria (JBP - Currículo - LinkedIn, Formação acadêmica)\n' +
    '- Técnico em Contabilidade — Instituição: Fundação Escola de Comércio Álvares Penteado (FECAP) — Período: 1967 - 1969 (CVJB Versão Original, Formação Acadêmica)\n\n' +
    'Outros Cursos e Treinamentos Complementares: João Batista também aprimorou suas qualificações com cursos especializados, incluindo:\n\n' +
    '- Planejamento Tributário (Price WaterhouseCoopers) (João Batista de Paula - Novo Currículo, Formação Complementar; CVJB Versão Original, Outros Cursos)\n' +
    '- Planejamento Estratégico com BSC - Balanced Scorecard Collaborative Kaplan & Norton (João Batista de Paula - Novo Currículo, Formação Complementar; CVJB Versão Original, Outros Cursos)\n' +
    '- Estratégia e Planejamento Empresarial (Fundação Getúlio Vargas) (CVJB Versão Original, Outros Cursos)\n' +
    '- Desdobramento do TQC (Fundação Christiano Ottoni) (CVJB Versão Original, Outros Cursos)\n' +
    '- TQC - Total Quality Control (Fundação Christiano Ottoni) (CVJB Versão Original, Outros Cursos)\n' +
    '- Correção Monetária Integral (Trevisan) (CVJB Versão Original, Outros Cursos)\n' +
    '- Aquisição de Empresas (Case) (CVJB Versão Original, Outros Cursos)\n' +
    '- Imposto de Renda (Price Waterhouse) (CVJB Versão Original, Outros Cursos)\n' +
    '- Contabilidade Superior (Price Waterhouse) (CVJB Versão Original, Outros Cursos)\n' +
    '- Negociação com Bancos (Tsukamoto Associados) (CVJB Versão Original, Outros Cursos)\n' +
    '- Administração Financeira (Fundação Getúlio Vargas) (CVJB Versão Original, Outros Cursos)\n' +
    '- Orçamento Empresarial (IOPEC) (CVJB Versão Original, Outros Cursos)\n' +
    '- Planejamento e Controle Financeiro (Tsukamoto Associados) (CVJB Versão Original, Outros Cursos)\n' +
    '- Incentivos a Exportação (Centro de Treinamento Empresarial) (CVJB Versão Original, Outros Cursos)\n' +
    '- Masterizando o ChatGPT (João Batista de Paula - Novo Currículo, Formação Complementar)\n' +
    '- Masterizando a IA Generativa\n' +
    '- Gestão com IA\n' +
    '- Marketing com IA\n\n' +
    '2. Experiências Profissionais\n\n' +
    'Com uma carreira que abrange cargos de Gerência (10 anos), Diretoria (15 anos) e Presidência (25 anos), João Batista atuou em diversos segmentos, incluindo industrial, comércio internacional e nacional e de serviços, desenvolvendo uma visão empreendedora.\n\n' +
    '- Conselheiro Consultivo | HUAWEI do Brasil Telecomunicações Ltda. — Período: Abril de 2018 - Presente (7 anos e 5 meses) — Local: São Paulo, Brasil. Responsabilidades e Conquistas: Assessoria estratégica na estruturação de operações de importação no Brasil, garantindo conformidade legal e eficiência fiscal. Expertise em Planejamento Fiscal e Tributário, otimizando processos e reduzindo custos operacionais. Estruturação de operações de importação com incentivos fiscais, maximizando benefícios e competitividade. Interface com escritórios de advocacia e elaboração de documentos fiscais complexos. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- CEO | QG Assist - Estratégia e Gestão Integrada — Período: Novembro de 2022 - Presente (2 anos e 10 meses) — Local: São Paulo, Brasil. Responsabilidades e Conquistas: Reestruturação organizacional e alinhamento de processos internos para expansão nacional. Reposicionamento da marca e implementação de estratégias digitais. Implantação de CRM e SDR (ativos e passivos). Desenvolvimento de novos negócios e abertura de filiais. Liderança na elaboração e implementação do planejamento estratégico utilizando Balanced Scorecard (BSC). Estruturação da Governança Corporativa e do Conselho de Administração. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- CEO | OtorrinoDF - Clínicas de Otorrinolaringologia e Fonoaudiologia — Período: Junho de 2023 - Janeiro de 2025 (1 ano e 8 meses) — Local: Brasília, Distrito Federal, Brasil. Responsabilidades e Conquistas: Liderança integral dos negócios e gestão estratégica de um grupo de clínicas médicas em expansão. Reestruturação organizacional para impulsionar o crescimento. Liderança em processos de Fusões e Aquisições (M&A). Elaboração e implementação do Planejamento Estratégico (BSC). Condução do projeto de instalação de um Hospital Dia em Brasília. Modelagem e otimização do Modelo de Negócios (Canvas). Mapeamento e otimização de processos para certificações ISO e ONA. Expansão estratégica nacional e reposicionamento da marca com marketing digital. Implementação de gestão financeira e contábil robusta, definição de critérios de precificação. Implementação da Governança Corporativa, revisão do programa de Compliance e incorporação dos princípios ESG. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- CEO | APC Facilities e Agro — Período: Outubro de 2020 - Novembro de 2022 (2 anos e 2 meses) — Local: Brasília, Distrito Federal, Brasil. Responsabilidades e Conquistas: Reestruturação organizacional com foco em sinergia e eficiência, incluindo a criação de áreas de BackOffice. Expansão nacional da empresa, reposicionamento da marca e desenvolvimento da estratégia digital. Implementação de CRM e SDR, resultando em 100% de crescimento no faturamento (2021-2022). Criação da área de Licitações, Custos e Gestão de Contratos. Internalização da contabilidade e desenvolvimento de ferramentas de precificação. Mapeamento de processos para certificações ISO e abertura de filiais. Desenvolvimento de novos negócios no setor privado e planejamento estratégico (BSC). Implementação da Governança Corporativa e alinhamento às normas de Compliance e princípios ESG. Profissionalização da gestão da fazenda de soja, integrada ao patrimônio da empresa, com a responsabilidade pelo P&L e investimentos. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- CEO | GEOCORP - Negócios e Gestão Empresarial Integrada — Período: Julho de 2019 - Outubro de 2020 (1 ano e 4 meses) — Local: São Paulo e Região, Brasil. Responsabilidades e Conquistas: Direção dos negócios com foco na recuperação de empresas em crise e profissionalização de empresas familiares. Implementação de metodologias avançadas como OKRs, MVP, Design Thinking, Lean Startup, S&OP e Hoshin Kanri para otimização de processos e inovação. Desenvolvimento de modelos de negócios utilizando o Canvas. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- CEO | Sainte Marie Importação e Exportação — Período: Julho de 2018 - Dezembro de 2019 (1 ano e 6 meses) — Local: São Paulo e Região, Brasil. Responsabilidades e Conquistas: Implementação da Governança Corporativa e estruturação do Conselho de Administração para o Grupo Melo Cordeiro. Reestruturação da área comercial com foco em prospecção ativa e passiva (SDR). Crescimento de 35% nos negócios, impulsionado pela abertura de novos mercados internacionais. Criação de dashboards para acompanhamento em tempo real das operações e indicadores. Elaboração do Planejamento Estratégico (5 anos) utilizando BSC e desenvolvimento de novo Modelo de Negócio (Canvas). (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor de Operações | DGT - Logística de Cargas Fracionadas — Período: Setembro de 2017 - Junho de 2018 (10 meses) — Local: São Paulo e Região, Brasil. Responsabilidades e Conquistas: Elaboração do Planejamento Estratégico (5 anos) com base na metodologia BSC. Reestruturação completa dos armazéns, incluindo a implementação do sistema WMS. Reorganização da matriz comercial para atender o mercado de cargas fracionadas no e-commerce. Treinamento da equipe (100%) nos sistemas e processos. Implementação de dashboard para gestão eficiente das operações. Desenvolvimento e implementação de novo Modelo de Negócio (Canvas). (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor de Planejamento e Inovação | Gocil - Segurança e Serviços — Período: Novembro de 2014 - Agosto de 2017 (2 anos e 10 meses) — Local: São Paulo e Região, Brasil. Responsabilidades e Conquistas: Elaboração e acompanhamento do Planejamento Estratégico (5 anos) utilizando BSC. Alinhamento estratégico da organização através das metodologias Hoshin Kanri e OKR\'s. Mapeamento de processos (BPMN). Elaboração do Orçamento Empresarial. Desenvolvimento e implementação de uma cultura de inovação, inspirada na metodologia "A Estratégia do Oceano Azul". Criação de novos Modelos de Negócios (Canvas e Lean Startup). Desenvolvimento de sistema para precificação de contratos e reestruturação da área comercial. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor de Operações | Modulare - Indústria de Móveis Planejados — Período: Dezembro de 2013 - Outubro de 2014 (11 meses) — Local: Salvador e Região, Brasil. Responsabilidades e Conquistas: Reestruturação da área comercial com foco no novo Modelo de Negócio. Otimização do processo produtivo (modulação e fabricação) para as três linhas de produtos. Treinamento completo da equipe operacional e comercial. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor de Planejamento e Inovação | Grupo União - Autovix Participações S/A — Período: Dezembro de 2012 - Novembro de 2013 (1 ano) — Local: Vitória - ES e Região, Brasil. Responsabilidades e Conquistas: Implementação das áreas de Controladoria e Financeira com sistema ERP TOTVS. Criação de dashboards para gestão integrada. Treinamento das equipes de lojas e backoffice. Mapeamento de processos (BPMN) com foco em armazéns de distribuição. Reestruturação da área de TI para e-commerce. Crescimento consistente de 25% nos negócios por dois anos consecutivos. Desenvolvimento e implementação da Gestão de Desempenho por Competências. Implantação da logística em centros de distribuição, incluindo WMS. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor Comercial e de Operações | Origene Comercial Importadora Ltda. — Período: Janeiro de 2010 - Novembro de 2012 (2 anos e 11 meses) — Local: São Paulo e Região, Brasil. Responsabilidades e Conquistas: Desenvolvimento de novo Modelo de Negócio. Prospecção e desenvolvimento de fornecedores internacionais, com foco na China. Negociação e fechamento de contratos com fornecedores chineses em modelo de consórcio. Estruturação estratégica das operações de importação com incentivos fiscais. Crescimento expressivo de 50% nos negócios no período. (João Batista de Paula - Novo Currículo, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    "- Presidente / CEO | GRUPO SAB COMPANY / SERVER — Período: Setembro de 1998 - Novembro de 2009 (11 anos e 3 meses) — Local: São Paulo e Região, Brasil. Responsabilidades e Conquistas: Desenvolvimento e implementação de novo Modelo de Negócio (Canvas). Elaboração e condução do Planejamento Estratégico do Grupo, com foco em negócios chave e desinvestimento em áreas não estratégicas. Crescimento extraordinário da trading (15 vezes em 5 anos), posicionando a empresa entre as dez maiores do Brasil, com faturamento anual de US$ 800 milhões. Fechamento de contratos de importação com grandes empresas como Apple, Embratel, Huawei, ZTE, L'Oréal, Le Lis Blanc, Carrefour, Del Valle (Coca-Cola), British Petroleum, H.Stern, Siemens, NEC, Sony Ericsson e Samsonite. Gestão de centros de distribuição em SP (12.000 m2) e ES (10.000 m2). Implementação da Gestão de Desempenho por Competências. (João Batista de Paula - Novo Currículo, Experiência Profissional; CVJB Nova Versão, Portfólio das Qualificações; JBP - Currículo - LinkedIn, Experiência; CVJB Versão Original, Experiência Profissional)\n\n" +
    '- Vice-Presidente / Diretor Administrativo e Financeiro | Grupo Coimex - Sistema Empresarial Otacílio Coser (incluindo Cisa Trading S/A, Coimex, Vitoriawagen com 3 unidades: veículos e caminhões, Coimex Agro, Coimex Armazéns Gerais e Alfandegados, Consórcio e Locadora) — Período: Agosto de 1991 - Agosto de 1998 (7 anos e 1 mês) — Local: Vitória - ES e Região, Brasil. Responsabilidades e Conquistas: Responsabilidade direta pelo crescimento do faturamento de US$ 50 milhões anuais para US$ 800 milhões em cinco anos. Aprimoramento do know-how em Trading Company. Negociações comerciais decisivas no fechamento e administração de contratos de importação de automóveis (Honda, Mitsubishi, Autolatina, General Motors, Mazda, Peugeot e Suzuki) e outros segmentos (L\'Oreal, Via Veneto, Salvatore Ferragamo, NEC, Siemens, ABB, Dow Química, H. Stern, Embratel, Huawei). Implantação de fluxo e orçamento de caixa, informatização de atividades financeiras, integração com contabilidade e bancos. Geração de receitas financeiras de US$ 1,2 milhões através de Engenharia Financeira. Administração centralizada de Capital de Giro. Aumento significativo de receitas financeiras (US$ 51 mil/mês). Redução do atraso médio de recebimentos de 20 para 8 dias. Elaboração e acompanhamento de projetos em órgãos governamentais (BNDES, EXIMBANK, etc.). Implantação da "gestão consciente" e relatórios gerenciais em Dólares. Implementação de sistema contábil integrado em 8 meses. Intenso planejamento tributário (US$ 1,4 milhões em 1993). Implantação de custo industrial e redução de datas de fechamento. Participação ativa no Plano de Qualidade Total (TQC) e elaboração de Planejamento Estratégico. Condução de um processo de mediação que durou 5 anos até atingirmos o consenso total entre os 6 herdeiros e o Pai - fundador do grupo, com a implantação dos Conselhos de Família e de Administração. (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor Administrativo e Financeiro | Acesita S/A - Aço Inoxidável — Período: Fevereiro de 1987 - Janeiro de 1991 (4 anos) — Local: São Paulo - SP e Região, Brasil. Responsabilidades e Conquistas: Redução do atraso médio de recebimentos de 30 para 10 dias, gerando economia mensal. Elaboração do Orçamento Operacional. Elaboração e acompanhamento do Planejamento Estratégico. (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor Administrativo e Financeiro | Mannesmann S/A / Mannesmann Stainless Tubes — Período: Agosto de 1985 - Janeiro de 1987 (1 ano e 6 meses) — Local: São Paulo - SP. Responsabilidades e Conquistas: Redução das datas de fechamento contábil do trigésimo para o décimo dia do mês subsequente. Parcelamento de impostos com economia de US$ 3,6 milhões. Elaboração de relatórios em dólares para matrizes no exterior (método FASB). Solução de greve em usina com apenas 6 horas de trabalho perdidas. Substituição de mainframe por redes locais e remotas. (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional; JBP - Currículo - LinkedIn, Experiência)\n\n' +
    '- Diretor Administrativo e Financeiro | ICLA Ind. Com. e Exp. Ltda. — Período: Novembro de 1983 - Julho de 1985 (1 ano e 9 meses) — Local: São Paulo - SP. Responsabilidades e Conquistas: Redução de 20% dos impostos diretos e indiretos através de planejamento tributário. Implantação da contabilidade de custos. (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional)\n\n' +
    '- Gerente Administrativo e Financeiro | Aços Inafer S/A Ind. e Com. — Período: Janeiro de 1981 - Outubro de 1983 (2 anos e 10 meses) — Local: São Paulo - SP. Responsabilidades e Conquistas: Redução dos custos financeiros em 20% através de renegociações e obtenção de novas linhas de crédito. Redução do turnover de 20% para 5% com implantação de plano de cargos e salários. Elaboração de relatórios em dólares (método FASB). (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional)\n\n' +
    '- Gerente Financeiro | Método Engenharia — Período: Outubro de 1980 - Janeiro de 1981 (4 meses) — Local: São Paulo - SP. (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional)\n\n' +
    '- Gerente Administrativo e Financeiro | TV Globo de São Paulo S/A — Período: Agosto de 1978 - Junho de 1980 (1 ano e 10 meses) — Local: São Paulo - SP. (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional)\n\n' +
    '- Gerente Financeiro ( / Assistente do Diretor Financeiro / Auxiliar de Contabilidade | Lorenzetti S/A Inds. Bras. Eletrometalúrgicas — Período: Julho de 1971 - Agosto de 1978 (7 anos e 2 meses) — Local: São Paulo - SP. Responsabilidades e Conquistas: Implantação do Orçamento Operacional. Informatização da empresa. Grande experiência na implantação de O&M. Elaboração e acompanhamento do Planejamento Estratégico. (CVJB Nova Versão, Histórico Profissional; CVJB Versão Original, Experiência Profissional)\n\n' +
    '- Auxiliar de Contabilidade | UNIBANCO - União de Bancos Brasileiros S/A — Período: Fevereiro de 1967 - Setembro de 1970 (3 anos e 7 meses) — Local: São Paulo - SP. (CVJB Versão Original, Histórico Profissional)\n\n' +
    '3. Habilidades e Competências\n\n' +
    'João Batista demonstra um conjunto robusto de habilidades técnicas e soft skills, essenciais para sua atuação em posições de alta liderança:\n\n' +
    'Liderança e Gestão:\n' +
    '- Liderança C-Level e gestão de equipes multidisciplinares (João Batista de Paula - Novo Currículo, Resumo Executivo)\n' +
    '- Desenvolvimento de líderes e equipes de alta performance (Conselheiro-Consultivo-on-demand, Liderança e Gestão de Pessoas; João Batista de Paula - Novo Currículo, Resumo Executivo)\n' +
    '- Gestão de Mudanças e transformação cultural (João Batista de Paula - Novo Currículo, Resumo Executivo; JBP - Currículo - LinkedIn, Principais competências)\n' +
    '- Mentoria Executiva (JBP - Currículo - LinkedIn, Principais competências)\n' +
    '- Visão empreendedora (CVJB Nova Versão, Portfólio das Qualificações)\n' +
    '- Gestão por Competências e Desenvolvimento Organizacional (CVJB Nova Versão, Portfólio das Qualificações; João Batista de Paula - Novo Currículo, Resumo Executivo)\n\n' +
    'Estratégia e Planejamento:\n' +
    "- Planejamento Estratégico (BSC, OKR's, Hoshin Kanri) (Conselheiro-Consultivo-on-demand, Planejamento Estratégico; João Batista de Paula - Novo Currículo, Resumo Executivo; CVJB Nova Versão, Portfólio das Qualificações)\n" +
    '- Desenvolvimento de Novos Negócios e Modelos de Negócio (Canvas, Lean Startup) (Conselheiro-Consultivo-on-demand, Crescimento e Inovação; João Batista de Paula - Novo Currículo, Resumo Executivo)\n' +
    '- Reestruturação Organizacional e Societária (Conselheiro-Consultivo-on-demand, Reestruturação Organizacional; João Batista de Paula - Novo Currículo, Resumo Executivo; CVJB Nova Versão, Portfólio das Qualificações)\n' +
    '- Fusões e Aquisições (M&A) (Conselheiro-Consultivo-on-demand, Fusões e Aquisições (M&A); João Batista de Paula - Novo Currículo, Resumo Executivo)\n' +
    '- Governança Corporativa e Sucessão em Empresas Familiares (Conselheiro-Consultivo-on-demand, Governança Corporativa; João Batista de Paula - Novo Currículo, Resumo Executivo)\n' +
    '- Análise de mercado e identificação de oportunidades (Conselheiro-Consultivo-on-demand, Crescimento e Inovação)\n' +
    '- Inovação Disruptiva (Design Thinking, Lean Startup, S&OP) (Conselheiro-Consultivo-on-demand, Inovação e Transformação Digital; João Batista de Paula - Novo Currículo, Resumo Executivo)\n' +
    '- Estratégia do Oceano Azul (João Batista de Paula - Novo Currículo, Gocil)\n\n' +
    'Finanças e Controladoria:\n' +
    '- Análise Financeira e Otimização de Resultados (Conselheiro-Consultivo-on-demand, Análise Financeira; JBP - Currículo - LinkedIn, Principais competências)\n' +
    '- Planejamento Financeiro e Orçamento Empresarial (Conselheiro-Consultivo-on-demand, Análise Financeira; CVJB Versão Original, Resumo de Qualificações)\n' +
    '- Gestão de Capital de Giro (CVJB Versão Original, Resumo de Qualificações)\n' +
    '- Engenharia Financeira (trade finance, BNDES, Eximbank) (CVJB Nova Versão, Portfólio das Qualificações; CVJB Versão Original, Resumo de Qualificações)\n' +
    '- Planejamento Fiscal e Tributário (João Batista de Paula - Novo Currículo, Huawei; CVJB Versão Original, Resumo de Qualificações)\n' +
    '- Definição e monitoramento de KPIs (Conselheiro-Consultivo-on-demand, Gestão de Resultados)\n' +
    '- Elaboração e gestão de Relatórios Gerenciais (incluindo em Dólares) (CVJB Versão Original, Resumo de Qualificações)\n\n' +
    'Operações e Tecnologia:\n' +
    '- Logística e Gestão de Centros de Distribuição (WMS) (CVJB Nova Versão, Portfólio das Qualificações; João Batista de Paula - Novo Currículo, Grupo União)\n' +
    '- Comércio Internacional (trading companies, importação incentivada, exportação) (Conselheiro-Consultivo-on-demand, Assessoria em Comércio Internacional; João Batista de Paula - Novo Currículo, Resumo Executivo; CVJB Nova Versão, Portfólio das Qualificações)\n' +
    '- Gestão de Projetos (Metodologias Ágeis, Scrum, Kanban) (Conselheiro-Consultivo-on-demand, Gestão de Projetos)\n' +
    '- Implementação de BPO e Automação com IA (Conselheiro-Consultivo-on-demand, Implementação de BPO; JBP - Currículo - LinkedIn, Principais competências)\n' +
    '- Tecnologia da Informação (implantação e gestão de áreas de TI, ERP TOTVS, CRM/DYNAMICS, POWER BI, WMS SAGA, ORACLE) (CVJB Nova Versão, Portfólio das Qualificações; João Batista de Paula - Novo Currículo, Formação Complementar)\n' +
    '- Mapeamento e Otimização de Processos (BPMN) (João Batista de Paula - Novo Currículo, OtorrinoDF; João Batista de Paula - Novo Currículo, Grupo União)\n\n' +
    'Outras Competências:\n' +
    '- Habilidades analíticas e análise de dados (JBP - Currículo - LinkedIn, Principais competências; Conselheiro-Consultivo-on-demand, Ferramentas Digitais)\n' +
    '- Marketing Digital e reposicionamento de marca (JBP - Currículo - LinkedIn, Principais competências; João Batista de Paula - Novo Currículo, QG Assist)\n' +
    '- Gestão de Contratos (público e privado) (João Batista de Paula - Novo Currículo, APC Facilities)\n' +
    '- Conhecimento jurídico empresarial, societário e contencioso (CVJB Nova Versão, Portfólio das Qualificações)\n' +
    '- Inglês (Avançado), Francês (Intermediário), Espanhol (Básico) (João Batista de Paula - Novo Currículo, Idiomas; CVJB Nova Versão, Portfólio das Qualificações; CVJB Versão Original, Resumo de Qualificações)\n\n' +
    '4. Projetos e Realizações\n\n' +
    'Ao longo de sua carreira, João Batista liderou e participou de inúmeros projetos e alcançou resultados significativos:\n\n' +
    'Crescimento Exponencial de Negócios:\n' +
    '- Responsável pelo crescimento de até 15 vezes na receita anual da Sab Company, atingindo US$ 800 milhões/ano, posicionando-a entre as três maiores tradings do Espírito Santo e entre as dez maiores do Brasil. (CVJB Nova Versão, Portfólio das Qualificações; João Batista de Paula - Novo Currículo, GRUPO SAB COMPANY)\n' +
    '- Crescimento de 100% no faturamento da APC Facilities (2021-2022). (João Batista de Paula - Novo Currículo, APC Facilities)\n' +
    '- Crescimento de 35% nos negócios da Sainte Marie, impulsionado pela abertura de novos mercados internacionais. (João Batista de Paula - Novo Currículo, Sainte Marie Importação e Exportação)\n' +
    '- Crescimento expressivo de 50% nos negócios da Origene Comercial Importadora Ltda. (2010-2012). (João Batista de Paula - Novo Currículo, Origene Comercial Importadora Ltda.)\n' +
    '- Crescimento consistente de 25% nos negócios do Grupo União por dois anos consecutivos. (João Batista de Paula - Novo Currículo, Grupo União)\n\n' +
    'Reestruturação e Otimização:\n' +
    '- Reestruturação organizacional e alinhamento de processos internos para expansão nacional na QG Assist. (João Batista de Paula - Novo Currículo, QG Assist)\n' +
    '- Reestruturação organizacional para impulsionar o crescimento acelerado e suportar a expansão estratégica na OtorrinoDF. (João Batista de Paula - Novo Currículo, OtorrinoDF)\n' +
    '- Reestruturação completa de armazéns e implementação de WMS na DGT Logística. (João Batista de Paula - Novo Currículo, DGT - Logística de Cargas Fracionadas)\n' +
    '- Otimização do processo produtivo (modulação e fabricação) na Modulare Indústria de Móveis Planejados. (João Batista de Paula - Novo Currículo, Modulare - Indústria de Móveis Planejados)\n' +
    '- Reestruturação da área de TI, preparando empresas para o e-commerce (e.g., Grupo União). (João Batista de Paula - Novo Currículo, Grupo União)\n\n' +
    'Implementação de Sistemas e Metodologias:\n' +
    '- Implantação e administração de Centros de Distribuição em São Paulo (12.000 m2) e Espírito Santo (10.000 m2). (CVJB Nova Versão, Portfólio das Qualificações; João Batista de Paula - Novo Currículo, GRUPO SAB COMPANY)\n' +
    '- Implementação de CRM e SDR (ativos e passivos) na QG Assist e APC Facilities. (João Batista de Paula - Novo Currículo, QG Assist; João Batista de Paula - Novo Currículo, APC Facilities)\n' +
    '- Liderança na elaboração e implementação do planejamento estratégico utilizando Balanced Scorecard (BSC) em diversas empresas (QG Assist, OtorrinoDF, APC Facilities, Sainte Marie, DGT, Gocil, Grupo União, Sab Company). (João Batista de Paula - Novo Currículo, Experiência Profissional)\n' +
    '- Implementação de metodologias avançadas como OKRs, MVP, Design Thinking, Lean Startup, S&OP e Hoshin Kanri (GEOCORP, Gocil). (João Batista de Paula - Novo Currículo, GEOCORP; João Batista de Paula - Novo Currículo, Gocil)\n' +
    '- Desenvolvimento de modelos de negócios utilizando o Canvas (OtorrinoDF, GEOCORP, Sainte Marie, DGT, Gocil, Sab Company). (João Batista de Paula - Novo Currículo, Experiência Profissional)\n' +
    '- Implantação de sistemas de gestão de performance e indicadores chave (KPIs) para monitorar e otimizar resultados. (Conselheiro-Consultivo-on-demand, Gestão de Resultados)\n\n' +
    'Projetos de M&A e Governança:\n' +
    '- Liderança em processos de Fusões e Aquisições (M&A) na OtorrinoDF. (João Batista de Paula - Novo Currículo, OtorrinoDF)\n' +
    '- Estruturação da Governança Corporativa e do Conselho de Administração em QG Assist, OtorrinoDF, APC Facilities, Sainte Marie. (João Batista de Paula - Novo Currículo, Experiência Profissional)\n' +
    '- Condução do projeto de instalação de um Hospital Dia em Brasília, atraindo novos sócios (OtorrinoDF). (João Batista de Paula - Novo Currículo, OtorrinoDF)\n\n' +
    'Comércio Internacional e Fiscal:\n' +
    '- Estruturação de operações de importação com incentivos fiscais para grandes empresas nacionais e multinacionais, garantindo conformidade legal e eficiência fiscal. (João Batista de Paula - Novo Currículo, Huawei)\n' +
    '- Fechamento de negócios em "Importação e Logística" em 20 diferentes segmentos para clientes de porte como Embratel, Huawei, ZTE, L\'Oreal, Le Lis Blanc, Carrefour, Dell Valle (Coca-Cola), British Petroleum, H.Stern, Siemens, NEC, Sony Ericsson, Samsonite, Honda, Mitsubishi, General Motors, Ford, Volkswagen, Mazda, Peugeot e Suzuki. (CVJB Nova Versão, Portfólio das Qualificações; CVJB Versão Original, Atividades na Área Comercial)\n\n' +
    '5. Certificações e Reconhecimentos\n\n' +
    'João Batista e as empresas sob sua liderança receberam importantes reconhecimentos:\n\n' +
    'Reconhecimento de Melhores Empresas para Trabalhar:\n' +
    '- A empresa Sab Company, sob sua presidência, foi reconhecida por três anos consecutivos entre as 150 melhores empresas para se trabalhar no Brasil e entre as 100 melhores empresas para a mulher trabalhar, pelo GPTW. (João Batista de Paula - Novo Currículo, GRUPO SAB COMPANY; CVJB Nova Versão, Portfólio das Qualificações)\n\n' +
    'Membro de Comissões:\n' +
    '- Membro de diversas comissões do Instituto Brasileiro de Executivos Financeiros (IBEF/SP e IBEF/ES). (CVJB Nova Versão, Outras Atividades; CVJB Versão Original, Outras Atividades)',
}

// ---------------------------------------------------------------------------
// Helpers (mesmo padrão da 0137 — JSVM: findFirstRecordByFilter por slug)
// ---------------------------------------------------------------------------

function encontrarPorSlug(app, slug) {
  try {
    return app.findFirstRecordByFilter(COLECAO, 'slug = "' + slug + '"')
  } catch (_) {
    return null
  }
}

function upsertSkill(app, skill) {
  const existente = encontrarPorSlug(app, skill.slug)
  if (existente) {
    existente.set('nome', skill.nome)
    existente.set('versao', skill.versao)
    existente.set('descricao', skill.descricao)
    existente.set('conteudo', skill.corpo)
    existente.set('prompts', skill.prompts)
    existente.set('ativo', true)
    app.save(existente)
    return existente.id
  }
  const rec = new Record(app.findCollectionByNameOrId(COLECAO))
  rec.set('slug', skill.slug)
  rec.set('nome', skill.nome)
  rec.set('versao', skill.versao)
  rec.set('descricao', skill.descricao)
  rec.set('conteudo', skill.corpo)
  rec.set('prompts', skill.prompts)
  rec.set('ativo', true)
  app.save(rec)
  return rec.id
}

// ---------------------------------------------------------------------------
// Migration
// ---------------------------------------------------------------------------

migrate(
  (app) => {
    // 1. Upsert da skill 'Histórico Profissional' (05/05/26) — ativa.
    // NÃO desativa skill nenhuma: as 10 anteriores permanecem intocadas.
    const idHistorico = upsertSkill(app, HISTORICO_PROFISSIONAL_JBP)

    // 2. Prova embutida: as 10 skills anteriores permanecem INALTERADAS.
    const checar = (cond, msg) => {
      if (!cond) throw new Error('0138 falhou: ' + msg)
    }
    const checarSlug = (slug, deveEstarAtiva, versaoEsperada) => {
      const rec = encontrarPorSlug(app, slug)
      if (deveEstarAtiva) {
        checar(rec !== null, 'skill ' + slug + ' deve existir ativa')
        if (rec) {
          checar(rec.get('ativo') === true, 'skill ' + slug + ' deve estar ativa')
          if (versaoEsperada) {
            checar(
              String(rec.get('versao')) === versaoEsperada,
              'skill ' + slug + ' deve estar na versão ' + versaoEsperada,
            )
          }
        }
      } else {
        checar(
          rec === null || rec.get('ativo') === false,
          'skill ' + slug + ' deve permanecer inativa (preservada)',
        )
      }
    }

    // Nova skill
    const nova = encontrarPorSlug(app, HISTORICO_PROFISSIONAL_JBP.slug)
    checar(
      nova !== null && nova.get('ativo') === true,
      'skill histórico profissional deve existir ativa',
    )
    checar(
      String(nova.get('conteudo')).indexOf('UNIBANCO - União de Bancos Brasileiros S/A') !== -1,
      'conteúdo integral deve conter a última experiência (UNIBANCO)',
    )
    checar(
      String(nova.get('conteudo')).indexOf('Mestrado em Finanças e Controladoria') !== -1,
      'conteúdo integral deve conter a formação acadêmica',
    )
    checar(
      String(nova.get('conteudo')).indexOf('IBEF/SP e IBEF/ES') !== -1,
      'conteúdo integral deve conter as certificações e reconhecimentos',
    )

    // Chat 1 (migration 0134)
    checarSlug('roteiro-execucao-13-prompts-v24', true, 'V2.4')
    checarSlug('master-framework-consolidado-v25', true, 'V2.5')
    checarSlug('motor-financeiro-jbp-v41', true, 'V4.1')
    // Chat 2 (migration 0137)
    checarSlug('contexto-estrategico-global-v75', true, 'V7.5')
    checarSlug('instrucao-comando-0-v240', true, 'V2.4.0')
    checarSlug('biblioteca-profissional-jbp-v24', true, 'V2.4')
    // Pré-existentes (intocadas)
    checarSlug('roteiro-execucao-13-prompts', false, null)
    checarSlug('motor-financeiro-jbp-v4', false, null)
    checarSlug('dre-trading-incentivos-comex', true, 'V7.2')
    checarSlug('realismo-radical-valuation-jbp-v21', true, 'V2.1')

    console.log('0138 OK — id histórico profissional (05/05/26)=' + idHistorico)
  },
  (app) => {
    // Down — remover a skill criada por esta migration
    const rec = encontrarPorSlug(app, 'historico-profissional-jbp-05mai26')
    if (rec) {
      app.delete(rec)
    }
  },
)
