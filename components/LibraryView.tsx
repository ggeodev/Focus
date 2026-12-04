
import React, { useState } from 'react';
import { Library, Search, Plus, ExternalLink, Tag, Trash2, X, Save, FileText, Link as LinkIcon, Info } from 'lucide-react';
import { AppState, BibliotecaItem } from '../types';

interface LibraryViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const LibraryView: React.FC<LibraryViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  
  // Form State
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemUrl, setNewItemUrl] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemTags, setNewItemTags] = useState('');

  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accentClass = isMinimalist 
    ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
    : `bg-${primaryColor}-600 text-white`;

  const filtered = state.biblioteca.filter(i => 
    i.titulo.toLowerCase().includes(search.toLowerCase()) || 
    i.tags.some(t => t.toLowerCase().includes(search.toLowerCase())) ||
    (i.descricao && i.descricao.toLowerCase().includes(search.toLowerCase()))
  );

  const openModal = () => {
    setNewItemTitle('');
    setNewItemUrl('');
    setNewItemDesc('');
    setNewItemTags('');
    setShowModal(true);
  };

  const addItem = () => {
    if (!newItemTitle || !newItemUrl) {
      alert("Título e URL são obrigatórios.");
      return;
    }

    const newItem: BibliotecaItem = {
      id: Date.now().toString(),
      titulo: newItemTitle,
      url: newItemUrl,
      descricao: newItemDesc,
      tags: newItemTags.split(',').map(t => t.trim()).filter(t => t.length > 0)
    };

    updateState(prev => ({
      ...prev,
      biblioteca: [...prev.biblioteca, newItem]
    }));
    
    setShowModal(false);
  };

  const deleteItem = (id: string) => {
    if(confirm("Remover este item da biblioteca?")) {
      updateState(prev => ({ ...prev, biblioteca: prev.biblioteca.filter(i => i.id !== id) }));
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              <Library size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Biblioteca de Elite</h1>
          </div>
          <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Central de conhecimento: Artigos, Vídeos e Docs.</p>
        </div>
        <button 
          onClick={openModal} 
          className={`p-4 rounded-2xl shadow-xl transition-all hover:scale-105 active:scale-95 ${accentClass}`}
        >
          <Plus size={24} />
        </button>
      </div>

      <div className={`flex items-center gap-4 px-6 py-4 rounded-2xl border ${isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-zinc-900/50 border-zinc-800'}`}>
        <Search className="text-zinc-500" size={20} />
        <input 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por título, tag ou descrição..."
          className={`flex-1 bg-transparent border-none outline-none font-bold text-sm ${isLight ? 'text-zinc-800' : 'text-white'}`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(item => (
          <div key={item.id} className={`p-8 rounded-[2.5rem] border shadow-xl flex flex-col justify-between group transition-all duration-300 hover:-translate-y-1 ${isLight ? 'bg-white border-zinc-100 hover:shadow-2xl' : `bg-zinc-900/40 border-zinc-800 hover:border-${primaryColor}-500/30`}`}>
            <div>
              <div className="flex gap-2 mb-4 flex-wrap">
                {item.tags.length > 0 ? item.tags.map(tag => (
                  <span key={tag} className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[9px] font-black uppercase ${
                    isMinimalist 
                      ? (isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-800 text-zinc-300')
                      : `bg-${primaryColor}-500/10 text-${primaryColor}-500`
                  }`}><Tag size={10} /> {tag}</span>
                )) : <span className="px-3 py-1 bg-zinc-500/10 text-zinc-500 rounded-lg text-[9px] font-black uppercase">Geral</span>}
              </div>
              
              <h3 className={`text-xl font-black leading-tight mb-3 group-hover:text-${primaryColor}-500 transition-colors ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {item.titulo}
              </h3>
              
              {item.descricao && (
                <div className={`mb-4 text-sm leading-relaxed line-clamp-3 ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                  {item.descricao}
                </div>
              )}

              <div className={`flex items-center gap-2 text-[10px] font-mono truncate mb-8 p-2 rounded-lg ${isLight ? 'bg-zinc-50 text-zinc-500' : 'bg-zinc-950 text-zinc-600'}`}>
                <LinkIcon size={12} className="shrink-0" />
                <span className="truncate">{item.url}</span>
              </div>
            </div>
            
            <div className="flex gap-3 mt-auto">
              <a href={item.url} target="_blank" rel="noopener noreferrer" className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg transition-all ${accentClass} hover:opacity-90`}>
                <ExternalLink size={14} /> Acessar
              </a>
              <button 
                onClick={() => deleteItem(item.id)} 
                className={`p-3 rounded-xl transition-all border ${
                  isMinimalist 
                    ? (isLight ? 'bg-zinc-100 text-zinc-900 hover:bg-zinc-900 hover:text-white border-zinc-200' : 'bg-zinc-800 text-white hover:bg-white hover:text-black border-zinc-700')
                    : 'bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white border-rose-500/20'
                }`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
        
        {filtered.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-center opacity-40">
            <Library size={48} className="mb-4 text-zinc-500" />
            <p className="font-black uppercase tracking-widest text-xs">Nenhum recurso encontrado.</p>
          </div>
        )}
      </div>

      {/* Modal de Adição */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${isMinimalist ? (isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400') : `bg-${primaryColor}-600/10 text-${primaryColor}-500`}`}><Plus size={20} /></div>
                <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Adicionar Recurso</h3>
              </div>
              <button onClick={() => setShowModal(false)} className={`p-2 rounded-full hover:bg-zinc-800 transition-colors ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500'}`}><X size={20} /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block text-zinc-500">Título</label>
                <input 
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  placeholder="Ex: Documentação React"
                  className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500`}`}
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block text-zinc-500">URL / Link</label>
                <input 
                  value={newItemUrl}
                  onChange={(e) => setNewItemUrl(e.target.value)}
                  placeholder="https://..."
                  className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500`}`}
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block text-zinc-500">Descrição</label>
                <textarea 
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  placeholder="Do que se trata este link? (Opcional)"
                  className={`w-full p-4 h-24 rounded-xl font-medium outline-none border resize-none ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500`}`}
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest mb-1.5 block text-zinc-500">Tags (Sep. por vírgula)</label>
                <input 
                  value={newItemTags}
                  onChange={(e) => setNewItemTags(e.target.value)}
                  placeholder="Frontend, Tutorial, Video..."
                  className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? `bg-zinc-50 border-zinc-200 focus:border-${primaryColor}-500` : `bg-zinc-900 border-zinc-800 focus:border-${primaryColor}-500`}`}
                />
              </div>
            </div>

            <div className="flex gap-4 pt-2">
              <button onClick={() => setShowModal(false)} className={`flex-1 py-4 rounded-xl font-bold border transition-all ${isLight ? 'border-zinc-200 text-zinc-500 hover:bg-zinc-50' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-900'}`}>Cancelar</button>
              <button onClick={addItem} className={`flex-1 py-4 text-white rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 ${accentClass} hover:opacity-90`}>
                <Save size={18} /> Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(LibraryView);
