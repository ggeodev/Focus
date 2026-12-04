
import React, { useState, useMemo } from 'react';
import { Camera, Clock, Trophy, Calendar, Monitor, Smartphone, Eye, EyeOff, Flame, Download } from 'lucide-react';
import { AppState } from '../types';
import { formatTimeShort, calculateStreak } from '../utils';
import { ACHIEVEMENTS } from '../constants/achievements';
import { toPng } from 'html-to-image';

interface ShareViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
}

type SharePeriod = 'day' | 'week' | 'month' | 'year' | 'all';
type LayoutMode = 'stories' | 'web';

const ShareView: React.FC<ShareViewProps> = ({ state, theme, t }) => {
  const [period, setPeriod] = useState<SharePeriod>('day');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('stories');
  const [showHint, setShowHint] = useState(true);
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');

  const currentStreak = useMemo(() => calculateStreak(state.logs), [state.logs]);

  const periodData = useMemo(() => {
    const now = new Date();
    const startOfPeriod = new Date(now);
    startOfPeriod.setHours(0, 0, 0, 0);

    let filterActive = true;

    if (period === 'week') {
      const day = startOfPeriod.getDay(); 
      const diff = startOfPeriod.getDate() - day; 
      startOfPeriod.setDate(diff);
    } else if (period === 'month') {
      startOfPeriod.setDate(1); 
    } else if (period === 'year') {
      startOfPeriod.setMonth(0, 1);
    } else if (period === 'all') {
      filterActive = false;
    }

    const startTime = startOfPeriod.getTime();

    const periodLogs = state.logs.filter(l => {
      if (!filterActive) return true;
      const logDate = new Date(l.date);
      return logDate.getTime() >= startTime;
    });

    const totalSec = periodLogs.reduce((acc, log) => acc + log.duration, 0);
    
    const subjectTimes: Record<string, number> = {};
    periodLogs.forEach(l => {
      subjectTimes[l.subject] = (subjectTimes[l.subject] || 0) + l.duration;
    });
    
    const topSubjects = Object.entries(subjectTimes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8); 

    return {
      time: formatTimeShort(totalSec),
      topSubjects,
      sessions: periodLogs.length
    };
  }, [state.logs, period]);

  const achievement = useMemo(() => {
    if (!state.selectedAchievementId) return null;
    const baseAch = ACHIEVEMENTS.find(a => a.id === state.selectedAchievementId);
    if (!baseAch) return null;
    const translated = t.achievements_data?.[baseAch.id];
    return {
      ...baseAch,
      title: translated?.title || baseAch.title,
      description: translated?.desc || baseAch.description
    };
  }, [state.selectedAchievementId, t]);

  const isDivine = achievement?.difficulty === 'divine';
  const isLegendary = achievement?.difficulty === 'legendary';
  const isHard = achievement?.difficulty === 'hard';
  const isEasy = achievement?.difficulty === 'easy';

  const getDifficultyStyles = (diff: string) => {
    // Trophies keep colors even in minimalist mode
    switch (diff) {
      case 'easy': return 'text-emerald-400 bg-emerald-500/5 border-emerald-500/10';
      case 'medium': return `text-indigo-400 bg-indigo-500/5 border-indigo-500/10`;
      case 'hard': return 'text-yellow-400 bg-yellow-500/5 border-yellow-500/10 shadow-[0_0_15px_rgba(250,204,21,0.1)]';
      case 'legendary': return 'text-red-500 bg-red-500/10 border-red-500/30 shadow-[0_0_25px_rgba(239,68,68,0.2)] animate-shine';
      case 'divine': return 'text-amber-300 bg-gradient-to-br from-purple-900/90 via-amber-900/70 to-purple-900/90 border-amber-500/50 shadow-[0_0_50px_rgba(245,158,11,0.4)] animate-shine';
      default: return 'text-zinc-400 bg-zinc-900/5 border-zinc-800';
    }
  };

  const getDifficultyTextColor = (diff: string) => {
    switch (diff) {
      case 'easy': return 'text-emerald-400';
      case 'medium': return `text-indigo-400`;
      case 'hard': return 'text-yellow-400';
      case 'legendary': return 'text-red-500';
      case 'divine': return 'text-amber-400';
      default: return 'text-zinc-400';
    }
  };

  const streakColorClass = achievement ? getDifficultyTextColor(achievement.difficulty) : 'text-orange-500';

  const getTitleColor = () => {
    if (isDivine) return 'text-white drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]';
    if (isLegendary) return 'text-red-500';
    if (isHard) return 'text-yellow-400';
    if (isEasy) return 'text-emerald-500';
    return isLight ? 'text-slate-800' : 'text-white';
  };

  const handleDownload = async () => {
    const element = document.getElementById('share-capture-container');
    if (element) {
      try {
        const dataUrl = await toPng(element, {
          cacheBust: true,
          pixelRatio: 3, 
          backgroundColor: '#00000000', 
          skipAutoScale: true, 
        });
        const link = document.createElement('a');
        const date = new Date();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const year = date.getFullYear();
        link.download = `${month}-${day}-${year}.png`;
        link.href = dataUrl;
        link.click();
      } catch (err) {
        console.error("Erro ao exportar imagem:", err);
        alert("Não foi possível gerar a imagem. Tente tirar um print.");
      }
    }
  };

  const periodLabels: Record<string, string> = {
    day: t.day,
    week: t.week,
    month: t.month,
    year: t.year,
    all: 'Geral'
  };

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-fade-in pb-20 px-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              <Camera size={24} />
            </div>
            <h1 className={`text-4xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.shareTitle}</h1>
          </div>
          <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>{t.shareSubtitle}</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex bg-zinc-900/50 p-1 rounded-2xl border border-zinc-800/50 backdrop-blur-sm">
            <button
              onClick={() => setLayoutMode('stories')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                layoutMode === 'stories' 
                  ? (isMinimalist ? (isLight ? 'bg-white text-black' : 'bg-black text-white') : `bg-${primaryColor}-600 text-white shadow-lg`)
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Smartphone size={14} /> Stories
            </button>
            <button
              onClick={() => setLayoutMode('web')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                layoutMode === 'web' 
                  ? (isMinimalist ? (isLight ? 'bg-white text-black' : 'bg-black text-white') : `bg-${primaryColor}-600 text-white shadow-lg`)
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Monitor size={14} /> Web
            </button>
          </div>
          <div className="flex bg-zinc-900/50 p-1 rounded-2xl border border-zinc-800/50 backdrop-blur-sm overflow-x-auto custom-scrollbar">
            {(['day', 'week', 'month', 'year', 'all'] as SharePeriod[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                  period === p 
                    ? (isMinimalist ? (isLight ? 'bg-white text-black' : 'bg-black text-white') : `bg-${primaryColor}-600 text-white shadow-lg`)
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {periodLabels[p] || p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-10 items-center justify-center">
        <div id="share-capture-container" className="p-10 rounded-[3rem] bg-transparent">
          <div id="share-card" className={`
            w-full flex flex-col relative shadow-2xl transition-all duration-700
            ${isLight ? 'bg-white border-2 border-slate-100 shadow-slate-200/50' : 'bg-zinc-950 border border-zinc-800 shadow-black/50'}
            ${isDivine ? 'ring-2 ring-amber-500/50' : ''}
            ${layoutMode === 'stories' ? 'max-w-sm min-h-[600px] p-8 rounded-[2.5rem]' : 'max-w-5xl min-h-[500px] p-10 rounded-[3rem]'}
          `}>
            {/* Shapes Background - Disable in Minimalist */}
            {!isMinimalist && (
              <>
                <div className={`absolute top-[-15%] right-[-10%] w-[80%] h-[80%] rounded-full blur-[120px] opacity-25 pointer-events-none ${isLight ? `bg-${primaryColor}-200` : `bg-${primaryColor}-600`}`}></div>
                <div className={`absolute bottom-[-15%] left-[-10%] w-[60%] h-[60%] rounded-full blur-[100px] opacity-15 pointer-events-none ${isLight ? 'bg-blue-100' : 'bg-blue-900'}`}></div>
              </>
            )}
            
            {/* STREAK - Fixed Positioning Z-Index */}
            {layoutMode === 'stories' && (
              <div className="absolute top-8 right-8 flex flex-col items-center animate-bounce-subtle z-50">
                <div className={`p-3 rounded-2xl shadow-lg relative animate-shine bg-white/10 backdrop-blur-sm border border-white/10`}>
                  <Flame size={24} className={currentStreak > 0 ? streakColorClass : (isLight ? 'text-zinc-300' : 'text-zinc-700')} fill="currentColor" />
                </div>
                <span className={`text-xl font-black mt-1 ${currentStreak > 0 ? streakColorClass : (isLight ? 'text-zinc-400' : 'text-zinc-600')}`}>
                  {currentStreak}
                </span>
                <span className={`text-[8px] font-black uppercase tracking-widest opacity-60 ${currentStreak > 0 ? streakColorClass : (isLight ? 'text-zinc-400' : 'text-zinc-600')}`}>
                  {t.day}s
                </span>
              </div>
            )}

            {isDivine && (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(245,158,11,0.15),transparent_70%)] pointer-events-none animate-pulse"></div>
            )}

            <div className="relative z-10 flex flex-col h-full justify-between">
              {/* Header Card */}
              <div className={`flex items-center gap-4 relative ${layoutMode === 'stories' ? 'justify-start mb-6 pr-20' : 'justify-between mb-10'}`}>
                <div className="flex items-center gap-4">
                  <div className={`flex items-center justify-center font-black shadow-lg z-20 transition-all duration-500 ${
                    layoutMode === 'stories' ? 'w-10 h-10 rounded-xl text-xl shrink-0' : 'w-12 h-12 rounded-2xl text-2xl'
                  } ${
                    isMinimalist 
                      ? (isLight ? 'bg-black text-white' : 'bg-white text-black')
                      : `text-white ${
                        isLegendary 
                        ? 'bg-red-600 shadow-red-600/40' 
                        : (isHard 
                          ? 'bg-yellow-500 shadow-yellow-500/30' 
                          : (isDivine 
                            ? 'bg-gradient-to-br from-amber-400 to-purple-600 shadow-amber-500/50 scale-110 ring-2 ring-white/20' 
                            : (isEasy 
                              ? 'bg-emerald-500 shadow-emerald-500/30' 
                              : `bg-${primaryColor}-600 shadow-${primaryColor}-600/20`)
                          )
                        )
                      }`
                  }`}>F</div>
                  <div className="z-20">
                    <div className="flex items-center gap-2">
                      <h4 className={`font-black leading-tight transition-colors duration-500 ${layoutMode === 'stories' ? 'text-base' : 'text-xl'} ${
                        isMinimalist 
                          ? (isLight ? 'text-black' : 'text-white')
                          : (isLegendary ? 'text-red-500' : (isHard ? 'text-yellow-400' : (isDivine ? 'text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]' : (isLight ? 'text-slate-900' : 'text-white'))))
                      }`}>Focus</h4>
                      {isDivine && <span className={`${layoutMode === 'stories' ? 'text-xs' : 'text-xl'} animate-float-divine`}>🏆</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <p className={`font-black uppercase tracking-[0.3em] ${layoutMode === 'stories' ? 'text-[9px]' : 'text-[11px]'} ${isLight ? 'text-slate-400' : 'text-zinc-600'}`}>{state.settings.username || 'User'}</p>
                    </div>
                  </div>
                </div>
                {layoutMode === 'web' && (
                  <div className={`px-6 py-2 rounded-full border text-[11px] font-black tracking-[0.2em] uppercase ${isLight ? 'bg-slate-50 border-slate-100 text-slate-400' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}>
                    VISÃO: {periodLabels[period]?.toUpperCase() || period.toUpperCase()}
                  </div>
                )}
              </div>

              {/* Main Content Area */}
              <div className={`flex flex-1 ${layoutMode === 'web' ? 'flex-row items-center justify-between gap-16 px-4' : 'flex-col justify-center gap-6 text-center'}`}>
                
                {/* Stats Column */}
                <div className={`flex flex-col ${layoutMode === 'web' ? 'flex-1 gap-12' : 'gap-8'}`}>
                  
                  {/* Time Block */}
                  <div className="space-y-1">
                    <div className={`flex items-center gap-2 ${layoutMode === 'stories' ? 'justify-center' : ''}`}>
                      <Clock size={layoutMode === 'stories' ? 12 : 16} className={isMinimalist ? (isLight ? 'text-zinc-800' : 'text-zinc-200') : `text-${primaryColor}-500`} />
                      <span className={`font-black uppercase tracking-[0.25em] ${layoutMode === 'stories' ? 'text-[9px]' : 'text-[11px]'} ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>TEMPO DE ESTUDO</span>
                    </div>
                    <h2 className={`font-black font-mono tracking-tighter transition-all duration-500 ${isLight ? 'text-slate-900' : 'text-white'} ${layoutMode === 'stories' ? 'text-5xl' : 'text-7xl'}`}>
                      {periodData.time}
                    </h2>
                  </div>

                  {/* Streak Block Web */}
                  {layoutMode === 'web' && (
                    <div className="space-y-1 animate-fade-in">
                      <div className="flex items-center gap-2">
                        <Flame size={16} className={currentStreak > 0 ? streakColorClass : (isLight ? 'text-zinc-300' : 'text-zinc-700')} />
                        <span className={`font-black uppercase tracking-[0.25em] text-[11px] ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>SEQUÊNCIA ATUAL</span>
                      </div>
                      <h2 className={`font-black font-mono tracking-tighter text-6xl ${currentStreak > 0 ? streakColorClass : (isLight ? 'text-zinc-300' : 'text-zinc-800')}`}>
                        {currentStreak} {t.day.toUpperCase()}S
                      </h2>
                    </div>
                  )}

                  {/* Subjects List */}
                  <div className="space-y-3">
                    <div className={`flex items-center gap-2 ${layoutMode === 'stories' ? 'justify-center' : ''}`}>
                      <span className={`font-black uppercase tracking-[0.25em] ${layoutMode === 'stories' ? 'text-[9px]' : 'text-[11px]'} ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>DISCIPLINAS</span>
                    </div>
                    <div className={`flex flex-col gap-2.5 ${layoutMode === 'stories' ? 'items-center' : 'items-start'}`}>
                      {periodData.topSubjects.length > 0 ? periodData.topSubjects.map(([sub, dur]) => (
                        <div key={sub} className="flex items-center gap-3 bg-zinc-900/50 px-3 py-1.5 rounded-lg border border-zinc-800/50 backdrop-blur-sm">
                          <div className={`w-1.5 h-1.5 rounded-full ${isLight ? 'bg-zinc-400' : 'bg-zinc-500'}`}></div>
                          <span className={`text-[11px] font-bold ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>{sub}</span>
                          <span className={`text-[11px] font-mono font-black ml-1 border-l border-white/10 pl-2 ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`}`}>{formatTimeShort(dur)}</span>
                        </div>
                      )) : (
                        <span className={`text-[10px] italic ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>Sem dados no período.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Achievement Column */}
                <div className={`flex flex-col justify-center ${layoutMode === 'web' ? 'w-[45%]' : 'w-full mt-4'}`}>
                  {achievement ? (
                    <div className={`overflow-hidden w-full flex flex-col items-center text-center transition-all duration-500 relative flex-shrink-0 ${
                      layoutMode === 'stories' ? 'p-6 rounded-[2.2rem]' : 'p-10 rounded-[2.5rem]'
                    } ${getDifficultyStyles(achievement.difficulty)}`}>
                      <div className="relative z-10 flex flex-col items-center w-full">
                        <div className={`flex items-center justify-center gap-2 bg-zinc-950/40 rounded-full border border-white/10 ${
                          layoutMode === 'stories' ? 'mb-3 px-3 py-1' : 'mb-6 px-5 py-2'
                        }`}>
                          <Trophy size={layoutMode === 'stories' ? 12 : 16} className={getDifficultyTextColor(achievement.difficulty)} />
                          <span className={`font-black uppercase tracking-[0.4em] ${layoutMode === 'stories' ? 'text-[8px]' : 'text-[10px]'} ${getDifficultyTextColor(achievement.difficulty)}`}>
                            {t.categories[achievement.difficulty]}
                          </span>
                          <Trophy size={layoutMode === 'stories' ? 12 : 16} className={getDifficultyTextColor(achievement.difficulty)} />
                        </div>
                        <div className={`w-full flex items-center justify-center transition-all ${
                            layoutMode === 'stories' ? 'py-2.5 px-3 rounded-xl mb-3' : 'py-4 px-6 rounded-2xl mb-6'
                          } ${
                            isDivine ? 'bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.4)]' : 'bg-white/5'
                        }`}>
                            <h3 className={`font-black uppercase leading-tight tracking-tighter ${
                              layoutMode === 'web' ? 'text-3xl' : 'text-xl'
                            } ${isDivine ? 'text-purple-950' : getTitleColor()}`}>
                                {achievement.title}
                            </h3>
                        </div>
                        <p className={`leading-relaxed font-bold px-4 tracking-wide ${isDivine ? 'text-amber-100' : (isLight ? 'text-slate-500' : 'text-zinc-400')} ${layoutMode === 'web' ? 'text-base line-clamp-4' : 'text-[11px] line-clamp-2'}`}>
                          {achievement.description}
                        </p>
                      </div>
                      {isDivine && (
                        <div className="absolute inset-0 bg-gradient-to-tr from-purple-600/10 via-amber-600/10 to-transparent pointer-events-none"></div>
                      )}
                    </div>
                  ) : (
                    <div className={`rounded-3xl border border-dashed flex items-center justify-center text-center ${
                      layoutMode === 'stories' ? 'p-6' : 'p-10'
                    } ${isLight ? 'bg-slate-50/50 border-slate-200 text-slate-400' : 'bg-zinc-900/20 border-zinc-800 text-zinc-700'}`}>
                      <p className="text-xs font-black uppercase tracking-[0.2em]">{t.noAchievement}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className={`mt-10 flex justify-between items-center border-t ${
                layoutMode === 'stories' ? 'py-4' : 'py-6'
              } ${isLight ? 'border-slate-100' : 'border-zinc-900'}`}>
                <div className="flex items-center gap-2">
                   <Calendar size={layoutMode === 'stories' ? 10 : 14} className="text-zinc-500" />
                   <span className={`font-black text-zinc-500 uppercase tracking-widest ${layoutMode === 'stories' ? 'text-[9px]' : 'text-[11px]'}`}>
                     {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                   </span>
                </div>
                <span className={`font-black uppercase tracking-[0.3em] ${layoutMode === 'stories' ? 'text-[9px]' : 'text-[11px]'} ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`}`}>FOCUS.APP</span>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full max-w-lg flex flex-col items-center gap-4">
           <div className={`
             flex items-center justify-between gap-4 transition-all duration-500 w-full
             ${!showHint ? 'p-0 bg-transparent border-none' : 'p-5 rounded-[2rem] border ' + (isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-zinc-900/60 border-zinc-800')}
           `}>
             <div className="flex gap-2">
               <button 
                 onClick={() => setShowHint(!showHint)}
                 className={`transition-all ${!showHint ? 'p-5 rounded-full bg-zinc-900/40 backdrop-blur-sm' : 'p-3 rounded-xl'} ${isLight ? `hover:bg-slate-100 text-${primaryColor}-600` : `hover:bg-zinc-800 text-${primaryColor}-400`}`}
                 title={showHint ? "Ocultar interface" : "Mostrar interface"}
               >
                 {showHint ? <Eye size={20} /> : <EyeOff size={20} className="opacity-40" />}
               </button>
               {showHint && (
                 <button 
                   onClick={handleDownload}
                   className={`p-3 rounded-xl transition-all ${isMinimalist ? (isLight ? 'text-black hover:bg-zinc-100' : 'text-white hover:bg-zinc-800') : (isLight ? 'hover:bg-slate-100 text-emerald-600' : 'hover:bg-zinc-800 text-emerald-500')}`}
                   title="Baixar imagem PNG"
                 >
                   <Download size={20} />
                 </button>
               )}
             </div>
             
             {showHint && (
               <div className="flex items-center gap-4 pr-3 border-l border-zinc-800 ml-2 pl-4 flex-1 justify-end">
                 <Camera size={18} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`} />
                 <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                   {layoutMode === 'stories' ? t.storiesFormatHint : t.webFormatHint}
                 </p>
               </div>
             )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default React.memo(ShareView);
