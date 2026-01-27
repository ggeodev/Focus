
import React, { useState, useMemo, useRef } from 'react';
import { Route, CheckCircle2, Circle, ChevronDown, ChevronRight, Trophy, ArrowLeft, Plus, Trash2, MoreVertical, X, ChevronUp, Upload } from 'lucide-react';
import { AppState, Roteiro, RoteiroModulo, RoteiroTarefa } from '../types';

interface RoadmapsViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const RoadmapsView: React.FC<RoadmapsViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const [selectedRoadmapId, setSelectedRoadmapId] = useState<string | null>(null);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [newTaskValues, setNewTaskValues] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accentClass = isMinimalist 
    ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
    : `bg-${primaryColor}-600 text-white`;

  const toggleModule = (id: string) => setExpandedModules(prev => ({ ...prev, [id]: !prev[id] }));

  // --- IMPORT OPERATIONS ---
  const handleImportClick = () => {
    fileInputRef.current?.click();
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
      } else if (trimmed.startsWith('- ')) {
        if (currentModule) {
          currentModule.tarefas.push({
            id: Date.now().toString() + Math.random(),
            titulo: trimmed.substring(2).trim(),
            concluido: false
          });
        }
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
      alert("Roteiro importado com sucesso!");
    } else {
      alert("Formato inválido. Use # Título, ## Módulo, - Aula.");
    }
  };

  // --- CRUD OPERATIONS ---

  const handleAddRoadmap = () => {
    const title = prompt("Nome do novo roteiro de estudos:");
    if (!title) return;
    
    const newRoadmap: Roteiro = {
      id: Date.now().toString(),
      titulo: title,
      modulos: []
    };

    updateState(prev => ({
      ...prev,
      roteiros: [...prev.roteiros, newRoadmap]
    }));
  };

  const handleDeleteRoadmap = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Tem certeza que deseja excluir este roteiro inteiro?")) return;
    
    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.filter(r => r.id !== id)
    }));
    if (selectedRoadmapId === id) setSelectedRoadmapId(null);
  };

  const handleAddModule = () => {
    if (!selectedRoadmapId) return;
    const title = prompt("Nome do novo módulo:");
    if (!title) return;

    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => {
        if (r.id !== selectedRoadmapId) return r;
        return {
          ...r,
          modulos: [...r.modulos, {
            id: Date.now().toString(),
            titulo: title,
            tarefas: []
          }]
        };
      })
    }));
  };

  const moveModule = (e: React.MouseEvent, roadmapId: string, moduleId: string, direction: 'up' | 'down') => {
    e.stopPropagation();
    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => {
        if (r.id !== roadmapId) return r;
        const index = r.modulos.findIndex(m => m.id === moduleId);
        if (index === -1) return r;
        
        const newModules = [...r.modulos];
        if (direction === 'up' && index > 0) {
          [newModules[index], newModules[index - 1]] = [newModules[index - 1], newModules[index]];
        } else if (direction === 'down' && index < newModules.length - 1) {
          [newModules[index], newModules[index + 1]] = [newModules[index + 1], newModules[index]];
        }
        return { ...r, modulos: newModules };
      })
    }));
  };

  const handleDeleteModule = (moduleId: string) => {
    if (!selectedRoadmapId || !confirm("Excluir este módulo e todas as suas aulas?")) return;

    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => {
        if (r.id !== selectedRoadmapId) return r;
        return {
          ...r,
          modulos: r.modulos.filter(m => m.id !== moduleId)
        };
      })
    }));
  };

  const handleAddTask = (moduleId: string) => {
    if (!selectedRoadmapId) return;
    const taskTitle = newTaskValues[moduleId]?.trim();
    if (!taskTitle) return;

    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => {
        if (r.id !== selectedRoadmapId) return r;
        return {
          ...r,
          modulos: r.modulos.map(m => {
            if (m.id !== moduleId) return m;
            return {
              ...m,
              tarefas: [...m.tarefas, {
                id: Date.now().toString(),
                titulo: taskTitle,
                concluido: false
              }]
            };
          })
        };
      })
    }));

    setNewTaskValues(prev => ({ ...prev, [moduleId]: '' }));
  };

  const moveTask = (roadmapId: string, moduleId: string, taskId: string, direction: 'up' | 'down') => {
    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => {
        if (r.id !== roadmapId) return r;
        return {
          ...r,
          modulos: r.modulos.map(m => {
            if (m.id !== moduleId) return m;
            const index = m.tarefas.findIndex(t => t.id === taskId);
            if (index === -1) return m;

            const newTasks = [...m.tarefas];
            if (direction === 'up' && index > 0) {
              [newTasks[index], newTasks[index - 1]] = [newTasks[index - 1], newTasks[index]];
            } else if (direction === 'down' && index < newTasks.length - 1) {
              [newTasks[index], newTasks[index + 1]] = [newTasks[index + 1], newTasks[index]];
            }
            return { ...m, tarefas: newTasks };
          })
        };
      })
    }));
  };

  const handleDeleteTask = (moduleId: string, taskId: string) => {
    if (!selectedRoadmapId) return;

    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => {
        if (r.id !== selectedRoadmapId) return r;
        return {
          ...r,
          modulos: r.modulos.map(m => {
            if (m.id !== moduleId) return m;
            return {
              ...m,
              tarefas: m.tarefas.filter(t => t.id !== taskId)
            };
          })
        };
      })
    }));
  };

  const toggleTask = (roadmapId: string, moduloId: string, taskId: string) => {
    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => {
        if (r.id !== roadmapId) return r;
        return {
          ...r,
          modulos: r.modulos.map(m => {
            if (m.id !== moduloId) return m;
            return {
              ...m,
              tarefas: m.tarefas.map(t => t.id === taskId ? { ...t, concluido: !t.concluido } : t)
            }
          })
        }
      })
    }));
  };

  const selectedRoadmap = useMemo(() => 
    state.roteiros.find(r => r.id === selectedRoadmapId), 
  [state.roteiros, selectedRoadmapId]);

  // --- VIEW 1: LISTA DE ROTEIROS (GALERIA) ---
  if (!selectedRoadmap) {
    return (
      <div className="space-y-8 animate-fade-in pb-20">
        <div className="flex justify-between items-end">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
                <Route size={24} />
              </div>
              <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Roadmaps de Elite</h1>
            </div>
            <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Trilhas de conhecimento lineares para domínio total.</p>
          </div>
          
          <div>
            <input type="file" accept=".txt" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
            <button 
              onClick={handleImportClick}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all border ${
                isLight ? 'bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-600' : 'bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-400'
              }`}
            >
              <Upload size={14} /> Importar TXT
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {state.roteiros.map(roadmap => {
            const total = roadmap.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
            const done = roadmap.modulos.reduce((acc, m) => acc + m.tarefas.filter(t => t.concluido).length, 0);
            const progress = total > 0 ? (done / total) * 100 : 0;
            const isComplete = progress === 100 && total > 0;

            return (
              <div 
                key={roadmap.id} 
                onClick={() => setSelectedRoadmapId(roadmap.id)}
                className={`relative p-8 rounded-[2.5rem] border shadow-xl flex flex-col justify-between text-left group transition-all duration-300 hover:scale-[1.02] cursor-pointer ${
                  isLight 
                    ? `bg-white border-zinc-100 hover:border-${primaryColor}-200` 
                    : `bg-zinc-900/40 border-zinc-800 hover:border-${primaryColor}-500/30`
                }`}
              >
                <div className="mb-8">
                  <div className="flex justify-between items-start mb-4">
                     <div className={`p-3 rounded-2xl ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                        <Trophy size={24} className={isComplete ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-amber-500') : (isLight ? 'text-zinc-400' : 'text-zinc-600')} />
                     </div>
                     <div className="flex items-center gap-2">
                        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400'
                        }`}>
                          {roadmap.modulos.length} Módulos
                        </div>
                        <button 
                          onClick={(e) => handleDeleteRoadmap(e, roadmap.id)}
                          className="p-2 hover:bg-rose-500/10 hover:text-rose-500 rounded-lg text-zinc-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                     </div>
                  </div>
                  <h3 className={`text-2xl font-black leading-tight mb-2 group-hover:text-${primaryColor}-500 transition-colors ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {roadmap.titulo}
                  </h3>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Progresso</span>
                    <span className={`text-xl font-black ${isComplete ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500') : `text-${primaryColor}-500`}`}>
                      {progress.toFixed(0)}%
                    </span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                    <div 
                      className={`h-full transition-all duration-1000 ${isComplete ? (isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-emerald-500') : `bg-${primaryColor}-500`}`} 
                      style={{ width: `${progress}%` }} 
                    />
                  </div>
                  <div className={`mt-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-${primaryColor}-600 opacity-0 group-hover:opacity-100 transition-opacity`}>
                    Abrir Roadmap <ChevronRight size={14} />
                  </div>
                </div>
              </div>
            );
          })}

          {/* Card de Adicionar Novo - AGORA NO FINAL */}
          <button 
            onClick={handleAddRoadmap}
            className={`p-8 rounded-[2.5rem] border-2 border-dashed flex flex-col items-center justify-center gap-4 group transition-all duration-300 min-h-[300px] ${
              isLight 
                ? `border-zinc-300 bg-zinc-50 hover:bg-zinc-100 text-zinc-400 hover:text-${primaryColor}-600 hover:border-${primaryColor}-300` 
                : `border-zinc-800 bg-zinc-900/20 hover:bg-zinc-900/40 text-zinc-600 hover:text-${primaryColor}-400 hover:border-${primaryColor}-500/30`
            }`}
          >
            <div className="p-4 rounded-full bg-current bg-opacity-10">
              <Plus size={32} strokeWidth={3} />
            </div>
            <span className="font-black uppercase tracking-widest text-xs">Criar Novo Roadmap</span>
          </button>
        </div>
      </div>
    );
  }

  // --- VIEW 2: DETALHES DO ROTEIRO ---
  const total = selectedRoadmap.modulos.reduce((acc, m) => acc + m.tarefas.length, 0);
  const done = selectedRoadmap.modulos.reduce((acc, m) => acc + m.tarefas.filter(t => t.concluido).length, 0);
  const progress = total > 0 ? (done / total) * 100 : 0;

  return (
    <div className="space-y-8 animate-slide-in pb-20">
      {/* Header com Navegação */}
      <div className="flex flex-col gap-6">
        <button 
          onClick={() => setSelectedRoadmapId(null)}
          className={`self-start flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
            isLight 
              ? 'bg-white border border-zinc-200 text-zinc-500 hover:bg-zinc-50' 
              : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-white'
          }`}
        >
          <ArrowLeft size={14} /> Voltar aos Roteiros
        </button>

        <div className={`p-8 md:p-12 rounded-[3rem] border shadow-2xl relative overflow-hidden ${
          isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/40 border-zinc-800'
        }`}>
          <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
            <Route size={200} />
          </div>
          
          <div className="relative z-10">
            <div className="flex justify-between items-start">
               <h1 className={`text-3xl md:text-5xl font-black mb-6 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                 {selectedRoadmap.titulo}
               </h1>
               <button 
                 onClick={(e) => handleDeleteRoadmap(e, selectedRoadmap.id)}
                 className="p-3 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 rounded-xl transition-all"
                 title="Excluir Roadmap"
               >
                 <Trash2 size={20} />
               </button>
            </div>
            
            <div className="max-w-xl space-y-3">
              <div className="flex justify-between items-end">
                <span className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  Progresso Geral
                </span>
                <span className={`text-2xl font-black font-mono ${
                  isMinimalist 
                    ? (isLight ? 'text-black' : 'text-white')
                    : (progress === 100 ? 'text-emerald-500' : `text-${primaryColor}-500`)
                }`}>
                  {progress.toFixed(0)}%
                </span>
              </div>
              <div className={`w-full h-3 rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-950'}`}>
                <div 
                  className={`h-full transition-all duration-1000 shadow-[0_0_15px_rgba(99,102,241,0.5)] ${
                    isMinimalist 
                      ? (isLight ? 'bg-black' : 'bg-white')
                      : (progress === 100 ? 'bg-emerald-500' : `bg-${primaryColor}-600`)
                  }`} 
                  style={{ width: `${progress}%` }} 
                />
              </div>
              <p className={`text-xs font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                {done} de {total} tarefas concluídas
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de Módulos */}
      <div className="grid grid-cols-1 gap-4 max-w-4xl mx-auto">
        {selectedRoadmap.modulos.map((modulo, idx) => {
          const isModDone = modulo.tarefas.length > 0 && modulo.tarefas.every(t => t.concluido);
          const isExpanded = expandedModules[modulo.id];
          const modTotal = modulo.tarefas.length;
          const modDone = modulo.tarefas.filter(t => t.concluido).length;

          return (
            <div 
              key={modulo.id} 
              className={`rounded-[2rem] border transition-all overflow-hidden ${
                isLight 
                  ? 'bg-white border-zinc-200 shadow-sm' 
                  : 'bg-[#0c0c0e] border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="w-full flex items-center justify-between p-6 md:p-8">
                <button 
                  onClick={() => toggleModule(modulo.id)}
                  className="flex items-center gap-6 flex-1 text-left group"
                >
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-lg font-black transition-colors ${
                    isModDone 
                      ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20')
                      : (isExpanded 
                          ? (isMinimalist ? (isLight ? 'bg-zinc-200 text-black' : 'bg-zinc-800 text-white') : `bg-${primaryColor}-600 text-white shadow-lg shadow-${primaryColor}-600/20`) 
                          : (isLight ? 'bg-zinc-100 text-zinc-400' : 'bg-zinc-900 text-zinc-600'))
                  }`}>
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className={`text-lg font-bold mb-1 transition-colors ${
                      isModDone && !isMinimalist ? 'text-emerald-600' : (isLight ? 'text-slate-800' : 'text-zinc-200 group-hover:text-white')
                    }`}>
                      {modulo.titulo}
                    </h3>
                    <div className="flex items-center gap-2">
                      <div className={`h-1 w-16 rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                        <div className={`h-full ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-emerald-500'}`} style={{ width: `${modTotal > 0 ? (modDone/modTotal)*100 : 0}%` }} />
                      </div>
                      <span className={`text-[10px] font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                        {modDone}/{modTotal}
                      </span>
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                   <div className="flex items-center gap-1 mr-2 opacity-50 group-hover:opacity-100 hover:opacity-100 transition-opacity">
                      <button onClick={(e) => moveModule(e, selectedRoadmap.id, modulo.id, 'up')} className={`p-1 rounded hover:bg-zinc-700 ${isLight ? 'hover:bg-zinc-200' : ''}`}><ChevronUp size={16} /></button>
                      <button onClick={(e) => moveModule(e, selectedRoadmap.id, modulo.id, 'down')} className={`p-1 rounded hover:bg-zinc-700 ${isLight ? 'hover:bg-zinc-200' : ''}`}><ChevronDown size={16} /></button>
                   </div>
                   <button 
                      onClick={() => handleDeleteModule(modulo.id)}
                      className="p-2 text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                   >
                     <Trash2 size={16} />
                   </button>
                   <button onClick={() => toggleModule(modulo.id)}>
                     {isExpanded 
                      ? <ChevronDown className={isLight ? 'text-zinc-400' : 'text-zinc-600'} /> 
                      : <ChevronRight className={isLight ? 'text-zinc-400' : 'text-zinc-600'} />
                     }
                   </button>
                </div>
              </div>

              {isExpanded && (
                <div className={`px-6 pb-6 md:px-8 md:pb-8 space-y-2 animate-slide-down border-t ${isLight ? 'border-zinc-100' : 'border-zinc-900'}`}>
                  <div className="h-4"></div>
                  {modulo.tarefas.map(task => (
                    <div 
                      key={task.id}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all group/task ${
                        isLight 
                          ? 'hover:bg-zinc-50' 
                          : 'hover:bg-zinc-900'
                      }`}
                    >
                      <button 
                        onClick={() => toggleTask(selectedRoadmap.id, modulo.id, task.id)}
                        className={`shrink-0 transition-transform duration-300 ${task.concluido ? 'scale-110' : 'group-hover/task:scale-110'}`}
                      >
                        {task.concluido 
                          ? <CheckCircle2 size={22} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : "text-emerald-500"} /> 
                          : <Circle size={22} className={isLight ? 'text-zinc-300' : 'text-zinc-700'} />
                        }
                      </button>
                      <button 
                        onClick={() => toggleTask(selectedRoadmap.id, modulo.id, task.id)}
                        className={`flex-1 text-left text-sm font-medium transition-colors ${
                        task.concluido 
                          ? (isLight ? 'text-zinc-400 line-through decoration-2 decoration-zinc-200' : 'text-zinc-500 line-through decoration-2 decoration-zinc-800') 
                          : (isLight ? 'text-zinc-700' : 'text-zinc-300')
                      }`}>
                        {task.titulo}
                      </button>
                      
                      <div className="flex gap-1 opacity-0 group-hover/task:opacity-100 transition-opacity items-center">
                        <div className="flex flex-col gap-1 mr-2">
                          <button onClick={() => moveTask(selectedRoadmap.id, modulo.id, task.id, 'up')} className={`p-0.5 rounded hover:bg-zinc-700 ${isLight ? 'hover:bg-zinc-200' : ''}`}><ChevronUp size={12}/></button>
                          <button onClick={() => moveTask(selectedRoadmap.id, modulo.id, task.id, 'down')} className={`p-0.5 rounded hover:bg-zinc-700 ${isLight ? 'hover:bg-zinc-200' : ''}`}><ChevronDown size={12}/></button>
                        </div>
                        <button 
                          onClick={() => handleDeleteTask(modulo.id, task.id)}
                          className="p-2 text-zinc-500 hover:text-rose-500 transition-all"
                        >
                           <X size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  {/* Adicionar Nova Aula */}
                  <div className={`flex items-center gap-3 mt-4 pt-4 border-t ${isLight ? 'border-zinc-100' : 'border-zinc-900/50'}`}>
                     <div className={`w-6 h-6 rounded-full border-2 border-dashed flex items-center justify-center shrink-0 ${isLight ? 'border-zinc-300' : 'border-zinc-700'}`}>
                        <Plus size={12} className="text-zinc-500" />
                     </div>
                     <input 
                       type="text"
                       value={newTaskValues[modulo.id] || ''}
                       onChange={(e) => setNewTaskValues(prev => ({ ...prev, [modulo.id]: e.target.value }))}
                       onKeyDown={(e) => e.key === 'Enter' && handleAddTask(modulo.id)}
                       placeholder="Adicionar nova aula..."
                       className={`flex-1 bg-transparent outline-none text-sm font-bold ${isLight ? 'text-zinc-700 placeholder:text-zinc-400' : 'text-zinc-200 placeholder:text-zinc-600'}`}
                     />
                     <button 
                        onClick={() => handleAddTask(modulo.id)}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                          (newTaskValues[modulo.id] || '').trim() 
                            ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-lg`)
                            : 'bg-zinc-800 text-zinc-600 cursor-not-allowed opacity-50'
                        }`}
                        disabled={!(newTaskValues[modulo.id] || '').trim()}
                     >
                        Adicionar
                     </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {/* Botão para adicionar novo módulo ao roteiro */}
        <button 
          onClick={handleAddModule}
          className={`w-full py-6 rounded-[2rem] border-2 border-dashed flex items-center justify-center gap-3 group transition-all ${
            isLight 
              ? `border-zinc-300 hover:border-${primaryColor}-400 hover:bg-${primaryColor}-50 text-zinc-400 hover:text-${primaryColor}-600` 
              : `border-zinc-800 hover:border-${primaryColor}-500/50 hover:bg-zinc-900 text-zinc-600 hover:text-${primaryColor}-400`
          }`}
        >
          <Plus size={20} />
          <span className="font-black uppercase tracking-widest text-xs">Adicionar Módulo</span>
        </button>
      </div>
    </div>
  );
};

export default RoadmapsView;
