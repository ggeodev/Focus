
import React, { useMemo } from 'react';
import { Clock, Activity, Flame, Layout, Calendar, TrendingUp } from 'lucide-react';
import { StudyLog, QuestionData } from '../types';
import { formatTimeShort, getTodayISO, toLocalISO, calculateStreak } from '../utils';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  logs: StudyLog[];
  subjects: string[];
  questions?: Record<string, QuestionData>;
  username?: string;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
}

const Dashboard: React.FC<DashboardProps> = ({ logs, subjects, questions = {}, username = 'Usuário', theme = 'dark', t, primaryColor = 'indigo' }) => {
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

  const questionSummary = React.useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    Object.values(questions).forEach((q: QuestionData) => {
      correct += q.correct;
      incorrect += q.incorrect;
    });
    const total = correct + incorrect;
    return { 
      correct, 
      incorrect, 
      total, 
      rate: total > 0 ? (correct / total) * 100 : 0 
    };
  }, [questions]);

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

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* Welcome Banner - Abstract Art */}
      <div className={`relative p-8 md:p-12 rounded-[3rem] overflow-hidden shadow-2xl transition-all duration-500 group ${
        isLight ? 'bg-white' : 'glass-panel'
      }`}>
        {/* Animated Background Blob */}
        <div className={`absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-${primaryColor}-500/40 to-purple-500/40 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/4 pointer-events-none animate-pulse`}></div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex flex-col gap-2">
            <h1 className={`font-display text-4xl md:text-6xl font-black tracking-tighter ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              {t.welcome}, {username.trim().replace(/\.+$/, '')}
            </h1>
            <p className={`text-lg font-medium tracking-wide ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{t.readyToStudy}</p>
          </div>
          <div className={`px-6 py-3 rounded-2xl border backdrop-blur-md ${isLight ? 'bg-white/50 border-zinc-200' : 'bg-white/5 border-white/10'}`}>
             <span className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-zinc-500' : 'text-zinc-300'}`}>{new Date().toLocaleDateString(t.locale, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
        </div>
      </div>

      {/* Stats Grid - Cleaner Look */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {[
          { label: 'Hoje', value: formatTimeShort(totalSecToday), icon: Clock, color: primaryColor, subtext: 'Foco Total' },
          { label: 'Semana', value: formatTimeShort(stats.week), icon: Calendar, color: 'emerald', subtext: 'Acumulado' },
          { label: 'Mês', value: formatTimeShort(stats.month), icon: TrendingUp, color: 'blue', subtext: 'Progresso' },
          { label: 'Sequência', value: `${currentStreak} dias`, icon: Flame, color: 'orange', subtext: 'Consistência' }
        ].map((stat, idx) => (
          <div key={idx} className={`p-6 rounded-[2.5rem] border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl relative overflow-hidden group ${
            isLight ? 'bg-white border-zinc-100 hover:border-zinc-200' : 'glass-panel hover:bg-white/5'
          }`}>
             <div className={`absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity text-${stat.color}-500`}>
                <stat.icon size={48} className="opacity-10 rotate-12" />
             </div>
             <div className={`flex items-center gap-2 mb-3 text-${stat.color}-500`}>
               <stat.icon size={18} />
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
        {/* Performance Card */}
        <div className={`p-8 rounded-[3rem] flex flex-col items-center justify-center text-center shadow-2xl transition-all duration-500 border relative overflow-hidden group ${
          isLight ? 'bg-white border-zinc-100' : 'glass-panel'
        }`}>
          <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/5 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
          
          <div className={`w-56 h-56 rounded-full border-8 flex items-center justify-center mb-6 relative ${isLight ? 'border-zinc-50' : 'border-white/5'}`}>
             <div className={`text-7xl font-display font-bold tracking-tighter ${isLight ? 'text-zinc-900' : 'text-white'}`}>{questionSummary.rate.toFixed(0)}%</div>
             <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
               <circle cx="50" cy="50" r="46" fill="none" stroke={questionSummary.rate >= 70 ? "#10b981" : "#f59e0b"} strokeWidth="8" strokeDasharray="289" strokeDashoffset={289 - (289 * questionSummary.rate) / 100} strokeLinecap="round" className="drop-shadow-[0_0_10px_rgba(16,185,129,0.5)] transition-all duration-1000 ease-out" />
             </svg>
          </div>
          
          <span className={`text-[10px] font-black uppercase tracking-[0.3em] mb-2 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>{t.globalPerformance}</span>
          <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase border backdrop-blur-md ${
            isLight ? 'bg-zinc-100 text-zinc-600 border-zinc-200' : 'bg-white/5 text-zinc-300 border-white/10'
          }`}>
            {questionSummary.correct} / {questionSummary.total} Questões
          </div>
        </div>

        {/* Recent Subjects & Mini Chart */}
        <div className={`p-8 rounded-[3rem] shadow-2xl transition-all duration-500 lg:col-span-2 md:col-span-2 border flex flex-col justify-between overflow-hidden relative ${
          isLight ? 'bg-white border-zinc-100' : 'glass-panel'
        }`}>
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
              <div key={log.id} className={`flex items-center justify-between p-5 rounded-[2rem] border transition-all hover:scale-[1.01] ${
                isLight ? `bg-zinc-50/50 border-zinc-100 hover:bg-white hover:shadow-lg` : 'bg-white/5 border-white/5 hover:bg-white/10'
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
      <div className={`p-8 md:p-10 rounded-[3rem] shadow-2xl transition-all duration-500 border overflow-hidden ${
        isLight ? 'bg-white border-zinc-100' : 'glass-panel'
      }`}>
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
                  <td className={`py-5 pl-4 font-bold rounded-l-2xl ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>{log.subject}</td>
                  <td className={`py-5 font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{log.type}</td>
                  <td className={`py-5 font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{new Date(log.date).toLocaleDateString()}</td>
                  <td className={`py-5 pr-4 text-right font-black font-mono rounded-r-2xl ${isLight ? `text-${primaryColor}-600` : `text-${primaryColor}-400`}`}>{formatTimeShort(log.duration)}</td>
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
