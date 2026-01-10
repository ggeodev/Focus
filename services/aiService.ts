
import { GoogleGenAI, Type } from "@google/genai";
import { AppState, AIAnalysis } from "../types";

export const aiService = {
  async analyzeStudyData(state: AppState): Promise<AIAnalysis> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Filtrar dados especificamente para Tech
    const techSubjects = ['Programação', 'Banco de Dados'];
    
    const techLogs = state.logs.filter(l => techSubjects.includes(l.subject));
    const hoursProgramming = techLogs.filter(l => l.subject === 'Programação').reduce((a, b) => a + b.duration, 0) / 3600;
    const hoursDB = techLogs.filter(l => l.subject === 'Banco de Dados').reduce((a, b) => a + b.duration, 0) / 3600;
    
    const roadmapProgress = state.roteiros.map(r => {
      const total = r.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
      const done = r.modulos.reduce((acc, m) => acc + m.tarefas.filter(t => t.concluido).length, 0);
      return { 
        titulo: r.titulo, 
        percentual: total > 0 ? (done / total) * 100 : 0,
        aulasConcluidas: done,
        totalAulas: total
      };
    });

    const context = {
      user: state.settings.username,
      focoPrincipal: "Programação e Banco de Dados",
      metricasChave: {
        horasProgramacao: hoursProgramming.toFixed(1),
        horasBancoDados: hoursDB.toFixed(1),
      },
      roteiros: roadmapProgress,
      obs: "O usuário NÃO está focado em resolver questões no momento. O foco é 'Hard Work' em horas de estudo e avanço nos roteiros (aulas)."
    };

    const prompt = `
      Atue como um Tech Lead e Mentor de Carreira Sênior. 
      Analise os dados do estudante (JSON abaixo) focando EXCLUSIVAMENTE em Programação e Banco de Dados.
      
      Dados: ${JSON.stringify(context)}
      
      Diretrizes:
      1. IGNORE métricas de questões. Foque apenas nas Horas Estudadas e no Progresso dos Roteiros.
      2. Se as horas forem baixas, seja duro e cobre consistência ("Hard Work").
      3. Se houver progresso nos roteiros, elogie a constância técnica.
      4. O "status" deve ser algo como "Júnior em Evolução", "Estagnado", "Focado", etc.
      5. A "strategy" deve ser um conselho prático sobre como avançar no próximo módulo do roteiro ou aumentar as horas de código.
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
