
import React, { useState } from 'react';
import { Sparkles, BrainCircuit, Target, TrendingUp, Quote, Loader2, ShieldAlert } from 'lucide-react';
import { AppState, AIAnalysis } from '../types';
import { aiService } from '../services/aiService';

interface AITutorViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
}

const AITutorView: React.FC<AITutorViewProps> = ({ state, theme, t }) => {
  const isLight = theme === 'light';
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const result = await aiService.analyzeStudyData(state);
      setAnalysis(result);
    } catch (error) {
      console.error(error);
      alert("Erro ao conectar com a IA. Verifique sua conexão ou tente mais tarde.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-fade-in pb-20 px-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl text-white shadow-lg shadow-purple-600/20">
            <Sparkles size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.aiTutorTitle}</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>{t.aiTutorSubtitle}</p>
      </div>

      {!analysis && !loading && (
        <div className={`p-12 rounded-[3rem] border-2 border-dashed flex flex-col items-center text-center gap-8 transition-all ${
          isLight ? 'bg-white border-indigo-100' : 'bg-[#0c0c0e] border-indigo-500/20'
        }`}>
          <div className="w-24 h-24 bg-indigo-500/10 rounded-full flex items-center justify-center animate-pulse">
            <BrainCircuit size={48} className="text-indigo-500" />
          </div>
          <div className="space-y-2">
            <h2 className={`text-xl font-bold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>Plano de Batalha IA</h2>
            <p className={`text-sm max-w-sm ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
              Analisamos seu histórico de estudos, aproveitamento de questões e metas semanais para criar uma rota otimizada.
            </p>
          </div>
          <button 
            onClick={handleGenerate}
            className="px-10 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/30 transition-all active:scale-95 flex items-center gap-3 uppercase tracking-widest text-xs"
          >
            <Sparkles size={18} /> {t.generateAIReport}
          </button>
        </div>
      )}

      {loading && (
        <div className="py-20 flex flex-col items-center justify-center gap-6 animate-pulse">
          <Loader2 className="animate-spin text-indigo-500" size={48} />
          <p className="font-black text-indigo-500 uppercase tracking-widest text-xs">{t.aiThinking}</p>
        </div>
      )}

      {analysis && !loading && (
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

          <div className="md:col-span-2 flex justify-center">
            <button 
              onClick={handleGenerate}
              className={`px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                isLight ? 'bg-slate-200 text-slate-600 hover:bg-slate-300' : 'bg-zinc-800 text-zinc-500 hover:text-white'
              }`}
            >
              Recalcular Análise
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AITutorView;
