
import React, { useState, useMemo } from 'react';
import { Plus, Trash2, Edit3, Check, BookOpen, ChevronDown, ChevronUp, ListFilter, Palette, Settings, Save, X, RefreshCw, CheckSquare, Square, PieChart, BookCheck, Eye, EyeOff } from 'lucide-react';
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
  onUpdateQuestion: (subject: string, data: QuestionData, logChange: { correct: number, incorrect: number }) => void;
  onUpdateTopicMetadata: (subject: string, topic: string, meta: TopicMetadata) => void;
  onToggleTopicRevision: (subject: string, topicName: string) => void;
  onToggleSubjectPassive: (subject: string) => void; // New prop
  theme?: 'dark' | 'light';
  t: any;
  primaryColor?: string;
}

const COLOR_PALETTE = [
  '#6366f1', '#10b981', '#f43f5e', '#f59e0b', '#0ea5e9', 
  '#8b5cf6', '#f97316', '#84cc16', '#ec4899', '#64748b'
];

// --- Helper Component for Topic Item to manage local input state ---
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
  primaryColor = 'indigo'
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

  let statColor = isLight ? 'text-zinc-400 bg-zinc-100' : 'text-zinc-500 bg-zinc-800';
  if (stats.total > 0) {
    if (stats.percentage >= 80) statColor = 'text-emerald-600 bg-emerald-100 border-emerald-200';
    else if (stats.percentage >= 50) statColor = 'text-amber-600 bg-amber-100 border-amber-200';
    else statColor = 'text-rose-600 bg-rose-100 border-rose-200';
  }

  return (
    <div className={`flex flex-col md:flex-row md:items-center justify-between p-4 rounded-xl border gap-4 transition-all hover:shadow-md ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
      <div className="flex-1 min-w-0 flex items-center gap-4">
        {/* New Robust Revision Check Button */}
        <button 
          onClick={(e) => { e.stopPropagation(); onToggleRevision(subject, topic); }}
          className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 border active:scale-90 ${
            isInRevision 
              ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/30' 
              : (isLight ? 'bg-zinc-100 border-zinc-200 text-zinc-300 hover:bg-zinc-200 hover:text-zinc-400' : 'bg-zinc-900 border-zinc-800 text-zinc-600 hover:text-zinc-400 hover:border-zinc-700')
          }`}
          title={isInRevision ? "Remover das Revisões" : "Adicionar às Revisões (Monitoramento Automático)"}
        >
          <BookCheck size={20} strokeWidth={3} />
        </button>
        
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold truncate ${isLight ? 'text-slate-700' : 'text-zinc-200'}`}>{topic}</span>
            <button onClick={() => onOpenSettings(subject, topic)} className={`p-1 rounded hover:bg-zinc-500/10 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity`}><Settings size={12} /></button>
          </div>
          {isInRevision && (
            <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-1">
              <Check size={10} strokeWidth={4} /> Monitorando
            </span>
          )}
        </div>
      </div>
      
      <div className="flex items-center gap-4">
         {/* Stats Badge - UPDATED with Counts */}
         <div className={`px-3 py-1 rounded-lg text-[10px] font-black border flex items-center gap-2 ${statColor} ${!isLight && stats.total > 0 ? 'bg-opacity-10 border-opacity-20' : ''}`}>
            <span className="flex items-center gap-1"><PieChart size={12} /> {stats.total > 0 ? `${stats.percentage}%` : '-'}</span>
            {stats.total > 0 && (
              <span className="opacity-70 font-mono border-l border-current pl-2 ml-1">
                C: {stats.correct} | E: {stats.incorrect}
              </span>
            )}
         </div>

         <div className="flex items-center gap-2">
           <input 
             type="number" 
             placeholder="C" 
             value={correctInput}
             onChange={e => setCorrectInput(e.target.value)}
             className={`w-12 p-2 rounded-lg text-center text-xs font-bold outline-none border transition-colors ${isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-700 placeholder-emerald-300 focus:border-emerald-400' : 'bg-emerald-900/10 border-emerald-900/30 text-emerald-400 placeholder-emerald-800 focus:border-emerald-700'}`}
           />
           <input 
             type="number" 
             placeholder="E" 
             value={incorrectInput}
             onChange={e => setIncorrectInput(e.target.value)}
             className={`w-12 p-2 rounded-lg text-center text-xs font-bold outline-none border transition-colors ${isLight ? 'bg-rose-50 border-rose-200 text-rose-700 placeholder-rose-300 focus:border-rose-400' : 'bg-rose-900/10 border-rose-900/30 text-rose-400 placeholder-rose-800 focus:border-rose-700'}`}
           />
           <button 
             onClick={handleSave}
             className={`p-2 rounded-lg bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500 transition-all shadow-md active:scale-95`}
             title="Salvar Questões"
           >
             <RefreshCw size={14} />
           </button>
         </div>
         <div className="w-px h-6 bg-zinc-500/20 mx-1"></div>
         <button onClick={() => onDelete(subject, topic)} className="p-2 text-zinc-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-500/10"><Trash2 size={16} /></button>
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
  onUpdateQuestion,
  onUpdateTopicMetadata,
  onToggleTopicRevision,
  onToggleSubjectPassive,
  theme = 'dark', 
  t,
  primaryColor = 'indigo'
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

  const isLight = theme === 'light';
  
  // Filter active vs passive
  const activeSubjects = subjects.filter(s => !hiddenSubjects.includes(s));
  const passiveSubjectsList = subjects.filter(s => hiddenSubjects.includes(s));

  // Determine which list to show based on toggle
  const visibleSubjects = showPassive ? passiveSubjectsList : activeSubjects;

  // Pre-calculate logs grouped by topic for performance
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
    // Safer access to notes
    setTopicNotes(topicMetadata?.[sub]?.[topic]?.notes || '');
  };

  const saveTopicSettings = () => {
    if (editingTopicId && editTopicValue.trim()) {
      // 1. Update Notes
      onUpdateTopicMetadata(editingTopicId.sub, editingTopicId.topic, { notes: topicNotes });
      
      // 2. Rename if changed (Handle rename after metadata update to preserve keys flow if needed by parent)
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
    
    const logChange = {
      correct: cDelta,
      incorrect: iDelta,
      topic: topicName
    };
    onUpdateQuestion(subject, { correct: newCorrect, incorrect: newIncorrect }, logChange);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-fade-in pb-20">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className={`p-3 bg-${primaryColor}-600 rounded-2xl text-white shadow-lg shadow-${primaryColor}-600/20`}>
            <BookOpen size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Disciplinas & Questões</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Gerencie suas matérias, tópicos e desempenho.</p>
      </div>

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
          className={`bg-${primaryColor}-600 w-14 h-14 rounded-[1.2rem] flex items-center justify-center hover:bg-${primaryColor}-500 transition-all text-white shadow-xl shadow-${primaryColor}-600/30 active:scale-90 shrink-0 ${!newSub.trim() ? 'opacity-40 cursor-not-allowed' : 'animate-shine'}`}
        >
          <Plus size={28} strokeWidth={3} />
        </button>
      </div>

      {/* Toggle Passive Subjects */}
      <div className="flex justify-end mb-6">
        <button 
          onClick={() => setShowPassive(!showPassive)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${
            showPassive 
              ? `bg-${primaryColor}-600 text-white` 
              : (isLight ? 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700')
          }`}
        >
          {showPassive ? <Eye size={14} /> : <EyeOff size={14} />}
          {showPassive ? 'Vendo Passivas' : 'Ver Passivas'}
        </button>
      </div>

      <div className="space-y-4">
        {visibleSubjects.map(s => {
          const isExpanded = expandedSubjects.has(s);
          const subTopics = topics[s] || [];
          const subjectColor = subjectColors[s] || '#6366f1';
          const qData = questions[s] || { correct: 0, incorrect: 0 };
          const qTotal = qData.correct + qData.incorrect;
          const qPercent = qTotal > 0 ? (qData.correct / qTotal) * 100 : 0;
          const isPassive = hiddenSubjects.includes(s);

          return (
            <div key={s} className={`border rounded-[2rem] transition-all overflow-hidden ${
              isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'
            } ${isPassive ? 'opacity-75 border-dashed' : ''}`}>
              <div className={`flex items-center justify-between p-6 transition-colors ${
                isLight ? 'hover:bg-slate-50' : 'hover:bg-zinc-900/50'
              }`}>
                {editingId === s ? (
                  <div className="flex-1 flex items-center gap-3">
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
                      className={`flex-1 px-4 py-2 rounded-xl border text-base font-bold outline-none ${
                        isLight ? `bg-white border-${primaryColor}-500 text-slate-900` : `bg-zinc-950 border-${primaryColor}-500 text-white`
                      }`}
                    />
                    <button onClick={() => { if (editValue.trim() && editValue.trim() !== s) onRenameSubject(s, editValue.trim()); setEditingId(null); }} className={`p-3 bg-${primaryColor}-600 text-white rounded-xl`}><Check size={18} /></button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-4 flex-1 cursor-pointer" onClick={() => toggleExpand(s)}>
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all shrink-0 bg-${primaryColor}-500/10 text-${primaryColor}-500`}>
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: subjectColor }} />
                          <h3 className={`text-lg font-bold truncate ${isLight ? 'text-slate-800' : 'text-zinc-100'}`}>{s}</h3>
                          {isPassive && <span className="text-[9px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 uppercase tracking-widest">Passiva</span>}
                        </div>
                        <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>
                          {qPercent.toFixed(0)}% Acertos • {subTopics.length} Tópicos
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 shrink-0">
                      <button 
                        onClick={() => onToggleSubjectPassive(s)} 
                        className={`p-2 rounded-xl transition-all ${isLight ? 'hover:bg-slate-100 text-slate-400' : 'hover:bg-zinc-800 text-zinc-500'}`}
                        title={isPassive ? "Tornar Ativa" : "Tornar Passiva (Esconder)"}
                      >
                        {isPassive ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                      <button onClick={() => setColorPickerOpen(colorPickerOpen === s ? null : s)} className={`p-2 rounded-xl transition-all ${isLight ? 'hover:bg-slate-100 text-slate-400' : 'hover:bg-zinc-800 text-zinc-500'}`}><Palette size={18} /></button>
                      <button onClick={() => { setEditingId(s); setEditValue(s); }} className={`p-2 rounded-xl transition-all ${isLight ? 'hover:bg-slate-100 text-slate-400' : 'hover:bg-zinc-800 text-zinc-500'}`}><Edit3 size={18} /></button>
                      <button onClick={() => onDeleteSubject(s)} className={`p-2 rounded-xl transition-all ${isLight ? 'hover:bg-red-50 text-red-400' : 'hover:bg-red-900/20 text-red-500'}`}><Trash2 size={18} /></button>
                    </div>
                  </>
                )}
              </div>

              {/* Color Picker */}
              {colorPickerOpen === s && (
                <div className={`p-4 border-t border-b flex flex-wrap gap-2 justify-center ${isLight ? 'bg-slate-50 border-zinc-100' : 'bg-zinc-900/50 border-zinc-800'}`}>
                  {COLOR_PALETTE.map(color => (
                    <button key={color} onClick={() => { onSetColor(s, color); setColorPickerOpen(null); }} className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${subjectColor === color ? 'border-white scale-110 shadow-lg' : 'border-transparent'}`} style={{ backgroundColor: color }} />
                  ))}
                </div>
              )}

              {/* Tópicos */}
              {isExpanded && (
                <div className={`p-6 border-t ${isLight ? 'bg-slate-50/50 border-zinc-100' : 'bg-zinc-900/20 border-zinc-800'}`}>
                  <div className="grid grid-cols-1 gap-3">
                    {subTopics.length > 0 ? subTopics.map(topic => (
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
                       />
                    )) : (
                      <p className="text-center text-xs font-bold text-zinc-500 py-4 uppercase tracking-widest">Nenhum tópico criado</p>
                    )}
                  </div>

                  <div className="flex gap-3 mt-6">
                    <input 
                      value={newTopicValues[s] || ''}
                      onChange={(e) => setNewTopicValues({ ...newTopicValues, [s]: e.target.value })}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddTopic(s)}
                      placeholder="Novo tópico..."
                      className={`flex-1 px-4 py-3 rounded-xl border text-sm font-bold outline-none transition-all ${
                        isLight ? `bg-white border-zinc-200 focus:border-${primaryColor}-500` : `bg-zinc-950 border-zinc-800 focus:border-${primaryColor}-500`
                      }`}
                    />
                    <button onClick={() => handleAddTopic(s)} className={`bg-${primaryColor}-600 px-4 rounded-xl text-white hover:bg-${primaryColor}-500 transition-all`}><Plus size={18} /></button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        
        {visibleSubjects.length === 0 && (
          <div className={`text-center py-16 rounded-[2rem] border-2 border-dashed ${isLight ? 'border-slate-200 text-slate-400' : 'border-zinc-800 text-zinc-600'}`}>
            <p className="text-xs font-black uppercase tracking-[0.2em]">{showPassive ? 'Nenhuma disciplina passiva.' : 'Comece adicionando uma disciplina acima.'}</p>
          </div>
        )}
      </div>

      {/* Modal de Edição de Tópico */}
      {editingTopicId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-lg rounded-[2rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            <div className="flex justify-between items-center">
              <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Configurar Tópico</h3>
              <button onClick={() => setEditingTopicId(null)} className={`p-2 rounded-full hover:bg-zinc-800 transition-colors ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500'}`}><X size={20} /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Nome</label>
                <input 
                  value={editTopicValue}
                  onChange={(e) => setEditTopicValue(e.target.value)}
                  className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500 text-zinc-800` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500 text-white`}`}
                />
              </div>

              <div>
                <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Anotações</label>
                <textarea 
                  value={topicNotes}
                  onChange={(e) => setTopicNotes(e.target.value)}
                  placeholder="Fórmulas, conceitos chave..."
                  className={`w-full p-4 h-40 rounded-xl font-medium outline-none border resize-none ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500 text-zinc-700` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500 text-zinc-300`}`}
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button onClick={() => setEditingTopicId(null)} className={`flex-1 py-4 rounded-xl font-bold border transition-all ${isLight ? 'border-zinc-200 text-zinc-500 hover:bg-zinc-50' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-900'}`}>Cancelar</button>
              <button onClick={saveTopicSettings} className={`flex-1 py-4 bg-${primaryColor}-600 text-white rounded-xl font-bold shadow-lg hover:bg-${primaryColor}-500 transition-all flex items-center justify-center gap-2`}><Save size={18} /> Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageSubjectsView;
