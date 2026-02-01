
import React from 'react';
import { 
  Layout, Zap, Target, BarChart2, CheckSquare, Calendar, 
  Trophy, Settings, Camera, HelpCircle, BookOpen, 
  ClipboardList, Sparkles, BookCheck, Briefcase, 
  Route, Library, Clock, NotebookPen, PieChart, Crosshair
} from 'lucide-react';
import { Tab, UserSettings } from '../types';

interface SidebarProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  isOpen: boolean;
  settings: UserSettings;
  unlockedAchievements: string[];
  t: any;
  onExport: () => void;
  isMinimalist?: boolean;
}

const Sidebar: React.FC<SidebarProps> = React.memo(({ activeTab, onTabChange, isOpen, settings, t, isMinimalist }) => {
  const isLight = settings.theme === 'light';
  const primaryColor = settings.primaryColor || 'indigo';

  const groups = [
    {
      title: 'Principal',
      items: [
        { id: 'dashboard', icon: Layout, label: t.dashboard },
        { id: 'weekly', icon: Target, label: 'Metas' },
        { id: 'focus', icon: Zap, label: t.focus },
        { id: 'questoes', icon: Crosshair, label: 'Questões' },
      ]
    },
    {
      title: 'Acadêmico',
      items: [
        { id: 'caderno', icon: NotebookPen, label: 'Caderno' },
        { id: 'subjects_manage', icon: BookOpen, label: 'Disciplinas' },
        { id: 'revisoes', icon: BookCheck, label: 'Revisões' },
        { id: 'roteiros', icon: Route, label: 'Roteiros' },
        { id: 'cronograma', icon: Clock, label: 'Cronograma' },
      ]
    },
    {
      title: 'Organização',
      items: [
        { id: 'projetos', icon: Briefcase, label: 'Projetos' },
        { id: 'biblioteca', icon: Library, label: 'Biblioteca' },
        { id: 'calendario', icon: Calendar, label: t.calendar },
        { id: 'stats', icon: BarChart2, label: t.stats },
      ]
    },
    {
      title: 'Social & Config',
      items: [
        { id: 'share', icon: Camera, label: t.shareTitle },
        { id: 'conquistas', icon: Trophy, label: t.achievements },
        { id: 'resumo', icon: PieChart, label: 'Resumo Geral' },
        { id: 'settings', icon: Settings, label: t.settings },
      ]
    }
  ];

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-40 w-64 flex flex-col shrink-0 transition-transform duration-300
      md:relative md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      ${isMinimalist 
        ? (isLight ? 'bg-white border-r border-zinc-200' : 'bg-black border-r border-zinc-800') 
        : (isLight 
            ? 'm-4 rounded-[2.5rem] bg-white/80 backdrop-blur-2xl shadow-2xl border border-white/50' 
            : 'm-4 rounded-[2.5rem] bg-[#0f0f11]/80 backdrop-blur-2xl border border-white/10 shadow-2xl')
      }
    `}>
      <div className={`p-8 mb-2 flex items-center gap-3`}>
        <div className={`w-10 h-10 flex items-center justify-center font-black transition-all ${
          isMinimalist 
            ? `rounded-none ${isLight ? 'bg-black text-white' : 'bg-white text-black'}` 
            : `rounded-xl bg-gradient-to-br from-${primaryColor}-500 to-${primaryColor}-700 text-white shadow-lg shadow-${primaryColor}-600/30`
        }`}>F</div>
        <span className={`font-display font-black text-2xl tracking-tighter ${isLight ? 'text-zinc-800' : 'text-white'}`}>Focus.</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 pb-4 custom-scrollbar space-y-8">
        {groups.map((group, idx) => (
          <div key={idx}>
            <h3 className={`text-[10px] font-black uppercase tracking-widest mb-3 ml-4 opacity-40 ${isLight ? 'text-zinc-600' : 'text-zinc-300'}`}>
              {group.title}
            </h3>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                
                // Minimalist Swiss Style Active State
                if (isMinimalist) {
                  return (
                    <button
                      key={item.id}
                      onClick={() => onTabChange(item.id as Tab)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold border border-transparent transition-all ${
                        isActive
                          ? (isLight ? 'bg-zinc-100 text-black border-zinc-200' : 'bg-zinc-900 text-white border-zinc-800')
                          : (isLight ? 'text-zinc-500 hover:text-black' : 'text-zinc-500 hover:text-white')
                      }`}
                    >
                      <item.icon size={18} className={isActive ? (isLight ? 'text-black' : 'text-white') : ''} />
                      <span>{item.label}</span>
                    </button>
                  );
                }

                // Standard Style
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id as Tab)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group relative overflow-hidden ${
                      isActive
                        ? 'text-white shadow-lg shadow-${primaryColor}-500/20 scale-[1.02]'
                        : isLight 
                          ? 'text-zinc-500 hover:bg-zinc-100/80 hover:text-zinc-900' 
                          : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                    }`}
                  >
                    {isActive && (
                      <div className={`absolute inset-0 bg-gradient-to-r from-${primaryColor}-600 to-${primaryColor}-500 opacity-100 transition-opacity backdrop-blur-md`}></div>
                    )}
                    
                    <item.icon size={18} className={`relative z-10 transition-transform duration-300 group-hover:scale-110 ${isActive ? 'text-white' : ''}`} />
                    <span className={`text-sm font-bold relative z-10 ${isActive ? 'text-white' : ''}`}>
                      {item.label}
                    </span>
                    
                    {isActive && (
                      <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_white] animate-pulse z-10" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
});

export default Sidebar;
