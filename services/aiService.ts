
import { GoogleGenAI, Type } from "@google/genai";
import { AppState, AIAnalysis } from "../types";

export const aiService = {
  async analyzeStudyData(state: AppState): Promise<AIAnalysis> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // 1. Dados Gerais
    const totalSeconds = state.logs.reduce((acc, l) => acc + l.duration, 0);
    const totalHours = (totalSeconds / 3600).toFixed(1);
    
    // 2. Dados de Tech (Foco Específico solicitado)
    const techSubjects = ['Programação', 'Banco de Dados', 'Java', 'Frontend'];
    const techLogs = state.logs.filter(l => techSubjects.some(t => l.subject.includes(t)));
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

    // 4. Progresso nos Roteiros
    const roadmapProgress = state.roteiros.map(r => {
      const total = r.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
      const done = r.modulos.reduce((acc, m) => acc + m.tarefas.filter(t => t.concluido).length, 0);
      return { 
        titulo: r.titulo, 
        percentual: total > 0 ? (done / total) * 100 : 0
      };
    });

    // 5. Questões
    let totalQuestions = 0;
    let totalCorrect = 0;
    Object.values(state.questions).forEach(q => {
      totalQuestions += q.correct + q.incorrect;
      totalCorrect += q.correct;
    });
    const hitRate = totalQuestions > 0 ? ((totalCorrect / totalQuestions) * 100).toFixed(0) : "0";

    const context = {
      username: state.settings.username,
      totalHorasGerais: totalHours,
      focoTech: {
        horasEstudadas: hoursTech.toFixed(1),
        obs: "Essa métrica é crítica. Se for baixa, critique severamente."
      },
      topMaterias: topSubjects,
      roteiros: roadmapProgress,
      questoes: {
        resolvidas: totalQuestions,
        taxaAcerto: `${hitRate}%`
      }
    };

    const prompt = `
      Atue como um Mentor de Alta Performance Rígido e Implacável (Estilo Navy SEAL / David Goggins / Tech Lead Exigente).
      
      Sua missão é analisar os dados do estudante (JSON abaixo) e fornecer um feedback duro, direto e focado em resultados massivos.
      
      Dados: ${JSON.stringify(context)}
      
      Diretrizes de Personalidade:
      1. NÃO SEJA "BONZINHO". Se os números forem baixos, diga que é vergonhoso. Se forem altos, diga que ainda não é o suficiente para ser o melhor.
      2. FOCO EM TI: Olhe com lupa para as horas de "Programação/Banco de Dados". Se for pouco, questione o comprometimento com a carreira. Se for muito, exija projetos práticos.
      3. VISÃO GLOBAL: Não ignore as outras matérias. Se ele estuda muito Português e nada de Tech, critique o desequilíbrio (ou vice-versa).
      4. EXIJA METAS GRANDES: Fale em dominar o mercado, ser elite, 1%.
      
      Estrutura da Resposta JSON:
      - status: Uma frase curta e impactante definindo o nível atual (ex: "Amador", "Em Evolução", "Elite em Construção", "Medíocre").
      - weakness: Onde ele está falhando miseravelmente (poucas horas, poucas questões, desequilíbrio).
      - strength: O único ponto que salva (se houver). Se não houver, diga "Nenhum ponto forte visível ainda".
      - strategy: Uma ordem direta e imperativa do que fazer essa semana. (Ex: "Dobre as horas de Java. Resolva 100 questões hoje.").
      - quote: Uma frase curta, original e brutal sobre disciplina ou sucesso.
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
            quote: { type: Type.STRING }
          },
          required: ["status", "weakness", "strength", "strategy", "quote"]
        }
      }
    });

    return JSON.parse(response.text) as AIAnalysis;
  }
};
