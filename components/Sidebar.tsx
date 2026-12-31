
import React from 'react';
import { 
  Layout, Zap, BookOpen, Code, Settings2
} from 'lucide-react';
import { Tab, UserSettings } from '../types';
import Avatar from './Avatar';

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

// Mapeamento reverso para saber qual Hub está ativo baseado na Tab atual
const getActiveHub = (tab: Tab) => {
  const mapping: Record<string, string[]> = {
    'dashboard': ['dashboard'],
    'focus': ['hoje', 'ciclo', 'focus', 'weekly', 'cronograma', 'zona_de_fogo'],
    'academic': ['subjects_manage', 'caderno', 'questoes', 'fraquezas', 'revisoes', 'flashcards'],
    'ti': ['biblioteca', 'roteiros', 'projetos'],
    'config_stats': ['resumo', 'calendario', 'stats', 'custom_stats', 'conquistas', 'share', 'settings']
  };

  for (const [hub, tabs] of Object.entries(mapping)) {
    if (tabs.includes(tab)) return hub;
  }
  return 'dashboard';
};

const Sidebar: React.FC<SidebarProps> = React.memo(({ activeTab, onTabChange, isOpen, settings, t, isMinimalist }) => {
  const isLight = settings.theme === 'light';
  const primaryColor = settings.primaryColor || 'indigo';
  const activeHub = getActiveHub(activeTab);

  const hubs = [
    { id: 'dashboard', icon: Layout, label: t.dashboard, defaultTab: 'dashboard' },
    { id: 'focus', icon: Zap, label: 'Zona de Foco', defaultTab: 'hoje' },
    { id: 'academic', icon: BookOpen, label: 'Acadêmico', defaultTab: 'subjects_manage' },
    { id: 'ti', icon: Code, label: 'TI', defaultTab: 'projetos' },
    { id: 'config_stats', icon: Settings2, label: 'Config & Stats', defaultTab: 'resumo' },
  ];

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-40 w-24 flex flex-col shrink-0 transition-transform duration-300 items-center py-8
      md:relative md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      ${isMinimalist 
        ? (isLight ? 'bg-white border-r border-zinc-200' : 'bg-black border-r border-zinc-800') 
        : (isLight 
            ? 'm-4 rounded-[2.5rem] bg-white/80 backdrop-blur-2xl shadow-2xl border border-white/50' 
            : 'm-4 rounded-[2.5rem] bg-[#0f0f11]/80 backdrop-blur-2xl border border-white/10 shadow-2xl')
      }
    `}>
      <div className={`mb-12 flex items-center justify-center`}>
        <div className={`w-10 h-10 flex items-center justify-center font-black transition-all text-xl ${
          isMinimalist 
            ? `rounded-none ${isLight ? 'bg-black text-white' : 'bg-white text-black'}` 
            : `rounded-xl bg-gradient-to-br from-${primaryColor}-500 to-${primaryColor}-700 text-white shadow-lg shadow-${primaryColor}-600/30`
        }`}>F.</div>
      </div>

      <nav className="flex-1 flex flex-col gap-6 w-full px-4 items-center">
        {hubs.map((hub) => {
          const isActive = activeHub === hub.id;
          
          return (
            <button
              key={hub.id}
              onClick={() => onTabChange(hub.defaultTab as Tab)}
              className={`group relative w-12 h-12 flex items-center justify-center rounded-2xl transition-all duration-300 ${
                isActive
                  ? (isMinimalist 
                      ? (isLight ? 'bg-black text-white' : 'bg-white text-black')
                      : `bg-${primaryColor}-600 text-white shadow-lg shadow-${primaryColor}-600/30`)
                  : (isLight 
                      ? 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600' 
                      : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300')
              }`}
              title={hub.label}
            >
              <hub.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              
              {/* Tooltip on Hover */}
              <div className={`absolute left-14 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 ${
                isLight ? 'bg-zinc-900 text-white' : 'bg-white text-black'
              }`}>
                {hub.label}
              </div>
            </button>
          );
        })}
      </nav>

      <button
        onClick={() => onTabChange('settings')}
        className="mt-4 mb-1 rounded-full transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white/60"
        title={`${settings.username || 'Perfil'} · Configurações`}
        aria-label="Perfil e configurações"
      >
        <Avatar src={settings.avatar} name={settings.username} size={40} ring />
      </button>
    </aside>
  );
});

export default Sidebar;
