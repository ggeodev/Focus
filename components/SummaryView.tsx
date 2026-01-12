
import React, { useMemo } from 'react';
import { 
  PieChart, Radar, Flame, CalendarDays, Clock, 
  TrendingUp, Award, Activity, BarChart3, Sun, Moon, Sunrise, Sunset, 
  Target, CheckCircle2, Zap
} from 'lucide-react';
import { AppState, StudyLog, QuestionData } from '../types';
import { formatTimeShort } from '../utils';
import { 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  Radar as ReRadar, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, Cell, YAxis
} from 'recharts';

interface SummaryViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
}

const SummaryView: React.FC<SummaryViewProps> = ({ state, theme, t }) => {
  const isLight = theme === 'light';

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

  // --- 2. DADOS DE RADAR (Distribuição de Matérias) ---
  const radarData = useMemo(() => {
    const subjectTimes: Record<string, number> = {};
    
    // Inicializa todas as matérias com 0 para garantir que apareçam no gráfico
    state.subjects.forEach(sub => {
        subjectTimes[sub] = 0;
    });

    state.logs.forEach(l => {
      subjectTimes[l.subject] = (subjectTimes[l.subject] || 0) + l.duration;
    });

    // Encontra o valor máximo para normalizar a escala visual se necessário, 
    // mas o Recharts faz auto-domain. O importante é não filtrar os zeros.
    
    return state.subjects.map(sub => ({
      subject: sub,
      A: subjectTimes[sub] || 0,
      formatted: formatTimeShort(subjectTimes[sub] || 0)
    }));
  }, [state.logs, state.subjects]);

  // --- 3. DADOS DE CRONOBIOLOGIA ---
  const timeOfDayData = useMemo(() => {
    const hours = Array(24).fill(0);
    state.logs.forEach(l => {
      const h = new Date(l.date).getHours();
      hours[h] += l.duration;
    });

    const periods = [
      { name: 'Manhã', full: 'Manhã (06-12)', icon: Sunrise, value: hours.slice(6, 12).reduce((a,b)=>a+b, 0), color: '#fbbf24' },
      { name: 'Tarde', full: 'Tarde (12-18)', icon: Sun, value: hours.slice(12, 18).reduce((a,b)=>a+b, 0), color: '#f97316' },
      { name: 'Noite', full: 'Noite (18-24)', icon: Sunset, value: hours.slice(18, 24).reduce((a,b)=>a+b, 0), color: '#8b5cf6' },
      { name: 'Madru', full: 'Madrugada (00-06)', icon: Moon, value: hours.slice(0, 6).reduce((a,b)=>a+b, 0), color: '#3b82f6' },
    ];
    
    const total = periods.reduce((acc, p) => acc + p.value, 0);
    return periods.map(p => ({ ...p, percent: total > 0 ? (p.value / total) * 100 : 0 }));
  }, [state.logs]);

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

    // Melhor Dia
    const dailyMap: Record<string, number> = {};
    state.logs.forEach(l => {
      const k = l.date.split('T')[0];
      dailyMap[k] = (dailyMap[k] || 0) + l.duration;
    });
    const daysStudied = Object.keys(dailyMap).length;
    const averageSeconds = daysStudied > 0 ? totalSeconds / daysStudied : 0;
    
    const bestDayEntry = Object.entries(dailyMap).sort((a, b) => b[1] - a[1])[0];
    const bestDay = bestDayEntry ? { date: bestDayEntry[0], time: bestDayEntry[1] } : { date: '-', time: 0 };

    return { totalSeconds, totalSessions, bestDay, totalQuestions, hitRate, averageSeconds };
  }, [state.logs, state.questions]);

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-tr from-pink-600 to-rose-600 rounded-2xl text-white shadow-lg shadow-rose-600/20">
            <Activity size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Resumo Geral</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>A visão panorâmica da sua evolução intelectual.</p>
      </div>

      {/* BENTO GRID LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6 auto-rows-auto">
        
        {/* CARD 1: HERO TOTAL (2x2 on Desktop) */}
        <div className={`col-span-1 md:col-span-2 row-span-1 p-8 rounded-[2.5rem] relative overflow-hidden flex flex-col justify-between shadow-2xl transition-all duration-500 group ${
          isLight ? 'bg-white border-zinc-100' : 'bg-gradient-to-br from-indigo-900/40 to-black border-zinc-800'
        } border`}>
           <div className={`absolute top-0 right-0 p-10 opacity-10 transition-transform duration-700 group-hover:scale-110 ${isLight ? 'text-indigo-600' : 'text-white'}`}>
             <Award size={140} />
           </div>
           <div>
             <h3 className={`font-black uppercase tracking-widest text-xs mb-2 ${isLight ? 'text-slate-400' : 'text-indigo-300'}`}>Tempo Total de Estudo</h3>
             <div className={`text-6xl md:text-7xl font-black font-mono tracking-tighter ${isLight ? 'text-slate-900' : 'text-white'}`}>
               {formatTimeShort(insights.totalSeconds)}
             </div>
           </div>
           <div className="mt-8 flex gap-4">
             <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${isLight ? 'bg-zinc-100' : 'bg-zinc-900/50'}`}>
               <TrendingUp size={16} className="text-emerald-500" />
               <span className={`text-xs font-bold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                 Recorde: <span className="text-emerald-500">{formatTimeShort(insights.bestDay.time)}</span>/dia
               </span>
             </div>
             <div className={`px-4 py-2 rounded-xl flex items-center gap-2 ${isLight ? 'bg-zinc-100' : 'bg-zinc-900/50'}`}>
               <Activity size={16} className="text-indigo-500" />
               <span className={`text-xs font-bold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                 Média: <span className="text-indigo-500">{formatTimeShort(insights.averageSeconds)}</span>/sessão
               </span>
             </div>
           </div>
        </div>

        {/* CARD 2: RADAR CHART (1x2 on Desktop) - Equilibrio */}
        <div className={`col-span-1 md:col-span-1 row-span-1 md:row-span-2 p-6 rounded-[2.5rem] border shadow-xl flex flex-col ${
          isLight ? 'bg-white border-zinc-100' : 'bg-[#0c0c0e] border-zinc-800'
        }`}>
           <h3 className={`font-black uppercase tracking-widest text-xs mb-2 text-center ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Equilíbrio de Matérias</h3>
           <div className="flex-1 min-h-[250px] relative">
             <ResponsiveContainer width="100%" height="100%">
               <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                 <PolarGrid stroke={isLight ? "#e2e8f0" : "#27272a"} />
                 <PolarAngleAxis dataKey="subject" tick={{ fill: isLight ? '#64748b' : '#a1a1aa', fontSize: 9, fontWeight: 800 }} />
                 <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
                 <Radar name="Horas" dataKey="A" stroke="#6366f1" strokeWidth={3} fill="#6366f1" fillOpacity={0.3} />
                 <Tooltip 
                   contentStyle={{ borderRadius: '12px', border: 'none', background: isLight ? '#fff' : '#18181b', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}
                   itemStyle={{ color: '#6366f1', fontWeight: 'bold' }}
                   formatter={(value: any, name: any, props: any) => [props.payload.formatted, 'Tempo']}
                 />
               </RadarChart>
             </ResponsiveContainer>
           </div>
           {radarData.length === 0 && (
             <p className="text-center text-[10px] text-zinc-500">Adicione matérias para ver o gráfico.</p>
           )}
        </div>

        {/* CARD 3: WEEKLY TREND (1x2 on Desktop) */}
        <div className={`col-span-1 md:col-span-1 row-span-1 md:row-span-2 p-6 rounded-[2.5rem] border shadow-xl flex flex-col ${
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

        {/* METRICS ROW (4 small cards) */}
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <CheckCircle2 size={24} className="text-emerald-500 mb-1" />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{insights.totalQuestions}</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Questões</div>
        </div>
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <Target size={24} className={insights.hitRate >= 70 ? "text-emerald-500" : "text-amber-500"} mb-1 />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{insights.hitRate.toFixed(0)}%</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Acerto Geral</div>
        </div>
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <Zap size={24} className="text-yellow-500 mb-1" />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{insights.totalSessions}</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Sessões</div>
        </div>
        <div className={`col-span-1 md:col-span-1 p-6 rounded-[2rem] border shadow-md flex flex-col items-center justify-center text-center gap-2 ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
           <CalendarDays size={24} className="text-purple-500 mb-1" />
           <div className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{Object.keys(state.cronograma).filter(k => state.cronograma[parseInt(k)]?.materias.length > 0).length}/7</div>
           <div className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Dias/Semana</div>
        </div>

        {/* CARD 4: CRONOBIOLOGIA + HEATMAP (Combined Row) */}
        <div className={`col-span-1 md:col-span-4 p-8 rounded-[2.5rem] border shadow-xl ${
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
