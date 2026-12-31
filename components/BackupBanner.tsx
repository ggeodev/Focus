import React from 'react';
import { HardDriveDownload, X } from 'lucide-react';

interface Props {
  days: number | null;
  neverExported: boolean;
  theme: 'dark' | 'light';
  primaryColor: string;
  isMinimalist?: boolean;
  onExport: () => void;
  onSnooze: (days: number) => void;
}

/** Lembrete discreto de backup: aparece no canto da tela, nunca bloqueia o uso. */
const BackupBanner: React.FC<Props> = ({ days, neverExported, theme, primaryColor, isMinimalist, onExport, onSnooze }) => {
  const isLight = theme === 'light';
  const accent = isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  return (
    <div role="region" aria-label="Lembrete de backup"
      className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[24rem] z-40 p-4 rounded-2xl border shadow-2xl animate-fade-in ${isLight ? 'bg-white border-zinc-200 text-zinc-800' : 'bg-zinc-900 border-zinc-700 text-zinc-100'}`}>
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-amber-500/15 text-amber-500 shrink-0"><HardDriveDownload size={18} /></div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Hora de fazer backup</p>
          <p className={`text-xs mt-1 leading-relaxed ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
            {neverExported ? 'Você ainda não exportou nenhum backup.' : `Faz ${days} ${days === 1 ? 'dia' : 'dias'} desde o último backup.`} Seus dados só existem neste navegador.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={onExport} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${accent}`}>Exportar agora</button>
            <button onClick={() => onSnooze(1)} className={`px-3.5 py-2 rounded-xl text-xs font-bold ${isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'}`}>Amanhã</button>
          </div>
        </div>
        <button onClick={() => onSnooze(7)} aria-label="Dispensar por uma semana" title="Dispensar por uma semana" className={`p-1.5 rounded-lg shrink-0 ${isLight ? 'text-zinc-400 hover:bg-zinc-100' : 'text-zinc-500 hover:bg-white/10'}`}><X size={16} /></button>
      </div>
    </div>
  );
};

export default BackupBanner;
