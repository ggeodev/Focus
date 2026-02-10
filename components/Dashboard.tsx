
import React, { useMemo } from 'react';
import { Clock, Activity, Flame, Calendar, TrendingUp, CheckCircle2, Sprout, Trees, Flower2, Leaf, ArrowRight, Zap, ListTodo, CheckSquare } from 'lucide-react';
import { StudyLog, QuestionData, QuestionLog, ScheduleEvent, WeeklyLesson } from '../types';
import { formatTimeShort, getTodayISO, toLocalISO, calculateStreak } from '../utils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  logs: StudyLog[];
  subjects: string[];
  questions?: Record<string, QuestionData>;
  questionLogs?: QuestionLog[];
  detailedSchedule?: ScheduleEvent[]; // Adicionado para compatibilidade, embora não usado diretamente neste componente mais
  weeklyLessons?: WeeklyLesson[];
  onToggleLesson?: (id: string) => void;
  username?: string;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
  isMinimalist?: boolean;
}

// --- FOCUS TREE VISUAL COMPONENT ---
const FocusTree = ({ hours, primaryColor, isLight, isMinimalist }: { hours: number, primaryColor: string, isLight: boolean, isMinimalist?: boolean }) => {
    // Stages: 0 (Seed), 1 (Sprout), 2 (Sapling), 3 (Tree), 4 (Bloom)
    const stage = hours < 1 ? 0 : hours < 2 ? 1 : hours < 4 ? 2 : hours < 6 ? 3 : 4;
    
    const colorClass = isMinimalist ? (isLight ? 'stroke-black fill-black' : 'stroke-white fill-white') : `stroke-${primaryColor}-500 fill-${primaryColor}-500`;
    const foliageColor = isMinimalist ? (isLight ? 'fill-zinc-800' : 'fill-zinc-200') : `fill-${primaryColor}-400`;
    
    return (
        <div className="relative w-full h-[180px] flex items-end justify-center overflow-hidden">
            {/* Ground Line */}
            <div className={`absolute bottom-0 w-full h-1 rounded-full ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}></div>
            
            {/* SVG Tree Generator */}
            <svg width="200" height="180" viewBox="0 0 200 180" className="drop-shadow-xl transition-all duration-1000 ease-in-out">
                {/* Stage 0: Seed */}
                {stage === 0 && (
                    <g className="animate-fade-in">
                        <circle cx="100" cy="175" r="4" className={isMinimalist ? (isLight ? 'fill-black' : 'fill-white') : 'fill-amber-700'} />
                        <path d="M100 175 Q100 165 105 160" stroke={isMinimalist ? (isLight ? 'black' : 'white') : '#10b981'} strokeWidth="2" fill="none" />
                        <path d="M105 160 Q110 155 115 160 Q105 165 105 160" className={isMinimalist ? (isLight ? 'fill-black' : 'fill-white') : 'fill-emerald-500'} />
                    </g>
                )}

                {/* Stage 1: Sprout */}
                {stage >= 1 && (
                    <g className="origin-bottom transition-transform duration-700">
                        <path d="M100 180 Q100 140 100 130" stroke={isMinimalist ? (isLight ? 'black' : 'white') : '#10b981'} strokeWidth="4" fill="none" />
                        <path d="M100 130 Q80 110 70 120 Q90 130 100 130" className={isMinimalist ? (isLight ? 'fill-black' : 'fill-white') : 'fill-emerald-500'} />
                        <path d="M100 130 Q120 110 130 120 Q110 130 100 130" className={isMinimalist ? (isLight ? 'fill-black' : 'fill-white') : 'fill-emerald-500'} />
                    </g>
                )}

                {/* Stage 2: Sapling */}
                {stage >= 2 && (
                    <g className="origin-bottom transition-transform duration-700">
                        <path d="M100 180 Q95 140 100 100" stroke={isMinimalist ? (isLight ? 'black' : 'white') : '#8b5a2b'} strokeWidth="6" fill="none" />
                        <path d="M100 140 Q120 120 130 110" stroke={isMinimalist ? (isLight ? 'black' : 'white') : '#8b5a2b'} strokeWidth="4" fill="none" />
                        <circle cx="100" cy="90" r="25" className={`${foliageColor} opacity-80`} />
                        <circle cx="130" cy="110" r="15" className={`${foliageColor} opacity-70`} />
                        <circle cx="70" cy="110" r="15" className={`${foliageColor} opacity-70`} />
                    </g>
                )}

                {/* Stage 3: Full Tree */}
                {stage >= 3 && (
                    <g className="origin-bottom transition-transform duration-700">
                        <path d="M100 180 Q90 120 100 60" stroke={isMinimalist ? (isLight ? 'black' : 'white') : '#5d4037'} strokeWidth="8" fill="none" />
                        <path d="M100 120 Q130 100 150 90" stroke={isMinimalist ? (isLight ? 'black' : 'white') : '#5d4037'} strokeWidth="5" fill="none" />
                        <path d="M100 100 Q60 90 50 80" stroke={isMinimalist ? (isLight ? 'black' : 'white') : '#5d4037'} strokeWidth="5" fill="none" />
                        
                        {/* Foliage */}
                        <circle cx="100" cy="50" r="40" className={`${foliageColor}`} />
                        <circle cx="140" cy="80" r="30" className={`${foliageColor} opacity-90`} />
                        <circle cx="60" cy="70" r="35" className={`${foliageColor} opacity-90`} />
                        <circle cx="100" cy="80" r="30" className={`${foliageColor} opacity-80`} />
                    </g>
                )}

                {/* Stage 4: Bloom (Golden) */}
                {stage >= 4 && (
                    <g>
                        {/* Golden Aura/Fruits */}
                        <circle cx="100" cy="50" r="5" fill="#fbbf24" className="animate-pulse" />
                        <circle cx="130" cy="70" r="4" fill="#fbbf24" className="animate-pulse animation-delay-200" />
                        <circle cx="70" cy="60" r="4" fill="#fbbf24" className="animate-pulse animation-delay-500" />
                        <circle cx="100" cy="20" r="3" fill="#fbbf24" className="animate-pulse animation-delay-700" />
                    </g>
                )}
            </svg>
        </div>
    );
};

const Dashboard: React.FC<DashboardProps> = ({ 
  logs, 
  subjects, 
  questions = {}, 
  questionLogs = [], 
  detailedSchedule = [],
  weeklyLessons = [],
  onToggleLesson,
  username = 'Usuário', 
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

  // --- LÓGICA DO JARDIM DO FOCO ---
  const getGrowthStage = (seconds: number) => {
    const hours = seconds / 3600;
    if (hours === 0) return { stage: 'Semente', icon: Leaf, color: 'text-zinc-400', message: 'Plante seu foco hoje.' };
    if (hours < 1) return { stage: 'Broto', icon: Sprout, color: 'text-emerald-400', message: 'O começo do crescimento.' };
    if (hours < 3) return { stage: 'Muda', icon: Flower2, color: 'text-emerald-500', message: 'Criando raízes fortes.' };
    if (hours < 5) return { stage: 'Árvore', icon: Trees, color: 'text-green-600', message: 'Sólido e consistente.' };
    return { stage: 'Floresta', icon: Zap, color: 'text-amber-400', message: 'Performance Lendária!' };
  };

  const growth = getGrowthStage(totalSecToday);
  const GrowthIcon = growth.icon;

  // --- LÓGICA DO PLANEJADOR DE HOJE ---
  const todayLessons = useMemo(() => {
    const currentDayIndex = new Date().getDay();
    return weeklyLessons
      .filter(l => l.dayIndex === currentDayIndex)
      .sort((a, b) => {
        // Sort: Incomplete first, then Completed
        if (a.completed === b.completed) return 0;
        return a.completed ? 1 : -1;
      });
  }, [weeklyLessons]);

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
          const dateStr = d.toISOString().split('T')[0];
          const seconds = logs
            .filter(l => l.date.startsWith(dateStr))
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
        <div className={`lg:col-span-2 relative p-8 md:p-10 overflow-hidden transition-all duration-500 group flex flex-col justify-between h-full ${
            isMinimalist 
            ? `border ${isLight ? 'bg-white border-zinc-200' : 'bg-black border-zinc-800'}` 
            : `rounded-[3rem] shadow-2xl ${isLight ? 'bg-white' : 'glass-panel'}`
        }`}>
            {!isMinimalist && (
                <div className={`absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-br from-${primaryColor}-500/30 to-purple-500/30 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4 pointer-events-none animate-pulse`}></div>
            )}
            
            <div className="relative z-10 flex justify-between items-start">
                <div className="flex flex-col gap-2">
                    <h1 className={`font-display text-3xl md:text-5xl font-black tracking-tighter ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                    {t.welcome}, {username.trim().replace(/\.+$/, '')}
                    </h1>
                    <p className={`text-base md:text-lg font-medium tracking-wide flex items-center gap-2 ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                        {growth.message}
                    </p>
                </div>
                
                {/* Minimalist Date Badge */}
                <div className={`px-5 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-widest flex items-center gap-2 ${isLight ? 'bg-zinc-100 text-zinc-500 border-zinc-200' : 'bg-zinc-900 text-zinc-400 border-zinc-800'}`}>
                    <Calendar size={14} />
                    {new Date().toLocaleDateString(t.locale, { weekday: 'short', day: 'numeric' })}
                </div>
            </div>

            {/* Tree Section (Fills empty space) */}
            <div className="flex-1 flex flex-col justify-end items-center mt-8 relative z-10 min-h-[150px]">
                <FocusTree 
                    hours={totalHoursToday} 
                    primaryColor={primaryColor} 
                    isLight={isLight} 
                    isMinimalist={isMinimalist} 
                />
            </div>
        </div>

        {/* Card "Planejador de Hoje" (Substituindo "A Seguir") */}
        <div className={`p-8 rounded-[2.5rem] border relative overflow-hidden flex flex-col h-full min-h-[400px] ${
            isMinimalist
                ? (isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800')
                : (isLight ? 'bg-white shadow-xl border-zinc-100' : 'bg-gradient-to-br from-zinc-900 to-black border-zinc-800 shadow-2xl')
        }`}>
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-zinc-500">
                    <ListTodo size={18} />
                    <span className="text-xs font-black uppercase tracking-widest">Planejador de Hoje</span>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
                    {todayLessons.filter(l => l.completed).length}/{todayLessons.length}
                </span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar -mr-2 pr-2 space-y-2">
                {todayLessons.length > 0 ? (
                    todayLessons.map(lesson => (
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
                                {lesson.completed ? <CheckSquare size={16} /> : <div className="w-4 h-4 rounded border-2 border-current" />}
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className={`text-[10px] font-black uppercase tracking-wider mb-0.5 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                                    {lesson.subject}
                                </p>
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
                    <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40 h-full min-h-[100px]">
                        <CheckCircle2 size={32} className="mb-2 text-zinc-500" />
                        <p className="text-xs font-bold uppercase tracking-widest">Nada planejado para hoje.</p>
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

export default Dashboard;
