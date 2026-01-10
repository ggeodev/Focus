
import React, { useState } from 'react';
import { Briefcase, Plus, Github, Link as LinkIcon, Trash2, LayoutGrid, Kanban as KanbanIcon } from 'lucide-react';
import { AppState, Projeto } from '../types';

interface ProjectsViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const ProjectsView: React.FC<ProjectsViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const [view, setView] = useState<'kanban' | 'portfolio'>('kanban');

  const addProject = () => {
    const title = prompt("Título do projeto:");
    if (!title) return;
    updateState(prev => ({
      ...prev,
      projetos: [...prev.projetos, {
        id: Date.now().toString(),
        titulo: title,
        descricao: "Descrição do projeto...",
        tags: ["Estudo"],
        tarefas: []
      }]
    }));
  };

  const moveTask = (projId: string, taskId: string, newStatus: any) => {
    updateState(prev => ({
      ...prev,
      projetos: prev.projetos.map(p => {
        if (p.id !== projId) return p;
        return {
          ...p,
          tarefas: p.tarefas.map(t => t.id === taskId ? { ...t, status: newStatus } : t)
        };
      })
    }));
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600 rounded-2xl text-white shadow-lg shadow-blue-600/20">
              <Briefcase size={24} />
            </div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Projetos & Portfólio</h1>
          </div>
          <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Gerencie suas aplicações práticas e vitrine de talentos.</p>
        </div>
        <button 
          onClick={addProject}
          className="p-4 bg-indigo-600 text-white rounded-2xl shadow-xl shadow-indigo-600/20 hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={24} />
        </button>
      </div>

      <div className="flex gap-2 p-1 bg-zinc-900/50 border border-zinc-800 rounded-2xl w-fit">
        <button onClick={() => setView('kanban')} className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${view === 'kanban' ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}><KanbanIcon size={14} /> Kanban</button>
        <button onClick={() => setView('portfolio')} className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${view === 'portfolio' ? 'bg-indigo-600 text-white shadow-lg' : 'text-zinc-500 hover:text-zinc-300'}`}><LayoutGrid size={14} /> Portfólio</button>
      </div>

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {['todo', 'doing', 'done'].map(status => (
            <div key={status} className={`p-6 rounded-[2.5rem] border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/40 border-zinc-800'}`}>
              <h3 className="font-black uppercase tracking-widest text-[10px] mb-6 text-zinc-500">{status}</h3>
              <div className="space-y-4">
                {state.projetos.flatMap(p => p.tarefas.filter(t => t.status === status).map(task => (
                  <div key={task.id} className={`p-4 rounded-2xl border shadow-sm ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
                    <p className="font-bold text-sm mb-4">{task.texto}</p>
                    <div className="flex gap-2">
                      {status !== 'todo' && <button onClick={() => moveTask(state.projetos.find(proj => proj.tarefas.includes(task))!.id, task.id, 'todo')} className="text-[10px] font-black uppercase text-zinc-500">Voltar</button>}
                      {status !== 'done' && <button onClick={() => moveTask(state.projetos.find(proj => proj.tarefas.includes(task))!.id, task.id, status === 'todo' ? 'doing' : 'done')} className="text-[10px] font-black uppercase text-indigo-500">Avançar</button>}
                    </div>
                  </div>
                )))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {state.projetos.map(project => (
            <div key={project.id} className={`rounded-[2.5rem] overflow-hidden border shadow-2xl group transition-all ${isLight ? 'bg-white border-zinc-100' : 'bg-zinc-900 border-zinc-800 hover:border-indigo-500/30'}`}>
              <div className="h-48 bg-indigo-600/10 flex items-center justify-center relative overflow-hidden">
                {project.capaUrl ? <img src={project.capaUrl} className="w-full h-full object-cover" /> : <Briefcase size={64} className="text-indigo-500/20" />}
                <div className="absolute top-4 right-4 flex gap-2">
                  <a href={project.githubUrl} target="_blank" className="p-2 bg-black/50 backdrop-blur-md rounded-lg text-white"><Github size={16} /></a>
                </div>
              </div>
              <div className="p-8">
                <div className="flex gap-2 mb-4">
                  {project.tags.map(t => <span key={t} className="px-2 py-0.5 bg-indigo-500/10 text-indigo-500 rounded text-[9px] font-black uppercase">{t}</span>)}
                </div>
                <h3 className="text-xl font-black mb-2">{project.titulo}</h3>
                <p className="text-sm text-zinc-500 leading-relaxed mb-6">{project.descricao}</p>
                <button className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-xs font-black uppercase tracking-widest transition-all">Ver Detalhes</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectsView;
