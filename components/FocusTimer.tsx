import React, { useState, useEffect } from 'react';
import { Save, Check, X, Clock, Coffee, BookOpen, ListTodo, Plus, Play, Pause, RotateCcw, MonitorPlay, Maximize2, Minimize2, CloudRain, VolumeX, SkipForward, Youtube, Search, ChevronDown, MoreVertical, CheckCircle2, Trash2, Volume2, ArrowRight, Zap } from 'lucide-react';
import { TimerMode, PomoState, StudyBlock } from '../types';
import { formatTime } from '../utils';

export interface FocusTimerProps {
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

  // Stopwatch
  stopwatchTimeLeft: number;
  stopwatchActive: boolean;
  setStopwatchActive: (active: boolean) => void;

  // Config
  breakPreset: number;
  setBreakPreset: (preset: number) => void;
  selectedSubject: string;
  setSelectedSubject: (subject: string) => void;
  
  // Topic & Stats (Required for App.tsx build)
  selectedTopic: string;
  setSelectedTopic: (topic: string) => void;
  sessionCorrect: number | string;
  setSessionCorrect: (val: number | string) => void;
  sessionIncorrect: number | string;
  setSessionIncorrect: (val: number | string) => void;

  // Actions
  onSaveSession: () => void;
  onStartBreak?: () => void;
  onReset: () => void;
  onFinishPomo?: () => void;
  onContinueFocus?: () => void;
  onStartFocusMode?: (startTime: string, blockCount: number) => void;
  isFocusMode?: boolean;
  setIsFocusMode?: (val: boolean) => void;
  focusStartTime?: string | null;
  focusBlockCount?: number;
  setFocusBlockCount?: (val: number) => void;
  
  activeBlockId: string | null;
  setActiveBlockId: (id: string | null) => void;
  
  // Audio & Extras
  activeSound: 'rain' | 'coffee' | 'ocean' | 'youtube' | null;
  setActiveSound: (sound: 'rain' | 'coffee' | 'ocean' | 'youtube' | null) => void;
  volume?: number;
  setVolume?: (vol: number) => void;
  youtubeId?: string;
  setYoutubeId?: (id: string) => void;
  
