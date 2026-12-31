
import React, { useState, useEffect, useRef } from 'react';
import { Search, Command, ArrowRight, Layout, Zap, Calendar, BookOpen, Settings, Flame, Sun, Crosshair, NotebookPen } from 'lucide-react';
import { Note } from '../types';
import { matchNote, parseQuery } from '../services/richText';
import { Tab } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: Tab) => void;
  onToggleTheme: () => void;
  theme: 'dark' | 'light';
  t: any;
  notes?: Note[];
  onOpenNote?: (id: string) => void;
  onQuickNote?: () => void;
}

interface Cmd { id: string; label: string; icon: any; type: 'nav' | 'action'; tab?: string; action?: () => void }

const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onNavigate, onToggleTheme, theme, t, notes = [], onOpenNote, onQuickNote }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const isLight = theme === 'light';

  const commands: Cmd[] = [
    { id: 'dashboard', label: t.dashboard, icon: Layout, type: 'nav', tab: 'dashboard' },
    { id: 'hoje', label: 'Hoje (plano do dia)', icon: Sun, type: 'nav', tab: 'hoje' },
    { id: 'focus', label: t.focus, icon: Zap, type: 'nav', tab: 'focus' },
    { id: 'fraquezas', label: 'Mapa de fraquezas', icon: Crosshair, type: 'nav', tab: 'fraquezas' },
    { id: 'zona_de_fogo', label: 'Zona de Fogo (Pontos & Recompensas)', icon: Flame, type: 'nav', tab: 'zona_de_fogo' },
    { id: 'schedule', label: t.cronograma || 'Cronograma', icon: Calendar, type: 'nav', tab: 'cronograma' },
    { id: 'subjects', label: 'Matérias', icon: BookOpen, type: 'nav', tab: 'subjects_manage' },
    { id: 'flashcards', label: 'Flashcards & Lembrança', icon: BookOpen, type: 'nav', tab: 'flashcards' },
    { id: 'settings', label: t.settings, icon: Settings, type: 'nav', tab: 'settings' },
    { id: 'caderno', label: 'Caderno', icon: NotebookPen, type: 'nav', tab: 'caderno' },
    { id: 'ciclo', label: 'Ciclo de estudos', icon: Flame, type: 'nav', tab: 'ciclo' },
    { id: 'materias', label: 'Matérias e edital', icon: BookOpen, type: 'nav', tab: 'subjects_manage' },
    { id: 'backup', label: 'Backup dos dados', icon: Settings, type: 'nav', tab: 'settings' },
    ...(onQuickNote ? [{ id: 'quick-note', label: 'Nova nota rápida (Shift+N)', icon: NotebookPen, type: 'action' as const, action: onQuickNote }] : []),
    { id: 'theme', label: 'Alternar Tema Claro/Escuro', icon: isLight ? Command : Command, type: 'action', action: onToggleTheme },
  ];

  // Anotações encontradas por título, matéria ou etiqueta (a busca no texto completo fica no Caderno)
  const noteCommands: Cmd[] = (() => {
    if (!onOpenNote || query.trim().length < 2) return [];
    const q = parseQuery(query);
    return notes
      .map(n => ({ n, m: matchNote(n, q, '') }))
      .filter(r => r.m !== null)
      .sort((a, b) => b.m!.score - a.m!.score)
      .slice(0, 6)
      .map(({ n }) => ({ id: `note-${n.id}`, label: `Anotação: ${n.title || 'Sem título'} · ${n.subject}`, icon: NotebookPen, type: 'action', action: () => onOpenNote(n.id) } as Cmd));
  })();

  const filteredCommands = [
    ...commands.filter(cmd => cmd.label.toLowerCase().includes(query.toLowerCase())),
    ...noteCommands,
  ];

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = filteredCommands[selectedIndex];
        if (cmd) {
          if (cmd.type === 'nav') onNavigate(cmd.tab as Tab);
          if (cmd.type === 'action' && cmd.action) cmd.action();
          onClose();
        }
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onNavigate, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh] px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>
      
      <div className={`relative w-full max-w-lg rounded-2xl shadow-2xl border overflow-hidden animate-slide-up ${isLight ? 'bg-white border-zinc-200' : 'bg-[#18181b] border-zinc-800'}`}>
        <div className={`flex items-center gap-3 px-4 py-4 border-b ${isLight ? 'border-zinc-100' : 'border-zinc-800'}`}>
          <Search size={20} className={isLight ? 'text-zinc-400' : 'text-zinc-500'} />
          <input 
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            placeholder="O que você precisa?"
            className={`flex-1 bg-transparent outline-none text-lg font-medium ${isLight ? 'text-zinc-800 placeholder-zinc-400' : 'text-white placeholder-zinc-600'}`}
          />
          <div className={`px-2 py-1 rounded text-[10px] font-bold border ${isLight ? 'bg-zinc-100 border-zinc-200 text-zinc-500' : 'bg-zinc-800 border-zinc-700 text-zinc-500'}`}>
            ESC
          </div>
        </div>

        <div className="max-h-[300px] overflow-y-auto py-2">
          {filteredCommands.map((cmd, index) => (
            <button
              key={cmd.id}
              onClick={() => {
                if (cmd.type === 'nav') onNavigate(cmd.tab as Tab);
                if (cmd.type === 'action' && cmd.action) cmd.action();
                onClose();
              }}
              className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors ${
                index === selectedIndex 
                  ? (isLight ? 'bg-zinc-100' : 'bg-zinc-800') 
                  : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <cmd.icon size={18} className={index === selectedIndex ? (isLight ? 'text-zinc-900' : 'text-white') : 'text-zinc-500'} />
                <span className={`text-sm font-medium ${index === selectedIndex ? (isLight ? 'text-zinc-900' : 'text-white') : (isLight ? 'text-zinc-600' : 'text-zinc-400')}`}>
                  {cmd.label}
                </span>
              </div>
              {index === selectedIndex && <ArrowRight size={14} className={isLight ? 'text-zinc-400' : 'text-zinc-600'} />}
            </button>
          ))}
          {filteredCommands.length === 0 && (
            <div className="px-4 py-8 text-center text-zinc-500 text-sm">
              Nenhum comando encontrado.
            </div>
          )}
        </div>
        
        <div className={`px-4 py-2 border-t text-[10px] font-medium flex justify-end gap-4 ${isLight ? 'bg-zinc-50 border-zinc-100 text-zinc-400' : 'bg-zinc-900 border-zinc-800 text-zinc-600'}`}>
           <span>⇅ Navegar</span>
           <span>↵ Selecionar</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
