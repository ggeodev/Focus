
import React, { useState } from 'react';
import { Library, Search, Plus, ExternalLink, Tag, Trash2 } from 'lucide-react';
import { AppState, BibliotecaItem } from '../types';

interface LibraryViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const LibraryView: React.FC<LibraryViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const [search, setSearch] = useState('');

  const filtered = state.biblioteca.filter(i => i.titulo.toLowerCase().includes(search.toLowerCase()) || i.tags.some(t => t.toLowerCase().includes(search.toLowerCase())));

  const addItem = () => {
    const url = prompt("URL do recurso:");
    if (!url) return;
    const titulo = prompt("Título:");
    updateState(prev => ({
      ...prev,
      biblioteca: [...prev.biblioteca, { id: Date.now().toString(), titulo: titulo || "Sem Título", url, tags: ["Recurso"] }]
    }));
  };

  const deleteItem = (id: string) => {
    updateState(prev => ({ ...prev, biblioteca: prev.biblioteca.filter(i => i.id !== id) }));
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-600 rounded-2xl text-white shadow-lg shadow-purple-600/20">
              <Library size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Biblioteca de Elite</h1>
          </div>
          <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Documentação, artigos e vídeos centralizados.</p>
        </div>
        <button onClick={addItem} className="p-4 bg-indigo-600 text-white rounded-2xl shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all"><Plus size={24} /></button>
      </div>

      <div className={`flex items-center gap-4 px-6 py-4 rounded-2xl border ${isLight ? 'bg-white border-zinc-200 shadow-sm' : 'bg-zinc-900/50 border-zinc-800'}`}>
        <Search className="text-zinc-500" size={20} />
        <input 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Pesquisar por título ou tag..."
          className="flex-1 bg-transparent border-none outline-none font-bold text-sm"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(item => (
          <div key={item.id} className={`p-8 rounded-[2.5rem] border shadow-xl flex flex-col justify-between group transition-all ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900/40 border-zinc-800 hover:border-indigo-500/30'}`}>
            <div>
              <div className="flex gap-2 mb-6">
                {item.tags.map(tag => (
                  <span key={tag} className="flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 text-indigo-500 rounded-lg text-[9px] font-black uppercase"><Tag size={10} /> {tag}</span>
                ))}
              </div>
              <h3 className="text-lg font-black leading-tight mb-2 group-hover:text-indigo-500 transition-colors">{item.titulo}</h3>
              <p className="text-[10px] text-zinc-600 font-mono truncate mb-8">{item.url}</p>
            </div>
            <div className="flex gap-3">
              <a href={item.url} target="_blank" className="flex-1 flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition-all"><ExternalLink size={14} /> Abrir</a>
              <button onClick={() => deleteItem(item.id)} className="p-3 bg-rose-500/10 text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LibraryView;
