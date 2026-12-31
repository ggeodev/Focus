import React from 'react';
import { Repeat } from 'lucide-react';
import { UserSettings } from '../types';

interface Props {
  settings: UserSettings;
  onUpdate: (s: Partial<UserSettings>) => void;
  theme: 'dark' | 'light';
  primaryColor: string;
}

/** Recursos opcionais: quem não usa pode esconder a aba correspondente. */
const FeaturesCard: React.FC<Props> = ({ settings, onUpdate, theme, primaryColor }) => {
  const isLight = theme === 'light';
  const on = settings.cycleEnabled !== false;
  return (
    <div className={`p-6 rounded-[2rem] shadow-lg md:col-span-2 ${isLight ? 'bg-white border border-zinc-100 shadow-zinc-200/40' : 'glass-panel'}`}>
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2.5 rounded-xl ${isLight ? 'bg-sky-50 text-sky-600' : 'bg-sky-500/10 text-sky-400'}`}><Repeat size={18} /></div>
        <h2 className={`text-lg font-bold ${isLight ? 'text-zinc-800' : 'text-white'}`}>Recursos opcionais</h2>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className={`text-sm font-bold ${isLight ? 'text-zinc-900' : 'text-white'}`}>Ciclo de estudos</p>
          <p className={`text-xs mt-0.5 ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>Mostra a aba "Ciclo" na Zona de Foco. Desligar só esconde a aba; o ciclo configurado é mantido.</p>
        </div>
        <button
          role="switch" aria-checked={on} aria-label="Mostrar ciclo de estudos" onClick={() => onUpdate({ cycleEnabled: !on })}
          className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${on ? `bg-${primaryColor}-600` : (isLight ? 'bg-zinc-300' : 'bg-zinc-700')}`}
        >
          <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
        </button>
      </div>
    </div>
  );
};

export default FeaturesCard;
