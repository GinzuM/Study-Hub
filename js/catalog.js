// =========================================================================
// js/catalog.js — Catálogo de Disciplinas, Conexões do Mapa Mental e Referências
// =========================================================================

window.COURSE_ICONS = {
  seedling: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-9"/><path d="M12 13C12 7 7 4 3 4c0 5 3 9 9 9Z"/><path d="M12 13c0-5 4-8 9-8 0 5-3 8-9 8Z"/></svg>',
  chart: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 4 3 5-6"/></svg>',
  scale: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M5 7h14"/><path d="M3 14l2-7 2 7a2 2 0 0 1-4 0Z"/><path d="M17 14l2-7 2 7a2 2 0 0 1-4 0Z"/><path d="M8 21h8"/></svg>',
  book: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>',
  layers: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  flask: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7.5 15h9"/></svg>',
  search: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>',
  chat: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  cpu: '<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 1v5M15 1v5M9 18v5M15 18v5M1 9h5M1 15h5M18 9h5M18 15h5"/></svg>'
};

window.STUDY_CATALOG = [
  {
    id: 'desenvolvimento_humano',
    title: 'Desenvolvimento Humano',
    category: 'Ciclo Vital',
    tag: 'Prova 07/12/2026',
    icon: 'seedling',
    summary: 'Teorias do desenvolvimento, gestação, três infâncias, adolescência, vida adulta, configurações familiares, envelhecimento e finitude.',
    modulesCount: 5,
    dtPath: 'cursos/desenvolvimento_humano/dt_desenvolvimento_humano.js',
    qPath: 'cursos/desenvolvimento_humano/q_desenvolvimento_humano.js',
    mindmapLinks: [
      'Das bases teóricas e da gestação, o desenvolvimento se desdobra nas conquistas motoras, cognitivas e sociais da infância.',
      'Ao sair da terceira infância, a maturação biológica da puberdade reorganiza a identidade e o pensamento abstrato.',
      'Consolidada a transição juvenil, o sujeito enfrenta escolhas de trabalho, vínculos afetivos, parentalidade e a meia-idade.',
      'Por fim, o ciclo vital alcança a velhice, trazendo mudanças físicas, novos papéis sociais, combate ao etarismo e elaboração da morte.'
    ],
    references: [
      { label: 'PAPALIA, D. E.; MARTORELL, G. Desenvolvimento Humano. 14. ed. Porto Alegre: AMGH, 2022.', url: null },
      { label: 'BEE, H.; BOYD, D. A Criança em Desenvolvimento. 12. ed. Porto Alegre: Artmed, 2011.', url: null },
      { label: 'BRASIL. Estatuto da Pessoa Idosa — Lei nº 10.741/2003.', url: 'https://www.planalto.gov.br/ccivil_03/leis/2003/l10.741.htm' }
    ]
  },
  {
    id: 'epidemiologia',
    title: 'Epidemiologia e Saúde Coletiva',
    category: 'Saúde Coletiva',
    tag: 'Prova 07/12/2026',
    icon: 'chart',
    summary: 'Saúde Pública vs. Coletiva, processo saúde-doença, método epidemiológico, desenhos de estudo, SUS (Leis 8.080 e 8.142), RAS, APS e PNH.',
    modulesCount: 8,
    dtPath: 'cursos/epidemiologia/dt_epidemiologia.js',
    qPath: 'cursos/epidemiologia/q_epidemiologia.js',
    mindmapLinks: [
      'A evolução histórica das políticas brasileiras exige compreender os diferentes modelos explicativos do processo saúde-doença.',
      'Entender os determinantes do adoecimento conduz ao método científico que mensura sua distribuição: a Epidemiologia.',
      'Os conceitos e indicadores epidemiológicos estruturam os desenhos de pesquisa e as bases de dados oficiais em saúde.',
      'O diagnóstico populacional fundamenta a base jurídica, os princípios e as diretrizes do Sistema Único de Saúde (SUS).',
      'As leis orgânicas se concretizam na gestão pactuada e na organização dos serviços em Redes de Atenção à Saúde (RAS).',
      'No centro das RAS, a Atenção Primária coordena o cuidado com atuação interdisciplinar e tecnologias como PTS e Matriciamento.',
      'Todo o trabalho em rede é atravessado pela Política Nacional de Humanização (PNH) e pela defesa crítica do SUS.'
    ],
    references: [
      { label: 'BRASIL. Lei Orgânica da Saúde nº 8.080/1990 (Dispõe sobre o SUS).', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8080.htm' },
      { label: 'BRASIL. Lei nº 8.142/1990 (Participação da comunidade e transferências financeiras).', url: 'https://www.planalto.gov.br/ccivil_03/leis/l8142.htm' },
      { label: 'BRASIL. Ministério da Saúde. Política Nacional de Humanização (PNH / HumanizaSUS).', url: 'https://bvsms.saude.gov.br/bvs/publicacoes/politica_nacional_humanizacao_pnh_folheto.pdf' },
      { label: 'ALMEIDA FILHO, N.; BARRETO, M. L. Epidemiologia & Saúde: Fundamentos, Métodos, Aplicações. Rio de Janeiro: Guanabara Koogan, 2011.', url: null }
    ]
  },
  {
    id: 'etica_profissional',
    title: 'Ética Profissional e Cidadania',
    category: 'Deontologia',
    tag: 'Prova 07/12/2026',
    icon: 'scale',
    summary: 'Moral e ética, juízo de fato e valor, senso e consciência moral, Código de Ética do Psicólogo, bioética, pesquisa e documentos psicológicos.',
    modulesCount: 3,
    dtPath: 'cursos/etica_profissional/dt_etica_profissional.js',
    qPath: 'cursos/etica_profissional/q_etica_profissional.js',
    mindmapLinks: [
      'A distinção filosófica entre moral, ética e responsabilidade fundamenta os princípios, deveres, vedações e sigilo do Código de Ética.',
      'Da prática clínica cotidiana, o rigor ético se estende à Bioética, à pesquisa com seres humanos (CEP/CONEP) e à emissão de documentos.'
    ],
    references: [
      { label: 'CFP. Código de Ética Profissional do Psicólogo — Resolução CFP nº 010/2005.', url: 'https://site.cfp.org.br/wp-content/uploads/2012/07/codigo-de-etica-psicologia.pdf' },
      { label: 'CFP. Resolução CFP nº 06/2019 (Regras para elaboração de documentos escritos).', url: 'https://atosoficiais.com.br/cfp/resolucao-do-exercicio-profissional-n-6-2019' },
      { label: 'CNS. Resolução nº 510/2016 (Ética em Pesquisa em Ciências Humanas e Sociais).', url: 'https://bvsms.saude.gov.br/bvs/saudelegis/cns/2016/res0510_07_04_2016.html' }
    ]
  },
  {
    id: 'psicologia_escolar',
    title: 'Psicologia Escolar e Educacional',
    category: 'Educação',
    tag: 'Prova 07/12/2026',
    icon: 'book',
    summary: 'Fundamentos críticos, atuação na escola, relação família-escola, diversidade, bullying, gênero, medicalização e Orientação à Queixa Escolar.',
    modulesCount: 4,
    dtPath: 'cursos/psicologia_escolar/dt_psicologia_escolar.js',
    qPath: 'cursos/psicologia_escolar/q_psicologia_escolar.js',
    mindmapLinks: [
      'Compreendido o papel institucional do psicólogo escolar, o trabalho cotidiano volta-se às relações entre família, escola, diversidade, bullying e gênero.',
      'Nos conflitos educativos, o olhar crítico precisa identificar como o discurso médico produz patologização e medicalização da infância.',
      'Superar a lógica medicalizante leva a compreender a produção institucional do fracasso escolar e intervir pela Orientação à Queixa Escolar.'
    ],
    references: [
      { label: 'BRASIL. Lei nº 13.935/2019 (Serviços de Psicologia e Serviço Social nas redes públicas de educação básica).', url: 'https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2019/lei/l13935.htm' },
      { label: 'BRASIL. Lei nº 13.185/2015 (Programa de Combate à Intimidação Sistemática — Bullying).', url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13185.htm' },
      { label: 'PATTO, M. H. S. A Produção do Fracasso Escolar. São Paulo: Casa do Psicólogo, 2015.', url: null },
      { label: 'SOUZA, B. P. (Org.). Orientação à Queixa Escolar. São Paulo: Casa do Psicólogo, 2007.', url: null }
    ]
  },
  {
    id: 'psicopatologia',
    title: 'Psicopatologia e Sociedade',
    category: 'Saúde Mental',
    tag: 'Prova 07/12/2026',
    icon: 'layers',
    summary: 'História da loucura, Reforma Psiquiátrica, normal/patológico, EEM e principais transtornos mentais (humor, ansiedade, TOC, trauma, psicoses, dissociação, alimentares e personalidade).',
    modulesCount: 8,
    dtPath: 'cursos/psicopatologia/dt_psicopatologia.js',
    qPath: 'cursos/psicopatologia/q_psicopatologia.js',
    mindmapLinks: [
      'A crise do modelo asilar do século XIX impulsionou a Reforma Psiquiátrica e a revisão crítica do que é normal, patológico e sintoma.',
      'Com a base crítica estabelecida, o Exame do Estado Mental (EEM) fornece a semiologia das funções psíquicas para avaliar o sujeito.',
      'As alterações da afetividade, volição e humor estruturam o estudo dos Transtornos Depressivos e do Transtorno Bipolar.',
      'Da desregulação do humor avança-se para o espectro do medo, da compulsão e da resposta ao trauma (Ansiedade, TOC e TEPT).',
      'Quando o juízo de realidade e a sensopercepção se rompem, entra-se no Espectro da Esquizofrenia e outros Transtornos Psicóticos.',
      'Na sequência, analisam-se rupturas de integração psíquica (Transtornos Dissociativos) e da relação com o corpo (Transtornos Alimentares).',
      'Encerrando o percurso, os Transtornos de Personalidade (Grupos A, B e C) revelam padrões duradouros e inflexíveis de funcionamento.'
    ],
    references: [
      { label: 'BRASIL. Lei nº 10.216/2001 (Lei da Reforma Psiquiátrica — proteção e direitos das pessoas com transtornos mentais).', url: 'https://www.planalto.gov.br/ccivil_03/leis/leis_2001/l10216.htm' },
      { label: 'DALGALARRONDO, P. Psicopatologia e Semiologia dos Transtornos Mentais. 3. ed. Porto Alegre: Artmed, 2019.', url: null },
      { label: 'APA. Manual Diagnóstico e Estatístico de Transtornos Mentais — DSM-5-TR. Porto Alegre: Artmed, 2023.', url: null },
      { label: 'FOUCAULT, M. História da Loucura na Idade Clássica. São Paulo: Perspectiva, 2019.', url: null }
    ]
  },
  {
    id: 'psicofarmacologia',
    title: 'Psicofarmacologia',
    category: 'Neurociência',
    tag: 'Prova 07/12/2026',
    icon: 'flask',
    summary: 'SNC, sinapse, agonistas/antagonistas, neurotransmissores, antidepressivos, benzodiazepínicos, antipsicóticos típicos/atípicos e drogas de abuso.',
    modulesCount: 6,
    dtPath: 'cursos/psicofarmacologia/dt_psicofarmacologia.js',
    qPath: 'cursos/psicofarmacologia/q_psicofarmacologia.js',
    mindmapLinks: [
      'A anatomia do SNC e a transmissão sináptica definem onde os fármacos atuam como agonistas, antagonistas ou moduladores de neurotransmissores.',
      'Aplicando esses mecanismos às monoaminas e à neuroplasticidade, compreendem-se as teorias da depressão e as classes de antidepressivos.',
      'Do eixo monoaminérgico passa-se ao principal sistema inibitório (GABA-A), alvo dos benzodiazepínicos no manejo agudo da ansiedade.',
      'No sistema dopaminérgico (4 vias) e serotoninérgico (5-HT2A), situam-se os antipsicóticos típicos e atípicos e seus perfis colaterais.',
      'Por fim, a convergência na via dopaminérgica mesolímbica explica o reforço, a psicose por estimulantes e a classificação das drogas de abuso.'
    ],
    references: [
      { label: 'ELISABETSKY, E. et al. Descomplicando a Psicofarmacologia. São Paulo: Blucher, 2021 (Referência do Roteiro de Estudo).', url: 'https://integrada.minhabiblioteca.com.br/reader/books/9786555062717/' },
      { label: 'STAHL, S. M. Psicofarmacologia: Bases Neurocientíficas e Aplicações Práticas. 5. ed. Rio de Janeiro: Guanabara Koogan, 2022.', url: null },
      { label: 'OMS. Classificação de Transtornos Mentais e de Comportamento da CID-10 (F10–F19) / DSM-5-TR.', url: null }
    ]
  },
  {
    id: 'avaliacao_personalidade',
    title: 'Técnicas de Exames e Personalidade',
    category: 'Avaliação Psicológica',
    tag: 'Prova 07/12/2026',
    icon: 'search',
    summary: 'Avaliação psicológica biopsicossocial, SATEPSI, fundamentos dos testes projetivos, testes gráficos (HTP, DFH, Família) e interpretação clínica/infantil.',
    modulesCount: 4,
    dtPath: 'cursos/avaliacao_personalidade/dt_avaliacao_personalidade.js',
    qPath: 'cursos/avaliacao_personalidade/q_avaliacao_personalidade.js',
    mindmapLinks: [
      'Estabelecidos o rigor ético, o SATEPSI e a visão biopsicossocial, avança-se para a hipótese projetiva e a instrumentalização dos testes.',
      'Entre os métodos projetivos, os testes gráficos (HTP, DFH, Família) oferecem acesso simbólico pela análise formal, de conteúdo e inquérito.',
      'Por último, a síntese multimétodo integra achados objetivos e projetivos na investigação da personalidade adulta e infantil.'
    ],
    references: [
      { label: 'CFP. SATEPSI — Sistema de Avaliação de Testes Psicológicos (Consulta oficial de testes favoráveis).', url: 'https://satepsi.cfp.org.br/' },
      { label: 'CFP. Resolução CFP nº 31/2022 (Diretrizes para a realização de Avaliação Psicológica).', url: 'https://atosoficiais.com.br/cfp/resolucao-do-exercicio-profissional-n-31-2022' },
      { label: 'HUTZ, C. S. et al. (Org.). Psicodiagnóstico. Porto Alegre: Artmed, 2016.', url: null }
    ]
  },
  {
    id: 'teorias_psicoterapicas',
    title: 'Teorias e Técnicas Psicoterápicas',
    category: 'Clínica',
    tag: 'Prova 07/12/2026',
    icon: 'chat',
    summary: 'Psicoterapeuta iniciante, ética clínica, raciocínio e relação terapêutica, entrevistas clínicas, atendimento por faixa etária, casal/família, terapia breve e plantão.',
    modulesCount: 5,
    dtPath: 'cursos/teorias_psicoterapicas/dt_teorias_psicoterapicas.js',
    qPath: 'cursos/teorias_psicoterapicas/q_teorias_psicoterapicas.js',
    mindmapLinks: [
      'A partir dos deveres éticos e da postura do iniciante, estruturam-se o raciocínio clínico, a aliança terapêutica e a comunicação verbal.',
      'Essas habilidades ganham operacionalidade técnica nas diferentes modalidades de entrevista clínica e no diagnóstico compreensivo.',
      'Com a técnica de entrevista dominada, o manejo adapta-se a cada público: crianças (lúdico), adolescentes, adultos, casais e famílias.',
      'Por fim, o repertório clínico se completa com intervenções focais e de pronto acolhimento: Psicoterapia Breve e Plantão Psicológico.'
    ],
    references: [
      { label: 'CFP. Resolução CFP nº 01/2009 (Obrigatoriedade do registro documental / prontuário).', url: 'https://site.cfp.org.br/wp-content/uploads/2009/04/resolucao2009_01.pdf' },
      { label: 'CORDIOLI, A. V.; GREVET, E. H. Psicoterapias: Abordagens Atuais. 4. ed. Porto Alegre: Artmed, 2019.', url: null },
      { label: 'FIORINI, H. J. Teoria e Técnica de Psicoterapias. São Paulo: Martins Fontes, 2004.', url: null }
    ]
  },
  {
    id: 'processos_basicos',
    title: 'Processos Psicológicos Básicos',
    category: 'Cognição e Neuro',
    tag: 'Prova 07/12/2026',
    icon: 'cpu',
    summary: 'Neuroanatomia funcional, neurônios, sensação, psicofísica, sentidos, percepção, Gestalt, atenção, consciência, memória (Caso H.M.) e motivação.',
    modulesCount: 5,
    dtPath: 'cursos/processos_basicos/dt_processos_basicos.js',
    qPath: 'cursos/processos_basicos/q_processos_basicos.js',
    mindmapLinks: [
      'A arquitetura dos neurônios, lobos e sistema límbico sustenta a entrada de informação do ambiente via sensação e sistemas sensoriais.',
      'Os sinais captados pelos sentidos são organizados pela percepção (Gestalt), filtrados pela atenção e integrados na consciência.',
      'Aquilo que recebe atenção consciente é codificado, consolidado e evocado pelos múltiplos sistemas de memória (ilustrados pelo Caso H.M.).',
      'Integrando biologia, percepção e memória, a motivação (teorias, Maslow e via de recompensa) direciona e sustenta o comportamento.'
    ],
    references: [
      { label: 'MYERS, D. G.; DEWALL, C. N. Psicologia. 12. ed. Rio de Janeiro: LTC, 2019.', url: null },
      { label: 'GAZZANIGA, M. S.; HEATHERTON, T.; HALPERN, D. Ciência Psicológica. 5. ed. Porto Alegre: Artmed, 2018.', url: null },
      { label: 'LENT, R. Cem Bilhões de Neurônios? Conceitos Fundamentais de Neurociência. 2. ed. São Paulo: Atheneu, 2010.', url: null }
    ]
  },
  {
    id: 'conhecimentos_gerais',
    title: 'Conhecimentos Gerais e Atualidades',
    category: 'Atualidades',
    tag: 'Prova 07/12/2026',
    icon: 'book',
    summary: 'Avanços na Inteligência Artificial, correções no mapa-múndi na ONU, restrições às bets no Brasil, El Niño extremo no Sul, Revolta da Chibata na Justiça e protestos na Europa.',
    modulesCount: 6,
    dtPath: 'cursos/conhecimentos_gerais/dt_conhecimentos_gerais.js',
    qPath: 'cursos/conhecimentos_gerais/q_conhecimentos_gerais.js',
    mindmapLinks: [
      'Das transformações tecnológicas da IA, o olhar global volta-se às disputas cartográficas e geopolíticas na ONU.',
      'Do cenário internacional, o foco recai sobre a regulação econômica e de saúde pública das apostas online no Brasil.',
      'Além dos desafios regulatórios, o país enfrentou eventos climáticos extremos agravados pelo El Niño no Sul.',
      'No plano institucional e histórico brasileiro, a memória da Revolta da Chibata retorna ao debate judicial.',
      'Por fim, tensões econômicas semelhantes manifestam-se nos protestos europeus contra o aumento do custo de vida.'
    ],
    references: [
      { label: 'UNIÃO EUROPEIA. Regulamento de Inteligência Artificial (AI Act).', url: null },
      { label: 'ONU / UN-GGIM. Comitê de Especialistas em Gestão Global de Informações Geoespaciais.', url: null },
      { label: 'BRASIL. Lei nº 14.790/2023 (Regulamentação das apostas de quota fixa).', url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14790.htm' },
      { label: 'BRASIL. Lei nº 11.756/2008 (Anistia post mortem a João Cândido e participantes da Revolta da Chibata).', url: 'https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2008/lei/l11756.htm' }
    ]
  }
];
