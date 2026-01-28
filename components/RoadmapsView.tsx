
import React, { useState, useRef } from 'react';
import { Route, CheckCircle2, Circle, ChevronDown, ChevronRight, Upload, Trash2, FileText } from 'lucide-react';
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

  const deleteRoadmap = (id: string) => {
    if (confirm("Excluir este roteiro?")) {
      updateState(prev => ({
        ...prev,
        roteiros: prev.roteiros.filter(r => r.id !== id)
      }));
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              <Route size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Roteiros</h1>
          </div>
          <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Trilhas de aprendizado estruturadas.</p>
        </div>
        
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
            <Upload size={18} /> Importar Markdown
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {state.roteiros.map(roadmap => {
          const totalTasks = roadmap.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
          const completedTasks = roadmap.modulos.reduce((acc, m) => acc + m.tarefas.filter(t => t.concluido).length, 0);
          const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

          return (
            <div key={roadmap.id} className={`p-8 rounded-[2.5rem] border shadow-xl transition-all ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{roadmap.titulo}</h2>
                  <div className="flex items-center gap-4 mt-2">
                    <div className={`text-xs font-bold ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
                      {completedTasks} / {totalTasks} Tarefas
                    </div>
                    <div className={`h-2 w-32 rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                      <div 
                        className={`h-full ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : `bg-${primaryColor}-600`}`} 
                        style={{ width: `${progress}%` }} 
                      />
                    </div>
                  </div>
                </div>
                <button onClick={() => deleteRoadmap(roadmap.id)} className={`p-3 rounded-xl hover:bg-red-500/10 text-zinc-400 hover:text-red-500 transition-colors`}>
                  <Trash2 size={20} />
                </button>
              </div>

              <div className="space-y-4">
                {roadmap.modulos.map(modulo => {
                  const isExpanded = expandedModules[modulo.id];
                  const modTotal = modulo.tarefas.length;
                  const modDone = modulo.tarefas.filter(t => t.concluido).length;

                  return (
                    <div key={modulo.id} className={`rounded-2xl border overflow-hidden ${isLight ? 'border-zinc-100' : 'border-zinc-800'}`}>
                      <button 
                        onClick={() => toggleModule(modulo.id)}
                        className={`w-full flex items-center justify-between p-4 ${isLight ? 'bg-zinc-50 hover:bg-zinc-100' : 'bg-zinc-900/30 hover:bg-zinc-900/50'} transition-colors`}
                      >
                        <div className="flex items-center gap-3">
                          {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          <span className={`font-bold ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>{modulo.titulo}</span>
                        </div>
                        <span className={`text-[10px] font-black ${
                          modDone === modTotal 
                            ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500')
                            : 'text-zinc-500'
                        }`}>
                          {modDone}/{modTotal}
                        </span>
                      </button>
                      
                      {isExpanded && (
                        <div className={`p-4 space-y-2 ${isLight ? 'bg-white' : 'bg-[#0c0c0e]'}`}>
                          {modulo.tarefas.map(tarefa => (
                            <button 
                              key={tarefa.id}
                              onClick={() => toggleTask(roadmap.id, modulo.id, tarefa.id)}
                              className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left ${isLight ? 'hover:bg-zinc-50' : 'hover:bg-zinc-900/50'}`}
                            >
                              <div className={
                                tarefa.concluido 
                                  ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500')
                                  : 'text-zinc-300'
                              }>
                                {tarefa.concluido ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                              </div>
                              <span className={`text-sm font-medium ${tarefa.concluido ? 'line-through text-zinc-400' : (isLight ? 'text-slate-600' : 'text-zinc-300')}`}>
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
          );
        })}

        {state.roteiros.length === 0 && (
          <div className="text-center py-20 opacity-40">
            <FileText size={48} className="mx-auto mb-4 text-zinc-500" />
            <p className="font-bold text-zinc-500 uppercase tracking-widest">Nenhum roteiro encontrado. Importe um arquivo Markdown para começar.</p>
            <p className="text-xs mt-2 text-zinc-600">Estrutura: # Título, ## Módulo, - Tarefa</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RoadmapsView;
