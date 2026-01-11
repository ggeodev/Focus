
import React, { useState, useEffect, useRef } from 'react';
import { Save, Check, X, Target, ListFilter, Clock, Coffee, BookOpen, Layers, CheckCircle2, Circle, MoreVertical, Trash2, Edit3, Link, ListTodo, Plus } from 'lucide-react';
import { TimerMode, PomoState, StudyBlock } from '../types';
import { formatTime } from '../utils';

interface FocusTimerProps {
  subjects: string[];
  topics: Record<string, string[]>;
  studyBlocks: StudyBlock[];
  onUpdateBlocks: (blocks: StudyBlock[]) => void;
  theme?: 'dark' | 'light';
  t: any;
  mode: TimerMode;
  setMode: (mode: TimerMode) => void;
  
  // Pomodoro
  pomoTimeLeft: number;
  setPomoTimeLeft: (time: number | ((prev: number) => number)) => void;
  pomoActive: boolean;
  setPomoActive: (active: boolean) => void;
  pomoPreset: number;
  setPomoPreset: (preset: number) => void;
  pomoState: PomoState;
  setPomoState: (state: PomoState) => void;

  // Cronômetro
  stopwatchTimeLeft: number;
  stopwatchActive: boolean;
  setStopwatchActive: (active: boolean) => void;

  // Comuns
  breakPreset: number;
  setBreakPreset: (preset: number) => void;
  selectedSubject: string;
  setSelectedSubject: (subject: string) => void;
  selectedTopic: string;
  setSelectedTopic: (topic: string) => void;
  sessionCorrect: number | string;
  setSessionCorrect: (val: number | string) => void;
  sessionIncorrect: number | string;
  setSessionIncorrect: (val: number | string) => void;
  onSaveSession: () => void;
  onStartBreak: () => void;
}

