
import React, { useState, useMemo } from 'react';
import { BookCheck, Calendar, AlertCircle, CheckCircle2, History, TrendingUp, Info } from 'lucide-react';
import { AppState, RevisaoItem } from '../types';

interface RevisionViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const RevisionView: React.FC<RevisionViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const [activeTab, setActiveTab] = useState<'priorities' | 'tomorrow' | 'agenda'>('priorities');

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const filteredRevisions = useMemo(() => {
    const list = state.revisoes || [];
    if (activeTab === 'priorities') {
      return list.filter(r => r.dataProxima <= todayStr).sort((a, b) => a.dataProxima.localeCompare(b.dataProxima));
    }
    if (activeTab === 'tomorrow') {
      return list.filter(r => r.dataProxima === tomorrowStr);
    }
    return list.sort((a, b) => a.dataProxima.localeCompare(b.dataProxima));
  }, [state.revisoes, activeTab, todayStr, tomorrowStr]);

  const handleReview = (id: string, accuracy: number) => {
    updateState(prev => {
      const revisoes = prev.revisoes.map(rev => {
        if (rev.id !== id) return rev;

        let multiplier = 1;
        if (accuracy > 80) multiplier = 2;
        else if (accuracy >= 50) multiplier = 1.5;
        else multiplier = 1;

        const nextInterval = accuracy < 50 ? 1 : Math.min(90, Math.round((rev.intervaloDias || 1) * multiplier));
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + nextInterval);

        return {
          ...rev,
          dataUltima: new Date().toISOString().split('T')[0],
          dataProxima: nextDate.toISOString().split('T')[0],
          intervaloDias: nextInterval,
          historicoAcertos: [...(rev.historicoAcertos || []), accuracy]
        };
      });
      return { ...prev, revisoes };
    });
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-600 rounded-2xl text-white shadow-lg shadow-emerald-600/20">
            <BookCheck size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Cérebro de Revisões</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Algoritmo de repetição espaçada baseado em performance.</p>
      </div>

      <div className="flex gap-2 p-1 bg-zinc-900/50 border border-zinc-800 rounded-2xl w-fit">
        {[
          { id: 'priorities', label: 'Prioridades', icon: AlertCircle },
          { id: 'tomorrow', label: 'Amanhã', icon: Calendar },
          { id: 'agenda', label: 'Agenda Completa', icon: History }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === tab.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <tab.icon size={14} /> {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRevisions.length > 0 ? filteredRevisions.map(rev => {
          const isOverdue = rev.dataProxima < todayStr;
          return (
            <div key={rev.id} className={`p-8 rounded-[2.5rem] border shadow-xl flex flex-col gap-6 group transition-all ${
              isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/40 border-zinc-800 hover:border-indigo-500/20'
            }`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className={`font-black text-lg mb-1 ${isLight ? 'text-slate-800' : 'text-white'}`}>{rev.assunto}</h3>
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">{rev.materia}</span>
                </div>
                {isOverdue && (
                  <div className="px-3 py-1 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-full text-[10px] font-black uppercase animate-pulse">
                    Atrasada
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-2xl flex items-center justify-between ${isLight ? 'bg-zinc-50' : 'bg-zinc-950/50'}`}>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-zinc-500 uppercase">Próxima</span>
                  <span className="text-sm font-bold">{rev.dataProxima}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black text-zinc-500 uppercase">Intervalo</span>
                  <span className="text-sm font-bold text-indigo-500">{rev.intervaloDias} dias</span>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[10px] font-black text-zinc-500 uppercase text-center mb-2">Registrar Performance</p>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => handleReview(rev.id, 90)} className="p-3 bg-emerald-600/10 border border-emerald-600/20 text-emerald-500 rounded-xl text-[10px] font-black hover:bg-emerald-600 hover:text-white transition-all">Ótimo (x2)</button>
                  <button onClick={() => handleReview(rev.id, 65)} className="p-3 bg-indigo-600/10 border border-indigo-600/20 text-indigo-400 rounded-xl text-[10px] font-black hover:bg-indigo-600 hover:text-white transition-all">Bom (x1.5)</button>
                  <button onClick={() => handleReview(rev.id, 30)} className="p-3 bg-rose-600/10 border border-rose-600/20 text-rose-500 rounded-xl text-[10px] font-black hover:bg-rose-600 hover:text-white transition-all">Esqueci (Reseta)</button>
                </div>
              </div>
            </div>
          );
        }) : (
          <div className="col-span-full py-20 flex flex-col items-center gap-4 opacity-40">
            <CheckCircle2 size={48} className="text-emerald-500" />
            <p className="font-black uppercase tracking-widest text-xs">Nenhuma revisão pendente para este filtro.</p>
          </div>
        )}
      </div>

      <div className="p-8 rounded-[2.5rem] bg-indigo-600/10 border border-indigo-500/20 flex gap-6 items-center">
        <Info className="text-indigo-500 shrink-0" size={32} />
        <div className="text-sm">
          <p className="font-bold text-indigo-100 mb-1">Como funciona o algoritmo?</p>
          <p className="text-indigo-400 leading-relaxed">O sistema dobra o tempo de descanso se você acertar mais de 80%. Se esquecer, ele volta para hoje ou amanhã para reforçar a memória. Teto máximo de 90 dias.</p>
        </div>
      </div>
    </div>
  );
};

export default RevisionView;
