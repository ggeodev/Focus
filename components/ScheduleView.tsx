
import React, { useState, useMemo } from 'react';
import { Clock, Plus, Minus, Calendar, Trash2, Zap, BarChart3, ChevronDown } from 'lucide-react';
import { AppState, StudyBlock, CronogramaDia } from '../types';
import { formatTimeShort } from '../utils';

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
  const primaryColor = state.settings.primaryColor || 'indigo';

  // Duração do bloco em minutos (padrão 50 se não definido)
  const blockDuration = state.settings.defaultPomoDuration || 50;

  // Cálculos Gerais da Semana
  const weeklyStats = useMemo(() => {
    let totalBlocks = 0;
    const distribution: Record<string, number> = {};

    Object.values(state.cronograma).forEach((day: CronogramaDia) => {
      day.materias.forEach(m => {
        totalBlocks += m.blocos;
        distribution[m.nome] = (distribution[m.nome] || 0) + m.blocos;
      });
    });

    const totalMinutes = totalBlocks * blockDuration;
    const totalHours = totalMinutes / 60;

    return { totalBlocks, totalHours, distribution };
  }, [state.cronograma, blockDuration]);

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

      // 2. Atualizar os StudyBlocks (Blocos Reais) se for hoje
      let newStudyBlocks = [...(prev.studyBlocks || [])];
      const todayIndex = new Date().getDay();
      
      if (dayIndex === todayIndex) {
        if (delta > 0) {
          for (let i = 0; i < delta; i++) {
            newStudyBlocks.push({
              id: Date.now().toString() + Math.random(),
              subject: subject,
              status: 'open',
              tasks: []
            });
          }
        } else {
          let countToRemove = Math.abs(delta);
          while (countToRemove > 0) {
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
              break;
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

  // Helper para formatar horas (ex: 1.5h)
  const formatHours = (blocks: number) => {
    const hours = (blocks * blockDuration) / 60;
    // Se for inteiro, não mostra decimal. Se tiver decimal, mostra 1 casa.
    return hours % 1 === 0 ? `${hours}h` : `${hours.toFixed(1)}h`;
  };

  return (
    <div className="space-y-10 animate-fade-in pb-20">
      
      {/* HEADER HERO SECTION */}
      <div className="flex flex-col md:flex-row gap-8 items-start justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className={`p-3 bg-${primaryColor}-600 rounded-2xl text-white shadow-lg shadow-${primaryColor}-600/20`}>
              <Clock size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.cronograma}</h1>
          </div>
          <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Planeje sua semana bloco a bloco ({blockDuration}min).</p>
        </div>

        {/* Weekly Stats Card */}
        <div className={`flex items-center gap-6 px-8 py-6 rounded-[2rem] border shadow-xl ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/60 border-zinc-800'}`}>
           <div className="flex flex-col">
              <span className={`text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Carga Semanal</span>
              <div className="flex items-baseline gap-1">
                <span className={`text-3xl font-black font-mono ${isLight ? 'text-slate-800' : 'text-white'}`}>{weeklyStats.totalHours.toFixed(1)}</span>
                <span className={`text-sm font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>horas</span>
              </div>
           </div>
           <div className={`h-12 w-px ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}></div>
           <div className="flex flex-col">
              <span className={`text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Blocos</span>
              <div className="flex items-baseline gap-1">
                <span className={`text-3xl font-black font-mono ${isLight ? `text-${primaryColor}-600` : `text-${primaryColor}-400`}`}>{weeklyStats.totalBlocks}</span>
              </div>
           </div>
        </div>
      </div>

      {/* GRID DE DIAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {DAYS.map((dayName, dayIdx) => {
          const dayData = state.cronograma[dayIdx] || { materias: [] };
          const activeSubjects = dayData.materias.filter(m => m.blocos > 0);
          
          const totalDayBlocks = activeSubjects.reduce((acc, m) => acc + m.blocos, 0);
          const totalDayMinutes = totalDayBlocks * blockDuration;
          const totalDayHours = totalDayMinutes / 60;
          
          // Visual Density Calculation
          const isHeavyDay = totalDayHours >= 4;
          const isMediumDay = totalDayHours >= 2 && totalDayHours < 4;

          return (
            <div key={dayIdx} className={`rounded-[2rem] border shadow-lg transition-all flex flex-col relative group ${
              isLight ? `bg-white border-zinc-100 hover:border-${primaryColor}-200` : 'bg-[#0c0c0e] border-zinc-800 hover:border-zinc-700'
            }`}>
              
              {/* Barra de Composição Visual no Topo */}
              {totalDayBlocks > 0 && (
                <div className="flex w-full h-1.5 absolute top-0 left-0 right-0 overflow-hidden rounded-t-[2rem]">
                  {activeSubjects.map((m, idx) => (
                    <div 
                      key={idx}
                      style={{ 
                        width: `${(m.blocos / totalDayBlocks) * 100}%`,
                        backgroundColor: state.subjectColors[m.nome] || '#6366f1'
                      }}
                      className="h-full"
                    />
                  ))}
                </div>
              )}

              <div className="p-6 flex flex-col h-full">
                {/* Cabeçalho do Dia */}
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className={`font-black text-lg ${isLight ? 'text-slate-800' : 'text-zinc-100'}`}>{dayName}</h3>
                    {totalDayBlocks > 0 ? (
                      <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded ${
                        isHeavyDay 
                          ? (isLight ? 'bg-rose-100 text-rose-600' : 'bg-rose-900/30 text-rose-400') 
                          : isMediumDay 
                            ? (isLight ? 'bg-amber-100 text-amber-600' : 'bg-amber-900/30 text-amber-400')
                            : (isLight ? 'bg-emerald-100 text-emerald-600' : 'bg-emerald-900/30 text-emerald-400')
                      }`}>
                        {formatHours(totalDayBlocks)} Planejadas
                      </span>
                    ) : (
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                        Livre
                      </span>
                    )}
                  </div>
                  <div className={`p-2 rounded-xl transition-colors ${
                    isLight ? 'bg-zinc-50 text-zinc-400' : 'bg-zinc-900 text-zinc-600'
                  }`}>
                    <Calendar size={16} />
                  </div>
                </div>

                {/* Lista de Matérias - REFORMULADO PARA ÊNFASE NA QUANTIDADE E LEGIBILIDADE */}
                <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar max-h-[400px] pr-2">
                  {activeSubjects.length > 0 ? activeSubjects.map(m => {
                    const subColor = state.subjectColors[m.nome] || '#6366f1';
                    return (
                      <div key={m.nome} className={`flex items-center justify-between p-3 rounded-2xl border transition-all hover:scale-[1.02] ${
                        isLight ? 'bg-zinc-50 border-zinc-100' : 'bg-zinc-900/30 border-zinc-800/50'
                      }`}>
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          {/* BADGE DE QUANTIDADE COM ÊNFASE */}
                          <div 
                            className="w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                            style={{ backgroundColor: `${subColor}15`, color: subColor }} // 15 = ~10% opacity hex
                          >
                            <span className="text-lg font-black leading-none">{m.blocos}</span>
                          </div>

                          <div className="flex flex-col min-w-0">
                            <span 
                              className={`text-xs font-bold leading-tight truncate ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}
                              title={m.nome}
                            >
                              {m.nome}
                            </span>
                            <span className={`text-[10px] font-medium mt-0.5 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                              {formatHours(m.blocos)}
                            </span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-1 pl-2 shrink-0">
                          <button 
                            onClick={() => updateBlocks(dayIdx, m.nome, -1)}
                            className={`p-1.5 rounded-lg hover:bg-red-500/20 hover:text-red-500 transition-colors ${isLight ? 'text-zinc-300' : 'text-zinc-600'}`}
                          >
                            <Minus size={14} />
                          </button>
                          <button 
                            onClick={() => updateBlocks(dayIdx, m.nome, 1)}
                            className={`p-1.5 rounded-lg hover:bg-emerald-500/20 hover:text-emerald-500 transition-colors ${isLight ? 'text-zinc-300' : 'text-zinc-600'}`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  }) : (
                     <div className="h-full flex flex-col items-center justify-center opacity-30 py-8">
                        <Zap size={24} className="mb-2" />
                        <span className="text-[10px] uppercase font-bold tracking-widest">Descanso</span>
                     </div>
                  )}
                </div>
                
                {/* Botão de Adicionar */}
                <div className="mt-6">
                   {addingToDay === dayIdx ? (
                     <div className="animate-slide-down relative z-20">
                       <select 
                         className={`w-full p-3 rounded-xl text-xs font-bold outline-none shadow-xl border ${
                           isLight 
                             ? `bg-white border-${primaryColor}-200 text-zinc-800` 
                             : `bg-zinc-800 border-${primaryColor}-500/50 text-white`
                         }`}
                         onChange={(e) => {
                           if(e.target.value) handleAddSubject(dayIdx, e.target.value);
                         }}
                         defaultValue=""
                         autoFocus
                         onBlur={() => setAddingToDay(null)}
                       >
                         <option value="" disabled>Selecionar Matéria...</option>
                         {state.subjects.filter(s => !activeSubjects.some(active => active.nome === s)).map(s => (
                           <option key={s} value={s}>{s}</option>
                         ))}
                       </select>
                       <button onClick={() => setAddingToDay(null)} className="absolute right-3 top-3 text-zinc-500"><ChevronDown size={14} className="rotate-180" /></button>
                     </div>
                   ) : (
                     <button 
                      onClick={() => setAddingToDay(dayIdx)}
                      className={`w-full py-3 rounded-xl border border-dashed flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-95 ${
                        isLight 
                          ? `border-zinc-300 text-zinc-400 hover:border-${primaryColor}-400 hover:text-${primaryColor}-600 hover:bg-${primaryColor}-50` 
                          : `border-zinc-800 text-zinc-600 hover:border-zinc-700 hover:text-zinc-300 hover:bg-zinc-800`
                      }`}
                     >
                       <Plus size={12} /> Adicionar Matéria
                     </button>
                   )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ScheduleView;