const FocusTimer: React.FC<FocusTimerProps> = ({ 
  subjects, 
  topics, 
  studyBlocks,
  onUpdateBlocks,
  theme = 'dark', 
  t,
  mode,
  setMode,
  pomoTimeLeft,
  setPomoTimeLeft,
  pomoActive,
  setPomoActive,
  pomoPreset,
  setPomoPreset,
  pomoState,
  setPomoState,
  stopwatchTimeLeft,
  stopwatchActive,
  setStopwatchActive,
  breakPreset,
  setBreakPreset,
  selectedSubject,
  setSelectedSubject,
  selectedTopic,
  setSelectedTopic,
  sessionCorrect,
  setSessionCorrect,
  sessionIncorrect,
  setSessionIncorrect,
  onSaveSession,
  onStartBreak
}) => {
  const isLight = theme === 'light';
  const isPomo = mode === 'pomodoro';
  const isBreak = pomoState === 'break';
  const subjectTopics = topics[selectedSubject] || [];

  // State for Block Management
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [quickInputText, setQuickInputText] = useState('');
  
  // Minimalist Menu States
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  
  // New Checklist Modal State
  const [managingTasksBlockId, setManagingTasksBlockId] = useState<string | null>(null);
  const [modalNewTask, setModalNewTask] = useState('');
  
  // Ref para evitar loops infinitos no useEffect de timer completion
  const processingCompletion = useRef(false);

  // Sincronizar o timer com o bloco ativo manualmente escolhido
  useEffect(() => {
    if (activeBlockId) {
      const block = studyBlocks.find(b => b.id === activeBlockId);
      if (block) {
        setSelectedSubject(block.subject);
      }
    }
  }, [activeBlockId, studyBlocks, setSelectedSubject]);

  // Lógica de Automação do Timer (Fim do Foco -> Check -> Pausa Auto)
  useEffect(() => {
    if (isPomo && pomoTimeLeft === 0 && pomoActive && !processingCompletion.current) {
      processingCompletion.current = true;
      handleTimerComplete();
    }
  }, [pomoTimeLeft, isPomo, pomoActive]);

  // Reset do lock de processamento quando o timer é resetado
  useEffect(() => {
    if (pomoTimeLeft > 0) processingCompletion.current = false;
  }, [pomoTimeLeft]);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = () => setMenuOpenId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleTimerComplete = () => {
    const audio = new Audio('https://actions.google.com/sounds/v1/alarms/alarm_clock_ringing_short.ogg');
    audio.play().catch(() => {});

    if (pomoState === 'work') {
      // 1. Lógica do Bloco (se vinculado)
      if (activeBlockId) {
        completeCurrentBlockAndAdvance();
      } else {
        // Se não tiver bloco vinculado, só salva e vai para pausa
        onSaveSession(); // Salva a sessão atual automaticamente
        setPomoState('break');
        setPomoTimeLeft(breakPreset * 60);
        setPomoActive(true); // Auto-start Break
      }
    } else {
      // Fim da Pausa -> Volta para Trabalho (Pausado para usuário iniciar)
      setPomoState('work');
      setPomoTimeLeft(pomoPreset * 60);
      setPomoActive(false); // Espera o usuário dar play no próximo
    }
  };

  const completeCurrentBlockAndAdvance = () => {
    // Atualiza blocos: Marca atual como completado e todas as tarefas como feitas
    const currentBlockIndex = studyBlocks.findIndex(b => b.id === activeBlockId);
    if (currentBlockIndex === -1) return;

    const updatedBlocks = [...studyBlocks];
    
    // Check Geral no Bloco Atual
    updatedBlocks[currentBlockIndex] = {
      ...updatedBlocks[currentBlockIndex],
      status: 'completed',
      tasks: updatedBlocks[currentBlockIndex].tasks.map(t => ({ ...t, done: true }))
    };

    onUpdateBlocks(updatedBlocks);
    onSaveSession(); // Salva os dados estatísticos

    // Avança para o próximo bloco (se existir)
    const nextBlock = updatedBlocks.find((b, idx) => idx > currentBlockIndex && b.status === 'open');
    
    if (nextBlock) {
      setActiveBlockId(nextBlock.id);
      setSelectedSubject(nextBlock.subject);
    } else {
      setActiveBlockId(null);
    }

    // Inicia a Pausa Automaticamente
    setPomoState('break');
    setPomoTimeLeft(breakPreset * 60);
    // Pequeno timeout para garantir que o estado atualizou antes de ativar
    setTimeout(() => setPomoActive(true), 100);
  };

  const handleQuickInput = (blockId: string, text: string) => {
    const lines = text.split('\n');
    const newTasks = lines
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map(line => ({
        id: Date.now().toString() + Math.random(),
        text: line,
        done: false
      }));

    if (newTasks.length > 0) {
      const updatedBlocks = studyBlocks.map(b => {
        if (b.id === blockId) {
          return { ...b, tasks: [...b.tasks, ...newTasks] };
        }
        return b;
      });
      onUpdateBlocks(updatedBlocks);
      setQuickInputText('');
    }
  };

  const toggleTask = (blockId: string, taskId: string) => {
    const updatedBlocks = studyBlocks.map(b => {
      if (b.id !== blockId) return b;
      return {
        ...b,
        tasks: b.tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t)
      };
    });
    onUpdateBlocks(updatedBlocks);
  };

  const removeTask = (blockId: string, taskId: string) => {
    const updatedBlocks = studyBlocks.map(b => {
      if (b.id !== blockId) return b;
      return {
        ...b,
        tasks: b.tasks.filter(t => t.id !== taskId)
      };
    });
    onUpdateBlocks(updatedBlocks);
  }

  const handleBlockTimeChange = (blockId: string, newTime: string) => {
    // 1. Update the specific block
    let updatedBlocks = studyBlocks.map(b => 
      b.id === blockId ? { ...b, startTime: newTime } : b
    );

    // 2. Sort blocks by time (blocks with time come first, sorted ascending)
    updatedBlocks.sort((a, b) => {
      if (a.startTime && b.startTime) {
        return a.startTime.localeCompare(b.startTime);
      }
      // If a has time and b doesn't, a comes first
      if (a.startTime && !b.startTime) return -1;
      // If b has time and a doesn't, b comes first
      if (!a.startTime && b.startTime) return 1;
      // Keep original order if neither has time (or use ID as tiebreaker)
      return 0;
    });

    onUpdateBlocks(updatedBlocks);
  };

  const deleteBlock = (blockId: string) => {
    if(confirm('Excluir este bloco do cronograma de hoje?')) {
      onUpdateBlocks(studyBlocks.filter(b => b.id !== blockId));
      if (activeBlockId === blockId) setActiveBlockId(null);
    }
    setMenuOpenId(null);
  };

  const updateBlockSubject = (blockId: string, newSubject: string) => {
    onUpdateBlocks(studyBlocks.map(b => b.id === blockId ? { ...b, subject: newSubject } : b));
    setEditingBlockId(null);
  };

  const toggleBlockStatus = (blockId: string) => {
    const updatedBlocks = studyBlocks.map(b => {
      if (b.id !== blockId) return b;
      const isComplete = b.status === 'completed';
      return { 
        ...b, 
        status: isComplete ? 'open' : 'completed',
        // Opcional: Marcar tarefas como feitas também ao concluir o bloco
        tasks: isComplete ? b.tasks : b.tasks.map(t => ({...t, done: true}))
      } as StudyBlock;
    });
    onUpdateBlocks(updatedBlocks);
    setMenuOpenId(null);
    if (activeBlockId === blockId) setActiveBlockId(null);
  };

  const handleStartStop = () => {
    if (!selectedSubject) return;
    if (isPomo) {
      setPomoActive(!pomoActive);
    } else {
      setStopwatchActive(!stopwatchActive);
    }
  };

  // Checklist Modal Actions
  const handleAddModalTask = () => {
    if (!managingTasksBlockId || !modalNewTask.trim()) return;
    const updatedBlocks = studyBlocks.map(b => {
      if (b.id !== managingTasksBlockId) return b;
      return {
        ...b,
        tasks: [...b.tasks, { id: Date.now().toString(), text: modalNewTask.trim(), done: false }]
      };
    });
    onUpdateBlocks(updatedBlocks);
    setModalNewTask('');
  };

  const currentTime = isPomo ? pomoTimeLeft : stopwatchTimeLeft;
  const isTimerActive = isPomo ? pomoActive : stopwatchActive;
  const workTime = pomoPreset * 60;
  const breakTimeTotal = breakPreset * 60;
  const isLongTime = currentTime >= 3600;
  const timerFontSizeClass = isLongTime ? 'text-6xl md:text-8xl' : 'text-8xl md:text-9xl';

  const managingBlock = studyBlocks.find(b => b.id === managingTasksBlockId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto min-h-[80vh] items-start animate-slide-in pb-10 px-4">
      
      {/* COLUNA DA ESQUERDA: TIMER */}
      <div className="flex flex-col items-center w-full">
        {/* Container de Seleção (Manual - Fallback) */}
        <div className={`w-full max-w-md mb-10 space-y-4 transition-all duration-500 ${activeBlockId ? 'opacity-50 pointer-events-none scale-95' : 'opacity-100'}`}>
            <div className="relative group">
              <select 
                disabled={isTimerActive || isBreak || !!activeBlockId}
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setSelectedTopic('');
                }}
                className={`w-full border-2 p-4 pl-14 rounded-2xl outline-none cursor-pointer transition-all font-black text-sm appearance-none shadow-xl ${
                  isLight 
                    ? 'bg-white border-zinc-200 text-zinc-900 focus:border-indigo-500' 
                    : 'bg-[#0c0c0e] border-indigo-500/40 text-white focus:border-indigo-500 shadow-indigo-500/5'
                } ${isBreak || isTimerActive ? 'opacity-50 cursor-not-allowed' : 'hover:border-indigo-500/60'}`}
              >
                <option value="" className="bg-[#18181b]">-- Escolha a Matéria --</option>
                {subjects.map(s => <option key={s} value={s} className="bg-[#18181b]">{s}</option>)}
              </select>
              <div className={`absolute left-5 top-1/2 -translate-y-1/2 transition-colors ${isLight ? 'text-zinc-400' : 'text-zinc-500 group-hover:text-indigo-400'}`}>
                <ListFilter size={20} />
              </div>
            </div>
        </div>

        {/* Timer Card */}
        <div className={`p-10 md:p-14 rounded-[3.5rem] text-center w-full max-w-lg shadow-2xl relative overflow-hidden transition-all duration-500 border ${
          isLight ? 'bg-white border-zinc-300 shadow-zinc-400/20' : 'glass-panel bg-[#0c0c0e]/90'
        }`}>
          <div 
            className={`absolute inset-x-0 bottom-0 transition-all duration-1000 ${isBreak ? 'bg-emerald-600/5' : 'bg-indigo-600/5'}`}
            style={{ height: `${isPomo ? (1 - pomoTimeLeft/ (isBreak ? breakTimeTotal : workTime)) * 100 : 0}%` }}
          />
          
          <div className="relative z-10 flex flex-col items-center">
            {activeBlockId && (
              <div className="mb-8 px-6 py-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-500 font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg animate-pulse">
                <Link size={14} /> Vinculado: {selectedSubject}
              </div>
            )}

            <div className={`flex gap-2 justify-center p-1 rounded-full mb-10 ${isLight ? 'bg-zinc-100' : 'bg-zinc-900/60'}`}>
              <button disabled={isBreak} onClick={() => setMode('pomodoro')} className={`px-8 py-2.5 rounded-full text-sm font-black transition-all ${mode === 'pomodoro' ? 'bg-indigo-600 text-white shadow-lg' : isLight ? 'text-zinc-500 hover:text-zinc-700' : 'text-zinc-500 hover:text-zinc-300'} ${isBreak ? 'opacity-50 cursor-not-allowed' : ''}`}>{t.pomodoro}</button>
              <button disabled={isBreak} onClick={() => setMode('stopwatch')} className={`px-8 py-2.5 rounded-full text-sm font-black transition-all ${mode === 'stopwatch' ? 'bg-indigo-600 text-white shadow-lg' : isLight ? 'text-zinc-500 hover:text-zinc-700' : 'text-zinc-500 hover:text-zinc-300'} ${isBreak ? 'opacity-50 cursor-not-allowed' : ''}`}>{t.stopwatch}</button>
            </div>

            {isPomo && !isBreak && (
              <div className="flex flex-row gap-8 items-center mb-10">
                <div className="flex flex-col items-center gap-2">
                   <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>{t.workLabel}</span>
                   <div className="flex flex-col gap-2">
                      <div className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border ${isLight ? 'bg-zinc-50 border-zinc-300' : 'bg-zinc-950/60 border-zinc-800'}`}>
                        <Clock size={16} className="text-indigo-500" />
                        <input type="number" disabled={isTimerActive} value={pomoPreset} onChange={(e) => setPomoPreset(parseInt(e.target.value) || 25)} className={`w-10 bg-transparent outline-none text-center font-black text-sm ${isLight ? 'text-zinc-900' : 'text-white'}`} />
                      </div>
                   </div>
                </div>
                <div className="flex flex-col items-center gap-2">
                   <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>{t.breakLabel}</span>
                   <div className="flex flex-col gap-2">
                      <div className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl border ${isLight ? 'bg-zinc-50 border-zinc-300' : 'bg-zinc-950/60 border-zinc-800'}`}>
                        <Coffee size={16} className="text-emerald-500" />
                        <input type="number" value={breakPreset} onChange={(e) => setBreakPreset(parseInt(e.target.value) || 10)} className={`w-10 bg-transparent outline-none text-center font-black text-sm ${isLight ? 'text-zinc-900' : 'text-white'}`} />
                      </div>
                   </div>
                </div>
              </div>
            )}

            <div className="flex flex-col items-center w-full">
              <span className={`text-xs uppercase tracking-[0.4em] font-black mb-6 ${isBreak ? 'text-emerald-500' : 'text-indigo-500'}`}>
                {isBreak ? (t.pomoBreak.toUpperCase()) : (t.pomoWork.toUpperCase())}
              </span>
              <h2 className={`${timerFontSizeClass} font-mono font-black mb-12 tracking-tight transition-all duration-500 ${isBreak ? 'text-emerald-500' : (isLight ? 'text-zinc-900' : 'text-white')}`}>
                {formatTime(currentTime)}
              </h2>
            </div>

            <div className="flex gap-5 justify-center mb-8">
              <div className="flex items-center gap-4">
                <button onClick={handleStartStop} className={`w-40 md:w-48 h-16 rounded-2xl font-black text-base md:text-lg transition-all text-white shadow-2xl active:scale-95 uppercase tracking-widest ${isBreak ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'}`}>
                  {isTimerActive ? t.timerPause : t.timerStart}
                </button>
                <button onClick={() => onSaveSession()} className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all border shadow-lg active:scale-95 ${isLight ? 'bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-50' : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:bg-zinc-700'}`} title={t.saveSession}>
                  <Save size={28} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* COLUNA DA DIREITA: BLOCOS DE ESTUDO */}
      <div className="w-full flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-600/20">
            <Layers size={24} />
          </div>
          <div>
            <h2 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Blocos de Hoje</h2>
            <p className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Piloto Automático Ativo</p>
          </div>
        </div>

        <div className="space-y-4">
          {studyBlocks.length === 0 && (
            <div className={`p-8 rounded-[2rem] border border-dashed text-center opacity-50 ${isLight ? 'border-zinc-300' : 'border-zinc-800'}`}>
              <p className="text-sm font-bold">Nenhum bloco agendado para hoje.</p>
              <p className="text-xs mt-2">Configure seu Cronograma.</p>
            </div>
          )}

          {studyBlocks.map((block, index) => {
            const isActive = activeBlockId === block.id;
            const isCompleted = block.status === 'completed';
            const isMenuOpen = menuOpenId === block.id;
            const isEditing = editingBlockId === block.id;

            return (
              <div 
                key={block.id} 
                onClick={() => {
                  if (!isMenuOpen && !isEditing) {
                    setActiveBlockId(isActive ? null : block.id);
                    if (!isActive && !isCompleted) setSelectedSubject(block.subject);
                  }
                }}
                className={`relative overflow-visible rounded-[2rem] border transition-all duration-300 group ${
                  isActive 
                    ? (isLight ? 'bg-white border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl' : 'bg-[#0c0c0e] border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl')
                    : isCompleted 
                      ? (isLight ? 'bg-zinc-100 border-zinc-200 opacity-60' : 'bg-zinc-900/20 border-zinc-800 opacity-60')
                      : (isLight ? 'bg-white border-zinc-200 hover:border-indigo-300' : 'bg-zinc-900/40 border-zinc-800 hover:border-indigo-500/40')
                } ${isEditing ? 'ring-2 ring-indigo-500' : ''}`}
              >
                {/* Header do Bloco */}
                <div className={`p-6 flex items-center justify-between ${isActive ? 'bg-indigo-600 text-white' : ''} rounded-t-[2rem]`}>
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-black shrink-0 ${
                      isActive ? 'bg-white text-indigo-600' : (isCompleted ? 'bg-emerald-500 text-white' : (isLight ? 'bg-zinc-200 text-zinc-500' : 'bg-zinc-800 text-zinc-400'))
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex flex-col flex-1 min-w-0">
                      {isEditing ? (
                        <div onClick={(e) => e.stopPropagation()}>
                          <select 
                            autoFocus
                            className={`w-full bg-transparent border-b font-bold outline-none text-sm ${isLight ? 'text-zinc-900 border-zinc-300' : 'text-white border-zinc-600'} `}
                            value={block.subject}
                            onChange={(e) => updateBlockSubject(block.id, e.target.value)}
                            onBlur={() => setEditingBlockId(null)}
                          >
                            {subjects.map(s => <option key={s} value={s} className="text-black">{s}</option>)}
                          </select>
                        </div>
                      ) : (
                        <span className={`font-black text-lg truncate ${isActive ? 'text-white' : (isLight ? 'text-slate-800' : 'text-zinc-200')}`}>
                          {block.subject}
                        </span>
                      )}
                      
                      {/* INPUT DE HORA */}
                      <div className="flex items-center gap-2 mt-1" onClick={(e) => e.stopPropagation()}>
                        <Clock size={12} className={isActive ? 'text-indigo-200' : 'text-zinc-500'} />
                        <input 
                          type="time" 
                          value={block.startTime || ''}
                          onChange={(e) => handleBlockTimeChange(block.id, e.target.value)}
                          className={`bg-transparent text-xs font-bold outline-none w-20 p-0 m-0 ${
                            isActive 
                              ? 'text-indigo-100 placeholder:text-indigo-300' 
                              : (isLight ? 'text-zinc-500 placeholder:text-zinc-400' : 'text-zinc-400 placeholder:text-zinc-600')
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isActive && !isEditing && <div className="hidden sm:flex items-center gap-1 px-3 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-widest text-white whitespace-nowrap"><Link size={12} /> Vinculado</div>}
                    {isCompleted ? <CheckCircle2 size={24} className="text-emerald-500" /> : null}
                    
                    {/* Minimalist Edit/Delete Menu Trigger */}
                    <div className="relative">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setMenuOpenId(isMenuOpen ? null : block.id); }}
                        className={`p-1 rounded-full transition-all opacity-0 group-hover:opacity-100 ${
                          isActive 
                            ? 'text-white/70 hover:bg-white/20 hover:text-white' 
                            : (isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500 hover:bg-zinc-700')
                        } ${isMenuOpen ? 'opacity-100 bg-white/20' : ''}`}
                      >
                        <MoreVertical size={18} />
                      </button>
                      
                      {isMenuOpen && (
                        <div className={`absolute right-0 top-full mt-2 w-44 rounded-xl shadow-xl border overflow-hidden z-30 animate-slide-in-fast ${
                          isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900 border-zinc-800'
                        }`} onClick={(e) => e.stopPropagation()}>
                          <button 
                            onClick={() => { setEditingBlockId(block.id); setMenuOpenId(null); }}
                            className={`w-full text-left px-4 py-3 text-xs font-bold flex items-center gap-2 ${
                              isLight ? 'text-zinc-600 hover:bg-zinc-50' : 'text-zinc-300 hover:bg-zinc-800'
                            }`}
                          >
                            <Edit3 size={14} /> Editar
                          </button>
                          <button 
                            onClick={() => { setManagingTasksBlockId(block.id); setMenuOpenId(null); }}
                            className={`w-full text-left px-4 py-3 text-xs font-bold flex items-center gap-2 ${
                              isLight ? 'text-zinc-600 hover:bg-zinc-50' : 'text-zinc-300 hover:bg-zinc-800'
                            }`}
                          >
                            <ListTodo size={14} /> Checklist
                          </button>
                          <button 
                            onClick={() => toggleBlockStatus(block.id)}
                            className={`w-full text-left px-4 py-3 text-xs font-bold flex items-center gap-2 ${
                              isLight ? 'text-zinc-600 hover:bg-zinc-50' : 'text-zinc-300 hover:bg-zinc-800'
                            }`}
                          >
                            {isCompleted ? <Circle size={14} /> : <CheckCircle2 size={14} className="text-emerald-500"/>} 
                            {isCompleted ? 'Reabrir' : 'Concluir'}
                          </button>
                          <button 
                            onClick={() => deleteBlock(block.id)}
                            className={`w-full text-left px-4 py-3 text-xs font-bold flex items-center gap-2 text-red-500 ${
                              isLight ? 'hover:bg-red-50' : 'hover:bg-red-900/20'
                            }`}
                          >
                            <Trash2 size={14} /> Excluir
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Conteúdo do Bloco */}
                {(isActive || block.tasks.length > 0) && (
                  <div className={`p-6 space-y-4 ${isActive && !isLight ? 'bg-[#0c0c0e]' : ''} rounded-b-[2rem]`}>
                    {/* Lista de Tarefas */}
                    <div className="space-y-2">
                      {block.tasks.map(task => (
                        <div key={task.id} className="flex items-start gap-3 group/task cursor-pointer" onClick={(e) => { e.stopPropagation(); toggleTask(block.id, task.id); }}>
                          <button className={`mt-0.5 shrink-0 transition-transform ${task.done ? 'text-emerald-500' : 'text-zinc-500'}`}>
                            {task.done ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                          </button>
                          <span className={`text-sm font-medium leading-relaxed ${task.done ? 'line-through text-zinc-500 decoration-2 decoration-zinc-700' : (isLight ? 'text-slate-700' : 'text-zinc-300')}`}>
                            {task.text}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Input Rápido (Só aparece se ativo e não completado) */}
                    {isActive && !isCompleted && (
                      <div className="mt-4 pt-4 border-t border-dashed border-zinc-700/50" onClick={(e) => e.stopPropagation()}>
                        <textarea
                          placeholder="Digite tarefas aqui... (Enter cria nova linha)"
                          value={quickInputText}
                          onChange={(e) => setQuickInputText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleQuickInput(block.id, quickInputText);
                            }
                          }}
                          className={`w-full bg-transparent outline-none text-sm font-medium resize-none h-20 placeholder:text-zinc-600 ${isLight ? 'text-zinc-800' : 'text-zinc-300'}`}
                        />
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-2">Pressione Enter para adicionar</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal de Gerenciamento de Checklist */}
      {managingTasksBlockId && managingBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${isLight ? 'bg-indigo-50 text-indigo-600' : 'bg-zinc-800 text-zinc-300'}`}>
                  <ListTodo size={20} />
                </div>
                <div>
                  <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Checklist</h3>
                  <p className={`text-xs font-bold ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>{managingBlock.subject}</p>
                </div>
              </div>
              <button onClick={() => setManagingTasksBlockId(null)} className={`p-2 rounded-full hover:bg-zinc-800 transition-colors ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500'}`}><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[50vh] space-y-3 pr-1">
              {managingBlock.tasks.length === 0 && (
                <div className="text-center py-8 opacity-40">
                  <p className="text-xs font-black uppercase tracking-widest">Nenhuma tarefa definida.</p>
                </div>
              )}
              {managingBlock.tasks.map(task => (
                <div key={task.id} className={`flex items-center justify-between p-3 rounded-xl border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/30 border-zinc-800'}`}>
                  <button onClick={() => toggleTask(managingTasksBlockId, task.id)} className="flex items-center gap-3 flex-1 text-left">
                    {task.done ? <CheckCircle2 size={18} className="text-emerald-500" /> : <Circle size={18} className="text-zinc-500" />}
                    <span className={`text-sm font-medium ${task.done ? 'line-through text-zinc-500' : (isLight ? 'text-zinc-700' : 'text-zinc-300')}`}>{task.text}</span>
                  </button>
                  <button onClick={() => removeTask(managingTasksBlockId, task.id)} className="p-2 text-zinc-400 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input 
                value={modalNewTask}
                onChange={(e) => setModalNewTask(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddModalTask()}
                placeholder="Nova tarefa..."
                className={`flex-1 p-3 rounded-xl font-bold outline-none border ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500'}`}
              />
              <button onClick={handleAddModalTask} disabled={!modalNewTask.trim()} className="p-3 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-500 transition-all disabled:opacity-50"><Plus size={20} /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FocusTimer;
