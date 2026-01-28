
import React, { useMemo } from 'react';
import { Clock, Activity, Flame, Layout, Calendar, TrendingUp, CheckCircle2 } from 'lucide-react';
import { StudyLog, QuestionData, QuestionLog } from '../types';
import { formatTimeShort, getTodayISO, toLocalISO, calculateStreak } from '../utils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  logs: StudyLog[];
  subjects: string[];
  questions?: Record<string, QuestionData>;
  questionLogs?: QuestionLog[];
  username?: string;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
  isMinimalist?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ logs, subjects, questions = {}, questionLogs = [], username = 'Usuário', theme = 'dark', t, primaryColor = 'indigo', isMinimalist }) => {
  const isLight = theme === 'light';
  
  const today = getTodayISO();
  const logsToday = logs.filter(l => toLocalISO(new Date(l.date)) === today);
  const totalSecToday = logsToday.reduce((a, b) => a + b.duration, 0);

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
      
      {/* Welcome Banner */}
      <div className={`relative p-8 md:p-12 overflow-hidden transition-all duration-500 group ${
        isMinimalist 
          ? `border-b ${isLight ? 'bg-white border-zinc-200' : 'bg-black border-zinc-800'}` 
          : `rounded-[3rem] shadow-2xl ${isLight ? 'bg-white' : 'glass-panel'}`
      }`}>
        {!isMinimalist && (
           <div className={`absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-${primaryColor}-500/40 to-purple-500/40 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/4 pointer-events-none animate-pulse`}></div>
        )}
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex flex-col gap-2">
            <h1 className={`font-display text-4xl md:text-6xl font-black tracking-tighter ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              {t.welcome}, {username.trim().replace(/\.+$/, '')}
            </h1>
            <p className={`text-lg font-medium tracking-wide ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{t.readyToStudy}</p>
          </div>
          <div className={`px-6 py-3 border ${
            isMinimalist ? 'rounded-none uppercase tracking-widest text-xs font-black' : 'rounded-2xl backdrop-blur-md' 
          } ${isLight ? 'bg-white/50 border-zinc-200 text-zinc-500' : 'bg-white/5 border-white/10 text-zinc-300'}`}>
             {new Date().toLocaleDateString(t.locale, { weekday: 'long', day: 'numeric', month: 'long' })}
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
             {/* Always use colors for icons as requested */}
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
          {/* Background Chart Effect - Keep in Minimalist but styled properly */}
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
