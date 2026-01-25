
import React, { useState, useEffect, useRef } from 'react';
import { Save, Check, X, Clock, Coffee, BookOpen, Layers, CheckCircle2, MoreVertical, Trash2, ListTodo, Plus, Play, Pause, RotateCcw, ChevronDown, MonitorPlay, Focus, Timer, Zap, Maximize2, Minimize2, CloudRain, Waves, Volume2, VolumeX, SkipForward, Youtube } from 'lucide-react';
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
  onReset: () => void;
  onStartBreak: () => void;
  
  // Global Active Block
  activeBlockId: string | null;
  setActiveBlockId: (id: string | null) => void;

  // Audio Controls (Passed from App)
  activeSound: 'rain' | 'coffee' | 'ocean' | 'youtube' | null;
  setActiveSound: (sound: 'rain' | 'coffee' | 'ocean' | 'youtube' | null) => void;
  volume: number;
  setVolume: (v: number) => void;
  
  // YouTube config
  youtubeId?: string;
  setYoutubeId?: (id: string) => void;
  
  primaryColor?: string;
}

const FocusTimer: React.FC<FocusTimerProps> = ({ 
  subjects, 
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
  setSelectedTopic,
  onSaveSession,
  onReset,
  activeBlockId,
  setActiveBlockId,
  activeSound,
  setActiveSound,
  volume,
  setVolume,
  youtubeId,
  setYoutubeId,
  primaryColor = 'indigo'
}) => {
  const isLight = theme === 'light';
  const isPomo = mode === 'pomodoro';
  const isBreak = pomoState === 'break';
  
  // UI States
  const [quickInputText, setQuickInputText] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [managingTasksBlockId, setManagingTasksBlockId] = useState<string | null>(null);
  const [modalNewTask, setModalNewTask] = useState('');
  const [isZenMode, setIsZenMode] = useState(false);
  
  // New: Youtube Input State
  const [showYoutubeInput, setShowYoutubeInput] = useState(false);
  const [tempYoutubeId, setTempYoutubeId] = useState(youtubeId || '');

  useEffect(() => {
    const handleClickOutside = () => setMenuOpenId(null);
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
  const radius = 130;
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

  const handleStartStop = () => {
    if (!selectedSubject) return;
    isPomo ? setPomoActive(!pomoActive) : setStopwatchActive(!stopwatchActive);
  };

  const handleAddModalTask = () => {
    if (!managingTasksBlockId || !modalNewTask.trim()) return;
    onUpdateBlocks(studyBlocks.map(b => b.id === managingTasksBlockId ? {
      ...b, tasks: [...b.tasks, { id: Date.now().toString(), text: modalNewTask.trim(), done: false }]
    } : b));
    setModalNewTask('');
  };

  const currentTime = isPomo ? pomoTimeLeft : stopwatchTimeLeft;
  const isTimerActive = isPomo ? pomoActive : stopwatchActive;
  const managingBlock = studyBlocks.find(b => b.id === managingTasksBlockId);
  const activeBlock = studyBlocks.find(b => b.id === activeBlockId);

  // --- THEME LOGIC ---
  const getThemeColors = () => {
    if (isBreak) return {
      primary: 'text-emerald-500',
      bg: 'bg-emerald-500',
      glow: 'shadow-emerald-500/50',
      ringId: 'breakGradient',
      label: 'PAUSA REGENERATIVA'
    };
    if (mode === 'stopwatch') return {
      primary: `text-${primaryColor}-500`,
      bg: `bg-${primaryColor}-500`,
      glow: `shadow-${primaryColor}-500/50`,
      ringId: 'workGradient', 
      label: 'CRONÔMETRO LIVRE'
    };
    return {
      primary: `text-${primaryColor}-500`,
      bg: `bg-${primaryColor}-600`,
      glow: `shadow-${primaryColor}-500/50`,
      ringId: 'workGradient',
      label: 'MODO FOCO'
    };
  };

  const themeColors = getThemeColors();

  // --- ZEN MODE CONTAINER ---
  const Container = isZenMode ? 'div' : 'div';
  const containerClasses = isZenMode 
    ? `fixed inset-0 z-[100] flex flex-col items-center justify-center p-8 transition-all duration-700 animate-in fade-in zoom-in ${isLight ? 'bg-white' : 'bg-[#000000]'}` 
    : 'grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl mx-auto min-h-[85vh] items-start animate-fade-in pb-10 px-4';

  const TimerWrapper = isZenMode ? 'div' : 'div';
  const timerWrapperClasses = isZenMode ? 'scale-125 md:scale-150 transition-transform duration-700 mb-28 md:mb-40' : 'lg:col-span-5 flex flex-col items-center w-full sticky top-6 z-30';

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

      {/* --- COLUMN 1: THE COCKPIT (Timer & Focus) --- */}
      <TimerWrapper className={timerWrapperClasses}>
        
        {/* 1. Mode Switcher (TOP) - Hidden in Zen */}
        {!isZenMode && (
          <div className={`p-2 rounded-2xl flex items-center gap-1 mb-8 border shadow-sm transition-opacity duration-300 ${isTimerActive ? 'opacity-50 pointer-events-none' : 'opacity-100'} ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
             <button 
               onClick={() => setMode('pomodoro')} 
               className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                 mode === 'pomodoro' 
                   ? (isLight ? `bg-${primaryColor}-600 text-white shadow-lg` : `bg-${primaryColor}-600 text-white shadow-lg`) 
                   : (isLight ? 'text-zinc-400 hover:bg-zinc-50' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800')
               }`}
             >
               <Focus size={16} /> Pomodoro
             </button>
             <button 
               onClick={() => setMode('stopwatch')} 
               className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                 mode === 'stopwatch' 
                   ? (isLight ? `bg-${primaryColor}-500 text-white shadow-lg` : `bg-${primaryColor}-600 text-white shadow-lg`) 
                   : (isLight ? 'text-zinc-400 hover:bg-zinc-50' : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800')
               }`}
             >
               <Timer size={16} /> Cronômetro
             </button>
          </div>
        )}

        {/* 2. Status Badge */}
        <div className={`mb-8 px-6 py-2 rounded-full border text-xs font-black uppercase tracking-[0.2em] flex items-center gap-3 transition-all duration-500 ${
          isBreak 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
            : (isTimerActive ? `bg-${primaryColor}-500/10 border-${primaryColor}-500/20 text-${primaryColor}-500 animate-pulse` : 'bg-zinc-500/10 border-zinc-500/20 text-zinc-500')
        }`}>
           <div className={`w-2 h-2 rounded-full ${isBreak ? 'bg-emerald-500' : (isTimerActive ? `bg-${primaryColor}-500` : 'bg-zinc-500')}`}></div>
           {isZenMode ? selectedSubject || (isBreak ? 'PAUSA' : themeColors.label) : (isTimerActive ? themeColors.label : 'AGUARDANDO INÍCIO')}
        </div>

        {/* 3. THE TIMER (Centerpiece) */}
        <div className="relative w-full aspect-square max-w-[380px] flex items-center justify-center mb-8 group">
          {/* Breathing Glow */}
          <div className={`absolute inset-0 rounded-full blur-[80px] transition-all duration-1000 ${
            isTimerActive ? `opacity-30 scale-110 ${themeColors.bg}` : 'opacity-0 scale-100 bg-transparent'
          }`}></div>

          {/* SVG Ring */}
          <div className="relative w-full h-full">
            <svg className="w-full h-full transform -rotate-90 drop-shadow-[0_0_30px_rgba(0,0,0,0.3)]" viewBox="0 0 300 300">
              <defs>
                <linearGradient id="workGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={primaryColor === 'red' ? '#dc2626' : (primaryColor === 'emerald' ? '#10b981' : (primaryColor === 'orange' ? '#f97316' : '#6366f1'))} />
                  <stop offset="100%" stopColor={primaryColor === 'red' ? '#ef4444' : (primaryColor === 'emerald' ? '#34d399' : (primaryColor === 'orange' ? '#fb923c' : '#a855f7'))} />
                </linearGradient>
                <linearGradient id="breakGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#34d399" />
                </linearGradient>
              </defs>

              {/* Track */}
              <circle 
                cx="150" cy="150" r={radius} 
                fill="none" 
                stroke={isLight ? "#f1f5f9" : "#27272a"} 
                strokeWidth="12" 
                strokeLinecap="round"
              />
              {/* Progress */}
              {isPomo && (
                <circle 
                  cx="150" cy="150" r={radius} 
                  fill="none" 
                  stroke={`url(#${themeColors.ringId})`}
                  strokeWidth="16" 
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"
                />
              )}
            </svg>

            {/* Inner Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
               <div className={`text-6xl md:text-8xl font-mono font-black tracking-tighter tabular-nums transition-colors duration-500 select-none ${isLight ? 'text-slate-900' : 'text-white'}`}>
                 {formatTime(currentTime)}
               </div>
               
               {/* Controls - Balanced Grid Layout */}
               <div className={`flex items-center justify-center gap-8 w-full max-w-[300px] mt-6 transition-all duration-300`}>
                 {/* Save Button (Left) */}
                 {!isZenMode && (
                   <div className="flex-1 flex justify-end">
                     {showResetSave && (
                       <button 
                         onClick={onSaveSession}
                         className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-lg active:scale-95 border ${
                           isBreak
                             ? (isLight ? 'bg-rose-50 border-rose-200 text-rose-500 hover:bg-rose-100' : 'bg-rose-950/20 border-rose-900/50 text-rose-500 hover:bg-rose-900/30')
                             : (isLight ? 'bg-white border-zinc-200 text-emerald-600 hover:bg-emerald-50' : 'bg-[#18181b] border-zinc-800 text-emerald-500 hover:bg-zinc-800')
                         }`}
                         title={isBreak ? "Pular Pausa" : "Salvar Sessão"}
                       >
                         {isBreak ? <SkipForward size={24} /> : <Save size={24} />}
                       </button>
                     )}
                   </div>
                 )}

                 {/* Play/Pause (Center) */}
                 <div className="flex-none">
                   <button 
                     onClick={handleStartStop}
                     disabled={!selectedSubject}
                     className={`w-24 h-24 rounded-[3rem] flex items-center justify-center transition-all duration-300 shadow-2xl active:scale-95 disabled:opacity-50 disabled:grayscale ${
                       isTimerActive 
                         ? (isLight ? 'bg-white border-4 border-zinc-100 text-zinc-900 shadow-zinc-200/50' : 'bg-[#18181b] border-4 border-zinc-700 text-white shadow-[0_0_20px_rgba(0,0,0,0.5)]')
                         : `${themeColors.bg} text-white hover:scale-105 hover:${themeColors.glow}`
                     }`}
                   >
                     {isTimerActive ? <Pause size={40} fill="currentColor" /> : <Play size={40} fill="currentColor" className="ml-2" />}
                   </button>
                 </div>

                 {/* Reset Button (Right) */}
                 {!isZenMode && (
                   <div className="flex-1 flex justify-start">
                     {showResetSave && (
                       <button 
                         onClick={onReset}
                         className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-lg active:scale-95 border ${
                           isLight ? 'bg-white border-zinc-200 text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600' : 'bg-[#18181b] border-zinc-800 text-zinc-500 hover:bg-zinc-800 hover:text-white'
                         }`}
                         title="Resetar Timer"
                       >
                         <RotateCcw size={22} />
                       </button>
                     )}
                   </div>
                 )}
               </div>
            </div>
          </div>
        </div>

        {/* --- BOTTOM CONTROLS (Sound, Zen, and Zen-Specific Save/Reset) --- */}
        <div className={`flex gap-3 mb-8 animate-slide-up items-center ${isZenMode ? 'z-50 p-2 bg-black/40 backdrop-blur-xl rounded-3xl border border-white/10' : ''}`}>
           
           {/* Zen Mode Only: Reset Button */}
           {isZenMode && showResetSave && (
             <button 
               onClick={onReset}
               className={`p-4 rounded-2xl transition-all active:scale-95 ${isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'}`}
               title="Resetar"
             >
               <RotateCcw size={20} />
             </button>
           )}

           {/* Sound Toggle */}
           <div className={`flex items-center gap-1 p-1 rounded-2xl border transition-all ${isLight && !isZenMode ? 'bg-white border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
              <button onClick={() => setActiveSound(null)} className={`p-3 rounded-xl transition-all ${!activeSound ? (isLight && !isZenMode ? 'bg-zinc-100 text-zinc-900' : 'bg-zinc-800 text-white') : 'text-zinc-400'}`} title="Mudo">
                <VolumeX size={18} />
              </button>
              <button onClick={() => setActiveSound('rain')} className={`p-3 rounded-xl transition-all ${activeSound === 'rain' ? `bg-${primaryColor}-500 text-white shadow-lg` : `text-zinc-400 hover:text-${primaryColor}-500`}`} title="Chuva">
                <CloudRain size={18} />
              </button>
              <button onClick={() => setActiveSound('coffee')} className={`p-3 rounded-xl transition-all ${activeSound === 'coffee' ? 'bg-amber-600 text-white shadow-lg' : 'text-zinc-400 hover:text-amber-500'}`} title="Cafeteria">
                <Coffee size={18} />
              </button>
              <button onClick={() => setActiveSound('ocean')} className={`p-3 rounded-xl transition-all ${activeSound === 'ocean' ? 'bg-cyan-500 text-white shadow-lg' : 'text-zinc-400 hover:text-cyan-500'}`} title="Oceano">
                <Waves size={18} />
              </button>
              <button 
                onClick={() => {
                    if (activeSound === 'youtube') setShowYoutubeInput(true);
                    else setActiveSound('youtube');
                }} 
                className={`p-3 rounded-xl transition-all ${activeSound === 'youtube' ? 'bg-red-600 text-white shadow-lg' : 'text-zinc-400 hover:text-red-500'}`} 
                title="YouTube Playlist"
                onDoubleClick={() => setShowYoutubeInput(true)}
              >
                <Youtube size={18} />
              </button>
           </div>

           {/* Zen Mode Only: Save Button */}
           {isZenMode && showResetSave && (
             <button 
               onClick={onSaveSession}
               className={`p-4 rounded-2xl transition-all active:scale-95 bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-600/20`}
               title="Salvar"
             >
               <Save size={20} />
             </button>
           )}

           {/* Zen Mode Toggle (Only visible in normal mode) */}
           {!isZenMode && (
             <button 
               onClick={() => setIsZenMode(true)}
               className={`p-4 rounded-2xl border flex items-center justify-center transition-all active:scale-95 ${
                 isLight 
                   ? 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50' 
                   : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:bg-zinc-800 hover:text-white'
               }`}
               title="Modo Zen (Tela Cheia)"
             >
               <Maximize2 size={20} />
             </button>
           )}
        </div>

        {/* YouTube Input Popover */}
        {showYoutubeInput && (
            <div className={`absolute bottom-24 z-50 p-4 rounded-2xl shadow-xl border flex gap-2 animate-slide-up ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                <input 
                    value={tempYoutubeId}
                    onChange={(e) => setTempYoutubeId(e.target.value)}
                    placeholder="Cole ID ou Link do YouTube"
                    className={`p-2 rounded-lg text-xs font-bold outline-none border w-48 ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-950 border-zinc-700 text-white'}`}
                />
                <button onClick={handleUpdateYoutube} className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-500"><Check size={14}/></button>
                <button onClick={() => setShowYoutubeInput(false)} className={`p-2 rounded-lg ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400'}`}><X size={14}/></button>
            </div>
        )}

        {/* 4. Subject Selector - MORE PROMINENT (Hidden in Zen) */}
        {!isZenMode && (
          <div className={`w-full max-w-sm relative z-20 rounded-3xl border transition-all duration-500 ${isLight ? 'bg-white border-zinc-200 shadow-lg shadow-zinc-200/50' : 'bg-[#0f0f11]/80 border-zinc-800 shadow-xl shadow-black/50'}`}>
              <div className={`relative flex items-center px-6 py-4 rounded-3xl`}>
                 <div className={`mr-4 ${isBreak ? 'text-emerald-500' : (selectedSubject ? `text-${primaryColor}-500` : 'text-zinc-500')}`}>
                    {isBreak ? <Coffee size={24} /> : <BookOpen size={24} />}
                 </div>
                 
                 <div className="flex-1 min-w-0">
                    <span className={`text-[10px] font-black uppercase tracking-widest block mb-1 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                      {isBreak ? 'Descanso' : 'Disciplina'}
                    </span>
                    <select 
                      disabled={isTimerActive || isBreak || !!activeBlockId}
                      value={selectedSubject}
                      onChange={(e) => { setSelectedSubject(e.target.value); setSelectedTopic(''); }}
                      className={`w-full bg-transparent font-black text-lg outline-none appearance-none cursor-pointer truncate pr-6 py-1 ${
                        isLight ? 'text-zinc-800' : 'text-zinc-100'
                      } ${(!selectedSubject && !isBreak) ? 'opacity-50' : 'opacity-100'}`}
                    >
                      <option value="" className={isLight ? "bg-white text-zinc-400" : "bg-zinc-900 text-zinc-500"}>Selecionar...</option>
                      {subjects.map(s => (
                        <option key={s} value={s} className={isLight ? "bg-white text-zinc-900" : "bg-zinc-900 text-white"}>
                          {s}
                        </option>
                      ))}
                    </select>
                 </div>
                 
                 {!activeBlockId && !isTimerActive && !isBreak && (
                   <ChevronDown size={20} className={`absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`} />
                 )}
              </div>
          </div>
        )}

        {/* 5. Config Inputs */}
        {isPomo && !isBreak && !isTimerActive && !isZenMode && (
          <div className="flex items-center gap-6 mt-8 animate-slide-down">
             <div className="flex flex-col items-center">
               <span className={`text-[10px] font-black uppercase tracking-wider mb-2 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>Foco (min)</span>
               <div className={`flex items-center px-4 py-3 rounded-2xl border transition-all ${isLight ? `bg-white border-zinc-200 hover:border-${primaryColor}-300` : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'}`}>
                  <input 
                    type="number" 
                    value={pomoPreset} 
                    onChange={(e) => setPomoPreset(Number(e.target.value))} 
                    className={`w-12 bg-transparent text-center font-black text-xl outline-none ${isLight ? `text-${primaryColor}-600` : `text-${primaryColor}-400`}`}
                  />
               </div>
             </div>
             
             <div className="flex flex-col items-center">
               <span className={`text-[10px] font-black uppercase tracking-wider mb-2 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>Pausa (min)</span>
               <div className={`flex items-center px-4 py-3 rounded-2xl border transition-all ${isLight ? 'bg-white border-zinc-200 hover:border-emerald-300' : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'}`}>
                  <input 
                    type="number" 
                    value={breakPreset} 
                    onChange={(e) => setBreakPreset(Number(e.target.value))} 
                    className={`w-12 bg-transparent text-center font-black text-xl outline-none ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`}
                  />
               </div>
             </div>
          </div>
        )}
      </TimerWrapper>

      {/* --- COLUMN 2: THE FLOW (Blocks & Tasks) - Hidden in Zen Mode --- */}
      {!isZenMode && (
        <div className="lg:col-span-7 flex flex-col gap-6 w-full">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className={`p-3 rounded-2xl text-white shadow-lg bg-${primaryColor}-600 shadow-${primaryColor}-600/20`}>
                <Layers size={24} />
              </div>
              <div>
                <h2 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Fluxo de Trabalho</h2>
                <p className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Planejamento do Dia</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 pb-20">
            {studyBlocks.length === 0 && (
              <div className={`py-16 rounded-[2.5rem] border-2 border-dashed flex flex-col items-center justify-center text-center gap-4 ${isLight ? 'border-zinc-200 bg-zinc-50/50' : 'border-zinc-800 bg-zinc-900/20'}`}>
                <div className="p-4 rounded-full bg-zinc-500/10 text-zinc-500">
                  <ListTodo size={32} />
                </div>
                <div>
                  <p className="text-sm font-bold text-zinc-500">Nenhum bloco planejado.</p>
                  <p className="text-xs text-zinc-600 mt-1">Configure no Cronograma.</p>
                </div>
              </div>
            )}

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
                  className={`relative group rounded-[2rem] transition-all duration-500 border overflow-visible ${
                    isActive 
                      ? (isLight ? `bg-white border-${primaryColor}-500 shadow-xl shadow-${primaryColor}-500/10 scale-[1.02]` : `bg-[#0f0f11] border-${primaryColor}-500 shadow-2xl shadow-${primaryColor}-500/10 scale-[1.02]`)
                      : isCompleted
                        ? (isLight ? 'bg-emerald-50 border-emerald-200 shadow-sm' : 'bg-emerald-950/20 border-emerald-900/40')
                        : (isLight ? 'bg-white border-zinc-200 hover:border-indigo-300 hover:shadow-lg' : 'bg-zinc-900/40 border-zinc-800 hover:bg-zinc-900/60 hover:border-zinc-700')
                  }`}
                >
                  {/* Active Indicator & Status Line */}
                  <div className={`absolute left-0 top-8 bottom-8 w-1 rounded-r-full transition-all ${
                    isActive ? `bg-${primaryColor}-500 h-auto` : (isCompleted ? 'bg-emerald-500 h-auto' : 'bg-zinc-700 h-4 top-1/2 -translate-y-1/2 opacity-20')
                  }`}></div>

                  <div className="p-6 pl-8 flex flex-col gap-4">
                    {/* Header Row */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 overflow-hidden">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-black shrink-0 transition-colors ${
                          isActive ? `bg-${primaryColor}-600 text-white shadow-lg` : (isCompleted ? 'bg-emerald-500 text-white' : (isLight ? 'bg-zinc-100 text-zinc-400' : 'bg-zinc-800 text-zinc-500'))
                        }`}>
                          {isCompleted ? <Check size={18} strokeWidth={3} /> : index + 1}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className={`font-bold text-lg truncate ${isActive ? `text-${primaryColor}-500` : (isCompleted ? (isLight ? 'text-emerald-700' : 'text-emerald-400') : (isLight ? 'text-slate-700' : 'text-zinc-200'))}`}>
                            {block.subject}
                          </span>
                          <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                             <Clock size={12} className={isCompleted ? (isLight ? 'text-emerald-500' : 'text-emerald-500/60') : "text-zinc-500"} />
                             <input 
                               type="time" 
                               value={block.startTime || ''} 
                               onChange={(e) => handleBlockTimeChange(block.id, e.target.value)}
                               className={`bg-transparent text-xs font-bold outline-none w-auto min-w-[5rem] p-1 rounded hover:bg-zinc-100/10 cursor-pointer ${isCompleted ? (isLight ? 'text-emerald-600' : 'text-emerald-400') : (isLight ? 'text-zinc-500' : 'text-zinc-500')} hover:text-indigo-500 focus:text-indigo-500 transition-colors`}
                             />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 relative">
                         {totalTasks > 0 && (
                           <div className="hidden md:flex flex-col items-end mr-2">
                              <span className={`text-[9px] font-black uppercase tracking-widest ${isCompleted ? (isLight ? 'text-emerald-600' : 'text-emerald-400') : (isLight ? 'text-zinc-400' : 'text-zinc-600')}`}>{completedTasks}/{totalTasks}</span>
                              <div className={`w-12 h-1 rounded-full ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                                 <div className={`h-full rounded-full ${isActive ? `bg-${primaryColor}-500` : (isCompleted ? 'bg-emerald-500' : 'bg-zinc-500')}`} style={{ width: `${progressPct}%` }}></div>
                              </div>
                           </div>
                         )}
                         {/* Menu Trigger */}
                         <button 
                           onClick={(e) => { e.stopPropagation(); setMenuOpenId(isMenuOpen ? null : block.id); }}
                           className={`p-2 rounded-xl transition-all ${isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'} ${isMenuOpen ? `bg-zinc-100 dark:bg-zinc-800 text-${primaryColor}-500` : ''}`}
                         >
                           <MoreVertical size={18} />
                         </button>

                         {/* Dropdown Menu */}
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

                    {/* Tasks Preview / Quick Input */}
                    {(isActive || block.tasks.length > 0) && (
                      <div className={`pl-14 transition-all duration-500 animate-slide-down`}>
                        {block.tasks.length > 0 && (
                          <div className="space-y-2 mb-4">
                            {block.tasks.map(task => (
                              <div key={task.id} className="flex items-start gap-3 group/task cursor-pointer" onClick={(e) => { e.stopPropagation(); toggleTask(block.id, task.id); }}>
                                <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                                  task.done 
                                    ? 'bg-emerald-500 border-emerald-500 text-white' 
                                    : (isLight ? 'border-zinc-300 text-transparent hover:border-emerald-400' : 'border-zinc-700 text-transparent hover:border-emerald-500')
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
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${task.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-zinc-500'}`}>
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
