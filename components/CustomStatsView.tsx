
import React, { useState, useMemo } from 'react';
import { Calendar, Clock, CheckCircle2, XCircle, BarChart3, Filter, Download } from 'lucide-react';
import { AppState, StudyLog, QuestionLog } from '../types';
import { formatTimeShort, toLocalISO } from '../utils';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface CustomStatsViewProps {
  state: AppState;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
  isMinimalist?: boolean;
}

const CustomStatsView: React.FC<CustomStatsViewProps> = ({ state, theme = 'dark', t, primaryColor = 'indigo', isMinimalist }) => {
  const isLight = theme === 'light';
  
  // Default to current month
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const [startDate, setStartDate] = useState(toLocalISO(firstDay).split('T')[0]);
  const [endDate, setEndDate] = useState(toLocalISO(now).split('T')[0]);

  const filteredLogs = useMemo(() => {
    return state.logs.filter(log => {
      const logDate = toLocalISO(new Date(log.date)).split('T')[0];
      return logDate >= startDate && logDate <= endDate;
    });
  }, [state.logs, startDate, endDate]);

  const filteredQuestionLogs = useMemo(() => {
    return (state.questionLogs || []).filter(log => {
      const logDate = toLocalISO(new Date(log.date)).split('T')[0];
      return logDate >= startDate && logDate <= endDate;
    });
  }, [state.questionLogs, startDate, endDate]);

  // Calculations
  const totalSeconds = filteredLogs.reduce((acc, log) => acc + log.duration, 0);
  const timeBySubject = useMemo(() => {
    const map: Record<string, number> = {};
    filteredLogs.forEach(log => {
      map[log.subject] = (map[log.subject] || 0) + log.duration;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value: value / 3600 }));
  }, [filteredLogs]);

  const totalQuestions = filteredQuestionLogs.reduce((acc, log) => acc + (log.correct + log.incorrect), 0);
  const totalCorrect = filteredQuestionLogs.reduce((acc, log) => acc + log.correct, 0);
  const totalIncorrect = totalQuestions - totalCorrect;

  const questionsBySubject = useMemo(() => {
    const map: Record<string, { correct: number, incorrect: number }> = {};
    filteredQuestionLogs.forEach(log => {
      if (!map[log.subject]) map[log.subject] = { correct: 0, incorrect: 0 };
      map[log.subject].correct += log.correct;
      map[log.subject].incorrect += log.incorrect;
    });
    return Object.entries(map).map(([name, data]) => ({ 
      name, 
      correct: data.correct, 
      incorrect: data.incorrect 
    }));
  }, [filteredQuestionLogs]);

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

  const cardClass = isMinimalist 
    ? `p-6 rounded-2xl border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `p-6 rounded-3xl backdrop-blur-xl border ${isLight ? 'bg-white/70 border-white/40 shadow-sm' : 'bg-zinc-900/40 border-white/5 shadow-2xl'}`;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className={`text-3xl font-black tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
            {t.customStatsTitle || 'Estatísticas Customizadas'}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {t.customStatsSubtitle || 'Analise seu desempenho em um período específico'}
          </p>
        </div>

        <div className={`flex flex-wrap items-center gap-3 p-2 rounded-2xl border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
          <div className="flex items-center gap-2 px-3 py-1.5">
            <Calendar size={16} className="text-zinc-500" />
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
              className={`bg-transparent text-xs font-bold focus:outline-none ${isLight ? 'text-zinc-900' : 'text-white'}`}
            />
          </div>
          <div className="w-px h-4 bg-zinc-700 mx-1" />
          <div className="flex items-center gap-2 px-3 py-1.5">
            <Calendar size={16} className="text-zinc-500" />
            <input 
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)}
              className={`bg-transparent text-xs font-bold focus:outline-none ${isLight ? 'text-zinc-900' : 'text-white'}`}
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg bg-blue-500/10 text-blue-500`}>
              <Clock size={20} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Tempo Total</span>
          </div>
          <div className={`text-3xl font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
            {formatTimeShort(totalSeconds)}
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg bg-emerald-500/10 text-emerald-500`}>
              <BarChart3 size={20} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Total Questões</span>
          </div>
          <div className={`text-3xl font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
            {totalQuestions}
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg bg-green-500/10 text-green-500`}>
              <CheckCircle2 size={20} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Acertos</span>
          </div>
          <div className="flex items-baseline gap-2">
            <div className={`text-3xl font-black text-green-500`}>{totalCorrect}</div>
            <div className="text-xs font-bold text-zinc-500">
              ({totalQuestions > 0 ? ((totalCorrect / totalQuestions) * 100).toFixed(1) : 0}%)
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-4">
            <div className={`p-2 rounded-lg bg-red-500/10 text-red-500`}>
              <XCircle size={20} />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Erros</span>
          </div>
          <div className={`text-3xl font-black text-red-500`}>{totalIncorrect}</div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time Distribution */}
        <div className={cardClass}>
          <h3 className={`text-lg font-bold mb-6 ${isLight ? 'text-zinc-900' : 'text-white'}`}>Distribuição de Tempo</h3>
          <div className="h-[300px] w-full">
            {timeBySubject.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={timeBySubject}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {timeBySubject.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: isLight ? '#fff' : '#18181b', border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                    itemStyle={{ color: isLight ? '#18181b' : '#fff' }}
                  />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-500 text-sm italic">
                Nenhum registro de estudo no período
              </div>
            )}
          </div>
        </div>

        {/* Questions by Subject */}
        <div className={cardClass}>
          <h3 className={`text-lg font-bold mb-6 ${isLight ? 'text-zinc-900' : 'text-white'}`}>Questões por Matéria</h3>
          <div className="h-[300px] w-full">
            {questionsBySubject.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={questionsBySubject} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke={isLight ? '#e4e4e7' : '#27272a'} horizontal={true} vertical={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 10, fill: isLight ? '#71717a' : '#a1a1aa' }} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ backgroundColor: isLight ? '#fff' : '#18181b', border: 'none', borderRadius: '12px' }}
                  />
                  <Legend />
                  <Bar dataKey="correct" name="Acertos" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="incorrect" name="Erros" stackId="a" fill="#ef4444" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-500 text-sm italic">
                Nenhum registro de questões no período
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Table */}
      <div className={cardClass}>
        <div className="flex items-center justify-between mb-6">
          <h3 className={`text-lg font-bold ${isLight ? 'text-zinc-900' : 'text-white'}`}>Detalhamento por Matéria</h3>
          <button className="flex items-center gap-2 text-xs font-bold text-zinc-500 hover:text-zinc-300 transition-colors">
            <Download size={14} />
            Exportar CSV
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="pb-4 text-xs font-bold uppercase tracking-wider text-zinc-500">Matéria</th>
                <th className="pb-4 text-xs font-bold uppercase tracking-wider text-zinc-500">Tempo</th>
                <th className="pb-4 text-xs font-bold uppercase tracking-wider text-zinc-500">Questões</th>
                <th className="pb-4 text-xs font-bold uppercase tracking-wider text-zinc-500">Desempenho</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {state.subjects.map(subject => {
                const subLogs = filteredLogs.filter(l => l.subject === subject);
                const subQLogs = filteredQuestionLogs.filter(l => l.subject === subject);
                
                const time = subLogs.reduce((acc, l) => acc + l.duration, 0);
                const qTotal = subQLogs.reduce((acc, l) => acc + (l.correct + l.incorrect), 0);
                const qCorrect = subQLogs.reduce((acc, l) => acc + l.correct, 0);
                
                if (time === 0 && qTotal === 0) return null;

                return (
                  <tr key={subject} className="group hover:bg-white/5 transition-colors">
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: state.subjectColors[subject] || '#52525b' }} />
                        <span className={`text-sm font-bold ${isLight ? 'text-zinc-900' : 'text-white'}`}>{subject}</span>
                      </div>
                    </td>
                    <td className="py-4 text-sm text-zinc-400">{formatTimeShort(time)}</td>
                    <td className="py-4 text-sm text-zinc-400">{qTotal}</td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden max-w-[100px]">
                          <div 
                            className="h-full bg-green-500" 
                            style={{ width: `${qTotal > 0 ? (qCorrect / qTotal) * 100 : 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-zinc-500">
                          {qTotal > 0 ? Math.round((qCorrect / qTotal) * 100) : 0}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default React.memo(CustomStatsView);
