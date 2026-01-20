
import { GoogleGenAI, Type } from "@google/genai";
import { AppState, AIAnalysis, AIMonthlyAnalysis, UltraProject, UltraPlan } from "../types";

export const aiService = {
  async analyzeStudyData(state: AppState): Promise<AIAnalysis> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Identificar matérias Tech (Não devem ter questões analisadas)
    const techKeywords = ['Programação', 'Banco de Dados', 'Java', 'Frontend', 'Backend', 'Dev', 'Computação'];
    const isTechSubject = (subject: string) => techKeywords.some(k => subject.includes(k));

    // 1. Dados Gerais
    const totalSeconds = state.logs.reduce((acc, l) => acc + l.duration, 0);
    const totalHours = (totalSeconds / 3600).toFixed(1);
    
    // 2. Dados de Tech (Foco em HORAS e ROTEIROS)
    const techLogs = state.logs.filter(l => isTechSubject(l.subject));
    const hoursTech = techLogs.reduce((a, b) => a + b.duration, 0) / 3600;
    
    // 3. Distribuição Geral (Top 3 matérias)
    const subjectTimes: Record<string, number> = {};
    state.logs.forEach(l => {
      subjectTimes[l.subject] = (subjectTimes[l.subject] || 0) + l.duration;
    });
    const topSubjects = Object.entries(subjectTimes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name, dur]) => `${name} (${(dur/3600).toFixed(1)}h)`)
      .join(', ');

    // 4. Progresso nos Roteiros (Crucial para Tech)
    const roadmapProgress = state.roteiros.map(r => {
      const total = r.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
      const done = r.modulos.reduce((acc, m) => acc + m.tarefas.filter(t => t.concluido).length, 0);
      return { 
        titulo: r.titulo, 
        percentual: total > 0 ? (done / total) * 100 : 0
      };
    });

    // 5. Questões (FILTRADO: Apenas matérias NÃO-TECH como Português, Matemática, Direito)
    let validQuestionsTotal = 0;
    let validQuestionsCorrect = 0;
    
    Object.entries(state.questions).forEach(([subject, data]) => {
      if (!isTechSubject(subject)) {
        validQuestionsTotal += data.correct + data.incorrect;
        validQuestionsCorrect += data.correct;
      }
    });
    
    const hitRate = validQuestionsTotal > 0 ? ((validQuestionsCorrect / validQuestionsTotal) * 100).toFixed(0) : "0";

    const context = {
      username: state.settings.username,
      totalHorasGerais: totalHours,
      focoTech: {
        horasEstudadas: hoursTech.toFixed(1),
        obs: "Para TI/Programação: IGNORE questões. Foque APENAS em horas estudadas e progresso nos roteiros."
      },
      topMaterias: topSubjects,
      roteiros: roadmapProgress,
      questoesAcademicas: {
        obs: "Dados apenas de Matemática, Português, Direito, etc. (Matérias de base/concurso).",
        resolvidas: validQuestionsTotal,
        taxaAcerto: `${hitRate}%`
      }
    };

    const prompt = `
      Atue como um Mentor de Alta Performance Rígido e Implacável (Estilo Navy SEAL / Tech Lead Exigente).
      
      Sua missão é analisar os dados do estudante (JSON abaixo) e fornecer um feedback duro e metas semanais.
      
      Dados: ${JSON.stringify(context)}
      
      Diretrizes de Personalidade & Análise:
      1. TECNOLOGIA (Programação/BD): Ignore acertos de questões. Cobre volume de horas (coding time) e conclusão dos Roteiros/Projetos. Se os roteiros estiverem parados, critique severamente.
      2. BASE (Matemática/Português): Aqui sim, analise a taxa de acerto das questões. Se estiver baixo (<70%), exija revisão teórica.
      3. METAS SEMANAIS: Devem ser mistas. Ex: "Finalizar Módulo X de Java", "Fazer 50 questões de Português", "Codar 15h essa semana".
      
      Estrutura da Resposta JSON:
      - status: Uma frase curta e impactante definindo o nível atual.
      - weakness: Onde ele está falhando (Ex: Pouco código, muitos erros em matemática, roteiros estagnados).
      - strength: O único ponto que salva.
      - strategy: Uma ordem direta e imperativa do que fazer essa semana.
      - quote: Uma frase curta e brutal sobre disciplina.
      - weeklyTargets: Lista com 3 metas RÍGIDAS para a semana (Misture conclusão de roteiro com volume de estudo).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            status: { type: Type.STRING },
            weakness: { type: Type.STRING },
            strength: { type: Type.STRING },
            strategy: { type: Type.STRING },
            quote: { type: Type.STRING },
            weeklyTargets: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["status", "weakness", "strength", "strategy", "quote", "weeklyTargets"]
        }
      }
    });

    return JSON.parse(response.text) as AIAnalysis;
  },

  async analyzeMonthlyProgress(state: AppState): Promise<AIMonthlyAnalysis> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    // Filtrar dados dos últimos 30 dias
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    const monthlyLogs = state.logs.filter(l => new Date(l.date) >= thirtyDaysAgo);
    const totalHoursMonth = (monthlyLogs.reduce((acc, l) => acc + l.duration, 0) / 3600).toFixed(1);
    
    // Contagem de horas por matéria no mês
    const subjectsMap: Record<string, number> = {};
    monthlyLogs.forEach(l => {
      subjectsMap[l.subject] = (subjectsMap[l.subject] || 0) + (l.duration / 3600);
    });
    
    const topMonthlySubjects = Object.entries(subjectsMap)
      .sort((a, b) => b[1] - a[1])
      .map(([s, h]) => `${s}: ${h.toFixed(1)}h`)
      .join(', ');

    const context = {
      periodo: "Últimos 30 dias",
      totalHoras: totalHoursMonth,
      distribuicao: topMonthlySubjects,
      roteiros: state.roteiros.map(r => r.titulo), // Apenas nomes para contexto
      nivelAtual: state.unlockedAchievements?.length || 0 // Usar conquistas como proxy de nível
    };

    const prompt = `
      Atue como um Estrategista de Carreira e Estudos de Longo Prazo.
      Analise o mês que passou e defina o próximo mês.
      
      Dados do Mês Passado: ${JSON.stringify(context)}
      
      Objetivo:
      1. Resumo do Mês: Uma análise fria se o volume de ${totalHoursMonth} horas é digno de alguém que quer vencer.
      2. Correção de Rota: O que mudar drasticamente para o próximo mês.
      3. Metas Mensais: 3 Grandes Marcos para alcançar em 30 dias. Foque em finalizar Roteiros inteiros ou grandes volumes de horas.
      
      Saída JSON:
      - monthSummary: Análise do desempenho mensal.
      - focusCorrection: O que deve mudar na atitude ou método.
      - monthlyTargets: 3 metas grandes e ambiciosas para o próximo mês.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            monthSummary: { type: Type.STRING },
            monthlyTargets: { type: Type.ARRAY, items: { type: Type.STRING } },
            focusCorrection: { type: Type.STRING }
          },
          required: ["monthSummary", "monthlyTargets", "focusCorrection"]
        }
      }
    });

    return JSON.parse(response.text) as AIMonthlyAnalysis;
  },

  async generateUltraPlan(mission: string, months: number): Promise<UltraPlan> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
      Atue como um Especialista em Ultralearning (baseado em Scott Young).
      Crie um plano de aprendizado agressivo e estruturado.
      
      Missão: "${mission}"
      Tempo Limite: ${months} meses.
      
      Estrutura JSON Obrigatória:
      - metalearningMap: Explicação de COMO aprender isso (conceitos, fatos, procedimentos). O território.
      - syllabus: Lista ordenada de tópicos/assuntos macro para estudar.
      - drills: Lista de exercícios práticos isolados para treinar fraquezas (Drills). {title, description}
      - directness: Lista de atividades "Direto ao Ponto" (fazer a coisa real). {title, description}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            metalearningMap: { type: Type.STRING },
            syllabus: { type: Type.ARRAY, items: { type: Type.STRING } },
            drills: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["title", "description"]
              }
            },
            directness: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING }
                },
                required: ["title", "description"]
              }
            }
          },
          required: ["metalearningMap", "syllabus", "drills", "directness"]
        }
      }
    });

    return JSON.parse(response.text) as UltraPlan;
  },

  async analyzeUltraProgress(project: UltraProject, report: string): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const context = {
      mission: project.mission,
      metalearningMap: project.plan.metalearningMap,
      report: report
    };

    const prompt = `
      Atue como um Mentor de Ultralearning.
      O aluno enviou um relatório semanal sobre o projeto: "${project.mission}".
      
      Contexto (Mapa e Relatório): ${JSON.stringify(context)}
      
      Forneça um feedback curto, direto e brutalmente honesto.
      1. Identifique se ele está procrastinando ou praticando "fake work" (leitura passiva).
      2. Sugira uma correção imediata para a próxima semana focada em "Directness" (fazer a coisa real).
      
      Retorne APENAS o texto do feedback.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });

    return response.text;
  }
};
