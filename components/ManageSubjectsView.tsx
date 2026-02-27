
import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Edit3, Check, BookOpen, ChevronDown, ChevronUp, Palette, Settings, Save, X, RefreshCw, BookCheck, Eye, EyeOff, MoreHorizontal, GripVertical } from 'lucide-react';
import { QuestionData, QuestionLog, TopicMetadata, RevisaoItem } from '../types';

interface ManageSubjectsViewProps {
  subjects: string[];
  hiddenSubjects: string[];
  topics: Record<string, string[]>;
  subjectColors: Record<string, string>;
  questions: Record<string, QuestionData>;
  questionLogs: QuestionLog[];
  topicMetadata: Record<string, Record<string, TopicMetadata>>;
  revisions: RevisaoItem[];
  onAddSubject: (name: string) => void;
  onDeleteSubject: (name: string) => void;
  onRenameSubject: (oldName: string, newName: string) => void;
  onSetColor: (subject: string, color: string) => void;
  onAddTopic: (subject: string, topicName: string) => void;
  onDeleteTopic: (subject: string, topicName: string) => void;
  onRenameTopic: (subject: string, oldName: string, newName: string) => void;
  onReorderTopics: (subject: string, newTopics: string[]) => void;
  onUpdateQuestion: (subject: string, data: QuestionData, logChange: { correct: number, incorrect: number }) => void;
  onUpdateTopicMetadata: (subject: string, topic: string, meta: TopicMetadata) => void;
  onToggleTopicRevision: (subject: string, topicName: string) => void;
  onToggleSubjectPassive: (subject: string) => void;
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
  isMinimalist?: boolean;
}

const COLOR_PALETTE = [
  // Linha 1: Cores Originais + Variações
  '#6366f1', '#10b981', '#f43f5e', '#f59e0b', '#0ea5e9', 
  '#8b5cf6', '#f97316', '#84cc16', '#ec4899', '#64748b',
  // Linha 2: Tons Profundos
  '#4338ca', '#047857', '#be123c', '#b45309', '#0369a1',
  '#6d28d9', '#c2410c', '#4d7c0f', '#be185d', '#334155',
  // Linha 3: Tons Vibrantes
  '#4f46e5', '#059669', '#e11d48', '#d97706', '#0284c7',
  '#7c3aed', '#ea580c', '#65a30d', '#db2777', '#475569',
  // Linha 4: Tons Pastéis/Suaves
  '#a5b4fc', '#6ee7b7', '#fda4af', '#fcd34d', '#7dd3fc',
  '#c4b5fd', '#fdba74', '#bef264', '#f9a8d4', '#94a3b8',
  // Linha 5: Terrosos e Outros
  '#78350f', '#451a03', '#3f6212', '#1e3a8a', '#581c87',
  '#71717a', '#57534e', '#134e4a', '#701a75', '#064e3b'
];

