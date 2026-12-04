
import React, { useState, useRef } from 'react';
import { Route, CheckCircle2, Circle, ChevronDown, ChevronRight, Upload, Trash2, FileText, ArrowLeft, Layout, Plus } from 'lucide-react';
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
  const [isCreatingManual, setIsCreatingManual] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [isImportingText, setIsImportingText] = useState(false);
  const [textImportTitle, setTextImportTitle] = useState('');
  const [textImportContent, setTextImportContent] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleModule = (id: string) => {
    setExpandedModules(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleCreateManual = () => {
    if (!manualTitle.trim()) return;
    
    const newRoadmap: Roteiro = {
      id: Date.now().toString(),
      titulo: manualTitle.trim(),
      modulos: []
    };
    
    updateState(prev => ({
      ...prev,
      roteiros: [...prev.roteiros, newRoadmap]
    }));
    
    setManualTitle('');
    setIsCreatingManual(false);
    setSelectedRoadmapId(newRoadmap.id);
  };

  const addModuleToRoadmap = (roadmapId: string) => {
    const title = prompt("Título do Módulo:");
    if (!title) return;

    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => r.id === roadmapId ? {
        ...r,
        modulos: [...r.modulos, {
          id: Date.now().toString(),
          titulo: title,
          tarefas: []
        }]
      } : r)
    }));
  };

  const addTaskToModule = (roadmapId: string, moduleId: string) => {
    const title = prompt("Título da Tarefa:");
    if (!title) return;

    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => r.id === roadmapId ? {
        ...r,
        modulos: r.modulos.map(m => m.id === moduleId ? {
          ...m,
          tarefas: [...m.tarefas, {
            id: Date.now().toString(),
            titulo: title,
            concluido: false
          }]
        } : m)
      } : r)
    }));
  };

  const deleteModule = (roadmapId: string, moduleId: string) => {
    if (!confirm("Excluir este módulo e todas as suas tarefas?")) return;
    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => r.id === roadmapId ? {
        ...r,
        modulos: r.modulos.filter(m => m.id !== moduleId)
      } : r)
    }));
  };

  const deleteTask = (roadmapId: string, moduleId: string, taskId: string) => {
    updateState(prev => ({
      ...prev,
      roteiros: prev.roteiros.map(r => r.id === roadmapId ? {
        ...r,
        modulos: r.modulos.map(m => m.id === moduleId ? {
          ...m,
          tarefas: m.tarefas.filter(t => t.id !== taskId)
        } : m)
      } : r)
    }));
  };

  const parseAndAddRoadmap = (text: string, customTitle?: string) => {
    const lines = text.split('\n');
    let currentRoadmapTitle = customTitle || "Novo Roteiro Importado";
    let currentModules: RoteiroModulo[] = [];
    let currentModule: RoteiroModulo | null = null;

    const generateId = () => Math.random().toString(36).substring(2, 11) + Date.now();

    // Check if format is Markdown (# / ## / -)
    const hasMarkdownHeaders = lines.some(l => l.trim().startsWith('# ') || l.trim().startsWith('## '));

    if (hasMarkdownHeaders) {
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
            id: generateId(),
            titulo: trimmed.substring(3).trim(),
            tarefas: []
          };
        } else if ((trimmed.startsWith('- ') || trimmed.startsWith('* ')) && trimmed.length > 2) {
          if (!currentModule) {
            currentModule = {
              id: generateId(),
              titulo: "Módulo Principal",
              tarefas: []
            };
          }
          
          currentModule.tarefas.push({
            id: generateId(),
            titulo: trimmed.substring(2).trim(),
            concluido: false
          });
        }
      });
    } else {
      // Freeform / Numbered modules & tasks format
      // Detect lines like "01 - Introdução", "Módulo 1: ...", etc.
      lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;

        // Strip file extensions like .mp4, .txt, .mkv if present for cleaner tasks
        const cleanTitle = trimmed.replace(/\.(mp4|mkv|avi|mov|pdf|txt)$/i, '');

        // Module detection heuristics:
        // 1. Starts with "Módulo" / "Modulo"
        // 2. Starts with single 2-digit number followed by ' - ' or ': ' and represents a major section,
        // or check if it doesn't look like a sub-item (e.g. "01 - Introdução" vs "01 - Visão Geral.mp4")
        const isModuleHeader = 
          /^(m[óo]dulo|cap[íi]tulo|se[çc][ãa]o)\b/i.test(cleanTitle) ||
          (/^(\d{1,2})\s*[-–—:]\s*(.+)$/i.test(cleanTitle) && !trimmed.toLowerCase().endsWith('.mp4') && !trimmed.toLowerCase().endsWith('.txt') && !currentModule) ||
          // If previous module has tasks or is empty and next is clearly a new top-level module:
          (/^(\d{1,2})\s*[-–—]\s*([A-Za-zÀ-ÿ].+)$/i.test(cleanTitle) && !trimmed.toLowerCase().endsWith('.mp4'));

        if (isModuleHeader && !trimmed.toLowerCase().endsWith('.mp4')) {
          if (currentModule) {
            currentModules.push(currentModule);
          }
          currentModule = {
            id: generateId(),
            titulo: cleanTitle,
            tarefas: []
          };
        } else {
          // It's a task inside the current module
          if (!currentModule) {
            currentModule = {
              id: generateId(),
              titulo: "Módulo 01",
              tarefas: []
            };
          }

          currentModule.tarefas.push({
            id: generateId(),
            titulo: cleanTitle,
            concluido: false
          });
        }
      });
    }

    if (currentModule) {
      currentModules.push(currentModule);
    }

    if (currentModules.length > 0) {
      const newRoadmap: Roteiro = {
        id: generateId(),
        titulo: currentRoadmapTitle,
        modulos: currentModules
      };
      
      updateState(prev => ({
        ...prev,
        roteiros: [...prev.roteiros, newRoadmap]
      }));

      // Seleciona automaticamente o novo roteiro
      setSelectedRoadmapId(newRoadmap.id);
    } else {
      alert("Não foi possível identificar módulos ou tarefas no arquivo. Certifique-se de que ele segue a estrutura de módulos e tarefas.");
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
            ) : isCreatingManual ? (
                <button 
                  onClick={() => setIsCreatingManual(false)}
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
                {selectedRoadmap ? selectedRoadmap.titulo : (isCreatingManual ? 'Novo Roteiro' : 'Roteiros')}
            </h1>
          </div>
          {!selectedRoadmap && !isCreatingManual && <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Trilhas de aprendizado estruturadas.</p>}
        </div>
        
        {!selectedRoadmap && !isCreatingManual && (
            <div className="flex gap-2">
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".md,.txt" 
                className="hidden" 
            />
            <button 
                onClick={() => setIsCreatingManual(true)}
                className={`px-6 py-4 rounded-2xl shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-black uppercase tracking-widest ${isLight ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200' : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'}`}
            >
                <Plus size={18} /> Criar Manual
            </button>
            <button 
                onClick={() => {
                  setTextImportTitle('');
                  setTextImportContent('');
                  setIsImportingText(true);
                }}
                className={`px-5 py-4 rounded-2xl shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-black uppercase tracking-widest ${isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'}`}
                title="Colar texto ou lista de módulos"
            >
                <FileText size={18} /> Colar Texto
            </button>
            <button 
                onClick={handleImportClick}
                className={`p-4 px-6 rounded-2xl shadow-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-black uppercase tracking-widest ${accentClass}`}
            >
                <Upload size={18} /> Importar Arquivo
            </button>
            </div>
        )}
      </div>

      {/* VIEW: TEXT IMPORT MODAL */}
      {isImportingText && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-2xl rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 relative animate-slide-in ${
            isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-[#0f0f11] border-zinc-800 text-white'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-2xl ${isLight ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-800 text-zinc-300'}`}>
                  <FileText size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black">Importar Roteiro via Texto</h3>
                  <p className="text-xs text-zinc-500 font-medium">Cole a lista com módulos e tarefas ou formato Markdown.</p>
                </div>
              </div>
              <button 
                onClick={() => setIsImportingText(false)}
                className={`p-2 rounded-full transition-colors ${isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'}`}
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                  Título do Roteiro (Opcional)
                </label>
                <input 
                  type="text"
                  placeholder="Ex: Desenvolvimento de Jogos com Unity"
                  value={textImportTitle}
                  onChange={(e) => setTextImportTitle(e.target.value)}
                  className={`w-full p-4 rounded-2xl font-bold border outline-none text-sm ${
                    isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white' : 'bg-zinc-900 border-zinc-800 text-white focus:border-zinc-600'
                  }`}
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-zinc-500 mb-1.5 block tracking-wider">
                  Conteúdo / Lista de Módulos e Tarefas *
                </label>
                <textarea 
                  rows={10}
                  placeholder="Cole aqui a sua lista..."
                  value={textImportContent}
                  onChange={(e) => setTextImportContent(e.target.value)}
                  className={`w-full p-4 rounded-2xl font-mono text-xs border outline-none ${
                    isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:bg-white' : 'bg-zinc-900 border-zinc-800 text-white focus:border-zinc-600'
                  }`}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button 
                type="button"
                onClick={() => setIsImportingText(false)}
                className={`flex-1 py-4 rounded-2xl font-bold text-xs border transition-colors ${
                  isLight ? 'border-zinc-200 text-zinc-600 hover:bg-zinc-100' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-800'
                }`}
              >
                Cancelar
              </button>
              <button 
                type="button"
                disabled={!textImportContent.trim()}
                onClick={() => {
                  parseAndAddRoadmap(textImportContent, textImportTitle.trim() || undefined);
                  setIsImportingText(false);
                }}
                className={`flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl transition-all disabled:opacity-50 ${accentClass}`}
              >
                Importar Roteiro
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW: MANUAL CREATION FORM */}
      {isCreatingManual && (
          <div className={`p-10 rounded-[3rem] border shadow-2xl animate-slide-in ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
              <div className="flex flex-col gap-6 max-w-xl mx-auto">
                  <div className="flex items-center gap-4 text-emerald-500 mb-2">
                      <Layout size={32} />
                      <h2 className="text-2xl font-black uppercase tracking-tight">Começar do Zero</h2>
                  </div>
                  <div className="flex flex-col gap-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-2">Título do Roteiro</label>
                      <input 
                        autoFocus
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCreateManual()}
                        placeholder="Ex: Domínio Completo de React"
                        className={`w-full p-6 rounded-[1.5rem] border outline-none font-bold text-xl transition-all ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-zinc-400' : 'bg-zinc-900/50 border-zinc-800 focus:border-zinc-600'}`}
                      />
                  </div>
                  <button 
                    onClick={handleCreateManual}
                    disabled={!manualTitle.trim()}
                    className={`w-full py-6 rounded-[1.5rem] shadow-xl font-black uppercase tracking-widest transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:hover:scale-100 ${accentClass}`}
                  >
                      Criar e Adicionar Módulos
                  </button>
              </div>
          </div>
      )}

      {/* VIEW: GRID (Roadmaps List) */}
      {!selectedRoadmap && !isCreatingManual && (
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
            <div className={`p-6 rounded-[2rem] border flex items-center justify-between gap-6 ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                <div className="flex-1">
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
                <button 
                  onClick={() => addModuleToRoadmap(selectedRoadmap.id)}
                  className={`p-4 rounded-2xl shadow-xl transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-black uppercase tracking-widest shrink-0 ${accentClass}`}
                >
                  <Plus size={18} /> Módulo
                </button>
            </div>

            <div className="space-y-4">
                {selectedRoadmap.modulos.map(modulo => {
                  const isExpanded = expandedModules[modulo.id];
                  const modTotal = modulo.tarefas.length;
                  const modDone = modulo.tarefas.filter(t => t.concluido).length;

                  return (
                    <div key={modulo.id} className={`rounded-2xl border overflow-hidden transition-all group/mod ${isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                      <div className={`flex items-center justify-between p-5 ${isLight ? 'hover:bg-zinc-50' : 'hover:bg-zinc-900/50'} transition-colors`}>
                        <div className="flex items-center gap-4 flex-1 cursor-pointer" onClick={() => toggleModule(modulo.id)}>
                          <div className={`p-1 rounded-lg ${isExpanded ? (isLight ? 'bg-zinc-200' : 'bg-zinc-800') : ''}`}>
                             {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                          </div>
                          <span className={`font-bold text-lg ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>{modulo.titulo}</span>
                        </div>
                        <div className="flex items-center gap-6">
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
                            <div className="flex items-center gap-1">
                                <button 
                                  onClick={() => addTaskToModule(selectedRoadmap.id, modulo.id)}
                                  className={`p-2 rounded-lg text-zinc-400 hover:text-emerald-500 hover:bg-emerald-500/10 transition-all`}
                                  title="Adicionar Tarefa"
                                >
                                  <Plus size={16} />
                                </button>
                                <button 
                                  onClick={() => deleteModule(selectedRoadmap.id, modulo.id)}
                                  className={`p-2 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 transition-all opacity-0 group-hover/mod:opacity-100`}
                                  title="Excluir Módulo"
                                >
                                  <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                      </div>
                      
                      {isExpanded && (
                        <div className={`p-2 pb-4 px-4 space-y-1`}>
                          {modulo.tarefas.map(tarefa => (
                            <div 
                              key={tarefa.id}
                              className={`w-full flex items-center justify-between p-3 rounded-xl transition-all group/task ${isLight ? 'hover:bg-zinc-50' : 'hover:bg-zinc-900/40'}`}
                            >
                              <button 
                                onClick={() => toggleTask(selectedRoadmap.id, modulo.id, tarefa.id)}
                                className="flex items-start gap-4 text-left flex-1"
                              >
                                <div className={`mt-0.5 transition-colors ${
                                  tarefa.concluido 
                                    ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500')
                                    : 'text-zinc-300 group-hover/task:text-zinc-400'
                                }`}>
                                  {tarefa.concluido ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                                </div>
                                <span className={`text-sm font-medium leading-relaxed ${tarefa.concluido ? 'line-through text-zinc-400 decoration-zinc-300' : (isLight ? 'text-slate-600' : 'text-zinc-300')}`}>
                                  {tarefa.titulo}
                                </span>
                              </button>
                              <button 
                                onClick={() => deleteTask(selectedRoadmap.id, modulo.id, tarefa.id)}
                                className="p-2 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover/task:opacity-100 transition-all"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                          {modulo.tarefas.length === 0 && (
                            <div className="py-4 text-center opacity-30 text-[10px] font-black uppercase tracking-widest">Nenhuma tarefa</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {selectedRoadmap.modulos.length === 0 && (
                    <div className="py-20 text-center opacity-30 border-2 border-dashed rounded-[2.5rem]">
                        <p className="text-xs font-black uppercase tracking-widest">Este roteiro não possui módulos</p>
                        <button 
                            onClick={() => addModuleToRoadmap(selectedRoadmap.id)}
                            className="mt-4 text-xs font-black text-emerald-500 uppercase flex items-center gap-1 mx-auto"
                        >
                            <Plus size={14} /> Adicionar Primeiro Módulo
                        </button>
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(RoadmapsView);
