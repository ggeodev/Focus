
import React, { useState } from 'react';
import { Briefcase, Plus, Github, Link as LinkIcon, Trash2, LayoutGrid, Kanban as KanbanIcon, Edit, X, Save, ArrowRight, ArrowLeft, Lightbulb, StickyNote, Image as ImageIcon, FileText, Code2, Brain, Rocket, Search } from 'lucide-react';
import { AppState, Projeto, ProjetoTarefa } from '../types';

interface ProjectsViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const ProjectsView: React.FC<ProjectsViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const [view, setView] = useState<'kanban' | 'portfolio'>('kanban'); // kanban = ideas, portfolio = real projects
  const [editProject, setEditProject] = useState<Projeto | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'details' | 'notes'>('details');

  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accentClass = isMinimalist 
    ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
    : `bg-${primaryColor}-600 text-white shadow-lg`;

  // --- ACTIONS ---

  const addProject = (category: 'idea' | 'portfolio') => {
    const newProj: Projeto = {
      id: Date.now().toString(),
      titulo: category === 'idea' ? "Nova Ideia" : "Novo Projeto",
      descricao: "",
      // CORREÇÃO: A tag padrão para ideias deve ser 'Inbox' para aparecer na coluna correta
      tags: category === 'idea' ? ["Inbox"] : ["Dev"], 
      category: category,
      tarefas: [], 
      notes: ""
    };
    updateState(prev => ({
      ...prev,
      projetos: [...prev.projetos, newProj]
    }));
    setEditProject(newProj);
    setActiveModalTab('details');
  };

  const deleteProject = (id: string) => {
    if(!confirm("Deletar este item permanentemente?")) return;
    updateState(prev => ({
      ...prev,
      projetos: prev.projetos.filter(p => p.id !== id)
    }));
    if (editProject?.id === id) setEditProject(null);
  };

  const updateProjectDetails = () => {
    if (!editProject) return;
    
    // Pequena sanitização para garantir que ideias tenham status válido no Kanban se o usuário apagar tudo
    let finalProject = { ...editProject };
    if (finalProject.category === 'idea' && finalProject.tags.length === 0) {
        finalProject.tags = ['Inbox'];
    }

    updateState(prev => ({
      ...prev,
      projetos: prev.projetos.map(p => p.id === finalProject.id ? finalProject : p)
    }));
    setEditProject(null);
  };

  const moveIdea = (projId: string, direction: 'forward' | 'backward') => {
    updateState(prev => ({
      ...prev,
      projetos: prev.projetos.map(p => {
        if (p.id !== projId) return p;
        const currentTag = p.tags[0] || 'Inbox';
        let newTag = currentTag;
        
        // Lógica de Movimentação das Colunas
        if (direction === 'forward') {
          if (currentTag === 'Inbox') newTag = 'Pesquisa';
          else if (currentTag === 'Pesquisa') newTag = 'Pronto';
        } else {
          if (currentTag === 'Pronto') newTag = 'Pesquisa';
          else if (currentTag === 'Pesquisa') newTag = 'Inbox';
        }
        
        // Mantém outras tags, mas atualiza a primeira que define a coluna
        const otherTags = p.tags.slice(1);
        return { ...p, tags: [newTag, ...otherTags] };
      })
    }));
  };

  // Filter Projects
  const ideas = state.projetos.filter(p => p.category === 'idea' || (!p.category && view === 'kanban')); // Legacy fallback
  const portfolio = state.projetos.filter(p => p.category === 'portfolio');

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              {view === 'kanban' ? <Lightbulb size={24} /> : <Briefcase size={24} />}
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {view === 'kanban' ? 'Laboratório de Ideias' : 'Portfólio de Projetos'}
            </h1>
          </div>
          <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>
            {view === 'kanban' ? 'Brainstorming e concepção de novas features.' : 'Sua vitrine de aplicações construídas.'}
          </p>
        </div>

        <div className="flex gap-2 p-1 bg-zinc-900/50 border border-zinc-800 rounded-2xl">
          <button onClick={() => setView('kanban')} className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${view === 'kanban' ? (isMinimalist ? (isLight ? 'bg-white text-black' : 'bg-black text-white') : `bg-${primaryColor}-600 text-white shadow-lg`) : 'text-zinc-500 hover:text-zinc-300'}`}>
            <KanbanIcon size={14} /> Ideias
          </button>
          <button onClick={() => setView('portfolio')} className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${view === 'portfolio' ? (isMinimalist ? (isLight ? 'bg-white text-black' : 'bg-black text-white') : `bg-${primaryColor}-600 text-white shadow-lg`) : 'text-zinc-500 hover:text-zinc-300'}`}>
            <LayoutGrid size={14} /> Portfólio
          </button>
        </div>
      </div>

      {/* VIEW: KANBAN (IDEAS) */}
      {view === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {['Inbox', 'Pesquisa', 'Pronto'].map((col) => {
            // Filtra pela primeira tag. Se não tiver tag, assume 'Inbox'
            const colIdeas = ideas.filter(p => (p.tags[0] || 'Inbox') === col);
            
            let HeaderIcon = Brain;
            let headerText = 'Inbox';
            if (col === 'Pesquisa') { HeaderIcon = Search; headerText = 'Em Pesquisa'; }
            if (col === 'Pronto') { HeaderIcon = Rocket; headerText = 'Pronto p/ Dev'; }

            return (
              <div key={col} className={`p-6 rounded-[2.5rem] border flex flex-col h-full min-h-[500px] transition-colors ${
                isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/20 border-zinc-800'
              }`}>
                <div className="flex justify-between items-center mb-6 px-2">
                  <h3 className={`font-black uppercase tracking-widest text-xs flex items-center gap-2 ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                    <HeaderIcon size={14} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : (isLight ? 'text-zinc-600' : 'text-zinc-400')} /> {headerText}
                  </h3>
                  <div className={`px-2 py-1 rounded-md text-[10px] font-black ${isLight ? 'bg-white text-zinc-400' : 'bg-zinc-800 text-zinc-500'}`}>
                    {colIdeas.length}
                  </div>
                </div>

                <div className="space-y-4 flex-1">
                  {colIdeas.map(idea => (
                    <div 
                      key={idea.id} 
                      onClick={() => { setEditProject(idea); setActiveModalTab('details'); }}
                      className={`p-5 rounded-3xl border shadow-sm group relative cursor-pointer hover:scale-[1.02] transition-all ${
                        isLight 
                          ? `bg-white border-zinc-200 hover:border-${isMinimalist ? 'black' : 'amber-300'} hover:shadow-md` 
                          : `bg-[#18181b] border-zinc-800 hover:border-${isMinimalist ? 'white' : 'amber-500/30'}`
                      }`}
                    >
                      <div className="mb-3">
                        <span className={`text-[10px] font-black uppercase tracking-widest ${isMinimalist ? 'text-zinc-500' : (isLight ? 'text-amber-600' : 'text-amber-500')}`}>
                          {idea.tags.slice(1).join(', ') || 'Sem tags adicionais'}
                        </span>
                      </div>
                      <h4 className={`font-bold text-sm leading-tight mb-2 ${isLight ? 'text-slate-800' : 'text-zinc-100'}`}>{idea.titulo}</h4>
                      <p className={`text-xs line-clamp-3 mb-4 ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>{idea.descricao || "Sem descrição..."}</p>
                      
                      <div className="flex justify-between items-center pt-3 border-t border-dashed border-zinc-500/10">
                         <button onClick={(e) => { e.stopPropagation(); deleteProject(idea.id); }} className="text-zinc-400 hover:text-red-500"><Trash2 size={14} /></button>
                         <div className="flex gap-1">
                           {col !== 'Inbox' && (
                             <button onClick={(e) => { e.stopPropagation(); moveIdea(idea.id, 'backward'); }} className={`p-1.5 rounded-lg ${isLight ? 'bg-zinc-100 hover:bg-zinc-200' : 'bg-zinc-800 hover:bg-zinc-700'}`}><ArrowLeft size={12} /></button>
                           )}
                           {col !== 'Pronto' && (
                             <button onClick={(e) => { e.stopPropagation(); moveIdea(idea.id, 'forward'); }} className={`p-1.5 rounded-lg ${isLight ? 'bg-zinc-100 hover:bg-zinc-200' : 'bg-zinc-800 hover:bg-zinc-700'}`}><ArrowRight size={12} /></button>
                           )}
                         </div>
                      </div>
                    </div>
                  ))}
                  
                  {col === 'Inbox' && (
                    <button 
                      onClick={() => addProject('idea')}
                      className={`w-full py-4 rounded-3xl border-2 border-dashed flex items-center justify-center gap-2 text-xs font-black uppercase tracking-widest transition-all ${
                        isLight 
                          ? `border-zinc-300 text-zinc-400 hover:bg-zinc-50` 
                          : `border-zinc-800 text-zinc-600 hover:bg-zinc-900/40 hover:text-zinc-400`
                      }`}
                    >
                      <Plus size={14} /> Nova Ideia
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW: PORTFOLIO */}
      {view === 'portfolio' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {portfolio.map(project => (
              <div 
                key={project.id} 
                className={`rounded-[2.5rem] overflow-hidden border shadow-2xl group flex flex-col relative transition-all hover:-translate-y-1 ${
                  isLight ? 'bg-white border-zinc-100' : 'bg-[#0c0c0e] border-zinc-800'
                }`}
              >
                <div 
                  className="h-48 bg-cover bg-center relative group-hover:saturate-150 transition-all"
                  style={{ 
                    backgroundImage: project.capaUrl ? `url(${project.capaUrl})` : undefined,
                    backgroundColor: isLight ? '#f4f4f5' : '#18181b'
                  }}
                >
                  {!project.capaUrl && <div className="w-full h-full flex items-center justify-center text-zinc-700"><Code2 size={48} opacity={0.2} /></div>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-60"></div>
                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => { setEditProject(project); setActiveModalTab('details'); }} className="p-2 bg-white/20 backdrop-blur-md rounded-xl text-white hover:bg-white/40 transition-colors"><Edit size={14} /></button>
                    <button onClick={() => deleteProject(project.id)} className="p-2 bg-red-500/40 backdrop-blur-md rounded-xl text-white hover:bg-red-600 transition-colors"><Trash2 size={14} /></button>
                  </div>
                  <div className="absolute bottom-4 left-6 right-6">
                    <h3 className="text-xl font-black text-white leading-tight mb-1">{project.titulo}</h3>
                    <div className="flex gap-2">
                      {project.tags.slice(0,3).map(t => <span key={t} className="text-[9px] font-black uppercase bg-white/20 backdrop-blur-sm text-white px-2 py-0.5 rounded">{t}</span>)}
                    </div>
                  </div>
                </div>
                
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-sm leading-relaxed mb-6 line-clamp-3 opacity-80 flex-1">
                    {project.descricao || "Sem descrição definida."}
                  </p>
                  
                  <div className="flex gap-3 mt-auto">
                     {project.githubUrl ? (
                       <a href={project.githubUrl} target="_blank" className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${isLight ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800' : 'bg-zinc-800 hover:bg-zinc-700 text-white'}`}>
                         <Github size={14} /> Code
                       </a>
                     ) : (
                       <button disabled className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 opacity-50 cursor-not-allowed border ${isLight ? 'border-zinc-200' : 'border-zinc-800'}`}>
                         <Github size={14} /> Code
                       </button>
                     )}
                     <button 
                       onClick={() => { setEditProject(project); setActiveModalTab('notes'); }} 
                       className={`px-4 rounded-xl border transition-all ${isLight ? `border-zinc-200 text-zinc-400 hover:text-${primaryColor}-600 hover:border-${primaryColor}-200` : `border-zinc-700 text-zinc-500 hover:text-white hover:border-zinc-600`}`}
                       title="Anotações & Melhorias"
                     >
                       <StickyNote size={16} />
                     </button>
                  </div>
                </div>
              </div>
            ))}
            
            <button 
              onClick={() => addProject('portfolio')}
              className={`rounded-[2.5rem] border-2 border-dashed flex flex-col items-center justify-center gap-4 min-h-[350px] group transition-all ${
                isLight ? `border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50` : `border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/30`
              }`}
            >
              <div className={`p-5 rounded-full ${isLight ? `bg-zinc-100 text-zinc-400` : `bg-zinc-800 text-zinc-500`}`}>
                <Plus size={32} />
              </div>
              <span className={`font-black uppercase tracking-widest text-xs ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>Novo Projeto</span>
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO */}
      {editProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in bg-black/60 backdrop-blur-sm">
          <div className={`w-full max-w-2xl rounded-[2.5rem] shadow-2xl border flex flex-col animate-slide-in max-h-[90vh] overflow-hidden ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            
            {/* Modal Header */}
            <div className={`p-6 border-b flex justify-between items-center ${isLight ? 'border-zinc-100' : 'border-zinc-800'}`}>
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-2xl ${isMinimalist ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500' : (editProject.category === 'idea' ? 'bg-amber-500/10 text-amber-500' : 'bg-indigo-600/10 text-indigo-500')}`}>
                  {editProject.category === 'idea' ? <Lightbulb size={24} /> : <Briefcase size={24} />}
                </div>
                <div>
                  <h3 className={`text-xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {editProject.category === 'idea' ? 'Detalhes da Ideia' : 'Configurar Projeto'}
                  </h3>
                  <div className="flex gap-2 mt-1">
                    <button 
                      onClick={() => setActiveModalTab('details')}
                      className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg transition-colors ${activeModalTab === 'details' ? (isLight ? 'bg-zinc-900 text-white' : 'bg-white text-black') : (isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500 hover:bg-zinc-800')}`}
                    >
                      Geral
                    </button>
                    <button 
                      onClick={() => setActiveModalTab('notes')}
                      className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-lg transition-colors ${activeModalTab === 'notes' ? (isLight ? 'bg-zinc-900 text-white' : 'bg-white text-black') : (isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500 hover:bg-zinc-800')}`}
                    >
                      Melhorias & Notas
                    </button>
                  </div>
                </div>
              </div>
              <button onClick={() => setEditProject(null)} className={`p-3 rounded-full hover:bg-zinc-800 transition-colors ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500'}`}><X size={20} /></button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
              {activeModalTab === 'details' ? (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest mb-2 block text-zinc-500">Título</label>
                      <input 
                        value={editProject.titulo}
                        onChange={(e) => setEditProject({...editProject, titulo: e.target.value})}
                        className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500'}`}
                      />
                    </div>
                    
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-widest mb-2 block text-zinc-500">Descrição / Anotações</label>
                      <textarea 
                        value={editProject.descricao}
                        onChange={(e) => setEditProject({...editProject, descricao: e.target.value})}
                        className={`w-full p-4 h-32 rounded-xl font-medium outline-none border resize-none ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500'}`}
                        placeholder={editProject.category === 'idea' ? "Detalhe sua ideia aqui..." : "O que é esse projeto?"}
                      />
                    </div>

                    <div className={`grid ${editProject.category === 'idea' ? 'grid-cols-1' : 'grid-cols-2'} gap-4`}>
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest mb-2 block text-zinc-500">Tags (Sep. vírgula)</label>
                        <input 
                          value={editProject.tags.join(', ')}
                          onChange={(e) => setEditProject({...editProject, tags: e.target.value.split(',').map(t => t.trim())})}
                          className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500'}`}
                        />
                      </div>
                      
                      {editProject.category !== 'idea' && (
                        <div>
                          <label className="text-[10px] font-black uppercase tracking-widest mb-2 block text-zinc-500">Repositório (URL)</label>
                          <input 
                            value={editProject.githubUrl || ''}
                            onChange={(e) => setEditProject({...editProject, githubUrl: e.target.value})}
                            className={`w-full p-4 rounded-xl font-bold outline-none border ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500'}`}
                            placeholder="https://github.com/..."
                          />
                        </div>
                      )}
                    </div>

                    {editProject.category !== 'idea' && (
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest mb-2 block text-zinc-500">URL da Imagem de Capa</label>
                        <div className="flex gap-4">
                          <div className={`w-20 h-20 rounded-xl shrink-0 bg-cover bg-center border ${isLight ? 'border-zinc-200' : 'border-zinc-800'}`} style={{ backgroundImage: editProject.capaUrl ? `url(${editProject.capaUrl})` : undefined }}>
                             {!editProject.capaUrl && <ImageIcon className="m-auto h-full text-zinc-600" size={24} />}
                          </div>
                          <input 
                            value={editProject.capaUrl || ''}
                            onChange={(e) => setEditProject({...editProject, capaUrl: e.target.value})}
                            className={`flex-1 p-4 rounded-xl font-bold outline-none border ${isLight ? 'bg-zinc-50 border-zinc-200 focus:border-indigo-500' : 'bg-zinc-900 border-zinc-800 focus:border-indigo-500'}`}
                            placeholder="https://..."
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col">
                  <div className={`flex items-center gap-2 mb-4 p-3 rounded-xl ${isMinimalist ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500' : (isLight ? 'bg-indigo-50 text-indigo-700' : 'bg-indigo-500/10 text-indigo-400')}`}>
                    <StickyNote size={18} />
                    <p className="text-xs font-bold">Use este espaço para Changelogs, ideias de features futuras e bugs conhecidos.</p>
                  </div>
                  <textarea 
                    value={editProject.notes || ''}
                    onChange={(e) => setEditProject({...editProject, notes: e.target.value})}
                    className={`flex-1 w-full p-6 rounded-2xl font-mono text-sm outline-none border resize-none leading-relaxed ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-800 focus:border-indigo-500' : 'bg-zinc-900 border-zinc-800 text-zinc-300 focus:border-indigo-500'}`}
                    placeholder="- [ ] Adicionar modo escuro&#10;- [x] Corrigir bug no login&#10;..."
                  />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className={`p-6 border-t flex gap-4 ${isLight ? 'border-zinc-100 bg-zinc-50' : 'border-zinc-800 bg-zinc-900/50'}`}>
              <button onClick={() => setEditProject(null)} className={`px-8 py-4 rounded-xl font-bold border transition-all ${isLight ? 'border-zinc-300 text-zinc-500 hover:bg-zinc-200' : 'border-zinc-700 text-zinc-400 hover:bg-zinc-800'}`}>
                Cancelar
              </button>
              <button onClick={updateProjectDetails} className={`flex-1 py-4 text-white rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 ${accentClass} hover:opacity-90`}>
                <Save size={18} /> Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(ProjectsView);
