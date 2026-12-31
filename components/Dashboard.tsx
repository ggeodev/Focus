
import React, { useMemo, useState, useEffect } from 'react';
import { Clock, Activity, Flame, Calendar, TrendingUp, CheckCircle2, Sprout, Trees, Flower2, Leaf, ArrowRight, Zap, ListTodo, CheckSquare, Cloud, Sun, Moon, Star, Trophy, Trash2, Target } from 'lucide-react';
import { StudyLog, QuestionData, QuestionLog, ScheduleEvent, WeeklyLesson, RevisaoItem, Tab, StudyGoalSetting } from '../types';
import Avatar from './Avatar';
import { daysUntil } from '../services/appearance';
import { formatTimeShort, getTodayISO, toLocalISO, calculateStreak, logDay } from '../utils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  logs: StudyLog[];
  subjects: string[];
  revisoes?: RevisaoItem[];
  questions?: Record<string, QuestionData>;
  questionLogs?: QuestionLog[];
  detailedSchedule?: ScheduleEvent[]; 
  weeklyLessons?: WeeklyLesson[];
  onToggleLesson?: (id: string) => void;
  onNavigate?: (tab: Tab) => void;
  onDeleteRevision?: (id: string) => void;
  username?: string;
  avatar?: string;
  goal?: StudyGoalSetting;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
  isMinimalist?: boolean;
}

