
import React, { useState } from 'react';
import { Clock, Plus, Minus, Calendar, Trash2 } from 'lucide-react';
import { AppState, StudyBlock } from '../types';

interface ScheduleViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const DAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const ScheduleView: React.FC<ScheduleViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const [addingToDay, setAddingToDay] = useState<number | null>(null);

  const updateBlocks = (dayIndex: number, subject: string, delta: number) => {
    updateState(prev => {
      // 1. Atualizar a definição do Cronograma
      const currentDay = prev.cronograma[dayIndex] || { materias: [] };
      const materias = [...currentDay.materias];
      const idx = materias.findIndex(m => m.nome === subject);

      if (idx >= 0) {
        const newBlocks = materias[idx].blocos + delta;
        if (newBlocks <= 0) {
           materias.splice(idx, 1); // Remove se zerar
        } else {
           materias[idx].blocos = newBlocks;
        }
      } else if (delta > 0) {
        materias.push({ nome: subject, blocos: delta });
      }

      // 2. Atualizar os StudyBlocks (Blocos Reais) APENAS se for o dia de hoje
      // Lógica Incremental: Não reseta o array, apenas adiciona ou remove o necessário.
      let newStudyBlocks = [...(prev.studyBlocks || [])];
      const todayIndex = new Date().getDay();
      
      if (dayIndex === todayIndex) {
        if (delta > 0) {
          // Adicionar novos blocos
          for (let i = 0; i < delta; i++) {
            newStudyBlocks.push({
              id: Date.now().toString() + Math.random(),
              subject: subject,
              status: 'open',
              tasks: []
            });
          }
        } else {
          // Remover blocos (delta é negativo)
          let countToRemove = Math.abs(delta);
          
          while (countToRemove > 0) {
            // Estratégia de Remoção Inteligente:
            // 1. Tenta remover o último bloco ABERTO desta matéria (para não apagar o que já foi feito).
            // 2. Se não houver aberto, remove o último bloco CONCLUÍDO.
            
            let removeIdx = -1;
            
            // Busca reverso pelo último aberto
            for (let i = newStudyBlocks.length - 1; i >= 0; i--) {
              if (newStudyBlocks[i].subject === subject && newStudyBlocks[i].status === 'open') {
                removeIdx = i;
                break;
              }
            }

            // Fallback: Busca reverso por qualquer um
            if (removeIdx === -1) {
               for (let i = newStudyBlocks.length - 1; i >= 0; i--) {
                if (newStudyBlocks[i].subject === subject) {
                  removeIdx = i;
                  break;
                }
              }
            }

            if (removeIdx !== -1) {
              newStudyBlocks.splice(removeIdx, 1);
              countToRemove--;
            } else {
              break; // Não há mais blocos dessa matéria para remover
            }
          }
        }
      }

      return {
        ...prev,
        cronograma: { ...prev.cronograma, [dayIndex]: { materias } },
        studyBlocks: newStudyBlocks
      };
    });
  };

  const handleAddSubject = (dayIndex: number, subject: string) => {
    updateBlocks(dayIndex, subject, 1);
    setAddingToDay(null);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-600/20">
            <Clock size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.cronograma}</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Planejamento macro de blocos de estudo.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {DAYS.map((dayName, dayIdx) => {
          const dayData = state.cronograma[dayIdx] || { materias: [] };
          const activeSubjects = dayData.materias.filter(m => m.blocos > 0);
          
          return (
            <div key={dayIdx} className={`p-6 rounded-[2rem] border shadow-xl transition-all flex flex-col h-full ${
              isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/40 border-zinc-800'
            }`}>
              <div className="flex items-center gap-2 mb-6 border-b border-zinc-800/50 pb-4">
                <Calendar size={18} className="text-indigo-500" />
                <h3 className={`font-black uppercase tracking-widest text-xs ${isLight ? 'text-slate-900' : 'text-zinc-300'}`}>{dayName}</h3>
              </div>

              <div className="space-y-4 flex-1">
                {activeSubjects.length > 0 ? activeSubjects.map(m => (
                  <div key={m.nome} className="flex items-center justify-between group">
                    <span className={`text-sm font-bold truncate pr-2 ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>{m.nome}</span>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => updateBlocks(dayIdx, m.nome, -1)}
                        className={`p-1.5 rounded-lg border transition-all ${isLight ? 'hover:bg-zinc-100 hover:text-red-500' : 'hover:bg-zinc-800 border-zinc-800 text-zinc-500 hover:text-red-400'}`}
                      >
                        {m.blocos === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                      </button>
                      <span className={`text-sm font-black font-mono w-4 text-center text-indigo-500`}>{m.blocos}</span>
                      <button 
                        onClick={() => updateBlocks(dayIdx, m.nome, 1)}
                        className={`p-1.5 rounded-lg border transition-all ${isLight ? 'hover:bg-zinc-100' : 'hover:bg-zinc-800 border-zinc-800 text-zinc-500'}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                )) : (
                   <div className={`text-center py-6 text-xs italic ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      Dia livre.
                   </div>
                )}
              </div>
              
              <div className="mt-6 pt-4 border-t border-zinc-800/30">
                 {addingToDay === dayIdx ? (
                   <div className="animate-slide-down">
                     <select 
                       className={`w-full p-2 rounded-xl text-xs font-bold mb-2 outline-none ${isLight ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-800 text-zinc-300'}`}
                       onChange={(e) => {
                         if(e.target.value) handleAddSubject(dayIdx, e.target.value);
                       }}
                       defaultValue=""
                       autoFocus
                       onBlur={() => setAddingToDay(null)}
                     >
                       <option value="" disabled>Escolha a matéria...</option>
                       {state.subjects.filter(s => !activeSubjects.some(active => active.nome === s)).map(s => (
                         <option key={s} value={s}>{s}</option>
                       ))}
                     </select>
                   </div>
                 ) : (
                   <button 
                    onClick={() => setAddingToDay(dayIdx)}
                    className={`w-full py-2 rounded-xl border border-dashed flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest transition-all ${
                      isLight ? 'border-zinc-300 text-zinc-400 hover:border-indigo-400 hover:text-indigo-600' : 'border-zinc-800 text-zinc-600 hover:border-zinc-700 hover:text-zinc-400'
                    }`}
                   >
                     <Plus size={12} /> Adicionar
                   </button>
                 )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ScheduleView;
