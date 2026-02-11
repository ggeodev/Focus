
import React, { useMemo } from 'react';
import { 
  Flame, CalendarDays, TrendingUp, Award, Activity, Sun, Moon, Sunrise, Sunset, 
  Target, CheckCircle2, Zap, Mountain, Radar
} from 'lucide-react';
import { AppState, QuestionData } from '../types';
import { formatTimeShort, calculateMaxStreak } from '../utils';
import { 
  ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, Cell, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar as ReRadar
} from 'recharts';

interface SummaryViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
}

const SummaryView: React.FC<SummaryViewProps> = ({ state, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const primaryColor = state.settings.primaryColor || 'indigo'; // Always use color for content

  // --- 1. DADOS DE HEATMAP (Últimos 365 dias) ---
  const heatmapData = useMemo(() => {
    const today = new Date();
    // 5 meses de histórico visual (aprox 20 semanas)
    const totalDays = 140; 
    const startDate = new Date();
    startDate.setDate(today.getDate() - totalDays);

    const logMap: Record<string, number> = {};
    state.logs.forEach(l => {
      const dateKey = new Date(l.date).toISOString().split('T')[0];
      logMap[dateKey] = (logMap[dateKey] || 0) + l.duration;
    });

    const days = [];
    for (let i = 0; i <= totalDays; i++) {
      const current = new Date(startDate);
      current.setDate(startDate.getDate() + i);
      const dateKey = current.toISOString().split('T')[0];
      const seconds = logMap[dateKey] || 0;
      
      let intensity = 0;
      if (seconds > 0) intensity = 1;
      if (seconds > 3600) intensity = 2; // > 1h
      if (seconds > 10800) intensity = 3; // > 3h
      if (seconds > 18000) intensity = 4; // > 5h

      days.push({ date: current, intensity, seconds });
    }
    return days;
  }, [state.logs]);

  // --- 3. DADOS DE CRONOBIOLOGIA ---
  const timeOfDayData = useMemo(() => {
    const hours = Array(24).fill(0);
    state.logs.forEach(l => {
      const h = new Date(l.date).getHours();
      hours[h] += l.duration;
    });

    // Keeping colors always as requested by user ("com exceção da parte de cima, o resto deve ser colorido")
    const periods = [
      { name: 'Manhã', full: 'Manhã (06-12)', icon: Sunrise, value: hours.slice(6, 12).reduce((a,b)=>a+b, 0), color: '#fbbf24' },
      { name: 'Tarde', full: 'Tarde (12-18)', icon: Sun, value: hours.slice(12, 18).reduce((a,b)=>a+b, 0), color: '#f97316' },
      { name: 'Noite', full: 'Noite (18-24)', icon: Sunset, value: hours.slice(18, 24).reduce((a,b)=>a+b, 0), color: '#8b5cf6' },
      { name: 'Madru', full: 'Madrugada (00-06)', icon: Moon, value: hours.slice(0, 6).reduce((a,b)=>a+b, 0), color: '#3b82f6' },
    ];
    
    const total = periods.reduce((acc, p) => acc + p.value, 0);
    return periods.map(p => ({ ...p, percent: total > 0 ? (p.value / total) * 100 : 0 }));
  }, [state.logs, isMinimalist, isLight]);

  // --- 4. TENDÊNCIA SEMANAL (Últimos 7 dias) ---
  const weeklyTrendData = useMemo(() => {
      const days = [];
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(today.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          const label = d.toLocaleDateString(t.locale, { weekday: 'short' });
          
          const seconds = state.logs
            .filter(l => l.date.startsWith(dateStr))
            .reduce((acc, l) => acc + l.duration, 0);
            
          days.push({ name: label, seconds, formatted: formatTimeShort(seconds) });
      }
      return days;
  }, [state.logs, t.locale]);

  // --- 5. TOTAIS E INSIGHTS ---
  const insights = useMemo(() => {
    const totalSeconds = state.logs.reduce((acc, l) => acc + l.duration, 0);
    const totalSessions = state.logs.length;
    
    // Total Questões
    let totalQuestions = 0;
    let totalCorrect = 0;
    Object.values(state.questions).forEach((q: QuestionData) => {
      totalQuestions += q.correct + q.incorrect;
      totalCorrect += q.correct;
    });
    const hitRate = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;

    // Melhor Dia e Média por Dia
    const dailyMap: Record<string, number> = {};
    state.logs.forEach(l => {
      const k = l.date.split('T')[0];
      dailyMap[k] = (dailyMap[k] || 0) + l.duration;
    });
    const daysStudiedCount = Object.keys(dailyMap).length;
    const averageSecondsPerDay = daysStudiedCount > 0 ? totalSeconds / daysStudiedCount : 0;
    
    const bestDayEntry = Object.entries(dailyMap).sort((a, b) => b[1] - a[1])[0];
    const bestDay = bestDayEntry ? { date: bestDayEntry[0], time: bestDayEntry[1] } : { date: '-', time: 0 };

    const maxStreak = calculateMaxStreak(state.logs);

    // --- MELHOR SEMANA ---
    const weeklyTotals: Record<string, number> = {};
    state.logs.forEach(l => {
        const d = new Date(l.date);
        const day = d.getDay();
        const diff = d.getDate() - day; // Adjust to Sunday
        const weekStart = new Date(d.setDate(diff));
        weekStart.setHours(0,0,0,0);
        const key = weekStart.toISOString().split('T')[0];
        weeklyTotals[key] = (weeklyTotals[key] || 0) + l.duration;
    });

    let bestWeekSeconds = 0;
    let bestWeekDateStr = '';
    Object.entries(weeklyTotals).forEach(([date, seconds]) => {
        if (seconds > bestWeekSeconds) {
            bestWeekSeconds = seconds;
            bestWeekDateStr = date;
        }
    });

    const bestWeek = {
        seconds: bestWeekSeconds,
        startDate: bestWeekDateStr
    };

    return { totalSeconds, totalSessions, bestDay, totalQuestions, hitRate, averageSecondsPerDay, maxStreak, bestWeek };
  }, [state.logs, state.questions]);

  // --- 6. EVOLUÇÃO CUMULATIVA (Últimos 30 dias) ---
  const cumulativeData = useMemo(() => {
    const data = [];
    const today = new Date();
    // 1. Create array of last 30 dates in CORRECT order (oldest to newest)
    const dates = [];
    for (let i = 29; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        dates.push(d);
    }

    let accumulated = 0;
    
    // 2. Iterate chronologically
    dates.forEach(d => {
        const dateStr = d.toISOString().split('T')[0];
        const daySeconds = state.logs
            .filter(l => l.date.startsWith(dateStr))
            .reduce((acc, l) => acc + l.duration, 0);
        
        accumulated += daySeconds;
        data.push({ 
            date: d.toLocaleDateString(t.locale, { day: '2-digit', month: '2-digit' }), 
            accumulatedHours: parseFloat((accumulated / 3600).toFixed(1))
        });
    });

    return data;
  }, [state.logs, t.locale]);

  // --- 7. RADAR DE EQUILÍBRIO (Top 6 Matérias) ---
  const radarData = useMemo(() => {
    const subjectMap: Record<string, number> = {};
    state.logs.forEach(l => {
      subjectMap[l.subject] = (subjectMap[l.subject] || 0) + l.duration;
    });
    
    const sortedSubjects = Object.entries(subjectMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([subject, duration]) => ({
        subject,
        hours: parseFloat((duration / 3600).toFixed(1)),
        fullMark: 100
      }));
      
    return sortedSubjects;
  }, [state.logs]);

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
            <Activity size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Resumo Geral</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>A visão panorâmica da sua evolução intelectual.</p>
      </div>

      {/* BENTO GRID LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6 auto-rows-auto">
        
        {/* CARD 1: HERO TOTAL (2x2 on Desktop) */}
        <div className={`col-span-1 md:col-span-2 row-span-1 p-8 rounded-[2.5rem] relative overflow-hidden flex flex-col justify-between shadow-2xl transition-all duration-500 group ${
          isMinimalist 
            ? (isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-900 border-zinc-800')
            : (isLight ? 'bg-white border-zinc-100' : 'bg-gradient-to-br from-zinc-900/40 to-black border-zinc-800')
        } border`}>
           <div className={`absolute top-0 right-0 p-10 opacity-10 transition-transform duration-700 group-hover:scale-110 ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : (isLight ? 'text-indigo-600' : 'text-white')}`}>
             <Award size={140} />
           </div>
           <div>
             <h3 className={`font-black uppercase tracking-widest text-xs mb-2 ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Tempo Total de Estudo</h3>
             <div className={`text-6xl md:text-7xl font-black font-mono tracking-tighter ${isLight ? 'text-slate-900' : 'text-white'}`}>
               {formatTimeShort(insights.totalSeconds)}
             </div>
           </div>
           <div className="mt-8 flex gap-4">
             <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${isLight ? 'bg-white border border-zinc-200' : 'bg-black border border-zinc-800'}`}>
               <TrendingUp size={16} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : "text-emerald-500"} />
               <span className={`text-xs font-bold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                 Recorde: <span className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : "text-emerald-500"}>{formatTimeShort(insights.bestDay.time)}</span>/dia
               </span>
             </div>
             <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${isLight ? 'bg-white border border-zinc-200' : 'bg-black border border-zinc-800'}`}>
               <Activity size={16} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : "text-indigo-500"} />
               <span className={`text-xs font-bold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                 Média: <span className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : "text-indigo-500"}>{formatTimeShort(insights.averageSecondsPerDay)}</span>/dia
               </span>
             </div>
           </div>
        </div>

        {/* CARD 3: WEEKLY TREND (2x2 on Desktop) */}
        <div className={`col-span-1 md:col-span-2 lg:col-span-3 row-span-1 p-6 rounded-[2.5rem] border shadow-xl flex flex-col ${
          isLight ? 'bg-white border-zinc-100' : 'bg-[#0c0c0e] border-zinc-800'
        }`}>
           <h3 className={`font-black uppercase tracking-widest text-xs mb-6 text-center ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Evolução Semanal</h3>
           <div className="flex-1 min-h-[200px]">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyTrendData}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: isLight ? '#94a3b8' : '#52525b', fontSize: 10, fontWeight: 900}} />
                  <Tooltip 
                    cursor={{fill: isLight ? '#f1f5f9' : '#27272a'}}
                    contentStyle={{ borderRadius: '12px', border: 'none', background: isLight ? '#fff' : '#18181b', color: isLight ? '#000' : '#fff' }}
                    formatter={(value: any, name: any, props: any) => [props.payload.formatted, 'Estudado']}
                  />
                  <Bar dataKey="seconds" radius={[6, 6, 6, 6]}>
                    {weeklyTrendData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.seconds > 0 ? '#6366f1' : (isLight ? '#f1f5f9' : '#27272a')} />
                    ))}
                  </Bar>
                </BarChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* METRICS ROW (5 small cards) */}
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <CheckCircle2 size={24} className="text-emerald-500" mb-1 />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{insights.totalQuestions}</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Questões</div>
        </div>
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <Target size={24} className={insights.hitRate >= 70 ? "text-emerald-500" : "text-amber-500"} mb-1 />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{insights.hitRate.toFixed(0)}%</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Acerto Geral</div>
        </div>
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <Zap size={24} className="text-yellow-500" mb-1 />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{insights.totalSessions}</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Sessões</div>
        </div>
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <Flame size={24} className="text-orange-500" mb-1 />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{insights.maxStreak}</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Recorde Seq.</div>
        </div>
        
        {/* NEW CARD: BEST WEEK */}
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <CalendarDays size={24} className="text-purple-500" mb-1 />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{formatTimeShort(insights.bestWeek.seconds)}</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Melhor Semana</div>
           {insights.bestWeek.startDate && (
             <span className={`text-[8px] font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-600'} bg-zinc-500/10 px-2 py-0.5 rounded`}>
               Início: {new Date(insights.bestWeek.startDate).toLocaleDateString(undefined, {day: '2-digit', month: '2-digit'})}
             </span>
           )}
        </div>

        {/* NOVA SEÇÃO: CURVA DE EVOLUÇÃO + RADAR */}
        <div className={`col-span-1 md:col-span-2 lg:col-span-3 p-6 rounded-[2.5rem] border shadow-xl flex flex-col ${
          isLight ? 'bg-white border-zinc-100' : 'bg-[#0c0c0e] border-zinc-800'
        }`}>
           <div className="flex items-center gap-2 mb-6">
              <Mountain size={18} className="text-emerald-500" />
              <h3 className={`font-black uppercase tracking-widest text-xs ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Curva de Evolução (30 Dias)</h3>
           </div>
           <div className="flex-1 min-h-[250px]">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={cumulativeData}>
                 <defs>
                   <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                     <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                   </linearGradient>
                 </defs>
                 <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', background: isLight ? '#fff' : '#18181b', color: isLight ? '#000' : '#fff' }}
                    labelStyle={{ color: isLight ? '#94a3b8' : '#71717a', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}
                 />
                 <Area type="monotone" dataKey="accumulatedHours" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorHours)" />
               </AreaChart>
             </ResponsiveContainer>
           </div>
        </div>

        <div className={`col-span-1 md:col-span-2 p-6 rounded-[2.5rem] border shadow-xl flex flex-col ${
          isLight ? 'bg-white border-zinc-100' : 'bg-[#0c0c0e] border-zinc-800'
        }`}>
           <div className="flex items-center gap-2 mb-6">
              <Radar size={18} className="text-indigo-500" />
              <h3 className={`font-black uppercase tracking-widest text-xs ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Radar de Competências</h3>
           </div>
           <div className="flex-1 min-h-[250px] flex items-center justify-center">
             {radarData.length > 2 ? (
               <ResponsiveContainer width="100%" height="100%">
                 <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                   <PolarGrid stroke={isLight ? "#e2e8f0" : "#27272a"} />
                   <PolarAngleAxis dataKey="subject" tick={{ fill: isLight ? '#64748b' : '#a1a1aa', fontSize: 10, fontWeight: 900 }} />
                   <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                   <ReRadar name="Horas" dataKey="hours" stroke="#6366f1" strokeWidth={2} fill="#6366f1" fillOpacity={0.4} />
                   <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', background: isLight ? '#fff' : '#18181b', color: isLight ? '#000' : '#fff' }}
                   />
                 </RadarChart>
               </ResponsiveContainer>
             ) : (
               <div className="text-center opacity-40">
                 <p className="text-xs font-bold uppercase tracking-widest">Estude mais matérias para gerar o radar.</p>
               </div>
             )}
           </div>
        </div>

        {/* CARD 4: CRONOBIOLOGIA + HEATMAP (Combined Row) */}
        <div className={`col-span-1 md:col-span-4 lg:col-span-5 p-8 rounded-[2.5rem] border shadow-xl ${
          isLight ? 'bg-white border-zinc-100' : 'bg-[#0c0c0e] border-zinc-800'
        }`}>
           <div className="flex flex-col md:flex-row gap-8">
             
             {/* Ritmo Circadiano Mini */}
             <div className="flex-1 flex flex-col gap-4">
               <h3 className={`font-black uppercase tracking-widest text-xs mb-2 ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Ritmo Preferido</h3>
               <div className="grid grid-cols-2 gap-3">
                 {timeOfDayData.map((period) => (
                   <div key={period.name} className={`flex items-center gap-3 p-3 rounded-xl border ${isLight ? 'bg-zinc-50 border-zinc-100' : 'bg-zinc-900/50 border-zinc-800'}`}>
                     <div className={`p-2 rounded-lg shrink-0`} style={{ backgroundColor: `${period.color}20`, color: period.color }}>
                       <period.icon size={14} />
                     </div>
                     <div className="flex flex-col">
                       <span className={`text-[10px] font-bold ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>{period.name}</span>
                       <div className="flex items-center gap-2">
                         <div className={`h-1 w-12 rounded-full overflow-hidden ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}>
                           <div className="h-full rounded-full" style={{ width: `${period.percent}%`, backgroundColor: period.color }} />
                         </div>
                       </div>
                     </div>
                   </div>
                 ))}
               </div>
             </div>

             {/* Heatmap */}
             <div className="flex-[2] flex flex-col gap-4">
                <div className="flex items-center gap-2 mb-2">
                  <Flame className="text-orange-500" size={16} />
                  <h3 className={`font-black uppercase tracking-widest text-xs ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Consistência (Últimos 5 meses)</h3>
                </div>
                
                <div className="flex justify-start overflow-x-auto pb-2 custom-scrollbar">
                  <div className="grid grid-rows-7 grid-flow-col gap-1.5">
                    {heatmapData.map((day, idx) => {
                      let colorClass = isLight ? 'bg-zinc-100' : 'bg-zinc-900'; // Nível 0
                      
                      if (day.intensity === 1) colorClass = 'bg-indigo-900/40';
                      if (day.intensity === 2) colorClass = 'bg-indigo-700/60';
                      if (day.intensity === 3) colorClass = 'bg-indigo-500';
                      if (day.intensity === 4) colorClass = 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]';

                      return (
                        <div 
                          key={idx}
                          title={`${day.date.toLocaleDateString()}: ${formatTimeShort(day.seconds)}`}
                          className={`w-3 h-3 rounded-sm transition-all hover:scale-125 hover:z-10 ${colorClass}`}
                        />
                      );
                    })}
                  </div>
                </div>
             </div>

           </div>
        </div>

      </div>
    </div>
  );
};

export default SummaryView;
