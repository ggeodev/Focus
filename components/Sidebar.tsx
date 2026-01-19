
import React from 'react';
import { 
  Layout, Zap, Target, BarChart2, CheckSquare, Calendar, 
  Trophy, Settings, Camera, HelpCircle, BookOpen, 
  ClipboardList, Sparkles, BookCheck, Briefcase, 
  Route, Library, Clock, NotebookPen, PieChart, Rocket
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
}

const Sidebar: React.FC<SidebarProps> = React.memo(({ activeTab, onTabChange, isOpen, settings, t }) => {
  const isLight = settings.theme === 'light';
  const primaryColor = settings.primaryColor || 'indigo';

  const groups = [
    {
      title: 'Principal',
      items: [
        { id: 'dashboard', icon: Layout, label: t.dashboard },
        { id: 'weekly', icon: Target, label: 'Metas Semanais' },
        { id: 'focus', icon: Zap, label: t.focus },
      ]
    },
    {
      title: 'Acadêmico',
      items: [
        { id: 'caderno', icon: NotebookPen, label: 'Caderno Inteligente' },
        { id: 'subjects_manage', icon: BookOpen, label: 'Disciplinas & Questões' },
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
      fixed inset-y-0 left-0 z-40 w-64 flex flex-col shrink-0 transition-all duration-300 h-full
      md:relative md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      ${isLight ? 'bg-white border-r border-zinc-200' : 'bg-[#000000] border-r border-zinc-900'}
    `}>
      <div className={`p-6 border-b flex items-center gap-3 ${isLight ? 'border-zinc-100' : 'border-zinc-900'}`}>
        <div className={`w-8 h-8 bg-${primaryColor}-600 rounded-lg flex items-center justify-center font-black text-white shadow-lg shadow-${primaryColor}-600/20`}>F</div>
        <span className={`font-black text-xl tracking-tight ${isLight ? 'text-zinc-800' : 'text-white'}`}>Focus</span>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-8">
        {groups.map((group, idx) => (
          <div key={idx}>
            <h3 className={`text-[10px] font-black uppercase tracking-widest mb-4 ml-4 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
              {group.title}
            </h3>
            <div className="space-y-1">
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onTabChange(item.id as Tab)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                      isActive
                        ? `bg-${primaryColor}-600 text-white shadow-lg shadow-${primaryColor}-600/20`
                        : isLight 
                          ? 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900' 
                          : 'text-zinc-500 hover:bg-zinc-900/50 hover:text-zinc-300'
                    }`}
                  >
                    <item.icon size={18} className={isActive ? 'text-white' : (isLight ? 'text-zinc-400 group-hover:text-zinc-600' : 'text-zinc-600 group-hover:text-zinc-400')} />
                    <span className={`text-sm font-bold ${isActive ? 'text-white' : ''}`}>
                      {item.label}
                    </span>
                    {isActive && (
                      <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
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
