
import React, { useState } from 'react';
import { Sparkles, BrainCircuit, Target, TrendingUp, Quote, Loader2, ShieldAlert, ListTodo, CalendarRange, Map, Compass } from 'lucide-react';
import { AppState, AIAnalysis, AIMonthlyAnalysis, QuestionData } from '../types';
import { aiService } from '../services/aiService';

interface AITutorViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
  onUpdateStats?: (subject: string, data: QuestionData, logChange: { correct: number, incorrect: number }) => void;
}

const AITutorView: React.FC<AITutorViewProps> = ({ state, theme, t }) => {
  const isLight = theme === 'light';
  
  // Weekly Analysis State
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);

  // Monthly Analysis State
  const [loadingMonthly, setLoadingMonthly] = useState(false);
  const [monthlyAnalysis, setMonthlyAnalysis] = useState<AIMonthlyAnalysis | null>(null);

  const handleGenerateAnalysis = async () => {
    setLoadingAnalysis(true);
    try {
      const result = await aiService.analyzeStudyData(state);
      setAnalysis(result);
    } catch (error) {
      console.error(error);
      alert("Erro ao conectar com a IA. Verifique sua conexão ou tente mais tarde.");
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const handleGenerateMonthly = async () => {
    setLoadingMonthly(true);
    try {
      const result = await aiService.analyzeMonthlyProgress(state);
      setMonthlyAnalysis(result);
    } catch (error) {
      console.error(error);
      alert("Erro ao gerar análise mensal.");
    } finally {
      setLoadingMonthly(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20 px-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl text-white shadow-lg shadow-purple-600/20">
            <Sparkles size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.aitutor}</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>{t.aiTutorSubtitle}</p>
      </div>

      {!analysis && !loadingAnalysis && (
        <div className={`p-12 rounded-[3rem] border-2 border-dashed flex flex-col items-center text-center gap-8 transition-all ${
          isLight ? 'bg-white border-indigo-100' : 'bg-[#0c0c0e] border-indigo-500/20'
        }`}>
          <div className="w-24 h-24 bg-indigo-500/10 rounded-full flex items-center justify-center animate-pulse">
            <BrainCircuit size={48} className="text-indigo-500" />
          </div>
          <div className="space-y-2">
            <h2 className={`text-xl font-bold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>Plano de Batalha IA</h2>
            <p className={`text-sm max-w-sm ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
              Analisamos seu histórico de horas (Tech) e acertos (Base) para criar ordens rígidas.
            </p>
          </div>
          <button 
            onClick={handleGenerateAnalysis}
            className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-3 uppercase tracking-widest text-xs"
          >
            <Sparkles size={18} /> {t.generateAIReport}
          </button>
        </div>
      )}

      {loadingAnalysis && (
        <div className="py-20 flex flex-col items-center justify-center gap-6 animate-pulse">
          <Loader2 className="animate-spin text-indigo-500" size={48} />
          <p className="font-black text-indigo-500 uppercase tracking-widest text-xs">{t.aiThinking}</p>
        </div>
      )}

      {analysis && !loadingAnalysis && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-slide-in">
          {/* Status Geral */}
          <div className={`p-8 rounded-[2.5rem] border md:col-span-2 relative overflow-hidden ${
            isLight ? 'bg-white border-indigo-100 shadow-xl' : 'glass-panel bg-gradient-to-br from-indigo-500/10 to-transparent border-indigo-500/20'
          }`}>
              <div className="flex items-center gap-3 mb-4">
                <BrainCircuit size={20} className="text-indigo-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">Status Cognitivo</span>
              </div>
              <p className={`text-xl font-bold leading-relaxed ${isLight ? 'text-slate-800' : 'text-white'}`}>
                {analysis.status}
              </p>
          </div>

          {/* Metas Semanais Rígidas */}
          <div className={`p-8 rounded-[2.5rem] border md:col-span-2 shadow-xl ${
            isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'
          }`}>
             <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-indigo-600 rounded-lg text-white">
                   <ListTodo size={20} />
                </div>
                <span className="text-xs font-black uppercase tracking-widest">Ordens da Semana</span>
             </div>
             <div className="space-y-3">
                {analysis.weeklyTargets?.map((target, idx) => (
                  <div key={idx} className={`flex items-start gap-4 p-4 rounded-2xl border transition-all ${
                    isLight ? 'bg-zinc-50 border-zinc-100' : 'bg-zinc-900/40 border-zinc-800'
                  }`}>
                     <div className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${isLight ? 'border-zinc-300' : 'border-zinc-700'}`}>
                        <span className="text-[10px] font-black">{idx + 1}</span>
                     </div>
                     <p className={`text-sm font-bold leading-relaxed ${isLight ? 'text-slate-700' : 'text-zinc-200'}`}>
                       {target}
                     </p>
                  </div>
                ))}
             </div>
          </div>

          {/* Pontos Fortes e Fracos */}
          <div className={`p-8 rounded-[2.5rem] border ${isLight ? 'bg-emerald-50 border-emerald-100' : 'bg-emerald-500/5 border-emerald-500/20'}`}>
              <div className="flex items-center gap-3 mb-4">
                <TrendingUp size={20} className="text-emerald-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500">{t.aiStrengths}</span>
              </div>
              <p className={`text-sm font-bold leading-relaxed ${isLight ? 'text-emerald-900' : 'text-emerald-100'}`}>
                {analysis.strength}
              </p>
          </div>

          <div className={`p-8 rounded-[2.5rem] border ${isLight ? 'bg-rose-50 border-rose-100' : 'bg-rose-500/5 border-rose-500/20'}`}>
              <div className="flex items-center gap-3 mb-4">
                <ShieldAlert size={20} className="text-rose-500" />
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-500">{t.aiWeaknesses}</span>
              </div>
              <p className={`text-sm font-bold leading-relaxed ${isLight ? 'text-rose-900' : 'text-rose-100'}`}>
                {analysis.weakness}
              </p>
          </div>

          {/* Estratégia */}
          <div className={`p-10 rounded-[3rem] border md:col-span-2 bg-indigo-600 text-white shadow-2xl shadow-indigo-600/20 relative overflow-hidden group`}>
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                <Target size={120} />
              </div>
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <Target size={24} />
                  <span className="text-xs font-black uppercase tracking-widest">{t.aiStrategy}</span>
                </div>
                <p className="text-lg font-bold leading-relaxed">
                  {analysis.strategy}
                </p>
              </div>
          </div>

          {/* Frase Motivacional */}
          <div className={`p-8 rounded-[2.5rem] border md:col-span-2 text-center italic ${
            isLight ? 'bg-slate-50 border-slate-200 text-slate-500' : 'bg-zinc-900/40 border-zinc-800 text-zinc-400'
          }`}>
              <Quote className="mx-auto mb-4 opacity-20" size={32} />
              <p className="text-lg font-medium leading-relaxed">
                "{analysis.quote}"
              </p>
          </div>

          {/* Botões de Ação */}
          <div className="md:col-span-2 flex flex-col gap-4 items-center">
            <button 
              onClick={handleGenerateAnalysis}
              className={`w-full md:w-auto px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                isLight ? 'bg-slate-200 text-slate-600 hover:bg-slate-300' : 'bg-zinc-800 text-zinc-500 hover:text-white'
              }`}
            >
              Recalcular Análise Semanal
            </button>

            {/* Monthly Button */}
            {!monthlyAnalysis && !loadingMonthly && (
              <button 
                onClick={handleGenerateMonthly}
                className="w-full md:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-600 to-amber-600 hover:from-purple-500 hover:to-amber-500 text-white font-black rounded-2xl shadow-xl shadow-purple-600/20 transition-all active:scale-95 text-xs uppercase tracking-widest"
              >
                <CalendarRange size={16} /> Gerar Estratégia Mensal
              </button>
            )}
            
            {loadingMonthly && (
               <div className="flex items-center gap-3 text-purple-500 font-bold text-xs uppercase tracking-widest animate-pulse">
                 <Loader2 className="animate-spin" size={16} /> Processando dados do mês...
               </div>
            )}
          </div>

          {/* RELATÓRIO MENSAL */}
          {monthlyAnalysis && (
            <div className={`mt-8 md:col-span-2 p-10 rounded-[3rem] border relative overflow-hidden animate-slide-up ${
              isLight 
               ? 'bg-gradient-to-br from-purple-50 via-white to-amber-50 border-purple-100 shadow-2xl' 
               : 'bg-gradient-to-br from-[#1a1025] via-[#0c0c0e] to-[#1a1005] border-purple-500/20 shadow-purple-900/20'
            }`}>
               <div className="absolute top-0 right-0 p-10 opacity-5">
                 <Map size={180} />
               </div>

               <div className="relative z-10 space-y-8">
                 <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-purple-500 rounded-lg text-white shadow-lg shadow-purple-500/30">
                       <Compass size={24} />
                    </div>
                    <h2 className={`text-2xl font-black ${isLight ? 'text-purple-900' : 'text-purple-100'}`}>Visão Estratégica Mensal</h2>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                       <h3 className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-purple-400' : 'text-purple-400'}`}>Análise do Passado</h3>
                       <p className={`text-sm font-medium leading-relaxed ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>
                         {monthlyAnalysis.monthSummary}
                       </p>
                    </div>
                    <div className="space-y-2">
                       <h3 className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-amber-500' : 'text-amber-500'}`}>Correção de Rota</h3>
                       <p className={`text-sm font-bold leading-relaxed ${isLight ? 'text-slate-800' : 'text-white'}`}>
                         {monthlyAnalysis.focusCorrection}
                       </p>
                    </div>
                 </div>

                 <div className={`p-6 rounded-[2rem] border ${isLight ? 'bg-white/60 border-purple-100' : 'bg-white/5 border-purple-500/20'}`}>
                    <h3 className={`text-xs font-black uppercase tracking-widest mb-4 flex items-center gap-2 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                      <Target size={14} /> Metas do Mês
                    </h3>
                    <div className="space-y-3">
                      {monthlyAnalysis.monthlyTargets.map((target, idx) => (
                        <div key={idx} className="flex items-start gap-3">
                           <div className={`mt-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                             isLight ? 'bg-purple-100 text-purple-600' : 'bg-purple-900/50 text-purple-300'
                           }`}>{idx + 1}</div>
                           <span className={`text-sm font-bold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>{target}</span>
                        </div>
                      ))}
                    </div>
                 </div>
                 
                 <div className="flex justify-end">
                    <button onClick={() => setMonthlyAnalysis(null)} className={`text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-zinc-400 hover:text-zinc-600' : 'text-zinc-600 hover:text-zinc-400'}`}>Fechar Relatório Mensal</button>
                 </div>
               </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AITutorView;
