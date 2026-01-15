
import React from 'react';
import { 
  Layout, Zap, Target, BarChart2, CheckSquare, Calendar, 
  Trophy, Settings, Camera, HelpCircle, BookOpen, 
  ClipboardList, Sparkles, BookCheck, Briefcase, 
  Route, Library, Clock, NotebookPen, PieChart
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

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, isOpen, settings, t }) => {
  const isLight = settings.theme === 'light';
  const primaryColor = settings.primaryColor || 'indigo';

  const groups = [
    {
      title: 'Principal',
      items: [
        { id: 'dashboard', icon: Layout, label: t.dashboard },
        { id: 'aitutor', icon: Sparkles, label: t.aitutor },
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
      <div className="p-6 border-b border-zinc-900 flex items-center gap-3">
        {/* Dynamic Logo Color */}
        <div className={`w-8 h-8 bg-${primaryColor}-600 rounded-lg flex items-center justify-center font-black text-white`}>F</div>
        <span className="font-black text-xl tracking-tighter">Focus</span>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
        {groups.map((group, idx) => (
          <div key={idx} className="space-y-1">
            <p className="px-3 text-[10px] font-black uppercase tracking-widest text-zinc-600 mb-2">{group.title}</p>
            {group.items.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id as Tab)}
                  className={`w-full flex items-center p-2.5 rounded-xl transition-all group ${
                    isActive 
                      ? `bg-${primaryColor}-600 text-white shadow-lg`
                      : isLight ? 'text-zinc-500 hover:bg-zinc-100' : 'text-zinc-500 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-white' : 'text-zinc-600 group-hover:text-zinc-400'} />
                  <span className={`ml-3 text-sm ${isActive ? 'font-black' : 'font-semibold'}`}>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
