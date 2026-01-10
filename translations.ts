
export const TRANSLATIONS: any = {
  'pt-BR': {
    locale: 'pt-BR',
    language: 'pt-BR',
    dashboard: 'Painel',
    focus: 'Foco',
    aitutor: 'Mentor IA',
    questions: 'Questões',
    stats: 'Estatísticas',
    calendar: 'Calendário',
    achievements: 'Troféus',
    settings: 'Opções',
    summary: 'Resumo',
    revisoes: 'Revisões',
    cronograma: 'Cronograma',
    projetos: 'Provas & Projetos',
    biblioteca: 'Biblioteca',
    roteiros: 'Roteiros',
    welcome: 'Olá',
    readyToStudy: 'Foco total no objetivo.',
    aiTutorTitle: 'Análise Estratégica',
    aiTutorSubtitle: 'O Gemini analisou seu ecossistema de produtividade.',
    generateAIReport: 'Sincronizar IA',
    aiThinking: 'Processando dados da conta...',
    aiStrengths: 'Vantagens Competitivas',
    aiWeaknesses: 'Pontos de Atrito',
    aiStrategy: 'Plano de Batalha',
    motivationQuotes: ["Pense grande, comece agora.", "A disciplina vence o talento."],
    categories: { easy: 'Base', medium: 'Sólido', hard: 'Elite', legendary: 'Mestre', divine: 'Lenda' },
    
    // Focus Timer
    pomodoro: 'Pomodoro',
    stopwatch: 'Cronômetro',
    pomoWork: 'Foco',
    pomoBreak: 'Pausa',
    workLabel: 'Foco',
    breakLabel: 'Pausa',
    timerStart: 'Iniciar',
    timerPause: 'Pausar',
    save: 'Salvar',
    saveSession: 'Salvar Sessão',
    resolvedVolume: 'Volume Resolvido',
    noTopicLabel: 'Geral',
    correctPlaceholder: 'Acertos',
    incorrectPlaceholder: 'Erros',

    // Dashboard & Stats
    studiedToday: 'Estudado Hoje',
    globalPerformance: 'Performance Global',
    totalSessions: 'Sessões',
    recentSubjects: 'Matérias Recentes',
    recentSessions: 'Sessões Recentes',
    streakLabel: 'Dias Seguidos',
    totalToday: 'Total Hoje',
    totalHours: 'Total de Horas',
    timeDistribution: 'Distribuição de Tempo',
    noDataChart: 'Sem dados para exibir.',
    hitRate: 'Acerto',
    totalResolved: 'Resolvidas',
    addSubjectsStats: 'Adicione matérias para começar.',

    // Calendar & History
    historyTitle: 'Histórico',
    historySubtitle: 'Seu progresso ao longo do tempo.',
    todayLabel: 'Hoje',
    activityLabel: 'Atividade',
    noActivityToday: 'Nenhuma atividade registrada.',

    // Daily Summary
    dailyReportTitle: 'Resumo Diário',
    startSessionReport: 'Inicie uma sessão para ver o resumo.',

    // Exams
    provas: 'Provas',
    examTabSubtitle: 'Contagem regressiva para seus objetivos.',
    examNameLabel: 'Nome do Exame',
    examDateLabel: 'Data e Hora',
    daysLabel: 'Dias',
    hoursLabel: 'Horas',
    minutesLabel: 'Minutos',
    secondsLabel: 'Segundos',
    examFinished: 'Prova Concluída!',
    examInvalidDate: 'Data Inválida',
    examPlaceholderHint: 'Defina a data do seu próximo desafio.',
    examConstancyTitle: 'Constância é a Chave',
    examConstancyDesc: 'Pequenos esforços diários geram resultados exponenciais.',

    // Settings & Meta
    profile: 'Perfil',
    usernameLabel: 'Seu Nome',
    usernamePlaceholder: 'Como quer ser chamado?',
    appearance: 'Aparência',
    chooseTheme: 'Escolher Tema',
    lightMode: 'Claro',
    darkMode: 'Escuro',
    languageLabel: 'Idioma',
    statusActive: 'Ativo',
    statusDisabled: 'Inativo',
    testModeFounderNotice: 'Acesso Restrito',
    passwordPlaceholder: 'Senha de acesso...',
    confirm: 'Confirmar',
    export: 'Exportar',
    import: 'Importar',
    resetData: 'Resetar Tudo',
    studyTime: 'Tempo de Estudo',
    totalQuestions: 'Questões Totais',
    epicModeLabel: 'Modo Épico',
    epicModeDescription: 'Efeitos visuais avançados.',
    
    // Share
    shareTitle: 'Compartilhar',
    shareSubtitle: 'Mostre sua evolução.',
    storiesFormatHint: 'Formato Stories (9:16)',
    webFormatHint: 'Formato Web (16:9)',
    noAchievement: 'Nenhuma conquista selecionada.',
    day: 'Dia',
    week: 'Semana',
    month: 'Mês',
    year: 'Ano',

    // Subjects
    subjects_manage: 'Gerenciar Matérias',
    manageSubjects: 'Matérias',
    newSubjectPlaceholder: 'Nova matéria...',
    noSubjects: 'Nenhuma matéria adicionada.',
    topicsLabel: 'Tópicos',
    newTopicPlaceholder: 'Novo tópico...',

    // FAQs
    help: 'Ajuda',
    backup: 'Backup & Dados',
    backupNotice: 'Seus dados são salvos localmente.',
    securityNotice: 'Faça exportações regulares.',
    faqs: [
      { q: "Como funciona?", a: "Use o timer para focar e registre suas questões." },
      { q: "Onde ficam os dados?", a: "No seu navegador (IndexedDB)." }
    ]
  }
};
// Clones
TRANSLATIONS['en-US'] = TRANSLATIONS['pt-BR'];
TRANSLATIONS['es-ES'] = TRANSLATIONS['pt-BR'];
TRANSLATIONS['ru-RU'] = TRANSLATIONS['pt-BR'];
