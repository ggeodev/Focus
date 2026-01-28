
import React from 'react';
import { Play, Pause, Maximize2, X, Zap, Clock, Coffee } from 'lucide-react';
import { formatTime } from '../utils';
import { TimerMode, PomoState } from '../types';

interface MiniTimerProps {
  time: number;
  mode: TimerMode;
  pomoState: PomoState;
  isActive: boolean;
  onToggle: () => void;
  onMaximize: () => void;
  onClose: () => void; // Para parar o timer se quiser
  theme: 'dark' | 'light';
  primaryColor: string;
  isMinimalist?: boolean;
}

const MiniTimer: React.FC<MiniTimerProps> = ({ 
  time, mode, pomoState, isActive, onToggle, onMaximize, onClose, theme, primaryColor, isMinimalist
}) => {
  const isLight = theme === 'light';
  const isBreak = mode === 'pomodoro' && pomoState === 'break';

  // Cores dinâmicas baseadas no estado
  const getColors = () => {
    if (isMinimalist) {
        return isLight 
            ? { bg: 'bg-black', text: 'text-white', glow: '' }
            : { bg: 'bg-white', text: 'text-black', glow: '' };
    }

    if (isBreak) return { bg: 'bg-emerald-600', text: 'text-white', glow: 'shadow-emerald-500/30' };
    if (mode === 'stopwatch') return { bg: `bg-${primaryColor}-600`, text: 'text-white', glow: `shadow-${primaryColor}-600/30` };
    return { bg: `bg-${primaryColor}-600`, text: 'text-white', glow: `shadow-${primaryColor}-600/30` };
  };

  const colors = getColors();

  return (
    <div className={`fixed bottom-6 right-6 z-50 animate-slide-up flex items-center gap-2 p-2 pl-4 rounded-full shadow-2xl backdrop-blur-md border transition-all hover:scale-105 ${
      isLight 
        ? 'bg-white/90 border-zinc-200 shadow-zinc-300/50' 
        : 'bg-zinc-900/90 border-zinc-700/50 shadow-black/50'
    }`}>
      
      {/* Ícone de Estado */}
      <div className={`shrink-0 ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : (isBreak ? 'text-emerald-500' : (mode === 'stopwatch' ? `text-${primaryColor}-500` : `text-${primaryColor}-500`))}`}>
        {isBreak ? <Coffee size={18} /> : (mode === 'stopwatch' ? <Clock size={18} /> : <Zap size={18} />)}
      </div>

      {/* Tempo */}
      <div className={`font-mono font-black text-xl min-w-[80px] text-center ${isLight ? 'text-zinc-800' : 'text-white'}`}>
        {formatTime(time)}
      </div>

      {/* Separator */}
      <div className={`w-px h-6 mx-1 ${isLight ? 'bg-zinc-200' : 'bg-zinc-700'}`}></div>

      {/* Controles */}
      <div className="flex items-center gap-1">
        <button 
          onClick={onToggle}
          className={`p-2 rounded-full transition-colors ${colors.bg} ${colors.text} shadow-lg ${colors.glow}`}
        >
          {isActive ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
        </button>
        
        <button 
          onClick={onMaximize}
          className={`p-2 rounded-full transition-colors ${isLight ? 'hover:bg-zinc-100 text-zinc-500' : 'hover:bg-zinc-800 text-zinc-400'}`}
          title="Expandir"
        >
          <Maximize2 size={14} />
        </button>
      </div>
    </div>
  );
};

export default MiniTimer;