// --- FOCUS SCENE COMPONENT ---
const FocusScene = ({ hours, isLight, isMinimalist, primaryColor, isAllDone }: { hours: number, isLight: boolean, isMinimalist?: boolean, primaryColor: string, isAllDone: boolean }) => {
    // Stages: 0 (Seed), 1 (Sprout), 2 (Sapling), 3 (Tree), 4 (Bloom)
    const stage = hours < 1 ? 0 : hours < 2 ? 1 : hours < 4 ? 2 : hours < 6 ? 3 : 4;
    const [mounted, setMounted] = useState(false);
    
    useEffect(() => { setMounted(true); }, []);

    // Colors
    let skyGradient = isMinimalist 
        ? (isLight ? 'bg-zinc-50' : 'bg-zinc-900') 
        : (isLight ? 'bg-gradient-to-b from-sky-300 via-sky-100 to-white' : 'bg-gradient-to-b from-indigo-950 via-purple-900 to-slate-900');
    
    // Celebration Gradient
    if (isAllDone && !isMinimalist) {
        skyGradient = isLight 
            ? 'bg-gradient-to-b from-amber-200 via-orange-100 to-white' 
            : 'bg-gradient-to-b from-purple-900 via-amber-900 to-slate-900';
    }
    
    const groundColor = isMinimalist 
        ? (isLight ? '#e4e4e7' : '#27272a') 
        : (isLight ? '#dcfce7' : '#0f172a'); // Light: green-ish, Dark: dark-slate

    const sunMoonColor = isMinimalist 
        ? (isLight ? 'text-zinc-400' : 'text-zinc-600') 
        : (isAllDone ? 'text-amber-300' : (isLight ? 'text-amber-400' : 'text-indigo-200'));

    // Tree Colors
    const trunkColor = isMinimalist ? (isLight ? '#52525b' : '#a1a1aa') : '#854d0e';
    let leafColor = isMinimalist ? (isLight ? '#71717a' : '#52525b') : (stage === 4 ? '#10b981' : '#22c55e');
    if (isAllDone && !isMinimalist) leafColor = '#fbbf24'; // Gold leaves if done

    return (
        <div className={`absolute inset-0 w-full h-full overflow-hidden ${skyGradient} transition-colors duration-1000 -z-10 rounded-[3rem]`}>
            {/* Celestial Body */}
            <div className={`absolute top-10 right-10 transition-all duration-1000 ${mounted ? 'translate-y-0 opacity-100' : '-translate-y-10 opacity-0'}`}>
                {isLight && !isMinimalist ? (
                    <Sun size={64} className={`${sunMoonColor} animate-pulse-slow`} fill="currentColor" />
                ) : (
                    isMinimalist ? <div className={`w-16 h-16 rounded-full border-2 ${isLight ? 'border-zinc-300' : 'border-zinc-700'}`} /> : <Moon size={64} className={`${sunMoonColor} animate-pulse-slow`} fill="currentColor" />
                )}
            </div>

            {/* Clouds / Stars */}
            {!isMinimalist && (
                <>
                    {isLight ? (
                        <>
                            <Cloud size={48} className="absolute top-20 left-[10%] text-white/60 animate-float-slow" fill="currentColor" />
                            <Cloud size={32} className="absolute top-32 left-[60%] text-white/40 animate-float-slower" fill="currentColor" />
                        </>
                    ) : (
                        <>
                            <Star size={12} className="absolute top-16 left-[20%] text-white/40 animate-twinkle" fill="currentColor" />
                            <Star size={8} className="absolute top-32 left-[70%] text-white/20 animate-twinkle-delay" fill="currentColor" />
                            <Star size={10} className="absolute top-10 left-[50%] text-white/30 animate-twinkle" fill="currentColor" />
                        </>
                    )}
                </>
            )}

            {/* Fireworks / Particles for Celebration */}
            {isAllDone && !isMinimalist && (
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-yellow-400 rounded-full animate-ping"></div>
                    <div className="absolute top-1/3 right-1/4 w-2 h-2 bg-amber-500 rounded-full animate-ping animation-delay-200"></div>
                    <div className="absolute top-1/2 left-1/2 w-3 h-3 bg-white rounded-full animate-ping animation-delay-500"></div>
                </div>
            )}

            {/* Background Hills */}
            <div className="absolute bottom-0 left-0 right-0 h-32 opacity-100">
                <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full h-full preserve-3d" preserveAspectRatio="none">
                    <path fill={groundColor} fillOpacity="1" d="M0,224L48,213.3C96,203,192,181,288,181.3C384,181,480,203,576,224C672,245,768,267,864,261.3C960,256,1056,224,1152,197.3C1248,171,1344,149,1392,138.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                </svg>
            </div>

            {/* The Tree */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center">
                <svg width="240" height="240" viewBox="0 0 200 200" className={`drop-shadow-2xl transition-all duration-1000 ${mounted ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}>
                    {/* Stage 0: Seed */}
                    {stage === 0 && (
                        <g>
                            <circle cx="100" cy="190" r="4" fill={trunkColor} />
                            <path d="M100 190 Q100 180 105 175" stroke={leafColor} strokeWidth="2" fill="none" />
                            <path d="M105 175 Q110 170 115 175 Q105 180 105 175" fill={leafColor} />
                        </g>
                    )}

                    {/* Stage 1: Sprout */}
                    {stage >= 1 && (
                        <g className="origin-bottom transition-transform duration-700">
                            <path d="M100 200 Q100 160 100 150" stroke={trunkColor} strokeWidth="4" fill="none" />
                            <path d="M100 150 Q80 130 70 140 Q90 150 100 150" fill={leafColor} />
                            <path d="M100 150 Q120 130 130 140 Q110 150 100 150" fill={leafColor} />
                        </g>
                    )}

                    {/* Stage 2: Sapling */}
                    {stage >= 2 && (
                        <g className="origin-bottom transition-transform duration-700">
                            <path d="M100 200 Q95 160 100 120" stroke={trunkColor} strokeWidth="6" fill="none" />
                            <path d="M100 160 Q120 140 130 130" stroke={trunkColor} strokeWidth="4" fill="none" />
                            <circle cx="100" cy="110" r="25" fill={leafColor} fillOpacity="0.8" />
                            <circle cx="130" cy="130" r="15" fill={leafColor} fillOpacity="0.7" />
                            <circle cx="70" cy="130" r="15" fill={leafColor} fillOpacity="0.7" />
                        </g>
                    )}

                    {/* Stage 3: Full Tree */}
                    {stage >= 3 && (
                        <g className="origin-bottom transition-transform duration-700">
                            <path d="M100 200 Q90 140 100 80" stroke={trunkColor} strokeWidth="8" fill="none" />
                            <path d="M100 140 Q130 120 150 110" stroke={trunkColor} strokeWidth="5" fill="none" />
                            <path d="M100 120 Q60 110 50 100" stroke={trunkColor} strokeWidth="5" fill="none" />
                            
                            <circle cx="100" cy="70" r="40" fill={leafColor} />
                            <circle cx="140" cy="100" r="30" fill={leafColor} fillOpacity="0.9" />
                            <circle cx="60" cy="90" r="35" fill={leafColor} fillOpacity="0.9" />
                            <circle cx="100" cy="100" r="30" fill={leafColor} fillOpacity="0.8" />
                        </g>
                    )}

                    {/* Stage 4: Bloom (Golden) or Celebration */}
                    {(stage >= 4 || isAllDone) && !isMinimalist && (
                        <g>
                            <circle cx="100" cy="70" r="5" fill="#fbbf24" className="animate-pulse" />
                            <circle cx="130" cy="90" r="4" fill="#fbbf24" className="animate-pulse animation-delay-200" />
                            <circle cx="70" cy="80" r="4" fill="#fbbf24" className="animate-pulse animation-delay-500" />
                            <circle cx="100" cy="40" r="3" fill="#fbbf24" className="animate-pulse animation-delay-700" />
                        </g>
                    )}
                </svg>
            </div>
        </div>
    );
};

const Dashboard: React.FC<DashboardProps> = ({ 
  logs, 
  subjects, 
  revisoes = [],
  questions = {}, 
  questionLogs = [], 
  detailedSchedule = [],
  weeklyLessons = [],
  onToggleLesson,
  onNavigate,
  onDeleteRevision,
  username = 'Usuário', 
  avatar,
  goal,
  theme = 'dark', 
  t, 
  primaryColor = 'indigo', 
  isMinimalist 
}) => {
  const isLight = theme === 'light';
  
  const today = getTodayISO();
  const logsToday = logs.filter(l => toLocalISO(new Date(l.date)) === today);
  const totalSecToday = logsToday.reduce((a, b) => a + b.duration, 0);
  const totalHoursToday = totalSecToday / 3600;

  // Quote Logic
  const randomQuote = useMemo(() => {
    const quotes = t.motivationQuotes || ["Foco é poder.", "Constância gera resultados."];
    return quotes[Math.floor(Math.random() * quotes.length)];
  }, [t.motivationQuotes]);

  // --- LÓGICA DO JARDIM DO FOCO ---
  const getGrowthStage = (seconds: number) => {
    const hours = seconds / 3600;
    if (hours === 0) return { stage: 'Semente', message: 'Plante seu foco hoje.' };
    if (hours < 1) return { stage: 'Broto', message: 'O começo do crescimento.' };
    if (hours < 3) return { stage: 'Muda', message: 'Criando raízes fortes.' };
    if (hours < 5) return { stage: 'Árvore', message: 'Sólido e consistente.' };
    return { stage: 'Floresta', message: 'Performance Lendária!' };
  };

  const growth = getGrowthStage(totalSecToday);

  // --- LÓGICA DO PLANEJADOR DE HOJE ---
  const todayLessonsAll = useMemo(() => {
    const currentDayIndex = new Date().getDay();
    return weeklyLessons.filter(l => l.dayIndex === currentDayIndex);
  }, [weeklyLessons]);

  const todayLessonsPending = useMemo(() => {
    return todayLessonsAll.filter(l => !l.completed);
  }, [todayLessonsAll]);

  const isAllDone = todayLessonsAll.length > 0 && todayLessonsPending.length === 0;

  const revisionsToday = useMemo(() => {
    const todayStr = getTodayISO();
    return revisoes.filter(r => r.dataProxima <= todayStr);
  }, [revisoes]);

  const stats = useMemo(() => {
    const now = new Date();
    // Week (Start on Sunday)
    const day = now.getDay(); 
    const diff = now.getDate() - day;
    const startOfWeek = new Date(now.setDate(diff));
    startOfWeek.setHours(0,0,0,0);
    const startOfWeekStr = toLocalISO(startOfWeek);
    
    const logsWeek = logs.filter(l => toLocalISO(new Date(l.date)) >= startOfWeekStr);
    const totalSecWeek = logsWeek.reduce((a, b) => a + b.duration, 0);

    // Month
    const currentMonthStr = today.substring(0, 7); // YYYY-MM
    const logsMonth = logs.filter(l => toLocalISO(new Date(l.date)).startsWith(currentMonthStr));
    const totalSecMonth = logsMonth.reduce((a, b) => a + b.duration, 0);

    return { week: totalSecWeek, month: totalSecMonth };
  }, [logs, today]);
  
  const currentStreak = calculateStreak(logs);
  
  const recentLogs = [...logs].reverse().slice(0, 10);

  // New: Weekly Questions Logic
  const weeklyQuestions = useMemo(() => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day; 
    const startOfWeek = new Date(now.setDate(diff));
    startOfWeek.setHours(0, 0, 0, 0);

    const logs = questionLogs.filter(l => new Date(l.date) >= startOfWeek);
    const total = logs.reduce((acc, l) => acc + l.correct + l.incorrect, 0);
    
    const bySubject: Record<string, number> = {};
    logs.forEach(l => {
        bySubject[l.subject] = (bySubject[l.subject] || 0) + l.correct + l.incorrect;
    });

    const breakdown = Object.entries(bySubject)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    return { total, breakdown };
  }, [questionLogs]);

  const recentSubjects = React.useMemo(() => {
    const seen = new Set();
    const result: StudyLog[] = [];
    for (const log of recentLogs) {
      if (!seen.has(log.subject) && result.length < 5) {
        seen.add(log.subject);
        result.push(log);
      }
    }
    return result;
  }, [recentLogs]);

  // Data for mini chart
  const weeklyTrendData = useMemo(() => {
      const days = [];
      const now = new Date();
      for (let i = 6; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(now.getDate() - i);
          const dateStr = toLocalISO(d);
          const seconds = logs
            .filter(l => logDay(l.date) === dateStr)
            .reduce((acc, l) => acc + l.duration, 0);
          days.push({ name: i, value: seconds });
      }
      return days;
  }, [logs]);

  // CSS Classes Helpers
  const cardClass = isMinimalist
    ? `p-6 border transition-all ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `p-6 rounded-[2.5rem] border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl relative overflow-hidden group ${
        isLight ? 'bg-white border-zinc-100 hover:border-zinc-200' : 'glass-panel hover:bg-white/5'
      }`;

  const largeCardClass = isMinimalist
    ? `p-8 border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `p-8 rounded-[3rem] shadow-2xl transition-all duration-500 border overflow-hidden relative group ${
        isLight ? 'bg-white border-zinc-100' : 'glass-panel'
      }`;

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* Welcome Banner & Planner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* Banner Principal com Jardim do Foco */}
        <div className={`lg:col-span-2 relative p-8 md:p-10 overflow-hidden transition-all duration-500 group flex flex-col justify-between h-full min-h-[300px] ${
            isMinimalist 
            ? `border ${isLight ? 'bg-white border-zinc-200' : 'bg-black border-zinc-800'}` 
            : `rounded-[3rem] shadow-2xl ${isLight ? 'bg-white' : 'glass-panel'}`
        }`}>
            {/* Background Scene */}
            <FocusScene 
                hours={totalHoursToday} 
                primaryColor={primaryColor} 
                isLight={isLight} 
                isMinimalist={isMinimalist} 
                isAllDone={isAllDone}
            />
            
            <div className="relative z-10 flex justify-between items-start">
                <div className="flex items-start gap-4">
                <Avatar src={avatar} name={username} size={isMinimalist ? 56 : 64} ring className="mt-1" />
                <div className="flex flex-col gap-2">
                    <h1 className={`font-display text-3xl md:text-5xl font-black tracking-tighter ${
                        isMinimalist 
                            ? (isLight ? 'text-zinc-900' : 'text-white') 
                            : (isLight ? 'text-slate-800 drop-shadow-sm' : 'text-white drop-shadow-md')
                    }`}>
                    {isAllDone && !isMinimalist ? "Dia Conquistado!" : `${t.welcome}, ${username.trim().replace(/\.+$/, '')}`}
                    </h1>
                    <p className={`text-base md:text-lg font-bold tracking-wide flex items-center gap-2 ${
                        isMinimalist 
                            ? (isLight ? 'text-zinc-500' : 'text-zinc-400') 
                            : (isLight ? 'text-slate-600' : 'text-zinc-300')
                    }`}>
                        {isAllDone && !isMinimalist ? "Missão cumprida. Hora de descansar." : growth.message}
                    </p>
                    {goal?.text && (() => {
                        const left = daysUntil(goal.date);
                        return (
                            <p className={`text-sm font-bold flex items-center gap-2 ${isLight ? 'text-slate-600' : 'text-zinc-300'}`}>
                                <Target size={14} className="shrink-0" />
                                <span className="truncate">{goal.text}</span>
                                {left !== null && (
                                    <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] ${isLight ? 'bg-slate-900/10' : 'bg-white/15'}`}>
                                        {left > 0 ? `faltam ${left} ${left === 1 ? 'dia' : 'dias'}` : left === 0 ? 'é hoje' : `há ${-left} dias`}
                                    </span>
                                )}
                            </p>
                        );
                    })()}
                </div>
                </div>
                
                {/* Date Badge */}
                <div className={`px-4 py-2 rounded-2xl border text-xs font-black uppercase tracking-widest flex items-center gap-2 backdrop-blur-md ${
                    isMinimalist 
                        ? (isLight ? 'bg-zinc-100/50 border-zinc-200 text-zinc-500' : 'bg-zinc-900/50 border-zinc-800 text-zinc-400') 
                        : (isLight ? 'bg-white/40 border-white/50 text-slate-600' : 'bg-black/30 border-white/10 text-white')
                }`}>
                    <Calendar size={14} />
                    {new Date().toLocaleDateString(t.locale, { weekday: 'short', day: 'numeric' })}
                </div>
            </div>

            {/* Floating Quote in the "Sky" - Fills Empty Space */}
            <div className={`flex-1 flex flex-col ${isAllDone && !isMinimalist ? 'justify-start pt-4' : 'justify-center'} items-start relative z-10 pl-2`}>
               {!isMinimalist && !isAllDone && (
                   <div className={`max-w-md p-4 rounded-2xl backdrop-blur-sm border transition-all hover:scale-105 ${
                       isLight ? 'bg-white/30 border-white/40 text-slate-700' : 'bg-black/20 border-white/10 text-zinc-200'
                   }`}>
                       <p className="text-xs md:text-sm font-bold italic leading-relaxed">
                           "{randomQuote}"
                       </p>
                   </div>
               )}
               {isAllDone && !isMinimalist && (
                   <div className="max-w-md p-4 bg-white/20 backdrop-blur-lg border border-white/30 rounded-2xl text-center animate-slide-up mt-2">
                       <Trophy size={32} className="text-yellow-400 mx-auto mb-2 animate-bounce" fill="currentColor" />
                       <p className="text-sm font-black uppercase tracking-widest text-white drop-shadow-md">Todas as tarefas concluídas!</p>
                   </div>
               )}
            </div>
        </div>

        {/* Card "Planejador de Hoje" */}
        <div className={`p-8 rounded-[2.5rem] border relative overflow-hidden flex flex-col h-full min-h-[400px] ${
            isMinimalist
                ? (isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800')
                : (isLight ? 'bg-white shadow-xl border-zinc-100' : 'bg-gradient-to-br from-zinc-900 to-black border-zinc-800 shadow-2xl')
        }`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-zinc-500">
                    <ListTodo size={18} />
                    <span className="text-xs font-black uppercase tracking-widest">A Fazer Hoje</span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                    {todayLessonsAll.length - todayLessonsPending.length}/{todayLessonsAll.length}
                </span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar -mr-2 pr-2 space-y-2">
                {todayLessonsPending.length > 0 ? (
                    todayLessonsPending.map(lesson => (
                        <div 
                            key={lesson.id} 
                            onClick={() => onToggleLesson && onToggleLesson(lesson.id)}
                            className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer group ${
                                lesson.completed 
                                    ? (isLight ? 'bg-zinc-50 border-zinc-100 opacity-60' : 'bg-zinc-900/30 border-zinc-800 opacity-60')
                                    : (isLight ? 'bg-white border-zinc-200 hover:border-zinc-300' : 'bg-zinc-900/50 border-zinc-700 hover:bg-zinc-800')
                            }`}
                        >
                            <div className={`mt-0.5 shrink-0 transition-colors ${
                                lesson.completed 
                                    ? (isMinimalist ? (isLight ? 'text-zinc-400' : 'text-zinc-500') : 'text-emerald-500')
                                    : (isLight ? 'text-zinc-300 group-hover:text-zinc-400' : 'text-zinc-600 group-hover:text-zinc-500')
                            }`}>
                                <div className="w-4 h-4 rounded border-2 border-current" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-0.5">
                                    <p className={`text-[9px] font-black uppercase tracking-wider ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                                        {lesson.subject}
                                    </p>
                                    {(lesson.tasks?.length || 0) > 0 && (
                                        <div className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-500'}`}>
                                            {lesson.tasks?.filter(t => t.done).length}/{lesson.tasks?.length}
                                        </div>
                                    )}
                                </div>
                                <p className={`text-xs font-bold leading-tight ${
                                    lesson.completed 
                                        ? 'line-through text-zinc-400' 
                                        : (isLight ? 'text-zinc-700' : 'text-zinc-200')
                                }`}>
                                    {lesson.title}
                                </p>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center h-full min-h-[100px]">
                        {todayLessonsAll.length > 0 ? (
                            <>
                                <CheckCircle2 size={32} className={isMinimalist ? "text-zinc-500" : "text-emerald-500"} />
                                <p className="text-xs font-bold uppercase tracking-widest mt-2">Tudo Feito!</p>
                            </>
                        ) : (
                            <>
                                <ListTodo size={32} className="mb-2 text-zinc-500 opacity-20" />
                                <p className="text-xs font-bold uppercase tracking-widest opacity-40">Nada planejado.</p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {[
          { label: 'Hoje', value: formatTimeShort(totalSecToday), icon: Clock, color: primaryColor, subtext: 'Foco Total' },
          { label: 'Semana', value: formatTimeShort(stats.week), icon: Calendar, color: 'emerald', subtext: 'Acumulado' },
          { label: 'Mês', value: formatTimeShort(stats.month), icon: TrendingUp, color: 'blue', subtext: 'Progresso' },
          { label: 'Sequência', value: `${currentStreak} dias`, icon: Flame, color: 'orange', subtext: 'Consistência' }
        ].map((stat, idx) => (
          <div key={idx} className={cardClass}>
             {!isMinimalist && (
                <div className={`absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity text-${stat.color}-500`}>
                    <stat.icon size={48} className="opacity-10 rotate-12" />
                </div>
             )}
             <div className={`flex items-center gap-2 mb-3 text-${stat.color}-500`}>
               <stat.icon size={isMinimalist ? 16 : 18} />
               <span className="text-[10px] font-black uppercase tracking-widest opacity-80">{stat.label}</span>
             </div>
             <div className={`text-3xl lg:text-4xl font-display font-bold tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
               {stat.value}
             </div>
             <p className={`text-[10px] font-bold mt-1 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>{stat.subtext}</p>
          </div>
        ))}
      </div>

      {/* Revisions Today Section */}
      {revisionsToday.length > 0 && (
        <div className={largeCardClass}>
            <div className="flex items-center justify-between mb-8">
                <h3 className={`font-black text-xl flex items-center gap-3 uppercase tracking-tighter ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                    <Star className="text-amber-500" fill="currentColor" size={24} /> Revisões Pendentes
                </h3>
                <button 
                  onClick={() => onNavigate?.('revisoes')}
                  className={`text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border transition-all ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-500 hover:bg-zinc-100' : 'bg-white/5 border-white/5 text-zinc-400 hover:bg-white/10'}`}
                >
                    Ver Tudo
                </button>
            </div>

            <div className="flex flex-wrap gap-4">
                {revisionsToday.map(rev => (
                    <div 
                      key={rev.id} 
                      onClick={() => onNavigate?.('revisoes')}
                      className={`flex-1 min-w-[200px] p-4 rounded-2xl border transition-all cursor-pointer group ${isLight ? 'bg-zinc-50 border-zinc-100 hover:border-zinc-200 shadow-sm' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
                    >
                        <div className="flex justify-between items-start mb-2">
                             <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${isLight ? 'bg-white text-zinc-400' : 'bg-black/30 text-zinc-500'}`}>
                                {rev.materia}
                             </span>
                             <div className="flex items-center gap-1.5">
                               {rev.dataProxima < getTodayISO() && (
                                  <span className="text-[8px] font-bold text-rose-500 uppercase flex items-center gap-1">
                                      <Clock size={8} /> Atrasado
                                  </span>
                               )}
                               {onDeleteRevision && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm("Remover esta revisão permanentemente?")) {
                                        onDeleteRevision(rev.id);
                                      }
                                    }}
                                    className={`p-1 rounded-lg transition-all opacity-0 group-hover:opacity-100 ${isLight ? 'hover:bg-rose-100 text-zinc-400 hover:text-rose-500' : 'hover:bg-rose-900/40 text-zinc-500 hover:text-rose-500'}`}
                                    title="Excluir Revisão"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                               )}
                             </div>
                        </div>
                        <p className={`text-sm font-bold truncate ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                            {rev.assunto}
                        </p>
                        <div className="mt-3 h-1 w-full bg-zinc-200/20 rounded-full overflow-hidden">
                             <div 
                                className={`h-full transition-all duration-1000 ${rev.dataProxima < getTodayISO() ? 'bg-rose-500' : `bg-${primaryColor}-500`}`}
                                style={{ width: '100%' }}
                              />
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Weekly Questions Card */}
        <div className={largeCardClass}>
           <div className={`flex items-center gap-3 mb-6 ${isLight ? 'text-zinc-800' : 'text-white'}`}>
              <CheckCircle2 size={24} className="text-emerald-500" />
              <h3 className="font-black text-xl uppercase tracking-tighter">Questões na Semana</h3>
           </div>
           
           <div className="mb-6 text-center">
              <span className={`text-5xl font-black tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                {weeklyQuestions.total}
              </span>
              <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Resolvidas</p>
           </div>

           <div className="space-y-2 max-h-[150px] overflow-y-auto custom-scrollbar pr-2">
              {weeklyQuestions.breakdown.length > 0 ? weeklyQuestions.breakdown.map((item) => (
                <div key={item.name} className={`flex items-center justify-between p-3 border ${isMinimalist ? 'rounded-none' : 'rounded-xl'} ${isLight ? 'bg-zinc-50 border-zinc-100' : 'bg-white/5 border-white/5'}`}>
                   <span className={`text-xs font-bold truncate max-w-[70%] ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>{item.name}</span>
                   <span className={`text-xs font-black font-mono ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`}>{item.count}</span>
                </div>
              )) : (
                <div className="text-center py-4 opacity-40">
                   <p className="text-[10px] font-bold uppercase">Sem dados nesta semana</p>
                </div>
              )}
           </div>
        </div>

        {/* Recent Subjects & Mini Chart */}
        <div className={`${largeCardClass} lg:col-span-2 md:col-span-2 flex flex-col justify-between`}>
          {/* Background Chart Effect */}
          <div className="absolute bottom-0 left-0 right-0 h-32 opacity-10 pointer-events-none">
              <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyTrendData}>
                  <Area type="monotone" dataKey="value" stroke={`#${isLight ? '000' : 'fff'}`} fill={`#${isLight ? '000' : 'fff'}`} fillOpacity={0.2} />
              </AreaChart>
              </ResponsiveContainer>
          </div>

          <h3 className={`font-black text-xl mb-8 flex items-center gap-3 uppercase tracking-tighter z-10 ${isLight ? 'text-zinc-900' : 'text-white'}`}>
            <Clock className={`text-${primaryColor}-500`} size={22} /> {t.recentSubjects}
          </h3>
          <div className="space-y-3 flex-1 z-10">
            {recentSubjects.length > 0 ? recentSubjects.map(log => (
              <div key={log.id} className={`flex items-center justify-between p-5 border transition-all ${
                isMinimalist 
                  ? (isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800') 
                  : (isLight ? `rounded-[2rem] bg-zinc-50/50 border-zinc-100 hover:bg-white hover:shadow-lg` : 'rounded-[2rem] bg-white/5 border-white/5 hover:bg-white/10')
              }`}>
                <div className="flex items-center gap-4 min-w-0">
                   <div className={`w-2 h-2 rounded-full bg-${primaryColor}-500 shadow-[0_0_10px_currentColor]`}></div>
                   <span className={`font-bold text-sm truncate ${isLight ? 'text-zinc-700' : 'text-zinc-200'}`}>{log.subject}</span>
                </div>
                <span className={`text-[10px] font-black font-mono opacity-60 ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                  {formatTimeShort(log.duration)}
                </span>
              </div>
            )) : (
              <div className="flex-1 flex items-center justify-center opacity-30">
                 <p className="text-xs font-bold uppercase tracking-widest">Nenhuma atividade recente</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Sessions Table */}
      <div className={largeCardClass}>
        <h3 className={`font-black text-xl mb-8 flex items-center gap-3 uppercase tracking-tighter ${isLight ? 'text-zinc-900' : 'text-white'}`}>
          <Activity className={`text-${primaryColor}-500`} size={22} /> {t.recentSessions}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`text-[10px] uppercase tracking-widest border-b ${isLight ? 'text-zinc-400 border-zinc-100' : 'text-zinc-500 border-white/5'}`}>
                <th className="pb-4 pl-4 font-black">Matéria</th>
                <th className="pb-4 font-black">Tipo</th>
                <th className="pb-4 font-black">Data</th>
                <th className="pb-4 pr-4 font-black text-right">Duração</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {recentLogs.slice(0, 5).map(log => (
                <tr key={log.id} className={`group transition-colors ${isLight ? 'hover:bg-zinc-50' : 'hover:bg-white/5'}`}>
                  <td className={`py-5 pl-4 font-bold ${isMinimalist ? '' : 'rounded-l-2xl'} ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>{log.subject}</td>
                  <td className={`py-5 font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{log.type}</td>
                  <td className={`py-5 font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{new Date(log.date).toLocaleDateString()}</td>
                  <td className={`py-5 pr-4 text-right font-black font-mono ${isMinimalist ? '' : 'rounded-r-2xl'} ${isLight ? `text-${primaryColor}-600` : `text-${primaryColor}-400`}`}>{formatTimeShort(log.duration)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default React.memo(Dashboard);
