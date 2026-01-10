
import React, { useState, useMemo } from 'react';
import { Plus, Minus, CheckCircle, XCircle, BarChart3, CheckSquare, ChevronDown, ChevronRight, BookOpen, Settings, Save, X, Trash2 } from 'lucide-react';
import { QuestionData, QuestionLog, TopicMetadata } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface QuestionTrackerProps {
  subjects: string[];
  questions: Record<string, QuestionData>;
  topics: Record<string, string[]>;
  topicMetadata: Record<string, Record<string, TopicMetadata>>;
  questionLogs: QuestionLog[];
  subjectColors: Record<string, string>;
  onUpdate: (subject: string, data: QuestionData, logChange: { correct: number, incorrect: number }) => void;
  onUpdateTopicMetadata: (subject: string, topic: string, meta: TopicMetadata) => void;
  onRenameTopic: (subject: string, oldName: string, newName: string) => void;
  onDeleteSubject: (subject: string) => void;
  theme?: 'dark' | 'light';
  t: any;
}

const STUDY_ONLY_SUBJECTS = ['Inglês', 'Programação', 'Banco de Dados'];
type TimeFilter = 'day' | 'week' | 'month' | 'year';

interface ChartDataItem {
  name: string;
  fullDate: string;
  count: number;
  subjects: Record<string, number>;
}

// ... CustomTooltip Component (Same as before) ...
const CustomTooltip = ({ active, payload, label, isLight, t, subjectColors }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const subjects = Object.entries(data.subjects || {})
      .filter(([_, count]) => (count as number) > 0)
      .sort((a, b) => (b[1] as number) - (a[1] as number));

    if (subjects.length === 0 && data.count === 0) return null;

    return (
      <div className={`p-4 rounded-2xl border shadow-2xl backdrop-blur-md transition-all ${
        isLight ? 'bg-white/95 border-zinc-200' : 'bg-zinc-950/90 border-zinc-800'
      }`}>
        <p className={`text-sm font-black mb-3 border-b pb-2 ${isLight ? 'text-zinc-900 border-zinc-100' : 'text-white border-zinc-800'}`}>
          {label}
        </p>
        <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-2">
          {subjects.length > 0 ? subjects.map(([name, count], index) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div 
                  className="w-1.5 h-1.5 rounded-full" 
                  style={{ backgroundColor: subjectColors[name] || '#6366f1' }} 
                />
                <span className={`text-[11px] font-bold truncate max-w-[120px] ${isLight ? 'text-zinc-600' : 'text-zinc-300'}`}>
                  {name}
                </span>
              </div>
              <span className={`text-[11px] font-mono font-black ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`}>
                {count as number}
              </span>
            </div>
          )) : (
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Nenhum dado</p>
          )}
        </div>
      </div>
    );
  }
  return null;
};