// --- Helper Component for Topic Item ---
const TopicItem = ({ 
  topic, 
  subject, 
  stats,
  onDelete, 
  onOpenSettings, 
  onUpdateQ, 
  isLight,
  isInRevision,
  onToggleRevision,
  primaryColor = 'indigo',
  isMinimalist,
  onDragStart,
  onDragOver,
  onDrop
}: any) => {
  const [correctInput, setCorrectInput] = useState('');
  const [incorrectInput, setIncorrectInput] = useState('');

  const handleSave = () => {
    const c = parseInt(correctInput) || 0;
    const i = parseInt(incorrectInput) || 0;
    if (c === 0 && i === 0) return;

    onUpdateQ(subject, topic, c, i);
    setCorrectInput('');
    setIncorrectInput('');
  };

  let statColor = isLight ? 'text-zinc-500 bg-zinc-100' : 'text-zinc-400 bg-zinc-800/50';
  let percentageDisplay = '-';
  
  if (stats.total > 0) {
    percentageDisplay = `${stats.percentage}%`;
    if (stats.percentage >= 80) statColor = 'text-emerald-600 bg-emerald-100 border-emerald-200';
    else if (stats.percentage >= 50) statColor = 'text-amber-600 bg-amber-100 border-amber-200';
    else statColor = 'text-rose-600 bg-rose-100 border-rose-200';
  }

  return (
    <div 
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`group flex flex-col md:flex-row md:items-center justify-between p-4 rounded-2xl border gap-4 transition-all hover:shadow-lg ${isLight ? 'bg-white border-zinc-200' : 'bg-[#121214] border-zinc-800 hover:border-zinc-700'}`}
    >
      <div className="flex-1 min-h-0 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 transition-colors">
            <GripVertical size={18} />
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); onToggleRevision(subject, topic); }}
            className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 border active:scale-90 ${
              isInRevision 
                ? (isMinimalist 
                    ? (isLight ? 'bg-black text-white border-black shadow-lg' : 'bg-white text-black border-white shadow-lg') 
                    : 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20')
                : (isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-300 hover:bg-zinc-100 hover:text-zinc-400' : 'bg-zinc-900 border-zinc-800 text-zinc-600 hover:text-zinc-400 hover:border-zinc-700')
            }`}
            title={isInRevision ? "Remover das Revisões" : "Adicionar às Revisões"}
          >
            <BookCheck size={18} strokeWidth={isInRevision ? 3 : 2} />
          </button>
        </div>
        
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold truncate ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>{topic}</span>
            <button 
              onClick={() => onOpenSettings(subject, topic)} 
              className={`p-1.5 rounded-lg text-zinc-400 hover:text-${primaryColor}-500 hover:bg-${primaryColor}-500/10 transition-colors opacity-0 group-hover:opacity-100`}
            >
              <Settings size={14} />
            </button>
          </div>
          {isInRevision && (
            <span className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-1 ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-emerald-500'}`}>
              Ativo no algoritmo
            </span>
          )}
        </div>
      </div>
      
      <div className="flex items-center gap-3 self-end md:self-auto">
         {/* Stats Badge */}
         <div className={`px-3 py-1.5 rounded-xl text-[10px] font-black border flex items-center gap-3 ${statColor} ${!isLight && stats.total > 0 && !isMinimalist ? 'bg-opacity-10 border-opacity-20' : ''}`}>
            <span className="text-xs">{percentageDisplay}</span>
            {stats.total > 0 && (
              <div className="flex items-center gap-2 opacity-80 border-l border-current pl-3">
                <span className="text-emerald-500/80">C:{stats.correct}</span>
                <span className="text-rose-500/80">E:{stats.incorrect}</span>
              </div>
            )}
         </div>

         {/* Quick Add */}
         <div className={`flex items-center p-1 rounded-xl border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
           <input 
             type="number" 
             placeholder="C" 
             value={correctInput}
             onChange={e => setCorrectInput(e.target.value)}
             className={`w-10 p-1.5 bg-transparent text-center text-xs font-bold outline-none ${isMinimalist ? (isLight ? 'text-zinc-900' : 'text-white') : 'text-emerald-500'} placeholder:text-zinc-600`}
           />
           <div className={`w-px h-4 ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}></div>
           <input 
             type="number" 
             placeholder="E" 
             value={incorrectInput}
             onChange={e => setIncorrectInput(e.target.value)}
             className={`w-10 p-1.5 bg-transparent text-center text-xs font-bold outline-none ${isMinimalist ? (isLight ? 'text-zinc-500' : 'text-zinc-400') : 'text-rose-500'} placeholder:text-zinc-600`}
           />
           <button 
             onClick={handleSave}
             className={`p-1.5 rounded-lg text-white transition-all shadow-md ml-1 ${isMinimalist ? (isLight ? 'bg-black hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200') : `bg-${primaryColor}-600 hover:bg-${primaryColor}-500`}`}
           >
             <RefreshCw size={12} />
           </button>
         </div>

         <button 
            onClick={() => onDelete(subject, topic)} 
            className={`p-2 rounded-xl transition-colors ${isLight ? 'text-zinc-300 hover:text-rose-500 hover:bg-rose-50' : 'text-zinc-700 hover:text-rose-500 hover:bg-rose-900/20'}`}
         >
            <Trash2 size={16} />
         </button>
      </div>
    </div>
  );
};

