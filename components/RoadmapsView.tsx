
import React, { useState, useRef } from 'react';
import { Route, CheckCircle2, Circle, ChevronDown, ChevronRight, Upload, Trash2, FileText, ArrowLeft, Layout } from 'lucide-react';
import { AppState, Roteiro, RoteiroModulo } from '../types';

interface RoadmapsViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const RoadmapsView: React.FC<RoadmapsViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accentClass = isMinimalist 
    ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
    : `bg-${primaryColor}-600 text-white`;

  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleModule = (id: string) => {
    setExpandedModules(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const parseAndAddRoadmap = (text: string) => {
    const lines = text.split('\n');
    let currentRoadmapTitle = "Novo Roteiro Importado";
    let currentModules: RoteiroModulo[] = [];
    let currentModule: RoteiroModulo | null = null;

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      if (trimmed.startsWith('# ')) {
        currentRoadmapTitle = trimmed.substring(2).trim();
      } else if (trimmed.startsWith('## ')) {
        if (currentModule) {
          currentModules.push(currentModule);
        }
        currentModule = {
          id: Date.now().toString() + Math.random(),
          titulo: trimmed.substring(3).trim(),
          tarefas: []
        };
      } else if (trimmed.startsWith('- ') && currentModule) {
        currentModule.tarefas.push({
          id: Date.now().toString() + Math.random(),
          titulo: trimmed.substring(2).trim(),
          concluido: false
        });
      }
    });

    if (currentModule) {
      currentModules.push(currentModule);
    }

    if (currentModules.length > 0) {
      const newRoadmap: Roteiro = {
        id: Date.now().toString(),
        titulo: currentRoadmapTitle,
        modulos: currentModules
      };
      
      updateState(prev => ({
        ...prev,
        roteiros: [...prev.roteiros, newRoadmap]
      }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      parseAndAddRoadmap(text);
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const toggleTask = (roadmapId: string, moduleId: string, taskId: string) => {
    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => r.id === roadmapId ? {
        ...r,
        modulos: r.modulos.map(m => m.id === moduleId ? {
          ...m,
          tarefas: m.tarefas.map(t => t.id === taskId ? { ...t, concluido: !t.concluido } : t)
        } : m)
      } : r)
    }));
  };

  const deleteRoadmap = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Excluir este roteiro?")) {
      updateState(prev => ({
        ...prev,
        roteiros: prev.roteiros.filter(r => r.id !== id)
      }));
      if (selectedRoadmapId === id) setSelectedRoadmapId(null);
    }
  };

  // Selected Roadmap View (Detail)
  const selectedRoadmap = state.roteiros.find(r => r.id === selectedRoadmapId);

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      
      {/* HEADER */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            {selectedRoadmapId ? (
                <button 
                  onClick={() => setSelectedRoadmapId(null)}
                  className={`p-3 rounded-2xl shadow-lg hover:scale-105 transition-all ${isMinimalist ? (isLight ? 'bg-zinc-100 text-black' : 'bg-zinc-800 text-white') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}
                >
                  <ArrowLeft size={24} />
                </button>
            ) : (
                <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
                  <Route size={24} />
                </div>
            )}
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {selectedRoadmap ? selectedRoadmap.titulo : 'Roteiros'}
            </h1>
          </div>
          {!selectedRoadmap && <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Trilhas de aprendizado estruturadas.</p>}
        </div>
        
        {!selectedRoadmap && (
            <div className="flex gap-2">
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".md,.txt" 
                className="hidden" 
            />
            <button 
                onClick={handleImportClick}
                className={`p-4 rounded-2xl shadow-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-black uppercase tracking-widest ${accentClass}`}
            >
                <Upload size={18} /> Importar
            </button>
            </div>
        )}
      </div>

      {/* VIEW: GRID (Roadmaps List) */}
      {!selectedRoadmap && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {state.roteiros.map(roadmap => {
                const totalTasks = roadmap.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
                const completedTasks = roadmap.modulos.reduce((acc, m) => acc + m.tarefas.filter(t => t.concluido).length, 0);
                const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

                return (
                    <div 
                        key={roadmap.id} 
                        onClick={() => setSelectedRoadmapId(roadmap.id)}
                        className={`p-8 rounded-[2.5rem] border shadow-xl flex flex-col justify-between group cursor-pointer transition-all hover:-translate-y-1 ${
                            isLight 
                                ? 'bg-white border-zinc-200 hover:shadow-2xl' 
                                : 'bg-[#0c0c0e] border-zinc-800 hover:border-zinc-700'
                        }`}
                    >
                        <div>
                            <div className="flex justify-between items-start mb-6">
                                <div className={`p-3 rounded-xl ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-900 text-zinc-400'}`}>
                                    <Layout size={24} />
                                </div>
                                <button 
                                    onClick={(e) => deleteRoadmap(e, roadmap.id)}
                                    className={`p-2 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100`}
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                            
                            <h3 className={`text-xl font-black mb-2 line-clamp-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                                {roadmap.titulo}
                            </h3>
                            <p className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>
                                {roadmap.modulos.length} Módulos
                            </p>
                        </div>

                        <div className="mt-8">
                            <div className="flex justify-between items-end mb-2">
                                <span className={`text-3xl font-black ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`}`}>
                                    {progress.toFixed(0)}%
                                </span>
                                <span className={`text-xs font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                                    {completedTasks}/{totalTasks}
                                </span>
                            </div>
                            <div className={`h-2 w-full rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                                <div 
                                    className={`h-full transition-all duration-1000 ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : `bg-${primaryColor}-600`}`} 
                                    style={{ width: `${progress}%` }} 
                                />
                            </div>
                        </div>
                    </div>
                );
            })}

            {state.roteiros.length === 0 && (
                <div className="col-span-full text-center py-20 opacity-40 border-2 border-dashed rounded-[3rem]">
                    <FileText size={48} className="mx-auto mb-4 text-zinc-500" />
                    <p className="font-bold text-zinc-500 uppercase tracking-widest">Nenhum roteiro encontrado.</p>
                    <p className="text-xs mt-2 text-zinc-600">Importe um arquivo Markdown para começar.</p>
                </div>
            )}
        </div>
      )}

      {/* VIEW: DETAIL (Selected Roadmap) */}
      {selectedRoadmap && (
        <div className="animate-slide-in space-y-6">
            <div className={`p-6 rounded-[2rem] border ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                <div className="flex items-center justify-between mb-4">
                    <span className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>
                        Progresso Total
                    </span>
                    <span className={`text-xl font-black ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`}`}>
                        {(() => {
                            const t = selectedRoadmap.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
                            const c = selectedRoadmap.modulos.reduce((acc, m) => acc + m.tarefas.filter(x => x.concluido).length, 0);
                            return t > 0 ? ((c/t)*100).toFixed(0) : 0;
                        })()}%
                    </span>
                </div>
                <div className={`h-3 w-full rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                    <div 
                        className={`h-full transition-all duration-1000 ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : `bg-${primaryColor}-600`}`} 
                        style={{ width: `${(() => {
                            const t = selectedRoadmap.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
                            const c = selectedRoadmap.modulos.reduce((acc, m) => acc + m.tarefas.filter(x => x.concluido).length, 0);
                            return t > 0 ? (c/t)*100 : 0;
                        })()}%` }} 
                    />
                </div>
            </div>

            <div className="space-y-4">
                {selectedRoadmap.modulos.map(modulo => {
                  const isExpanded = expandedModules[modulo.id];
                  const modTotal = modulo.tarefas.length;
                  const modDone = modulo.tarefas.filter(t => t.concluido).length;

                  return (
                    <div key={modulo.id} className={`rounded-2xl border overflow-hidden transition-all ${isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                      <button 
                        onClick={() => toggleModule(modulo.id)}
                        className={`w-full flex items-center justify-between p-5 ${isLight ? 'hover:bg-zinc-50' : 'hover:bg-zinc-900/50'} transition-colors`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`p-1 rounded-lg ${isExpanded ? (isLight ? 'bg-zinc-200' : 'bg-zinc-800') : ''}`}>
                             {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                          </div>
                          <span className={`font-bold text-lg ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>{modulo.titulo}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className={`h-1.5 w-16 rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                                <div 
                                    className={`h-full ${
                                      modDone === modTotal 
                                        ? (isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-emerald-500') 
                                        : (isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : `bg-${primaryColor}-500`)
                                    }`}
                                    style={{ width: `${modTotal > 0 ? (modDone/modTotal)*100 : 0}%` }}
                                />
                            </div>
                            <span className={`text-xs font-black ${
                            modDone === modTotal 
                                ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500')
                                : 'text-zinc-500'
                            }`}>
                            {modDone}/{modTotal}
                            </span>
                        </div>
                      </button>
                      
                      {isExpanded && (
                        <div className={`p-2 pb-4 px-4 space-y-1`}>
                          {modulo.tarefas.map(tarefa => (
                            <button 
                              key={tarefa.id}
                              onClick={() => toggleTask(selectedRoadmap.id, modulo.id, tarefa.id)}
                              className={`w-full flex items-start gap-4 p-3 rounded-xl transition-all text-left group ${isLight ? 'hover:bg-zinc-50' : 'hover:bg-zinc-900/40'}`}
                            >
                              <div className={`mt-0.5 transition-colors ${
                                tarefa.concluido 
                                  ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500')
                                  : 'text-zinc-300 group-hover:text-zinc-400'
                              }`}>
                                {tarefa.concluido ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                              </div>
                              <span className={`text-sm font-medium leading-relaxed ${tarefa.concluido ? 'line-through text-zinc-400 decoration-zinc-300' : (isLight ? 'text-slate-600' : 'text-zinc-300')}`}>
                                {tarefa.titulo}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
        </div>
      )}
    </div>
  );
};

export default RoadmapsView;