const QuestionTracker: React.FC<QuestionTrackerProps> = ({ subjects, questions, topics, topicMetadata, questionLogs, subjectColors, onUpdate, onUpdateTopicMetadata, onRenameTopic, onDeleteSubject, theme = 'dark', t }) => {
  const [filter, setFilter] = useState<TimeFilter>('day');
  const [activePoint, setActivePoint] = useState<ChartDataItem | null>(null);
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  
  // Topic Edit Modal State
  const [editingTopic, setEditingTopic] = useState<{subject: string, name: string} | null>(null);
  const [topicNewName, setTopicNewName] = useState('');
  const [topicNotes, setTopicNotes] = useState('');
  
  const isLight = theme === 'light';
  const activeSubjects = subjects.filter(s => !STUDY_ONLY_SUBJECTS.includes(s));

  const toggleExpand = (sub: string) => {
    setExpandedSubjects(prev => ({ ...prev, [sub]: !prev[sub] }));
  };

  const handleUpdate = (subject: string, topicName: string, type: 'correct' | 'incorrect', delta: number) => {
    const current = questions[subject] || { correct: 0, incorrect: 0 };
    const newValue = Math.max(0, current[type] + delta);
    const logChange = {
      correct: type === 'correct' ? delta : 0,
      incorrect: type === 'incorrect' ? delta : 0,
      topic: topicName
    };
    onUpdate(subject, { ...current, [type]: newValue }, logChange);
  };

  const openTopicEditor = (subject: string, topicName: string) => {
    setEditingTopic({ subject, name: topicName });
    setTopicNewName(topicName);
    setTopicNotes(topicMetadata[subject]?.[topicName]?.notes || '');
  };

  const saveTopicChanges = () => {
    if (!editingTopic) return;
    
    // Save Notes
    onUpdateTopicMetadata(editingTopic.subject, editingTopic.name, { notes: topicNotes });
    
    // Rename if changed
    if (topicNewName.trim() && topicNewName !== editingTopic.name) {
      onRenameTopic(editingTopic.subject, editingTopic.name, topicNewName);
    }
    
    setEditingTopic(null);
  };

  // ... Chart Data Logic ...
  const chartData: ChartDataItem[] = useMemo(() => {
    const now = new Date();
    const dataMap: Record<string, number> = {};
    const labelMap: Record<string, string> = {};
    const subjectDataMap: Record<string, Record<string, number>> = {};
    const order: string[] = [];
    
    if (filter === 'day') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toISOString().split('T')[0];
        dataMap[key] = 0;
        subjectDataMap[key] = {};
        labelMap[key] = d.toLocaleDateString(t.locale, { weekday: 'short' });
        order.push(key);
      }
    } else if (filter === 'week') {
      for (let i = 3; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - (i * 7));
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.setDate(diff));
        const key = monday.toISOString().split('T')[0];
        dataMap[key] = 0;
        subjectDataMap[key] = {};
        labelMap[key] = `${monday.getDate()}/${monday.getMonth() + 1}`;
        order.push(key);
      }
    } else if (filter === 'month') {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now);
        d.setMonth(now.getMonth() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        dataMap[key] = 0;
        subjectDataMap[key] = {};
        labelMap[key] = d.toLocaleDateString(t.locale, { month: 'short' });
        order.push(key);
      }
    } else if (filter === 'year') {
      const startYear = 2026;
      const currentYear = new Date().getFullYear();
      const endYear = Math.max(startYear, currentYear);
      for (let y = startYear; y <= endYear; y++) {
        const key = y.toString();
        dataMap[key] = 0;
        subjectDataMap[key] = {};
        labelMap[key] = key;
        order.push(key);
      }
    }

    questionLogs.forEach(log => {
      if (STUDY_ONLY_SUBJECTS.includes(log.subject)) return;
      const logDate = new Date(log.date);
      let key = '';
      if (filter === 'year') key = logDate.getFullYear().toString();
      else if (filter === 'month') key = `${logDate.getFullYear()}-${String(logDate.getMonth() + 1).padStart(2, '0')}`;
      else if (filter === 'week') {
        const d = new Date(logDate);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(d.setDate(diff));
        key = monday.toISOString().split('T')[0];
      } else key = logDate.toISOString().split('T')[0];

      if (dataMap[key] !== undefined) {
        const totalInLog = Math.max(0, log.correct) + Math.max(0, log.incorrect);
        dataMap[key] += totalInLog;
        if (!subjectDataMap[key][log.subject]) subjectDataMap[key][log.subject] = 0;
        subjectDataMap[key][log.subject] += totalInLog;
      }
    });

    return order.map(key => ({
      name: labelMap[key],
      fullDate: key,
      count: dataMap[key],
      subjects: subjectDataMap[key]
    }));
  }, [questionLogs, filter, t.locale]);

  const totalInPeriod = useMemo(() => chartData.reduce((acc, curr) => acc + curr.count, 0), [chartData]);

  return (
    <div className="space-y-8 animate-fade-in pb-20 relative">
      {/* Header and Chart (Keep same logic) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-600/20">
              <CheckSquare size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.questionTrackerTitle}</h1>
          </div>
          <p className={isLight ? 'text-slate-500 font-medium' : 'text-zinc-500 font-medium'}>{t.questionTrackerSubtitle}</p>
        </div>
        <div className={`flex p-1 rounded-xl border ${isLight ? 'bg-slate-100 border-slate-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
          {(['day', 'week', 'month', 'year'] as TimeFilter[]).map((f) => (
            <button key={f} onClick={() => { setFilter(f); setActivePoint(null); }} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wider ${filter === f ? 'bg-indigo-600 text-white shadow-lg' : isLight ? 'text-slate-50 hover:text-slate-700' : 'text-zinc-500 hover:text-zinc-300'}`}>{f === 'day' ? t.day : f === 'week' ? t.week : f === 'month' ? t.month : t.year}</button>
          ))}
        </div>
      </div>

      <div className={`p-8 rounded-[2.5rem] shadow-2xl overflow-hidden relative transition-all duration-500 ${isLight ? 'bg-white border border-slate-100' : 'glass-panel'}`}>
        <div className={`absolute top-0 right-0 p-8 opacity-5 ${isLight ? 'text-slate-900' : 'text-white'}`}><BarChart3 size={120} /></div>
        <div className="flex flex-col md:flex-row justify-between items-start mb-8 relative z-10 gap-4">
          <h3 className={`text-lg font-bold flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}><BarChart3 size={20} className="text-indigo-500" /> {t.resolvedVolume}</h3>
          <div className="text-right"><span className={`text-[10px] font-black uppercase tracking-widest block ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Total Geral no Período</span><span className={`text-2xl font-black font-mono ${isLight ? 'text-indigo-600' : 'text-white'}`}>{totalInPeriod}</span></div>
        </div>
        <div className="h-[250px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} onMouseMove={(d) => d.activePayload && setActivePoint(d.activePayload[0].payload)} onMouseLeave={() => setActivePoint(null)} style={{ cursor: 'crosshair' }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#f1f5f9" : "#27272a"} vertical={false} />
                <XAxis dataKey="name" stroke={isLight ? "#94a3b8" : "#52525b"} fontSize={10} tickLine={false} axisLine={false} dy={10} className="capitalize" />
                <YAxis hide />
                <Tooltip cursor={{ fill: isLight ? 'rgba(0,0,0,0.02)' : 'rgba(255,255,255,0.03)' }} content={<CustomTooltip isLight={isLight} t={t} subjectColors={subjectColors} />} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={filter === 'day' ? 40 : 60}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.count > 0 ? (activePoint?.fullDate === entry.fullDate ? '#818cf8' : '#6366f1') : (isLight ? '#f1f5f9' : '#18181b')} className="transition-all duration-300" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className={`h-full flex flex-col items-center justify-center italic gap-2 ${isLight ? 'text-slate-400' : 'text-zinc-600'}`}><p>{t.noDataChart}</p></div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {activeSubjects.map(subject => {
          const data = questions[subject] || { correct: 0, incorrect: 0 };
          const total = data.correct + data.incorrect;
          const hitRateValue = total > 0 ? (data.correct / total) * 100 : 0;
          const isExpanded = expandedSubjects[subject];
          const subTopics = topics[subject] || [];
          
          let colorClass = isLight ? "text-slate-400" : "text-zinc-400";
          if (total > 0) {
            if (hitRateValue >= 75) colorClass = "text-emerald-500";
            else if (hitRateValue >= 50) colorClass = "text-yellow-500";
            else colorClass = "text-rose-500";
          }

          return (
            <div key={subject} className={`rounded-[2rem] border overflow-hidden transition-all duration-500 ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
              <div className={`w-full flex items-center justify-between group hover:bg-zinc-500/5 transition-colors`}>
                 <button onClick={() => toggleExpand(subject)} className="flex-1 p-6 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-zinc-500/10 flex items-center justify-center">
                       {isExpanded ? <ChevronDown size={20} className={isLight ? 'text-zinc-600' : 'text-zinc-400'} /> : <ChevronRight size={20} className={isLight ? 'text-zinc-400' : 'text-zinc-600'} />}
                    </div>
                    <div className="text-left">
                       <h3 className={`font-bold text-lg ${isLight ? 'text-slate-800' : 'text-zinc-100'}`}>{subject}</h3>
                       <p className={`text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>{subTopics.length} Assuntos • {total} Questões</p>
                    </div>
                 </button>
                 <div className="flex items-center gap-4 pr-6">
                    <div className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-tighter border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-zinc-900 border-zinc-800'} ${colorClass}`}>
                      {hitRateValue.toFixed(0)}% {t.hitRate}
                    </div>
                    <button 
                      onClick={() => onDeleteSubject(subject)}
                      className="p-2 text-zinc-500 hover:text-rose-500 transition-colors rounded-lg hover:bg-rose-500/10"
                      title="Excluir Disciplina"
                    >
                      <Trash2 size={18} />
                    </button>
                 </div>
              </div>

              {isExpanded && (
                <div className={`border-t ${isLight ? 'border-zinc-100 bg-zinc-50/50' : 'border-zinc-800/50 bg-zinc-900/20'}`}>
                   {subTopics.length > 0 ? (
                     <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {subTopics.map(topic => {
                           // Calcula estatísticas por tópico com base nos logs
                           const topicLogs = questionLogs.filter(l => l.subject === subject && l.topic === topic);
                           const tCorrect = topicLogs.reduce((a, b) => a + b.correct, 0);
                           const tIncorrect = topicLogs.reduce((a, b) => a + b.incorrect, 0);
                           const tTotal = tCorrect + tIncorrect;
                           const tPercent = tTotal > 0 ? (tCorrect / tTotal) * 100 : 0;
                           
                           let tColor = "text-zinc-500";
                           if (tTotal > 0) {
                             if (tPercent >= 75) tColor = "text-emerald-500";
                             else if (tPercent >= 50) tColor = "text-yellow-500";
                             else tColor = "text-rose-500";
                           }

                           return (
                             <div key={topic} className={`p-4 rounded-xl border flex flex-col gap-3 ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3 overflow-hidden">
                                     <BookOpen size={14} className="text-zinc-500 shrink-0" />
                                     <span className={`text-sm font-bold truncate ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>{topic}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className={`text-[10px] font-black font-mono ${tColor}`}>
                                      {tPercent.toFixed(0)}%
                                    </span>
                                    <button 
                                      onClick={() => openTopicEditor(subject, topic)}
                                      className={`p-1.5 rounded-lg transition-all ${isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'}`}
                                    >
                                      <Settings size={14} />
                                    </button>
                                  </div>
                                </div>
                                
                                <div className="flex items-center justify-between pt-2 border-t border-dashed border-zinc-500/20">
                                  <div className="flex gap-2">
                                    <button onClick={() => handleUpdate(subject, topic, 'correct', 1)} className="p-2 bg-emerald-600/10 hover:bg-emerald-600 text-emerald-500 hover:text-white rounded-lg transition-all" title="Acerto"><Plus size={14} /> <span className="text-[10px] font-black ml-1">C</span></button>
                                    <button onClick={() => handleUpdate(subject, topic, 'incorrect', 1)} className="p-2 bg-rose-600/10 hover:bg-rose-600 text-rose-500 hover:text-white rounded-lg transition-all" title="Erro"><Plus size={14} /> <span className="text-[10px] font-black ml-1">E</span></button>
                                  </div>
                                  <span className={`text-[9px] font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>{tTotal} total</span>
                                </div>
                             </div>
                           );
                        })}
                     </div>
                   ) : (
                     <div className="p-8 text-center opacity-40"><p className="text-xs font-bold uppercase tracking-widest">Nenhum assunto cadastrado.</p></div>
                   )}
                   <div className="p-4 border-t border-zinc-800/30 flex justify-center gap-4"><span className="text-[10px] font-black uppercase tracking-widest self-center text-zinc-500">Adicionar à Geral:</span><button onClick={() => handleUpdate(subject, 'Geral', 'correct', 1)} className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase shadow-lg shadow-emerald-600/20 hover:scale-105 transition-transform">+1 Acerto</button><button onClick={() => handleUpdate(subject, 'Geral', 'incorrect', 1)} className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-black uppercase shadow-lg shadow-rose-600/20 hover:scale-105 transition-transform">+1 Erro</button></div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal de Edição de Tópico */}
      {editingTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-lg rounded-[2rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            <div className="flex justify-between items-center">
              <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Detalhes do Tópico</h3>
              <button onClick={() => setEditingTopic(null)} className={`p-2 rounded-full hover:bg-zinc-800 transition-colors ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500'}`}><X size={20} /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Nome do Assunto</label>
                <input 
                  value={topicNewName}
                  onChange={(e) => setTopicNewName(e.target.value)}
                  className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500 text-zinc-800' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500 text-white'}`}
                />
              </div>

              <div>
                <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Anotações Pertinentes</label>
                <textarea 
                  value={topicNotes}
                  onChange={(e) => setTopicNotes(e.target.value)}
                  placeholder="Fórmulas, conceitos chave, macetes..."
                  className={`w-full p-4 h-40 rounded-xl font-medium outline-none border resize-none ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500 text-zinc-700' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500 text-zinc-300'}`}
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button onClick={() => setEditingTopic(null)} className={`flex-1 py-4 rounded-xl font-bold border transition-all ${isLight ? 'border-zinc-200 text-zinc-500 hover:bg-zinc-50' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-900'}`}>Cancelar</button>
              <button onClick={saveTopicChanges} className="flex-1 py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-500 transition-all flex items-center justify-center gap-2"><Save size={18} /> Salvar Alterações</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionTracker;
