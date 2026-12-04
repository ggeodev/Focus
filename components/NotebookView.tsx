
import React, { useState, useMemo } from 'react';
import { NotebookPen, Search, Plus, Save, Trash2, Pin, Tag, Clock, ChevronRight, PenLine, MoreVertical } from 'lucide-react';
import { AppState, Note } from '../types';

interface NotebookViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const NotebookView: React.FC<NotebookViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const [selectedSubject, setSelectedSubject] = useState<string>('Todos');
  const [search, setSearch] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  
  // No modo minimalista, ignoramos a cor primária e usamos preto/branco
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accentClass = isMinimalist 
    ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
    : `bg-${primaryColor}-600 text-white`;

  // Editor State
  const [editorTitle, setEditorTitle] = useState('');
  const [editorContent, setEditorContent] = useState('');
  const [editorSubject, setEditorSubject] = useState('');

  // Derived State
  const notes = state.caderno || [];
  
  const filteredNotes = useMemo(() => {
    let filtered = notes;
    if (selectedSubject !== 'Todos') {
      filtered = filtered.filter(n => n.subject === selectedSubject);
    }
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(n => 
        n.title.toLowerCase().includes(s) || 
        n.content.toLowerCase().includes(s)
      );
    }
    // Sort: Pinned first, then by UpdatedAt desc
    return filtered.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [notes, selectedSubject, search]);

  // Actions
  const createNote = () => {
    const newNoteId = Date.now().toString();
    const newNote: Note = {
      id: newNoteId,
      subject: selectedSubject !== 'Todos' ? selectedSubject : (state.subjects[0] || 'Geral'),
      title: 'Nova Anotação',
      content: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isPinned: false
    };
    
    updateState(prev => ({
      ...prev,
      caderno: [newNote, ...(prev.caderno || [])]
    }));
    
    // Select the new note
    setActiveNoteId(newNoteId);
    setEditorTitle(newNote.title);
    setEditorContent(newNote.content);
    setEditorSubject(newNote.subject);
  };

  const selectNote = (note: Note) => {
    setActiveNoteId(note.id);
    setEditorTitle(note.title);
    setEditorContent(note.content);
    setEditorSubject(note.subject);
  };

  const saveNote = () => {
    if (!activeNoteId) return;
    
    updateState(prev => ({
      ...prev,
      caderno: (prev.caderno || []).map(n => 
        n.id === activeNoteId 
          ? { ...n, title: editorTitle, content: editorContent, subject: editorSubject, updatedAt: new Date().toISOString() } 
          : n
      )
    }));
  };

  const deleteNote = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if(!confirm("Excluir esta anotação permanentemente?")) return;
    
    updateState(prev => ({
      ...prev,
      caderno: prev.caderno.filter(n => n.id !== id)
    }));
    
    if (activeNoteId === id) {
      setActiveNoteId(null);
    }
  };

  const togglePin = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    updateState(prev => ({
      ...prev,
      caderno: prev.caderno.map(n => n.id === id ? { ...n, isPinned: !n.isPinned } : n)
    }));
  };

  // Helper to format date relative
  const formatDate = (iso: string) => {
    const date = new Date(iso);
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] gap-6 animate-fade-in pb-4">
      {/* LEFT COLUMN: LIST & FILTERS */}
      <div className={`w-full lg:w-1/3 flex flex-col gap-4 ${activeNoteId ? 'hidden lg:flex' : 'flex'}`}>
        {/* Header Left */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              <NotebookPen size={24} />
            </div>
            <div>
              <h1 className={`text-2xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Caderno</h1>
              <p className={`text-xs font-bold ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>{notes.length} anotações</p>
            </div>
          </div>
          <button 
            onClick={createNote}
            className={`p-3 rounded-xl shadow-lg transition-all active:scale-95 ${accentClass}`}
          >
            <Plus size={20} />
          </button>
        </div>

        {/* Filters */}
        <div className="overflow-x-auto pb-2 custom-scrollbar">
          <div className="flex gap-2">
            <button 
              onClick={() => setSelectedSubject('Todos')}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                selectedSubject === 'Todos' 
                  ? `${isMinimalist ? (isLight ? 'bg-black text-white border-black' : 'bg-white text-black border-white') : `bg-${primaryColor}-600 text-white border-${primaryColor}-600 shadow-md`}` 
                  : isLight ? 'bg-white border-zinc-200 text-zinc-500 hover:bg-zinc-50' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:bg-zinc-800'
              }`}
            >
              Todos
            </button>
            {state.subjects.map(sub => (
              <button 
                key={sub}
                onClick={() => setSelectedSubject(sub)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all border ${
                  selectedSubject === sub 
                    ? (isMinimalist ? (isLight ? 'bg-zinc-200 text-black border-zinc-300' : 'bg-zinc-800 text-white border-zinc-700') : 'bg-white text-zinc-900 border-zinc-300 shadow-md')
                    : isLight ? 'bg-white border-zinc-200 text-zinc-500 hover:bg-zinc-50' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:bg-zinc-800'
                }`}
                style={(!isMinimalist && selectedSubject === sub) ? { borderColor: state.subjectColors[sub], color: isLight ? '#000' : '#fff', backgroundColor: isLight ? '#fff' : state.subjectColors[sub] + '20' } : {}}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
          <Search size={16} className="text-zinc-500" />
          <input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar em suas anotações..."
            className={`flex-1 bg-transparent outline-none text-sm font-medium ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}
          />
        </div>

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
          {filteredNotes.length > 0 ? filteredNotes.map(note => (
            <div 
              key={note.id} 
              onClick={() => selectNote(note)}
              className={`p-5 rounded-2xl border cursor-pointer transition-all group relative ${
                activeNoteId === note.id 
                  ? (isMinimalist 
                      ? (isLight ? 'bg-zinc-100 border-zinc-300' : 'bg-zinc-800 border-zinc-600')
                      : (isLight ? `bg-${primaryColor}-50 border-${primaryColor}-200 shadow-md` : 'bg-zinc-800 border-zinc-700 shadow-md')) 
                  : (isLight ? `bg-white border-zinc-100 hover:border-${primaryColor}-200 hover:shadow-sm` : 'bg-zinc-900/40 border-zinc-800 hover:bg-zinc-800/60')
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md`} 
                  style={isMinimalist ? {
                    backgroundColor: isLight ? '#f4f4f5' : '#27272a',
                    color: isLight ? '#52525b' : '#a1a1aa'
                  } : { 
                    backgroundColor: state.subjectColors[note.subject] + '20',
                    color: state.subjectColors[note.subject] || (isLight ? '#71717a' : '#a1a1aa')
                  }}
                >
                  {note.subject}
                </span>
                {note.isPinned && <Pin size={14} className={`${isMinimalist ? (isLight ? 'text-black' : 'text-white') : 'text-amber-500 fill-amber-500'} rotate-45`} />}
              </div>
              
              <h3 className={`font-bold text-sm mb-1 line-clamp-1 ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                {note.title || 'Sem título'}
              </h3>
              <p className={`text-xs line-clamp-2 mb-3 ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                {note.content || 'Sem conteúdo adicional...'}
              </p>
              
              <div className="flex justify-between items-center pt-2 border-t border-dashed border-opacity-10 border-zinc-500">
                <span className={`text-[10px] font-mono ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                  {formatDate(note.updatedAt)}
                </span>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={(e) => togglePin(e, note.id)} className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-lg text-zinc-400">
                     <Pin size={14} />
                   </button>
                   <button 
                     onClick={(e) => deleteNote(e, note.id)} 
                     className={`p-1.5 rounded-lg transition-all ${isMinimalist ? (isLight ? 'hover:bg-zinc-900 hover:text-white text-zinc-900' : 'hover:bg-white hover:text-black text-white') : 'hover:bg-red-100 dark:hover:bg-red-900/30 text-zinc-400 hover:text-red-500'}`}
                   >
                     <Trash2 size={14} />
                   </button>
                </div>
              </div>
            </div>
          )) : (
            <div className="text-center py-12 opacity-40">
              <NotebookPen size={48} className="mx-auto mb-3 text-zinc-500" />
              <p className="text-xs font-bold uppercase tracking-widest">Nenhuma nota encontrada.</p>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: EDITOR */}
      <div className={`w-full lg:w-2/3 flex flex-col h-full rounded-[2.5rem] border overflow-hidden shadow-2xl relative transition-all ${
        activeNoteId ? 'flex' : 'hidden lg:flex'
      } ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
        
        {activeNoteId ? (
          <>
            {/* Editor Header */}
            <div className={`p-6 border-b flex justify-between items-center ${isLight ? 'bg-white border-zinc-100' : 'bg-[#0c0c0e] border-zinc-800'}`}>
               <div className="flex items-center gap-4 flex-1">
                 <button onClick={() => setActiveNoteId(null)} className="lg:hidden p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800"><ChevronRight className="rotate-180" size={20}/></button>
                 <select 
                   value={editorSubject}
                   onChange={(e) => setEditorSubject(e.target.value)}
                   className={`bg-transparent text-xs font-black uppercase tracking-widest outline-none cursor-pointer hover:opacity-80 transition-opacity ${isLight ? `text-${primaryColor}-600` : `text-${primaryColor}-400`}`}
                 >
                   {state.subjects.map(s => <option key={s} value={s}>{s}</option>)}
                 </select>
                 <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-2"></div>
                 <span className={`text-[10px] flex items-center gap-1 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                   <Clock size={10} /> Salvo
                 </span>
               </div>
               <button 
                 onClick={saveNote}
                 className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest shadow-lg transition-all active:scale-95 ${accentClass}`}
               >
                 <Save size={16} /> Salvar
               </button>
            </div>

            {/* Editor Input Area */}
            <div className="flex-1 flex flex-col p-8 lg:p-12 overflow-y-auto custom-scrollbar">
              <input 
                value={editorTitle}
                onChange={(e) => setEditorTitle(e.target.value)}
                placeholder="Título da Anotação"
                className={`text-3xl md:text-4xl font-black bg-transparent border-none outline-none mb-6 placeholder-opacity-30 ${isLight ? 'text-zinc-900 placeholder-zinc-300' : 'text-white placeholder-zinc-700'}`}
              />
              <textarea 
                value={editorContent}
                onChange={(e) => setEditorContent(e.target.value)}
                placeholder="Comece a escrever aqui..."
                className={`flex-1 w-full bg-transparent border-none outline-none resize-none text-base md:text-lg leading-relaxed font-medium font-sans ${isLight ? 'text-zinc-700 placeholder-zinc-300' : 'text-zinc-300 placeholder-zinc-700'}`}
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-10 opacity-50">
            <div className="w-24 h-24 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mb-6">
              <PenLine size={40} className="text-zinc-400" />
            </div>
            <h2 className="text-xl font-bold mb-2">Nenhuma nota selecionada</h2>
            <p className="text-sm max-w-xs mx-auto">Selecione uma anotação na lista ao lado ou crie uma nova para começar a escrever.</p>
            <button onClick={createNote} className="mt-8 px-8 py-3 bg-zinc-200 dark:bg-zinc-800 rounded-xl font-bold text-xs uppercase tracking-widest hover:scale-105 transition-transform">
              Criar Nova Nota
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default React.memo(NotebookView);
