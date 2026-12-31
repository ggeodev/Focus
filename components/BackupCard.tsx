import React from 'react';
import { HardDriveDownload, Upload, History, ShieldCheck } from 'lucide-react';
import { AppState, UserSettings } from '../types';
import { approxBackupKB, backupReminderStatus, daysSince } from '../services/backup';

interface Props {
  state: AppState;
  theme: 'dark' | 'light';
  primaryColor: string;
  isMinimalist?: boolean;
  onExport: () => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpdate: (s: Partial<UserSettings>) => void;
  undoInfo?: string | null;
  onUndo?: () => void;
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtWhen = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const fmtSize = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1).replace('.', ',')} MB` : `${kb} KB`);

const BackupCard: React.FC<Props> = ({ state, theme, primaryColor, isMinimalist, onExport, onFileChange, onUpdate, undoInfo, onUndo }) => {
  const isLight = theme === 'light';
  const cfg = state.settings.backup || { reminderEnabled: true };
  const days = daysSince(cfg.lastExportAt);
  const reminder = backupReminderStatus(state);
  const kb = approxBackupKB(state);

  const card = `p-6 md:p-8 rounded-[2rem] shadow-lg md:col-span-2 transition-all duration-500 ${isLight ? 'bg-white border border-zinc-100 shadow-zinc-200/40' : 'glass-panel'}`;
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const accent = isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  const ghost = isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';

  const statusText = cfg.lastExportAt
    ? (days === 0 ? 'Último backup: hoje' : `Último backup: há ${days} ${days === 1 ? 'dia' : 'dias'} (${fmtDate(cfg.lastExportAt)})`)
    : 'Você ainda não exportou um backup.';

  return (
    <div className={card} data-testid="backup-card">
      <div className="flex items-start gap-3 mb-5">
        <div className={`p-2.5 rounded-xl ${isLight ? 'bg-emerald-50 text-emerald-600' : 'bg-emerald-500/10 text-emerald-400'}`}><ShieldCheck size={18} /></div>
        <div>
          <h2 className={`text-lg font-bold ${isLight ? 'text-zinc-800' : 'text-white'}`}>Backup dos seus dados</h2>
          <p className={`text-sm mt-1 ${reminder.due ? 'text-amber-500 font-semibold' : muted}`} role="status">{statusText}</p>
        </div>
      </div>

      <p className={`text-sm mb-5 leading-relaxed ${muted}`}>
        Seus dados ficam apenas neste navegador. Limpar os dados do site ou trocar de computador apaga tudo, então exporte um arquivo de vez em quando e guarde em um lugar seguro (nuvem, pen drive, e-mail). O arquivo inclui fotos e anotações (≈ {fmtSize(kb)} agora).
      </p>

      <div className="flex flex-wrap gap-3">
        <button onClick={onExport} className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md active:scale-95 transition-all ${accent}`}>
          <HardDriveDownload size={16} /> Exportar backup agora
        </button>
        <label className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold cursor-pointer active:scale-95 transition-all ${ghost}`}>
          <Upload size={16} /> Importar backup
          <input type="file" accept=".json,application/json" className="hidden" aria-label="Escolher arquivo de backup" onChange={onFileChange} />
        </label>
      </div>

      <div className={`mt-6 pt-5 border-t flex items-center justify-between gap-4 ${isLight ? 'border-zinc-100' : 'border-white/10'}`}>
        <div className="min-w-0">
          <p className={`text-sm font-bold ${strong}`}>Lembrete semanal</p>
          <p className={`text-xs mt-0.5 ${muted}`}>Aviso na tela (e notificação, se estiverem ativas) quando passar uma semana sem backup.</p>
        </div>
        <button
          role="switch" aria-checked={cfg.reminderEnabled !== false} aria-label="Lembrete semanal de backup"
          onClick={() => onUpdate({ backup: { ...cfg, reminderEnabled: cfg.reminderEnabled === false } })}
          className={`relative w-12 h-7 rounded-full shrink-0 transition-colors ${cfg.reminderEnabled !== false ? `bg-${primaryColor}-600` : (isLight ? 'bg-zinc-300' : 'bg-zinc-700')}`}
        >
          <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${cfg.reminderEnabled !== false ? 'translate-x-5' : ''}`} />
        </button>
      </div>

      {undoInfo && onUndo && (
        <div className={`mt-5 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${isLight ? 'bg-zinc-50' : 'bg-white/5'}`}>
          <p className={`text-xs max-w-md ${muted}`}>Antes de importar ou resetar, o app guarda uma cópia do que você tinha. Dá para voltar a essa versão (de {fmtWhen(undoInfo)}).</p>
          <button onClick={onUndo} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold ${ghost}`}><History size={14} /> Desfazer última importação ou reset</button>
        </div>
      )}
    </div>
  );
};

export default BackupCard;