const ManageSubjectsView: React.FC<ManageSubjectsViewProps> = ({ 
  subjects, 
  hiddenSubjects,
  topics, 
  subjectColors,
  questions,
  questionLogs,
  topicMetadata,
  revisions,
  onAddSubject, 
  onDeleteSubject, 
  onRenameSubject,
  onSetColor,
  onAddTopic,
  onDeleteTopic,
  onRenameTopic,
  onReorderTopics,
  onUpdateQuestion,
  onUpdateTopicMetadata,
  onToggleTopicRevision,
  onToggleSubjectPassive,
  theme = 'dark', 
  t,
  primaryColor = 'indigo',
  isMinimalist
}) => {
  const [newSub, setNewSub] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [newTopicValues, setNewTopicValues] = useState<Record<string, string>>({});
  
  const [editingTopicId, setEditingTopicId] = useState<{sub: string, topic: string} | null>(null);
  const [editTopicValue, setEditTopicValue] = useState('');
  const [topicNotes, setTopicNotes] = useState('');
  
  const [colorPickerOpen, setColorPickerOpen] = useState<string | null>(null);
  const [showPassive, setShowPassive] = useState(false);

  const [draggedTopic, setDraggedTopic] = useState<{subject: string, index: number} | null>(null);

  const isLight = theme === 'light';
  const isMin = isMinimalist;
  
  const activeSubjects = subjects.filter(s => !hiddenSubjects.includes(s));
  const passiveSubjectsList = subjects.filter(s => hiddenSubjects.includes(s));
  const visibleSubjects = showPassive ? passiveSubjectsList : activeSubjects;

  const logsByTopic = useMemo(() => {
    const map: Record<string, Record<string, { correct: number, incorrect: number }>> = {};
    questionLogs.forEach(log => {
      if (!map[log.subject]) map[log.subject] = {};
      if (!map[log.subject][log.topic || 'Geral']) map[log.subject][log.topic || 'Geral'] = { correct: 0, incorrect: 0 };
      
      map[log.subject][log.topic || 'Geral'].correct += log.correct;
      map[log.subject][log.topic || 'Geral'].incorrect += log.incorrect;
    });
    return map;
  }, [questionLogs]);

  const getTopicStats = (subject: string, topic: string) => {
    const data = logsByTopic[subject]?.[topic] || { correct: 0, incorrect: 0 };
    const total = data.correct + data.incorrect;
    return {
      total,
      correct: data.correct,
      incorrect: data.incorrect,
      percentage: total > 0 ? Math.round((data.correct / total) * 100) : 0
    };
  };

  const handleAddSubject = () => {
    if (newSub.trim()) {
      onAddSubject(newSub.trim());
      setNewSub('');
    }
  };

  const toggleExpand = (s: string) => {
    const next = new Set(expandedSubjects);
    if (next.has(s)) next.delete(s);
    else next.add(s);
    setExpandedSubjects(next);
  };

  const handleAddTopic = (s: string) => {
    const val = newTopicValues[s]?.trim();
    if (val) {
      onAddTopic(s, val);
      setNewTopicValues({ ...newTopicValues, [s]: '' });
    }
  };

  const openTopicSettings = (sub: string, topic: string) => {
    setEditingTopicId({ sub, topic });
    setEditTopicValue(topic);
    setTopicNotes(topicMetadata?.[sub]?.[topic]?.notes || '');
  };

  const saveTopicSettings = () => {
    if (editingTopicId && editTopicValue.trim()) {
      onUpdateTopicMetadata(editingTopicId.sub, editingTopicId.topic, { notes: topicNotes });
      if (editTopicValue.trim() !== editingTopicId.topic) {
        onRenameTopic(editingTopicId.sub, editingTopicId.topic, editTopicValue.trim());
      }
      setEditingTopicId(null);
    }
  };

  const handleUpdateQuestion = (subject: string, topicName: string, cDelta: number, iDelta: number) => {
    const current = questions[subject] || { correct: 0, incorrect: 0 };
    const newCorrect = Math.max(0, current.correct + cDelta);
    const newIncorrect = Math.max(0, current.incorrect + iDelta);
    
    const logChange = { correct: cDelta, incorrect: iDelta, topic: topicName };
    onUpdateQuestion(subject, { correct: newCorrect, incorrect: newIncorrect }, logChange);
  };

  const handleDragStart = (subject: string, index: number) => {
    setDraggedTopic({ subject, index });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (subject: string, targetIndex: number) => {
    if (!draggedTopic || draggedTopic.subject !== subject) return;
    
    const newTopics = [...topics[subject]];
    const [movedItem] = newTopics.splice(draggedTopic.index, 1);
    newTopics.splice(targetIndex, 0, movedItem);
    
    onReorderTopics(subject, newTopics);
    setDraggedTopic(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl shadow-lg ${isMin ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
            <BookOpen size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Disciplinas</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Gerencie suas matérias, tópicos e desempenho.</p>
      </div>

      {/* Add Subject & Filter */}
      <div className="flex gap-4 items-center mb-4">
        <input 
          value={newSub}
          onChange={(e) => setNewSub(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddSubject()}
          type="text" 
          placeholder="Adicionar nova disciplina..." 
          className={`flex-1 border rounded-[1.2rem] px-5 py-4 text-base font-bold outline-none transition-all shadow-sm ${
            isLight 
              ? `bg-white border-zinc-200 text-slate-900 focus:border-${primaryColor}-500` 
              : `bg-zinc-900 border-zinc-800 text-white focus:border-${primaryColor}-500`
          }`}
        />
        <button 
          onClick={handleAddSubject}
          disabled={!newSub.trim()}
          className={`w-14 h-14 rounded-[1.2rem] flex items-center justify-center transition-all shadow-xl active:scale-90 shrink-0 ${
            isMin 
              ? (isLight ? 'bg-black text-white' : 'bg-white text-black')
              : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/30 hover:bg-${primaryColor}-500`
          } ${!newSub.trim() ? 'opacity-40 cursor-not-allowed' : 'animate-shine'}`}
        >
          <Plus size={28} strokeWidth={3} />
        </button>
      </div>

      <div className="flex justify-end mb-6">
        <button 
          onClick={() => setShowPassive(!showPassive)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
            showPassive 
              ? (isMin ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-lg`)
              : (isLight ? 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700')
          }`}
        >
          {showPassive ? <Eye size={14} /> : <EyeOff size={14} />}
          {showPassive ? 'Vendo Passivas' : 'Ver Passivas'}
        </button>
      </div>

      {/* Subjects List */}
      <div className="space-y-6">
        {visibleSubjects.map(s => {
          const isExpanded = expandedSubjects.has(s);
          const subTopics = topics[s] || [];
          const subjectColor = subjectColors[s] || '#6366f1';
          const qData = questions[s] || { correct: 0, incorrect: 0 };
          const qTotal = qData.correct + qData.incorrect;
          const qPercent = qTotal > 0 ? (qData.correct / qTotal) * 100 : 0;
          const isPassive = hiddenSubjects.includes(s);

          return (
            <div key={s} className={`border rounded-[2.5rem] transition-all overflow-hidden ${
              isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-[#0c0c0e] border-zinc-800 shadow-lg'
            } ${isPassive ? 'opacity-75 border-dashed' : ''}`}>
              
              {/* Card Header (Subject) */}
              <div className={`flex items-center justify-between p-6 md:p-8 transition-colors ${
                isLight ? 'hover:bg-slate-50' : 'hover:bg-zinc-900/50'
              }`}>
                {editingId === s ? (
                  <div className="flex-1 flex items-center gap-3 animate-fade-in">
                    <input 
                      autoFocus
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (editValue.trim() && editValue.trim() !== s) onRenameSubject(s, editValue.trim());
                          setEditingId(null);
                        }
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className={`flex-1 px-4 py-3 rounded-xl border text-lg font-bold outline-none ${
                        isLight ? `bg-white border-${primaryColor}-500 text-slate-900` : `bg-zinc-950 border-${primaryColor}-500 text-white`
                      }`}
                    />
                    <button onClick={() => { if (editValue.trim() && editValue.trim() !== s) onRenameSubject(s, editValue.trim()); setEditingId(null); }} className={`p-3 bg-${primaryColor}-600 text-white rounded-xl`}><Check size={20} /></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-6 flex-1 cursor-pointer group" onClick={() => toggleExpand(s)}>
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all shrink-0 group-hover:scale-110 ${
                        isMin 
                          ? (isLight ? 'bg-zinc-100 text-zinc-900' : 'bg-zinc-800 text-zinc-100')
                          : `bg-${primaryColor}-500/10 text-${primaryColor}-500`
                      }`}>
                        {isExpanded ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-3">
                          {/* Force colors even in minimalist mode as requested */}
                          <div className="w-3 h-3 rounded-full shadow-sm ring-2 ring-offset-2 ring-offset-transparent" style={{ backgroundColor: subjectColor, '--tw-ring-color': subjectColor } as React.CSSProperties} />
                          <h3 className={`text-xl font-black truncate ${isLight ? 'text-slate-800' : 'text-zinc-100'}`}>{s}</h3>
                          {isPassive && <span className="text-[9px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase tracking-widest font-bold">Passiva</span>}
                        </div>
                        <span className={`text-xs font-bold uppercase tracking-widest mt-1.5 ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>
                          {qPercent.toFixed(0)}% Acertos • {subTopics.length} Tópicos
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 shrink-0">
                      <div className="flex items-center bg-zinc-500/5 p-1 rounded-xl">
                        <button onClick={() => onToggleSubjectPassive(s)} className={`p-2 rounded-lg transition-all ${isLight ? 'hover:bg-white text-zinc-400 hover:text-zinc-600' : 'hover:bg-zinc-800 text-zinc-600 hover:text-zinc-400'}`} title={isPassive ? "Ativar" : "Desativar"}>
                          {isPassive ? <Eye size={18} /> : <EyeOff size={18} />}
                        </button>
                        {/* Always show color picker as colors should be visible in minimalist mode now */}
                        <button onClick={() => setColorPickerOpen(colorPickerOpen === s ? null : s)} className={`p-2 rounded-lg transition-all ${isLight ? 'hover:bg-white text-zinc-400 hover:text-zinc-600' : 'hover:bg-zinc-800 text-zinc-600 hover:text-zinc-400'}`}><Palette size={18} /></button>
                        <button onClick={() => { setEditingId(s); setEditValue(s); }} className={`p-2 rounded-lg transition-all ${isLight ? 'hover:bg-white text-zinc-400 hover:text-zinc-600' : 'hover:bg-zinc-800 text-zinc-600 hover:text-zinc-400'}`}><Edit3 size={18} /></button>
                      </div>
                      <button onClick={() => onDeleteSubject(s)} className={`p-3 rounded-xl transition-all ${isLight ? 'hover:bg-red-50 text-red-300 hover:text-red-500' : 'hover:bg-red-900/20 text-zinc-700 hover:text-red-500'}`}><Trash2 size={18} /></button>
                    </div>
                  </>
                )}
              </div>

              {/* Color Picker */}
              {colorPickerOpen === s && (
                <div className={`p-6 border-t border-b flex flex-wrap gap-3 justify-center animate-slide-down ${isLight ? 'bg-slate-50 border-zinc-100' : 'bg-zinc-900/50 border-zinc-800'}`}>
                  {COLOR_PALETTE.map(color => (
                    <button key={color} onClick={() => { onSetColor(s, color); setColorPickerOpen(null); }} className={`w-10 h-10 rounded-full border-4 transition-transform hover:scale-110 ${subjectColor === color ? 'border-white scale-110 shadow-lg' : 'border-transparent'}`} style={{ backgroundColor: color }} />
                  ))}
                </div>
              )}

              {/* Topics List (The "Private Page" part) */}
              {isExpanded && (
                <div className={`p-6 md:p-8 border-t space-y-6 animate-slide-down ${isLight ? 'bg-slate-50/50 border-zinc-100' : 'bg-zinc-900/20 border-zinc-800'}`}>
                  <div className="flex gap-3">
                    <input 
                      value={newTopicValues[s] || ''}
                      onChange={(e) => setNewTopicValues({ ...newTopicValues, [s]: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTopic(s)}
                      placeholder="Adicionar novo tópico..."
                      className={`flex-1 px-5 py-3 rounded-xl border text-sm font-bold outline-none transition-all ${
                        isLight ? `bg-white border-zinc-200 focus:border-${primaryColor}-500 text-zinc-800` : `bg-zinc-950 border-zinc-800 focus:border-${primaryColor}-500 text-white`
                      }`}
                    />
                    <button 
                      onClick={() => handleAddTopic(s)} 
                      className={`px-5 rounded-xl text-white transition-all shadow-lg active:scale-95 ${isMin ? (isLight ? 'bg-black hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200') : `bg-${primaryColor}-600 hover:bg-${primaryColor}-500`}`}
                    >
                      <Plus size={20} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {subTopics.length > 0 ? subTopics.map((topic, idx) => (
                       <TopicItem 
                         key={topic}
                         topic={topic}
                         subject={s}
                         stats={getTopicStats(s, topic)}
                         questions={questions}
                         onDelete={onDeleteTopic}
                         onOpenSettings={openTopicSettings}
                         onUpdateQ={handleUpdateQuestion}
                         isLight={isLight}
                         isInRevision={revisions.some(r => r.materia === s && r.assunto === topic)}
                         onToggleRevision={onToggleTopicRevision}
                         primaryColor={primaryColor}
                         isMinimalist={isMinimalist}
                         onDragStart={() => handleDragStart(s, idx)}
                         onDragOver={handleDragOver}
                         onDrop={() => handleDrop(s, idx)}
                       />
                    )) : (
                      <div className="text-center py-10 opacity-40 border-2 border-dashed rounded-2xl">
                        <p className="text-xs font-bold uppercase tracking-widest">Nenhum tópico criado</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {visibleSubjects.length === 0 && (
          <div className={`text-center py-20 rounded-[3rem] border-2 border-dashed ${isLight ? 'border-slate-200 text-slate-400' : 'border-zinc-800 text-zinc-600'}`}>
            <p className="text-xs font-black uppercase tracking-[0.2em]">{showPassive ? 'Nenhuma disciplina passiva.' : 'Comece adicionando uma disciplina acima.'}</p>
          </div>
        )}
      </div>

      {/* Modal de Edição de Tópico - Fixed Z-Index and Layout */}
      {editingTopicId && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-fade-in bg-black/80 backdrop-blur-md">
          <div className={`w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in relative overflow-hidden ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            
            <div className="flex justify-between items-center relative z-10">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl bg-${primaryColor}-500/10 text-${primaryColor}-500`}>
                  <Settings size={20} />
                </div>
                <div>
                  <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Configurar Tópico</h3>
                  <p className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>{editingTopicId.sub}</p>
                </div>
              </div>
              <button onClick={() => setEditingTopicId(null)} className={`p-2 rounded-full hover:bg-zinc-800 transition-colors ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500'}`}><X size={20} /></button>
            </div>

            <div className="space-y-5 relative z-10">
              <div>
                <label className={`text-[10px] font-black uppercase tracking-widest mb-2 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Nome do Tópico</label>
                <input 
                  value={editTopicValue}
                  onChange={(e) => setEditTopicValue(e.target.value)}
                  className={`w-full p-4 rounded-2xl font-bold outline-none border text-lg transition-all ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500 text-zinc-900` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500 text-white`}`}
                />
              </div>

              <div>
                <label className={`text-[10px] font-black uppercase tracking-widest mb-2 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Anotações Rápidas</label>
                <textarea 
                  value={topicNotes}
                  onChange={(e) => setTopicNotes(e.target.value)}
                  placeholder="Fórmulas, conceitos chave, o que não esquecer..."
                  className={`w-full p-4 h-48 rounded-2xl font-medium outline-none border resize-none leading-relaxed custom-scrollbar ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500 text-zinc-700` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500 text-zinc-300`}`}
                />
              </div>
            </div>

            <div className="flex gap-4 pt-2 relative z-10">
              <button onClick={() => setEditingTopicId(null)} className={`px-6 py-4 rounded-2xl font-bold border transition-all ${isLight ? 'border-zinc-200 text-zinc-500 hover:bg-zinc-50' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-900'}`}>Cancelar</button>
              <button onClick={saveTopicSettings} className={`flex-1 py-4 bg-${primaryColor}-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-lg hover:bg-${primaryColor}-500 transition-all flex items-center justify-center gap-2 active:scale-95`}><Save size={18} /> Salvar Alterações</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageSubjectsView;