  primaryColor?: string;
  isMinimalist?: boolean;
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
  onStartBreak,
  onReset,
  onFinishPomo,
  onContinueFocus,
  onStartFocusMode,
  isFocusMode,
  setIsFocusMode,
  focusStartTime,
  focusBlockCount,
  setFocusBlockCount,
  activeBlockId,
  setActiveBlockId,
  activeSound,
  setActiveSound,
  volume,
  setVolume,
  youtubeId,
  setYoutubeId,
  primaryColor = 'indigo',
  isMinimalist
}) => {
  const isLight = theme === 'light';
  const isPomo = mode === 'pomodoro' || mode === 'animedoro';
  const isBreak = pomoState === 'break';
  
  // UI States
  const [quickInputText, setQuickInputText] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [managingTasksBlockId, setManagingTasksBlockId] = useState<string | null>(null);
  const [genStartTime, setGenStartTime] = useState('08:00');
  const [genBlockCount, setGenBlockCount] = useState(4);
  const [modalNewTask, setModalNewTask] = useState('');
  const [isZenMode, setIsZenMode] = useState(false);
  const [showSubjectSelector, setShowSubjectSelector] = useState(false);
  const [subjectSearch, setSubjectSearch] = useState('');
  const [showVolumeControl, setShowVolumeControl] = useState(false);
  
  // YouTube Input State
  const [showYoutubeInput, setShowYoutubeInput] = useState(false);
  const [tempYoutubeId, setTempYoutubeId] = useState(youtubeId || '');

  useEffect(() => {
    const handleClickOutside = () => {
      setMenuOpenId(null);
      setShowVolumeControl(false);
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Handle Zen Mode Esc key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isZenMode) setIsZenMode(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isZenMode]);

  const handleUpdateYoutube = () => {
    if (tempYoutubeId.trim() && setYoutubeId) {
        // Extract ID if URL is pasted
        let id = tempYoutubeId.trim();
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
        const match = id.match(regExp);
        if (match && match[2].length === 11) {
            id = match[2];
        }
        setYoutubeId(id);
        setShowYoutubeInput(false);
        setActiveSound('youtube');
    }
  };

  // --- GRADIENT CIRCULAR PROGRESS ---
  const radius = 160;
  const circumference = 2 * Math.PI * radius;
  const totalTime = isBreak ? breakPreset * 60 : pomoPreset * 60;
  const progress = isPomo 
    ? ((totalTime - pomoTimeLeft) / totalTime) 
    : 0; 
  
  const strokeDashoffset = circumference - (1 - progress) * circumference;

  // --- BLOCK LOGIC ---
  const handleQuickInput = (blockId: string, text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length > 0) {
      onUpdateBlocks(studyBlocks.map(b => b.id === blockId ? { 
        ...b, tasks: [...b.tasks, ...lines.map(line => ({ id: Date.now() + Math.random().toString(), text: line, done: false }))] 
      } : b));
      setQuickInputText('');
    }
  };

  const toggleTask = (blockId: string, taskId: string) => {
    onUpdateBlocks(studyBlocks.map(b => b.id === blockId ? { 
      ...b, tasks: b.tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t) 
    } : b));
  };

  const removeTask = (blockId: string, taskId: string) => {
    onUpdateBlocks(studyBlocks.map(b => b.id === blockId ? { ...b, tasks: b.tasks.filter(t => t.id !== taskId) } : b));
  }

  const handleBlockTimeChange = (blockId: string, newTime: string) => {
    const updated = studyBlocks.map(b => b.id === blockId ? { ...b, startTime: newTime } : b)
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
    onUpdateBlocks(updated);
  };

  const deleteBlock = (blockId: string) => {
    if(confirm('Excluir este bloco?')) {
      onUpdateBlocks(studyBlocks.filter(b => b.id !== blockId));
      if (activeBlockId === blockId) setActiveBlockId(null);
    }
    setMenuOpenId(null);
  };

  const toggleBlockStatus = (blockId: string) => {
    onUpdateBlocks(studyBlocks.map(b => {
      if (b.id !== blockId) return b;
      const isComplete = b.status === 'completed';
      return { 
        ...b, 
        status: isComplete ? 'open' : 'completed',
        tasks: isComplete ? b.tasks : b.tasks.map(t => ({...t, done: true}))
      } as StudyBlock;
    }));
    setMenuOpenId(null);
    if (activeBlockId === blockId) setActiveBlockId(null);
  };

  const addBlock = () => {
    const newBlock: StudyBlock = {
      id: Date.now().toString(),
      subject: selectedSubject || 'Geral',
      startTime: '08:00',
      status: 'open',
      tasks: []
    };
    onUpdateBlocks([...studyBlocks, newBlock].sort((a,b) => (a.startTime || '').localeCompare(b.startTime || '')));
  };

  const handleStartStop = () => {
    if (!selectedSubject) {
      setShowSubjectSelector(true);
      return;
    }
    isPomo ? setPomoActive(!pomoActive) : setStopwatchActive(!stopwatchActive);
  };

  const handleAddModalTask = () => {
    if (!managingTasksBlockId || !modalNewTask.trim()) return;
    onUpdateBlocks(studyBlocks.map(b => b.id === managingTasksBlockId ? {
      ...b, tasks: [...b.tasks, { id: Date.now().toString(), text: modalNewTask.trim(), done: false }]
    } : b));
    setModalNewTask('');
  };

  const selectSubjectAndClose = (sub: string) => {
    setSelectedSubject(sub);
    setShowSubjectSelector(false);
    setSubjectSearch('');
  };

  const currentTime = isPomo ? pomoTimeLeft : stopwatchTimeLeft;
  const isTimerActive = isPomo ? pomoActive : stopwatchActive;
  const managingBlock = studyBlocks.find(b => b.id === managingTasksBlockId);
  const isPomoFinished = isPomo && pomoState === 'work' && !pomoActive && pomoTimeLeft === 0;

  const isWaitingFocus = isFocusMode && focusStartTime && !isBreak && (() => {
    const [h, m] = focusStartTime.split(':').map(Number);
    const now = new Date();
    const startAt = new Date();
    startAt.setHours(h, m, 0, 0);
    return now < startAt;
  })();

  // --- THEME LOGIC ---
  const getThemeColors = () => {
    if (isFocusMode && !isBreak) return {
      primary: 'text-rose-500',
      stroke: 'url(#focusGradient)',
      glow: 'shadow-rose-500/50',
      bg: 'bg-rose-600',
      label: 'MODO FOCO'
    };
    if (isBreak) return {
      primary: 'text-emerald-500',
      stroke: 'url(#breakGradient)',
      glow: 'shadow-emerald-500/50',
      bg: 'bg-emerald-500',
      label: 'PAUSA'
    };
    if (mode === 'stopwatch') return {
      primary: `text-${primaryColor}-500`,
      stroke: 'url(#workGradient)',
      glow: `shadow-${primaryColor}-500/50`,
      bg: `bg-${primaryColor}-500`,
      label: 'LIVRE'
    };
    return {
      primary: `text-${primaryColor}-500`,
      stroke: 'url(#workGradient)',
      glow: `shadow-${primaryColor}-500/50`,
      bg: `bg-${primaryColor}-600`,
      label: 'FOCO'
    };
  };

  const themeColors = getThemeColors();

  // Filter subjects
  const filteredSubjects = subjects.filter(s => s.toLowerCase().includes(subjectSearch.toLowerCase()));

  // --- ZEN MODE CONTAINER ---
  const Container = 'div';
  const containerClasses = isZenMode 
    ? `fixed inset-0 z-[100] flex flex-col items-center justify-center p-8 transition-all duration-700 animate-in fade-in zoom-in ${isLight ? 'bg-white' : 'bg-[#000000]'}` 
    : 'grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl mx-auto min-h-[85vh] items-start animate-fade-in pb-10 px-4';

  const TimerWrapper = 'div';
  const timerWrapperClasses = isZenMode 
    ? 'scale-125 md:scale-150 transition-transform duration-700 mb-28 md:mb-40 flex flex-col items-center' 
    : 'lg:col-span-5 flex flex-col items-center w-full sticky top-6 z-30 justify-center min-h-[600px]';

  const showResetSave = isTimerActive || currentTime !== (isPomo ? (isBreak ? breakPreset*60 : pomoPreset*60) : 0);

  return (
    <Container className={containerClasses}>
      
      {/* MINIMIZE BUTTON (Floating in Zen) */}
      {isZenMode && (
        <button 
          onClick={() => setIsZenMode(false)}
          className={`absolute top-8 right-8 p-4 rounded-full transition-all z-50 ${isLight ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-500' : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400'}`}
        >
          <Minimize2 size={24} />
        </button>
      )}

      {/* --- COLUMN 1: THE TIMER UI --- */}
      <TimerWrapper className={timerWrapperClasses}>
        
        {/* TOP STATUS */}
        <div className={`mb-6 text-center transition-all duration-500 ${isZenMode ? 'opacity-80' : 'opacity-100'}`}>
           <div className={`text-xs font-black uppercase tracking-[0.3em] mb-2 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
             {isPomoFinished ? 'CONCLUÍDO' : (isTimerActive ? themeColors.label : 'PRONTO')}
           </div>
           
           <button 
             onClick={() => setShowSubjectSelector(!showSubjectSelector)}
             className={`group flex items-center justify-center gap-2 px-4 py-2 rounded-xl transition-all ${
               selectedSubject 
                 ? (isLight ? 'hover:bg-zinc-100 text-zinc-800' : 'hover:bg-zinc-800 text-zinc-200') 
                 : (isLight ? 'text-zinc-400' : 'text-zinc-500')
             }`}
           >
             <span className={`text-xl md:text-2xl font-black ${!selectedSubject && 'animate-pulse'}`}>
               {selectedSubject || 'Selecione uma matéria'}
             </span>
             <ChevronDown size={20} className={`transition-transform duration-300 ${showSubjectSelector ? 'rotate-180' : ''} opacity-50 group-hover:opacity-100`} />
           </button>

           {/* TOPIC SELECTOR */}
           {selectedSubject && topics[selectedSubject]?.length > 0 && (
             <div className="mt-2 flex justify-center">
               <select
                 value={selectedTopic}
                 onChange={(e) => setSelectedTopic(e.target.value)}
                 className={`bg-transparent text-xs font-bold outline-none text-center appearance-none cursor-pointer ${isLight ? 'text-zinc-500 hover:text-zinc-800' : 'text-zinc-500 hover:text-zinc-300'}`}
               >
                 <option value="">Geral (Sem tópico)</option>
                 {topics[selectedSubject].map(t => <option key={t} value={t}>{t}</option>)}
               </select>
             </div>
           )}
        </div>

        {/* THE MAIN DIAL */}
        <div className="relative w-[360px] h-[360px] flex items-center justify-center mb-6">
          {/* Back Glow - Disable in Minimalist */}
          {!isMinimalist && (
            <div className={`absolute inset-0 rounded-full blur-[60px] transition-all duration-1000 ${
              isTimerActive ? `opacity-20 scale-110 ${themeColors.bg}` : (isPomoFinished ? 'opacity-30 scale-110 bg-emerald-500' : 'opacity-0 scale-90')
            }`}></div>
          )}

          {/* SVG Ring */}
          <div className="absolute inset-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 360 360">
              <defs>
                <linearGradient id="workGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={primaryColor === 'red' ? '#dc2626' : (primaryColor === 'emerald' ? '#10b981' : (primaryColor === 'orange' ? '#f97316' : '#6366f1'))} />
                  <stop offset="100%" stopColor={primaryColor === 'red' ? '#ef4444' : (primaryColor === 'emerald' ? '#34d399' : (primaryColor === 'orange' ? '#fb923c' : '#a855f7'))} />
                </linearGradient>
                <linearGradient id="breakGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
                <linearGradient id="focusGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#e11d48" />
                </linearGradient>
              </defs>

              {/* Track */}
              <circle cx="180" cy="180" r={radius} fill="none" stroke={isLight ? "#e2e8f0" : "#27272a"} strokeWidth={isMinimalist ? "2" : "4"} />
              
              {/* Progress */}
              {isPomo && !isPomoFinished && (
                <circle 
                  cx="180" cy="180" r={radius} 
                  fill="none" 
                  stroke={isMinimalist ? (isLight ? '#000' : '#fff') : themeColors.stroke}
                  strokeWidth={isMinimalist ? "4" : "8"} 
                  strokeLinecap={isMinimalist ? "butt" : "round"}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear drop-shadow-md"
                />
              )}
            </svg>
          </div>

          {/* Inner Circle - Minimalist uses border instead of glass */}
          <div className={`w-[280px] h-[280px] rounded-full flex flex-col items-center justify-center relative z-10 transition-all duration-500 overflow-hidden ${
            isMinimalist
              ? (isLight ? 'bg-white border border-zinc-200' : 'bg-black border border-zinc-800')
              : (isLight ? 'bg-white/60 border-white/50 shadow-zinc-200/50 backdrop-blur-2xl border shadow-2xl' : 'bg-black/40 border-white/5 shadow-black/80 backdrop-blur-2xl border shadow-2xl')
          }`}>
             
             {isPomoFinished ? (
               <div className="flex flex-col items-center gap-3 animate-slide-up w-full px-6">
                 <p className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Sessão Concluída</p>
                 <div className="flex gap-3 w-full">
                    <button 
                      onClick={onFinishPomo}
                      className={`flex-1 flex flex-col items-center justify-center gap-2 p-3 rounded-2xl transition-all ${isLight ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-emerald-900/30 text-emerald-400 hover:bg-emerald-900/50'}`}
                    >
                      <Coffee size={20} />
                      <span className="text-[10px] font-black uppercase">Pausa</span>
                    </button>
                    <button 
                      onClick={onContinueFocus}
                      className={`flex-1 flex flex-col items-center justify-center gap-2 p-3 rounded-2xl transition-all ${isLight ? `bg-${primaryColor}-50 text-${primaryColor}-700 hover:bg-${primaryColor}-100` : `bg-${primaryColor}-900/30 text-${primaryColor}-400 hover:bg-${primaryColor}-900/50`}`}
                    >
                      <Zap size={20} />
                      <span className="text-[10px] font-black uppercase">Focar +</span>
                    </button>
                 </div>
               </div>
             ) : isWaitingFocus ? (
               <div className="flex flex-col items-center gap-2 animate-pulse">
                 <Clock size={40} className={isLight ? 'text-zinc-400' : 'text-zinc-500'} />
                 <div className={`text-2xl font-black tracking-tight ${isLight ? 'text-zinc-800' : 'text-white'}`}>
                   Aguardando...
                 </div>
                 <div className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                   Início às {focusStartTime}
                 </div>
               </div>
             ) : (
               <>
                 <div className={`text-6xl font-mono font-black tracking-tighter tabular-nums mb-4 select-none ${isLight ? 'text-slate-800' : 'text-white'}`}>
                   {formatTime(currentTime)}
                 </div>

                 <button 
                    onClick={handleStartStop}
                    className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                      isTimerActive 
                        ? (isLight ? 'bg-zinc-100 text-zinc-900 hover:bg-zinc-200' : 'bg-white/10 text-white hover:bg-white/20')
                        : (isMinimalist 
                            ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200') 
                            : `bg-${primaryColor}-600 text-white shadow-lg shadow-${primaryColor}-600/40 hover:scale-105`)
                    }`}
                  >
                    {isTimerActive 
                      ? <Pause size={32} fill="currentColor" /> 
                      : <Play size={32} fill="currentColor" className="ml-1" />
                    }
                 </button>

                 {(isFocusMode || isTimerActive) && (
                    <div className="absolute bottom-6 flex flex-col items-center animate-fade-in pointer-events-none">
                       <div className={`flex items-center gap-4 px-3 py-1 rounded-full border ${isLight ? 'bg-zinc-50/50 border-zinc-100' : 'bg-white/5 border-white/5'}`}>
                          <div className="flex flex-col items-center">
                             <span className="text-[7px] font-black uppercase text-zinc-500 leading-none mb-0.5">Início</span>
                             <span className={`text-[10px] font-black font-mono ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
                                {focusStartTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                             </span>
                          </div>
                          
                          {isFocusMode && focusBlockCount && focusBlockCount > 0 && isPomo && (
                            <>
                              <div className={`w-px h-4 ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}></div>
                              <div className="flex flex-col items-center">
                                <span className="text-[7px] font-black uppercase text-zinc-500 leading-none mb-0.5">Fim</span>
                                <span className={`text-[10px] font-black font-mono ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
                                   {(() => {
                                      const startStr = focusStartTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                      const [h, m] = startStr.split(':').map(Number);
                                      const totalMinutes = (focusBlockCount * pomoPreset) + ((focusBlockCount - 1) * breakPreset);
                                      const endAt = new Date();
                                      endAt.setHours(h, m + totalMinutes, 0, 0);
                                      return endAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                   })()}
                                </span>
                              </div>
                            </>
                          )}
                       </div>
                    </div>
                  )}
               </>
             )}
          </div>
        </div>

        {/* --- SPLIT CONTROLS --- */}
        <div className="flex flex-col gap-4 items-center w-full px-8 animate-slide-up">
            
            {/* 1. ACTION CONTROLS (Reset, Save, Zen) */}
            <div className={`flex items-center gap-4 px-6 py-3 rounded-2xl border transition-all ${
                isMinimalist 
                    ? (isLight ? 'bg-white border-zinc-200' : 'bg-black border-zinc-800')
                    : (isLight ? 'bg-white/80 border-zinc-200 shadow-lg' : 'bg-zinc-900/60 border-zinc-800 shadow-xl')
            }`}>
                <button 
                    onClick={onReset}
                    disabled={!showResetSave || isPomoFinished}
                    className={`p-3 rounded-xl transition-all ${isLight ? 'hover:bg-zinc-100 text-zinc-500' : 'hover:bg-zinc-800 text-zinc-400'} disabled:opacity-30`}
                    title="Resetar"
                >
                    <RotateCcw size={20} />
                </button>
                <div className={`w-px h-6 ${isLight ? 'bg-zinc-200' : 'bg-zinc-700'}`}></div>
                <button 
                    onClick={onSaveSession}
                    disabled={!showResetSave || isPomoFinished}
                    className={`p-3 rounded-xl transition-all ${
                        isMinimalist 
                            ? (isLight ? 'text-black hover:bg-zinc-100' : 'text-white hover:bg-zinc-800')
                            : (isLight ? 'hover:bg-emerald-50 text-emerald-600' : 'hover:bg-emerald-900/30 text-emerald-500')
                    } disabled:opacity-30`}
                    title="Salvar Sessão"
                >
                    {isBreak ? <SkipForward size={20} /> : <Save size={20} />}
                </button>
                {!isZenMode && (
                    <>
                    <div className={`w-px h-6 ${isLight ? 'bg-zinc-200' : 'bg-zinc-700'}`}></div>
                    <button 
                        onClick={() => setIsZenMode(true)}
                        className={`p-3 rounded-xl transition-all ${isLight ? 'hover:bg-zinc-100 text-zinc-500' : 'hover:bg-zinc-800 text-zinc-400'}`}
                        title="Modo Zen"
                    >
                        <Maximize2 size={20} />
                    </button>
                    </>
                )}
            </div>

            {/* 2. SOUND CONTROLS (Separate bar at bottom) */}
            <div className={`wall-chip flex items-center gap-2 px-6 py-3 rounded-full border transition-all ${
                isMinimalist 
                    ? (isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800')
                    : (isLight ? 'bg-white/60 border-zinc-200 backdrop-blur-md' : 'bg-zinc-900/40 border-zinc-800 backdrop-blur-md')
            }`}>
                <button onClick={() => setActiveSound(null)} className={`p-2 rounded-full transition-all ${!activeSound ? (isLight ? 'bg-zinc-200 text-zinc-900' : 'bg-zinc-700 text-white') : (isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-600 hover:bg-zinc-800')}`} title="Mudo"><VolumeX size={16}/></button>
                <button onClick={() => setActiveSound('rain')} className={`p-2 rounded-full transition-all ${activeSound === 'rain' ? `bg-${primaryColor}-500 text-white` : (isLight ? 'text-zinc-400 hover:text-indigo-600' : 'text-zinc-600 hover:text-indigo-400')}`} title="Chuva"><CloudRain size={16}/></button>
                <button onClick={() => setActiveSound('coffee')} className={`p-2 rounded-full transition-all ${activeSound === 'coffee' ? 'bg-amber-600 text-white' : (isLight ? 'text-zinc-400 hover:text-amber-600' : 'text-zinc-600 hover:text-amber-400')}`} title="Cafeteria"><Coffee size={16}/></button>
                <button onClick={() => { if (activeSound === 'youtube') setShowYoutubeInput(true); else setActiveSound('youtube'); }} className={`p-2 rounded-full transition-all ${activeSound === 'youtube' ? 'bg-red-600 text-white' : (isLight ? 'text-zinc-400 hover:text-red-600' : 'text-zinc-600 hover:text-red-400')}`} title="YouTube"><Youtube size={16}/></button>
                
                {/* Volume Button */}
                <div className="relative ml-2 pl-2 border-l border-zinc-200 dark:border-zinc-700">
                    <button onClick={(e) => { e.stopPropagation(); setShowVolumeControl(!showVolumeControl); }} className={`p-2 rounded-full transition-all ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-600 hover:bg-zinc-800'}`}><Volume2 size={16}/></button>
                    
                    {showVolumeControl && setVolume && (
                    <div className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-4 p-4 rounded-xl border flex flex-col items-center gap-2 ${isLight ? 'bg-white border-zinc-200 shadow-xl' : 'bg-zinc-900 border-zinc-800 shadow-2xl'}`} onClick={e => e.stopPropagation()}>
                        <input 
                        type="range" 
                        min="0" 
                        max="1" 
                        step="0.1" 
                        value={volume} 
                        onChange={(e) => setVolume(parseFloat(e.target.value))}
                        className="h-24 -rotate-90 w-6 bg-zinc-200 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>
                    )}
                </div>
            </div>
        </div>

        {/* CONFIG INPUTS (Hidden in Zen) */}
        {!isZenMode && !isTimerActive && !isPomoFinished && isPomo && (
           <div className={`wall-chip flex gap-4 mt-6 px-4 py-2 rounded-2xl opacity-60 hover:opacity-100 transition-opacity ${isLight ? 'text-zinc-700' : 'text-zinc-200'}`}>
              <div className="flex items-center gap-2">
                 <span className="text-[10px] font-bold uppercase">Foco</span>
                 <input 
                   type="number" 
                   value={pomoPreset}
                   onChange={(e) => setPomoPreset(Number(e.target.value))}
                   className={`w-12 bg-transparent border-b text-center font-bold outline-none ${isLight ? 'border-zinc-300 text-zinc-800' : 'border-zinc-700 text-white'}`} 
                 />
              </div>
              <div className="flex items-center gap-2">
                 <span className="text-[10px] font-bold uppercase">Pausa</span>
                 <input 
                   type="number" 
                   value={breakPreset}
                   onChange={(e) => setBreakPreset(Number(e.target.value))}
                   className={`w-12 bg-transparent border-b text-center font-bold outline-none ${isLight ? 'border-zinc-300 text-zinc-800' : 'border-zinc-700 text-white'}`} 
                 />
              </div>
           </div>
        )}

        {/* YouTube Popover */}
        {showYoutubeInput && (
            <div className={`absolute bottom-32 z-50 p-4 rounded-2xl shadow-xl border flex gap-2 animate-slide-up ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                <input 
                    value={tempYoutubeId}
                    onChange={(e) => setTempYoutubeId(e.target.value)}
                    placeholder="ID ou Link do YouTube"
                    className={`p-2 rounded-lg text-xs font-bold outline-none border w-48 ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-950 border-zinc-700 text-white'}`}
                />
                <button onClick={handleUpdateYoutube} className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-500"><Check size={14}/></button>
                <button onClick={() => setShowYoutubeInput(false)} className={`p-2 rounded-lg ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400'}`}><X size={14}/></button>
            </div>
        )}

      </TimerWrapper>

      {/* --- COLUMN 2: TASKS & PLANNING --- */}
      {!isZenMode && (
        <div className="lg:col-span-7 flex flex-col gap-6 w-full pt-4 relative">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
            <h2 className={`wall-chip w-fit rounded-xl text-2xl font-black tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>Horário de Estudo</h2>
            <div className="flex items-center gap-3">
              <div className={`wall-chip flex items-center gap-1 p-1 rounded-2xl border transition-all ${isLight ? 'bg-zinc-100/50 border-zinc-200' : 'bg-zinc-900/30 border-zinc-800'}`}>
                <div className="flex items-center gap-2 px-2">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-zinc-500 uppercase leading-none mb-0.5">Início</span>
                    <input 
                      type="time" 
                      value={genStartTime}
                      onChange={(e) => setGenStartTime(e.target.value)}
                      className={`bg-transparent text-xs font-black outline-none w-16 ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2 px-2 border-l border-zinc-200/20">
                  <div className="flex flex-col">
                    <span className="text-[8px] font-black text-zinc-500 uppercase leading-none mb-0.5">Blocos</span>
                    <input 
                      type="number" 
                      min="1"
                      max="20"
                      value={focusBlockCount}
                      onChange={(e) => setFocusBlockCount(Number(e.target.value))}
                      className={`bg-transparent text-xs font-black outline-none w-8 ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}
                    />
                  </div>
                </div>
                <button 
                  onClick={() => isFocusMode ? setIsFocusMode?.(false) : onStartFocusMode?.(genStartTime, focusBlockCount)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all font-black text-[10px] uppercase tracking-wider ${isFocusMode ? 'bg-rose-600 text-white hover:bg-rose-500' : (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500 shadow-lg shadow-${primaryColor}-600/20`)}`}
                  title={isFocusMode ? "Sair do Modo Foco" : "Iniciar Foco"}
                >
                  {isFocusMode ? <X size={12} /> : <Zap size={12} fill="currentColor" />}
                  <span className="hidden sm:inline">{isFocusMode ? 'Sair do Foco' : 'Iniciar'}</span>
                </button>
              </div>
              <button 
                onClick={() => addBlock()}
                className={`p-3 rounded-2xl transition-all hover:scale-105 active:scale-95 shadow-lg ${
                  isMinimalist 
                    ? (isLight ? 'bg-black text-white' : 'bg-white text-black')
                    : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500 shadow-lg shadow-${primaryColor}-600/20`
                }`}
              >
                <Plus size={20} />
              </button>
            </div>
          </div>

          {/* SUBJECT SELECTOR OVERLAY */}
          {showSubjectSelector && (
            <div className={`absolute inset-0 z-50 rounded-[2.5rem] backdrop-blur-xl border flex flex-col p-8 animate-fade-in ${
              isLight ? 'bg-white/90 border-zinc-200' : 'bg-black/90 border-zinc-800'
            }`}>
               <div className="flex items-center justify-between mb-6">
                 <h2 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Selecione o Foco</h2>
                 <button onClick={() => setShowSubjectSelector(false)} className={`p-2 rounded-full ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}><X size={20}/></button>
               </div>
               
               <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl border mb-6 ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                  <Search size={18} className="text-zinc-500" />
                  <input 
                    autoFocus
                    value={subjectSearch}
                    onChange={(e) => setSubjectSearch(e.target.value)}
                    placeholder="Buscar matéria..."
                    className={`flex-1 bg-transparent outline-none font-medium ${isLight ? 'text-zinc-800' : 'text-white'}`}
                  />
               </div>

               <div className="flex-1 overflow-y-auto custom-scrollbar">
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {filteredSubjects.map(s => (
                      <button 
                        key={s} 
                        onClick={() => selectSubjectAndClose(s)}
                        className={`p-4 rounded-2xl border text-left transition-all hover:scale-[1.02] ${
                          selectedSubject === s 
                            ? (isMinimalist
                                ? (isLight ? 'bg-black text-white border-black shadow-lg' : 'bg-white text-black border-white shadow-lg')
                                : `border-${primaryColor}-500 bg-${primaryColor}-600 text-white shadow-lg`)
                            : (isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-300' : 'bg-zinc-900/50 border-zinc-800 text-zinc-300 hover:border-zinc-700')
                        }`}
                      >
                        <span className="font-bold text-sm line-clamp-2">{s}</span>
                      </button>
                    ))}
                    {filteredSubjects.length === 0 && (
                      <div className="col-span-full text-center py-10 opacity-50 font-bold">Nenhuma matéria encontrada.</div>
                    )}
                 </div>
               </div>
            </div>
          )}

          {/* Subject Selector (If not already selected via click - Fallback) */}
          {!selectedSubject && !showSubjectSelector && (
             <div className={`p-6 rounded-3xl border border-dashed flex flex-col items-center justify-center text-center min-h-[150px] cursor-pointer hover:opacity-80 transition-opacity ${isLight ? 'border-zinc-300 bg-zinc-50' : 'border-zinc-800 bg-zinc-900/30'}`} onClick={() => setShowSubjectSelector(true)}>
                <BookOpen size={32} className="mb-2 opacity-30" />
                <p className="text-sm font-bold opacity-50 mb-4">Clique para selecionar uma matéria</p>
             </div>
          )}

           <div className="flex items-center justify-between mb-2">
            <h2 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Fluxo de Trabalho</h2>
            <div className="flex gap-2">
               <button 
                 onClick={() => setMode('pomodoro')} 
                 className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                   mode === 'pomodoro' 
                     ? (isMinimalist 
                         ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
                         : `bg-${primaryColor}-600 text-white`)
                     : 'opacity-50'
                 }`}
               >
                 Pomodoro
               </button>
               <button 
                 onClick={() => setMode('animedoro')} 
                 className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                   mode === 'animedoro' 
                     ? (isMinimalist 
                         ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
                         : `bg-${primaryColor}-600 text-white`)
                     : 'opacity-50'
                 }`}
               >
                 Animedoro
               </button>
               <button 
                 onClick={() => setMode('stopwatch')} 
                 className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                   mode === 'stopwatch' 
                     ? (isMinimalist 
                         ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
                         : `bg-${primaryColor}-600 text-white`)
                     : 'opacity-50'
                 }`}
               >
                 Cronômetro
               </button>
            </div>
          </div>

          <div className="space-y-4 pb-20">
            {studyBlocks.map((block, index) => {
              const isActive = activeBlockId === block.id;
              const isCompleted = block.status === 'completed';
              const isMenuOpen = menuOpenId === block.id;
              const completedTasks = block.tasks.filter(t => t.done).length;
              const totalTasks = block.tasks.length;
              const progressPct = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
              
              return (
                <div 
                  key={block.id} 
                  onDoubleClick={() => { if (!isMenuOpen) setActiveBlockId(isActive ? null : block.id); }}
                  className={`relative group transition-all duration-500 border overflow-visible ${
                    isMinimalist 
                      ? (isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800')
                      : `rounded-[2rem] ${isActive 
                          ? (isLight ? `bg-white border-${primaryColor}-500 shadow-xl scale-[1.02]` : `bg-[#0f0f11] border-${primaryColor}-500 shadow-2xl scale-[1.02]`)
                          : isCompleted
                            ? (isLight ? 'bg-emerald-50 border-emerald-200' : 'bg-emerald-950/20 border-emerald-900/40')
                            : (isLight ? 'bg-white border-zinc-200 hover:shadow-lg' : 'bg-zinc-900/40 border-zinc-800 hover:bg-zinc-900/60')
                        }`
                  }`}
                >
                  <div className={`absolute left-0 top-8 bottom-8 w-1 rounded-r-full transition-all ${
                    isMinimalist
                      ? (isActive 
                          ? (isLight ? 'bg-black h-auto' : 'bg-white h-auto') 
                          : (isCompleted 
                              ? (isLight ? 'bg-zinc-300 h-auto' : 'bg-zinc-600 h-auto') 
                              : 'bg-zinc-700 h-4 top-1/2 -translate-y-1/2 opacity-20')
                        )
                      : (isActive ? `bg-${primaryColor}-500 h-auto` : (isCompleted ? 'bg-emerald-500 h-auto' : 'bg-zinc-700 h-4 top-1/2 -translate-y-1/2 opacity-20'))
                  }`}></div>

                  <div className="p-6 pl-8 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 overflow-hidden">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-black shrink-0 transition-colors ${
                          isActive 
                            ? (isMinimalist ? (isLight ? 'bg-black text-white shadow-lg' : 'bg-white text-black shadow-lg') : `bg-${primaryColor}-600 text-white shadow-lg`) 
                            : (isCompleted 
                                ? (isMinimalist ? (isLight ? 'bg-zinc-200 text-black' : 'bg-white text-black') : 'bg-emerald-500 text-white') 
                                : (isLight ? 'bg-zinc-100 text-zinc-400' : 'bg-zinc-800 text-zinc-500'))
                        }`}>
                          {isCompleted ? <Check size={18} strokeWidth={3} /> : index + 1}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className={`font-bold text-lg truncate ${
                            isMinimalist
                              ? (isActive 
                                  ? (isLight ? 'text-black' : 'text-white')
                                  : (isCompleted 
                                      ? (isLight ? 'text-zinc-500' : 'text-zinc-400') 
                                      : (isLight ? 'text-slate-700' : 'text-zinc-200'))
                                )
                              : (isActive 
                                  ? `text-${primaryColor}-500` 
                                  : (isCompleted ? (isLight ? 'text-emerald-700' : 'text-emerald-400') : (isLight ? 'text-slate-700' : 'text-zinc-200'))
                                )
                          }`}>
                            {block.subject}
                          </span>
                          <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg border transition-all w-fit ${
                            isCompleted 
                              ? (isLight ? 'bg-emerald-100/30 border-emerald-200/50' : 'bg-emerald-900/10 border-emerald-800/20')
                              : (isActive
                                  ? (isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-zinc-800 border-zinc-700 shadow-sm')
                                  : (isLight ? 'bg-zinc-100/50 border-zinc-200 hover:border-zinc-300' : 'bg-zinc-800/30 border-zinc-800 hover:border-zinc-700'))
                          }`} onClick={e => e.stopPropagation()}>
                             <Clock size={10} className={
                               isMinimalist
                                 ? (isCompleted ? (isLight ? 'text-zinc-400' : 'text-zinc-500') : "text-zinc-500")
                                 : (isCompleted ? (isLight ? 'text-emerald-500' : 'text-emerald-500/60') : "text-zinc-500")
                             } />
                             <input 
                               type="time" 
                               value={block.startTime || ''} 
                               onChange={(e) => handleBlockTimeChange(block.id, e.target.value)}
                               className={`bg-transparent text-[10px] font-black outline-none w-auto min-w-[3.5rem] cursor-pointer 
                                 ${isMinimalist 
                                    ? (isLight ? 'text-zinc-800 hover:text-zinc-900' : 'text-zinc-200 hover:text-white') 
                                    : (isCompleted 
                                        ? (isLight ? 'text-emerald-600' : 'text-emerald-400') 
                                        : (isLight ? 'text-zinc-500 hover:text-indigo-500 focus:text-indigo-500' : 'text-zinc-500 hover:text-indigo-500 focus:text-indigo-500')
                                      )
                                 } 
                                 transition-colors`}
                             />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 relative">
                         {totalTasks > 0 && (
                           <div className="hidden md:flex flex-col items-end mr-2">
                              <span className={`text-[9px] font-black uppercase tracking-widest ${
                                isMinimalist
                                  ? (isCompleted ? (isLight ? 'text-zinc-500' : 'text-zinc-400') : (isLight ? 'text-zinc-400' : 'text-zinc-600'))
                                  : (isCompleted ? (isLight ? 'text-emerald-600' : 'text-emerald-400') : (isLight ? 'text-zinc-400' : 'text-zinc-600'))
                              }`}>{completedTasks}/{totalTasks}</span>
                              <div className={`w-12 h-1 rounded-full ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                                 <div className={`h-full rounded-full ${
                                   isMinimalist
                                     ? (isActive ? (isLight ? 'bg-black' : 'bg-white') : (isCompleted ? (isLight ? 'bg-zinc-400' : 'bg-zinc-600') : 'bg-zinc-500'))
                                     : (isActive ? `bg-${primaryColor}-500` : (isCompleted ? 'bg-emerald-500' : 'bg-zinc-500'))
                                 }`} style={{ width: `${progressPct}%` }}></div>
                              </div>
                           </div>
                         )}
                         <button 
                           onClick={(e) => { e.stopPropagation(); setMenuOpenId(isMenuOpen ? null : block.id); }}
                           className={`p-2 rounded-xl transition-all ${isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'}`}
                         >
                           <MoreVertical size={18} />
                         </button>

                         {isMenuOpen && (
                           <div className={`absolute right-0 top-full mt-2 w-48 rounded-2xl shadow-2xl border z-50 overflow-hidden animate-slide-in-fast ${isLight ? 'bg-white border-zinc-100' : 'bg-[#18181b] border-zinc-800'}`} onClick={e => e.stopPropagation()}>
                              <button onClick={() => { setManagingTasksBlockId(block.id); setMenuOpenId(null); }} className={`w-full text-left px-4 py-3 text-xs font-bold hover:bg-${primaryColor}-50 dark:hover:bg-${primaryColor}-900/20 flex items-center gap-2`}><ListTodo size={14} /> Checklist</button>
                              <button onClick={() => toggleBlockStatus(block.id)} className="w-full text-left px-4 py-3 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-900/20 flex items-center gap-2">{isCompleted ? <RotateCcw size={14} /> : <CheckCircle2 size={14} />} {isCompleted ? 'Reabrir' : 'Concluir'}</button>
                              <div className="h-px bg-zinc-100 dark:bg-zinc-800 mx-2 my-1"></div>
                              <button onClick={() => deleteBlock(block.id)} className="w-full text-left px-4 py-3 text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 flex items-center gap-2"><Trash2 size={14} /> Excluir</button>
                           </div>
                         )}
                      </div>
                    </div>

                    {(isActive || block.tasks.length > 0) && (
                      <div className={`pl-14 transition-all duration-500 animate-slide-down`}>
                        {block.tasks.length > 0 && (
                          <div className="space-y-2 mb-4">
                            {block.tasks.map(task => (
                              <div key={task.id} className="flex items-start gap-3 group/task cursor-pointer" onClick={(e) => { e.stopPropagation(); toggleTask(block.id, task.id); }}>
                                <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                  task.done 
                                    ? (isMinimalist 
                                        ? (isLight ? 'bg-black border-black text-white' : 'bg-white border-white text-black')
                                        : 'bg-emerald-500 border-emerald-500 text-white')
                                    : (isMinimalist
                                        ? (isLight ? 'border-zinc-300 hover:border-zinc-500' : 'border-zinc-700 hover:border-zinc-500')
                                        : (isLight ? 'border-zinc-300 text-transparent hover:border-emerald-400' : 'border-zinc-700 text-transparent hover:border-emerald-500')
                                      )
                                }`}>
                                  <Check size={10} strokeWidth={4} />
                                </div>
                                <span className={`text-sm font-medium leading-tight flex-1 ${task.done ? 'line-through text-zinc-400' : (isLight ? 'text-zinc-600' : 'text-zinc-300')}`}>
                                  {task.text}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        {isActive && !isCompleted && (
                          <div className="relative group/input" onClick={e => e.stopPropagation()}>
                            <textarea
                              value={quickInputText}
                              onChange={(e) => setQuickInputText(e.target.value)}
                              onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleQuickInput(block.id, quickInputText); }}}
                              placeholder="Adicionar tarefa rápida..."
                              className={`w-full bg-transparent text-sm font-medium outline-none resize-none overflow-hidden h-8 min-h-[32px] focus:h-20 transition-all placeholder:text-zinc-500 ${isLight ? `text-zinc-800 border-b border-zinc-200 focus:border-${primaryColor}-500` : `text-zinc-200 border-b border-zinc-800 focus:border-${primaryColor}-500`}`}
                            />
                            <Plus size={14} className="absolute right-0 top-2 text-zinc-400 pointer-events-none" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            
            {studyBlocks.length === 0 && (
              <div className={`py-12 border-2 border-dashed rounded-[2.5rem] flex flex-col items-center justify-center text-center opacity-50 ${isLight ? 'border-zinc-300' : 'border-zinc-800'}`}>
                 <ListTodo size={32} className="mb-2" />
                 <p className="text-xs font-bold uppercase tracking-widest">Nenhum bloco agendado</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checklist Modal */}
      {managingTasksBlockId && managingBlock && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setManagingTasksBlockId(null)} />
          <div className={`relative w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            <div className="flex justify-between items-center">
              <div>
                <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Checklist</h3>
                <p className={`text-xs font-bold text-${primaryColor}-500 uppercase tracking-widest`}>{managingBlock.subject}</p>
              </div>
              <button onClick={() => setManagingTasksBlockId(null)} className={`p-2 rounded-full hover:bg-zinc-800 transition-colors ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500'}`}><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[50vh] space-y-2 pr-1 custom-scrollbar">
              {managingBlock.tasks.length === 0 && <p className="text-center text-xs font-bold text-zinc-500 py-8 uppercase tracking-widest">Lista vazia</p>}
              {managingBlock.tasks.map(task => (
                <div key={task.id} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${isLight ? 'bg-zinc-50 border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
                  <button onClick={() => toggleTask(managingTasksBlockId, task.id)} className="flex items-center gap-3 flex-1 text-left">
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                      task.done 
                        ? (isMinimalist 
                            ? (isLight ? 'bg-black border-black text-white' : 'bg-white border-white text-black')
                            : 'bg-emerald-500 border-emerald-500 text-white')
                        : (isMinimalist 
                            ? 'border-zinc-400' 
                            : 'border-zinc-500')
                    }`}>
                      {task.done && <Check size={12} strokeWidth={3} />}
                    </div>
                    <span className={`text-sm font-bold ${task.done ? 'line-through text-zinc-500' : (isLight ? 'text-zinc-700' : 'text-zinc-200')}`}>{task.text}</span>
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
                className={`flex-1 p-4 rounded-xl font-bold outline-none border ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500`}`}
              />
              <button onClick={handleAddModalTask} disabled={!modalNewTask.trim()} className={`p-4 bg-${primaryColor}-600 text-white rounded-xl shadow-lg hover:bg-${primaryColor}-500 transition-all disabled:opacity-50`}><Plus size={20} /></button>
            </div>
          </div>
        </div>
      )}
    </Container>
  );
};

export default FocusTimer;