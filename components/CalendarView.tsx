
import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, X, Clock, Zap, BookOpen, Trash2 } from 'lucide-react';
import { StudyLog } from '../types';
import { formatTimeShort, toLocalISO } from '../utils';

interface CalendarViewProps {
  logs: StudyLog[];
  onDeleteLog: (id: number) => void;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
  isMinimalist?: boolean;
}

const CalendarView: React.FC<CalendarViewProps> = React.memo(({ logs, onDeleteLog, theme = 'dark', t, primaryColor = 'indigo', isMinimalist }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const isLight = theme === 'light';
  const isMin = isMinimalist;

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const date = new Date(year, month, 1);
    const days = [];
    
    // 0 = Sunday, 1 = Monday, ...
    const firstDay = date.getDay();
    // Start week on Sunday: No offset needed (Sunday is index 0)
    const firstDayIndex = firstDay;
    
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(null);
    }

    while (date.getMonth() === month) {
      days.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    
    return days;
  }, [currentDate]);

  // Calculate total hours for the *current displayed month*
  const totalMonthDuration = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const logsInMonth = logs.filter(l => {
      const d = new Date(l.date);
      return d.getFullYear() === year && d.getMonth() === month;
    });

    return logsInMonth.reduce((acc, l) => acc + l.duration, 0);
  }, [logs, currentDate]);

  const monthName = currentDate.toLocaleString(t.locale, { month: 'long' });
  const yearValue = currentDate.getFullYear();

  const changeMonth = (offset: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1));
  };

  const getLogsForDate = (date: Date) => {
    const dateStr = toLocalISO(date);
    return logs.filter(log => {
      const logLocalDate = toLocalISO(new Date(log.date));
      return logLocalDate === dateStr;
    });
  };

  const selectedDayLogs = useMemo(() => {
    return selectedDate ? getLogsForDate(selectedDate) : [];
  }, [selectedDate, logs]);

  const weekDays = useMemo(() => {
    // Jan 3, 2021 was a Sunday. Starting here ensures the labels start with Sunday.
    const baseDate = new Date(2021, 0, 3); 
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      return d.toLocaleDateString(t.locale, { weekday: 'short' });
    });
  }, [t.locale]);

  return (
    <div className="space-y-8 animate-fade-in relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl shadow-lg ${isMin ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              <CalendarIcon size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>{t.historyTitle}</h1>
          </div>
          <p className={isLight ? 'text-zinc-500 font-bold' : 'text-zinc-500 font-medium'}>{t.historySubtitle}</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className={`flex items-center gap-4 p-2 rounded-2xl border ${isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
            <button 
              onClick={() => changeMonth(-1)}
              className={`p-2 rounded-xl transition-colors ${isLight ? 'hover:bg-zinc-200 text-zinc-500' : 'hover:bg-zinc-800 text-zinc-400 hover:text-white'}`}
            >
              <ChevronLeft size={20} />
            </button>
            <div className={`min-w-[140px] text-center font-bold text-lg capitalize ${isLight ? 'text-zinc-800' : 'text-white'}`}>
              {monthName} <span className={`${isLight ? 'text-zinc-400' : 'text-zinc-500'} font-medium`}>{yearValue}</span>
            </div>
            <button 
              onClick={() => changeMonth(1)}
              className={`p-2 rounded-xl transition-colors ${isLight ? 'hover:bg-zinc-200 text-zinc-500' : 'hover:bg-zinc-800 text-zinc-400 hover:text-white'}`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
          
          {/* Minimalist Monthly Total */}
          <div className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${
            isMinimalist
                ? (isLight ? 'text-black bg-zinc-200' : 'text-white bg-zinc-800')
                : (isLight ? `text-${primaryColor}-600 bg-${primaryColor}-50` : `text-${primaryColor}-400 bg-${primaryColor}-500/10`)
          }`}>
            Total do Mês: {formatTimeShort(totalMonthDuration)}
          </div>
        </div>
      </div>

      <div className={`rounded-[2rem] overflow-hidden shadow-2xl transition-all duration-500 border ${
        isLight ? 'bg-white border-zinc-100' : (isMinimalist ? 'bg-zinc-900 border-zinc-800' : 'glass-panel')
      }`}>
        <div className={`grid grid-cols-7 border-b ${isLight ? 'border-zinc-100 bg-zinc-50/50' : 'border-zinc-800/50 bg-zinc-900/30'}`}>
          {weekDays.map(day => (
            <div key={day} className={`py-4 text-center text-xs font-bold uppercase tracking-widest border-r last:border-r-0 ${
              isLight ? 'text-zinc-400 border-zinc-100' : 'text-zinc-500 border-zinc-800/50'
            }`}>
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7">
          {daysInMonth.map((date, index) => {
            if (!date) return <div key={`empty-${index}`} className={`aspect-square border-r border-b ${isLight ? 'bg-zinc-50/20 border-zinc-100' : 'bg-zinc-950/20 border-zinc-800/50'}`} />;
            
            const dayLogs = getLogsForDate(date);
            const isToday = toLocalISO(new Date()) === toLocalISO(date);
            const hasActivity = dayLogs.length > 0;
            
            const uniqueSubjects = Array.from(new Set(dayLogs.map(l => l.subject)));
            const totalDuration = dayLogs.reduce((acc, curr) => acc + curr.duration, 0);

            // Activity Background Calculation
            let bgClass = '';
            if (isToday) {
                bgClass = isMinimalist 
                    ? (isLight ? 'bg-zinc-200' : 'bg-zinc-800') 
                    : (isLight ? `bg-${primaryColor}-50` : `bg-${primaryColor}-600/5`);
            } else if (hasActivity) {
                // Opacity based activity for minimalist
                if (isMinimalist) {
                    if (totalDuration > 18000) bgClass = isLight ? 'bg-zinc-400' : 'bg-zinc-600'; // > 5h
                    else if (totalDuration > 7200) bgClass = isLight ? 'bg-zinc-200' : 'bg-zinc-800'; // > 2h
                    else bgClass = isLight ? 'bg-zinc-100' : 'bg-zinc-900'; // Light activity
                } else {
                    bgClass = isLight ? 'hover:bg-zinc-50' : 'hover:bg-zinc-800/20';
                }
            } else {
                bgClass = isLight ? 'hover:bg-zinc-50' : 'hover:bg-zinc-800/20';
            }

            return (
              <button 
                key={date.toISOString()} 
                onClick={() => setSelectedDate(date)}
                className={`
                  aspect-square border-r border-b p-2 md:p-3 relative group transition-all flex flex-col gap-1 text-left outline-none
                  ${isLight ? 'border-zinc-100' : 'border-zinc-800/50'}
                  ${bgClass}
                  ${hasActivity ? 'cursor-pointer' : 'cursor-default'}
                `}
              >
                <div className="flex justify-between items-start w-full">
                  <span className={`
                    text-xs font-bold w-6 h-6 flex items-center justify-center rounded-lg transition-transform group-hover:scale-110
                    ${isToday 
                        ? (isMinimalist 
                            ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
                            : `bg-${primaryColor}-600 text-white shadow-lg`)
                        : (isLight ? 'text-zinc-400' : 'text-zinc-400')
                    }
                  `}>
                    {date.getDate()}
                  </span>
                  {hasActivity && (
                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                        isMinimalist 
                            ? (isLight ? 'text-black border-black bg-white' : 'text-white border-white bg-black')
                            : `text-${primaryColor}-400 bg-${primaryColor}-500/10 border-${primaryColor}-500/20`
                    }`}>
                      {formatTimeShort(totalDuration)}
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-col gap-1 overflow-hidden w-full">
                  {uniqueSubjects.slice(0, 2).map(sub => (
                    <div key={sub} className={`text-[9px] md:text-[10px] font-medium border px-1.5 py-0.5 rounded truncate ${
                      isLight ? 'text-zinc-600 bg-zinc-50 border-zinc-200/50' : 'text-zinc-300 bg-zinc-800/50 border-zinc-700/50'
                    }`}>
                      {sub}
                    </div>
                  ))}
                  {uniqueSubjects.length > 2 && (
                    <div className={`text-[9px] italic px-1 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                      + {uniqueSubjects.length - 2} {t.locale === 'pt-BR' ? 'mais' : 'more'}
                    </div>
                  )}
                </div>

                {hasActivity && !isMinimalist && (
                  <div className={`absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-${primaryColor}-500 shadow-[0_0_8px_rgba(99,102,241,0.5)] transition-all group-hover:scale-150`} />
                )}
              </button>
            );
          })}
        </div>
      </div>
      
      <div className="flex gap-6 flex-wrap">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : `bg-${primaryColor}-600`}`}></div>
          <span className={`text-xs ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{t.todayLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${isMinimalist ? (isLight ? 'bg-zinc-400' : 'bg-zinc-600') : `bg-${primaryColor}-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]`}`}></div>
          <span className={`text-xs ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{t.activityLabel}</span>
        </div>
      </div>

      {/* Modal de Detalhes do Dia */}
      {selectedDate && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedDate(null)}
          />
          <div className={`relative w-full max-w-xl max-h-[80vh] overflow-hidden rounded-[2.5rem] shadow-2xl border flex flex-col animate-slide-in ${
            isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-white'
          }`}>
            <div className={`p-6 border-b flex items-center justify-between ${isLight ? 'bg-zinc-50' : 'bg-zinc-900/50'}`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl text-white shadow-lg ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white text-black') : `bg-${primaryColor}-600`}`}>
                  <CalendarIcon size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black capitalize">
                    {selectedDate.toLocaleDateString(t.locale, { weekday: 'long' })}
                  </h3>
                  <p className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                    {selectedDate.toLocaleDateString(t.locale, { day: '2-digit', month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedDate(null)}
                className={`p-2 rounded-xl transition-all ${isLight ? 'hover:bg-zinc-200 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500 hover:text-white'}`}
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
              {selectedDayLogs.length > 0 ? (
                <div className="space-y-4">
                  {selectedDayLogs.map((log) => (
                    <div 
                      key={log.id} 
                      className={`p-5 rounded-[1.5rem] border transition-all hover:scale-[1.01] flex flex-col gap-3 group ${
                        isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/40 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isLight ? 'bg-white border border-zinc-200' : 'bg-zinc-800'}`}>
                            {log.type === 'Pomodoro' ? <Zap size={18} className="text-amber-500" /> : <Clock size={18} className={`text-${primaryColor}-500`} />}
                          </div>
                          <div>
                            <h4 className="font-bold text-sm">{log.subject}</h4>
                            <p className={`text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                              {log.type} • {new Date(log.date).toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`text-sm font-black font-mono ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-600`}`}>
                            {formatTimeShort(log.duration)}
                          </span>
                          <button 
                            onClick={() => onDeleteLog(log.id)}
                            className="p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            title="Excluir Registro"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      
                      {log.topic && (
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-bold w-fit ${isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-950/40 text-zinc-400'}`}>
                          <BookOpen size={12} className="text-zinc-500" />
                          {log.topic}
                        </div>
                      )}
                    </div>
                  ))}
                  
                  <div className={`mt-6 pt-6 border-t flex justify-between items-center ${isLight ? 'border-zinc-200' : 'border-zinc-800'}`}>
                    <span className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Total do Dia</span>
                    <span className={`text-xl font-black font-mono ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-600`}`}>
                      {formatTimeShort(selectedDayLogs.reduce((acc, curr) => acc + curr.duration, 0))}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center opacity-40 gap-4">
                  <Clock size={48} className="text-zinc-600" />
                  <p className="font-bold text-xs uppercase tracking-widest">{t.noActivityToday}</p>
                </div>
              )}
            </div>
            
            <div className={`p-6 border-t ${isLight ? 'bg-zinc-50' : 'bg-zinc-950'}`}>
               <button 
                onClick={() => setSelectedDate(null)}
                className={`w-full py-4 text-white font-black rounded-2xl shadow-lg transition-all active:scale-95 text-sm uppercase tracking-widest ${isMinimalist ? (isLight ? 'bg-black hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200') : `bg-${primaryColor}-600 hover:bg-${primaryColor}-500`}`}
               >
                 {t.save.toUpperCase()}
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default CalendarView;
