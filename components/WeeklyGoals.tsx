
import React, { useState } from 'react';
import { Target, ListTodo, Plus, CheckCircle2, Circle, Trash2, CalendarRange, TrendingUp, Tag, X } from 'lucide-react';
import { StudyLog, MetaTarefa } from '../types';
import { formatTimeShort, toLocalISO, getStartOfWeekISO } from '../utils';

interface WeeklyGoalsProps {
  subjects: string[];
  logs: StudyLog[];
  goals: Record<string, number>;
  onSetGoal: (subject: string, hours: number) => void;
  metas: MetaTarefa[];
  metasMensais: MetaTarefa[]; 
  onAddMeta: (text: string, subject?: string) => void;
  onToggleMeta: (id: string) => void;
  onDeleteMeta: (id: string) => void;
  onAddMetaMensal: (text: string, subject?: string) => void;
  onToggleMetaMensal: (id: string) => void;
  onDeleteMetaMensal: (id: string) => void;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
  isMinimalist?: boolean;
  subjectColors?: Record<string, string>;
}

const WeeklyGoals: React.FC<WeeklyGoalsProps> = React.memo(({ 
  subjects, logs, goals, onSetGoal, 
  metas = [], metasMensais = [], 
  onAddMeta, onToggleMeta, onDeleteMeta,
  onAddMetaMensal, onToggleMetaMensal, onDeleteMetaMensal,
  theme = 'dark', t, primaryColor = 'indigo', isMinimalist,
  subjectColors = {}
}) => {
  const isLight = theme === 'light';
  const isMin = isMinimalist; 
  
  // Weekly States
  const [newMeta, setNewMeta] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [showSubjectSelector, setShowSubjectSelector] = useState(false);

  // Monthly States
  const [newMetaMensal, setNewMetaMensal] = useState('');
  const [selectedSubjectMensal, setSelectedSubjectMensal] = useState<string | null>(null);
  const [showSubjectSelectorMensal, setShowSubjectSelectorMensal] = useState(false);

  // Use centralized Sunday-start logic
  const startOfWeek = getStartOfWeekISO();
  const logsThisWeek = logs.filter(l => toLocalISO(new Date(l.date)) >= startOfWeek);

  const totalGoalHours = (Object.values(goals) as number[]).reduce((a, b) => a + b, 0);
  const totalStudiedHours = logsThisWeek.reduce((a, b) => a + b.duration, 0) / 3600;
  const totalPercent = totalGoalHours > 0 ? (totalStudiedHours / totalGoalHours) * 100 : 0;

  const handleAddWeekly = () => {
    if (!newMeta.trim()) return;
    onAddMeta(newMeta, selectedSubject || undefined);
    setNewMeta('');
    setSelectedSubject(null);
    setShowSubjectSelector(false);
  };

  const handleAddMonthly = () => {
    if (!newMetaMensal.trim()) return;
    onAddMetaMensal(newMetaMensal, selectedSubjectMensal || undefined);
    setNewMetaMensal('');
    setSelectedSubjectMensal(null);
    setShowSubjectSelectorMensal(false);
  };

  // Helper to render the minimalist pill
  const SubjectPill = ({ subject, onDelete }: { subject: string, onDelete?: () => void }) => {
    const color = subjectColors[subject] || (isLight ? '#e4e4e7' : '#27272a');
    
    return (
      <span 
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider text-white shadow-sm`}
        style={{ backgroundColor: color }}
      >
        {subject}
        {onDelete && <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="ml-1 opacity-60 hover:opacity-100"><X size={10}/></button>}
      </span>
    );
  };

  const renderGoalSection = (
    title: string, 
    items: MetaTarefa[], 
    inputValue: string, 
    setInputValue: (val: string) => void,
    onAdd: () => void,
    onToggle: (id: string) => void,
    onDelete: (id: string) => void,
    icon: React.ReactNode,
    colorClass: string,
    progressBarColor: string,
    // Params for Tag System
    currentSubject?: string | null,
    setCurrentSubject?: (s: string | null) => void,
    showSelector?: boolean,
    setShowSelector?: (b: boolean) => void
  ) => {
    const tasksTotal = items.length;
    const tasksDone = items.filter(m => m.concluido).length;
    const tasksProgress = tasksTotal > 0 ? (tasksDone / tasksTotal) * 100 : 0;
    
    // Minimalist Overrides
    const displayColorClass = isMinimalist ? 'zinc' : colorClass;
    const displayProgressBarColor = isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : progressBarColor;
    const displayIconBg = isMinimalist 
        ? (isLight ? 'bg-zinc-100 text-black' : 'bg-zinc-800 text-white')
        : (isLight ? `bg-${colorClass}-50 text-${colorClass}-600` : `bg-${colorClass}-500/10 text-${colorClass}-400`);
    const displayTextColor = isMinimalist
        ? (isLight ? 'text-black' : 'text-white')
        : (isLight ? `text-${colorClass}-600` : `text-${colorClass}-400`);

    const hasTagSystem = !!setCurrentSubject && !!setShowSelector;

    return (
      <div className={`p-8 rounded-[2.5rem] border shadow-xl flex flex-col h-full transition-all duration-500 ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex justify-between items-start">
             <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${displayIconBg}`}>
                  {icon}
                </div>
                <div>
                  <h3 className={`text-lg font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>{title}</h3>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{tasksDone} de {tasksTotal} concluídos</p>
                </div>
             </div>
             <span className={`text-xs font-black ${displayTextColor}`}>{tasksProgress.toFixed(0)}%</span>
          </div>
          
          <div className={`w-full h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-800'}`}>
             <div 
               className={`h-full transition-all duration-1000 ease-out ${displayProgressBarColor}`}
               style={{ width: `${tasksProgress}%` }}
             />
          </div>
        </div>

        <div className="space-y-3 mb-8 flex-1 overflow-y-auto custom-scrollbar min-h-[150px]">
          {items.length > 0 ? items.map(meta => (
            <div key={meta.id} className={`group flex items-center justify-between p-4 rounded-2xl border transition-all ${
              meta.concluido 
                ? (isMinimalist 
                    ? (isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800 opacity-60')
                    : (isLight ? `bg-${colorClass}-50/50 border-${colorClass}-100` : `bg-${colorClass}-500/5 border-${colorClass}-500/10 opacity-60`))
                : (isLight ? 'bg-white border-zinc-100 hover:border-zinc-300' : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700')
            }`}>
              <button 
                onClick={() => onToggle(meta.id)}
                className="flex items-center gap-4 flex-1 text-left"
              >
                <div className={`transition-transform shrink-0 ${
                    meta.concluido 
                        ? `scale-110 ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${colorClass}-500`}` 
                        : (isLight ? 'text-zinc-300' : 'text-zinc-600 group-hover:text-zinc-400')
                }`}>
                  {meta.concluido ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                </div>
                <div className="flex flex-col gap-1">
                    <span className={`text-xs md:text-sm font-bold transition-all ${
                        meta.concluido 
                            ? 'text-zinc-400 line-through decoration-2 decoration-zinc-300' 
                            : (isLight ? 'text-zinc-700' : 'text-zinc-200')
                    }`}>
                    {meta.texto}
                    </span>
                    {meta.subject && (
                        <div>
                            <SubjectPill subject={meta.subject} />
                        </div>
                    )}
                </div>
              </button>
              <button 
                onClick={() => onDelete(meta.id)}
                className="opacity-0 group-hover:opacity-100 p-2 text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-all"
              >
                <Trash2 size={16} />
              </button>
            </div>
          )) : (
            <div className="text-center py-10 opacity-40">
              <div className="mx-auto mb-2 text-zinc-500 flex justify-center">{icon}</div>
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Lista vazia.</p>
            </div>
          )}
        </div>

        <div className="relative">
            {hasTagSystem && showSelector && setCurrentSubject && setShowSelector && (
                <div className={`absolute bottom-full left-0 right-0 mb-2 p-2 rounded-2xl border shadow-xl flex gap-2 overflow-x-auto custom-scrollbar z-20 animate-slide-up ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                    {/* Botão Geral */}
                    <button 
                        onClick={() => { setCurrentSubject(currentSubject === 'Geral' ? null : 'Geral'); setShowSelector(false); }}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase whitespace-nowrap transition-all border ${
                            currentSubject === 'Geral'
                                ? (isMinimalist 
                                    ? (isLight ? 'bg-black text-white border-black' : 'bg-white text-black border-white') 
                                    : 'bg-zinc-600 text-white border-zinc-600')
                                : (isLight ? 'bg-zinc-50 text-zinc-500 border-zinc-100 hover:border-zinc-300' : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-500')
                        }`}
                    >
                        Geral
                    </button>
                    {subjects.map(sub => {
                        const subColor = subjectColors[sub] || (isLight ? '#6366f1' : '#4f46e5');
                        return (
                            <button 
                                key={sub}
                                onClick={() => { setCurrentSubject(sub === currentSubject ? null : sub); setShowSelector(false); }}
                                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase whitespace-nowrap transition-all border ${
                                    currentSubject === sub 
                                        ? 'text-white border-transparent shadow-sm' 
                                        : (isLight ? 'bg-zinc-50 text-zinc-500 border-zinc-100 hover:border-zinc-300' : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-500')
                                }`}
                                style={currentSubject === sub ? { backgroundColor: subColor } : {}}
                            >
                                {sub}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="flex gap-2 items-center">
            {hasTagSystem && setShowSelector && (
                <button 
                    onClick={() => setShowSelector(!showSelector)}
                    className={`p-3 rounded-xl transition-all border ${
                        currentSubject 
                            ? 'text-white border-transparent shadow-sm' 
                            : (isLight ? 'bg-white border-zinc-200 text-zinc-400 hover:text-zinc-600' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-zinc-300')
                    }`}
                    style={currentSubject && currentSubject !== 'Geral' ? { backgroundColor: subjectColors[currentSubject] || '#6366f1' } : (currentSubject === 'Geral' ? { backgroundColor: '#52525b' } : {})}
                    title="Adicionar Tag de Disciplina"
                >
                    <Tag size={16} />
                </button>
            )}
            
            <input 
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onAdd()}
                placeholder={currentSubject ? `Nova meta para ${currentSubject}...` : "Nova meta..."}
                className={`flex-1 px-4 py-3 rounded-xl border outline-none font-bold text-xs transition-all ${
                isLight 
                    ? `bg-zinc-50 border-zinc-200 text-zinc-900 focus:border-${primaryColor}-500 focus:bg-white` 
                    : `bg-zinc-900 border-zinc-800 text-white focus:border-${primaryColor}-500 focus:bg-zinc-900`
                }`}
            />
            <button 
                onClick={onAdd}
                disabled={!inputValue.trim()}
                className={`px-4 py-3 rounded-xl text-white shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                    isMinimalist 
                        ? (isLight ? 'bg-black hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
                        : `bg-${colorClass}-600 shadow-${colorClass}-600/20 hover:bg-${colorClass}-500`
                }`}
            >
                <Plus size={20} />
            </button>
            </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-12 animate-fade-in pb-20">
      
      {/* HEADER WITH TOTAL VISOR */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            {/* Header Icon - B/W in Minimalist */}
            <div className={`p-3 rounded-2xl shadow-lg ${isMin ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              <Target size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>Metas</h1>
          </div>
          <p className={isLight ? 'text-zinc-500 font-bold' : 'text-zinc-500 font-medium'}>Defina seus objetivos táticos e estratégicos.</p>
        </div>

        {/* Total Hours Visor */}
        <div className={`p-4 rounded-2xl border flex items-center gap-4 shadow-lg ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
           <div className={`p-2 rounded-xl ${isMin ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : (isLight ? 'bg-indigo-50 text-indigo-600' : 'bg-indigo-900/30 text-indigo-400')}`}>
              <TrendingUp size={20} />
           </div>
           <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-0.5">Meta Total Semanal</p>
              <div className="flex items-end gap-2">
                 <span className={`text-2xl font-black font-mono ${isLight ? 'text-zinc-800' : 'text-white'}`}>{totalGoalHours}h</span>
                 <span className={`text-xs font-bold mb-1 ${totalPercent >= 100 ? (isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500') : 'text-zinc-400'}`}>
                   ({totalStudiedHours.toFixed(1)}h feitos)
                 </span>
              </div>
           </div>
        </div>
      </div>

      {/* SECTION 1: CHECKLISTS SIDE-BY-SIDE */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {renderGoalSection(
            "Semanal", 
            metas, 
            newMeta, 
            setNewMeta, 
            handleAddWeekly, 
            onToggleMeta, 
            onDeleteMeta, 
            <ListTodo size={20} />, 
            "emerald",
            "bg-emerald-500",
            selectedSubject,
            setSelectedSubject,
            showSubjectSelector,
            setShowSubjectSelector
        )}
        {renderGoalSection(
            "Mensal", 
            metasMensais, 
            newMetaMensal, 
            setNewMetaMensal, 
            handleAddMonthly, 
            onToggleMetaMensal, 
            onDeleteMetaMensal, 
            <CalendarRange size={20} />, 
            primaryColor === 'indigo' ? 'indigo' : primaryColor,
            `bg-${primaryColor}-500`,
            selectedSubjectMensal,
            setSelectedSubjectMensal,
            showSubjectSelectorMensal,
            setShowSubjectSelectorMensal
        )}
      </div>

      {/* SECTION 2: METAS DE HORAS POR MATÉRIA */}
      <div>
        <h2 className={`text-xl font-black mb-6 px-2 ${isLight ? 'text-zinc-800' : 'text-white'}`}>Metas de Tempo (Horas Semanais)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {subjects.map(sub => {
            const durSec = logsThisWeek.filter(l => l.subject === sub).reduce((a, c) => a + c.duration, 0);
            const durHours = durSec / 3600;
            const goal = goals[sub] || 0;
            const pct = goal > 0 ? Math.min((durHours / goal) * 100, 100) : 0;

            return (
              <div key={sub} className={`p-6 rounded-3xl relative overflow-hidden group border transition-all duration-500 shadow-lg ${
                isLight ? 'bg-white border-zinc-100 shadow-zinc-200/40' : (isMinimalist ? 'bg-zinc-900 border-zinc-800' : 'glass-panel')
              }`}>
                <div className="flex justify-between items-center mb-6">
                  <span className={`font-bold text-lg truncate pr-2 ${isLight ? 'text-zinc-800' : 'text-zinc-100'}`}>{sub}</span>
                  <div className="flex items-center gap-2">
                    <input 
                      type="number" 
                      step="0.1" 
                      min="0"
                      value={goal} 
                      onChange={(e) => onSetGoal(sub, parseFloat(e.target.value) || 0)} 
                      className={`w-20 border rounded-xl px-3 py-1.5 text-center text-sm font-bold outline-none focus:border-${primaryColor}-500 transition-colors ${
                        isLight 
                            ? 'bg-zinc-50 border-zinc-200 text-zinc-900' 
                            : 'bg-zinc-950/50 border-zinc-700 text-white'
                      }`}
                    />
                    <span className={`text-xs font-bold uppercase ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>hrs</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className={`flex justify-between text-xs font-bold mb-1 ${isLight ? 'text-zinc-400' : 'text-zinc-400'}`}>
                    <span>{t.summary}</span>
                    <span className={isLight ? 'text-zinc-600' : 'text-zinc-200'}>{pct.toFixed(0)}%</span>
                  </div>
                  <div className={`h-3 rounded-full overflow-hidden shadow-inner ${isLight ? 'bg-zinc-100' : 'bg-zinc-900'}`}>
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${
                        isMinimalist
                            ? (isLight ? 'bg-black' : 'bg-white')
                            : (pct >= 100 ? 'bg-emerald-500' : `bg-${primaryColor}-600`)
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className={`flex justify-between text-[11px] font-bold tracking-tight pt-2 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                    <span>{formatTimeShort(durSec)}</span>
                    <span>{t.goals || 'Meta'}: {goal}h</span>
                  </div>
                </div>
              </div>
            );
          })}
          {subjects.length === 0 && (
            <div className={`col-span-full text-center py-20 rounded-3xl border ${isLight ? 'bg-white border-zinc-100 text-zinc-400' : 'glass-panel text-zinc-600'}`}>
              {t.addSubjectsStats || 'Adicione matérias para definir metas.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default WeeklyGoals;
