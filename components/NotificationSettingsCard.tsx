import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { NotificationSettings, UserSettings } from '../types';
import { DEFAULT_NOTIFICATION_SETTINGS } from '../constants/initialState';
import {
  getNotificationPermission, isNotificationSupported, notify, NotifPermission, requestNotificationPermission,
} from '../services/notifications';

interface Props {
  settings: UserSettings;
  onUpdate: (s: Partial<UserSettings>) => void;
  theme: 'dark' | 'light';
  primaryColor: string;
  isMinimalist?: boolean;
}

const NotificationSettingsCard: React.FC<Props> = ({ settings, onUpdate, theme, primaryColor, isMinimalist }) => {
  const isLight = theme === 'light';
  const cfg: NotificationSettings = { ...DEFAULT_NOTIFICATION_SETTINGS, ...(settings.notifications || {}) };
  const [permission, setPermission] = useState<NotifPermission>(getNotificationPermission());
  const [message, setMessage] = useState<string | null>(null);

  const save = (patch: Partial<NotificationSettings>) => onUpdate({ notifications: { ...cfg, ...patch } });

  const handleMaster = async () => {
    setMessage(null);
    if (cfg.enabled) { save({ enabled: false }); return; }
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') save({ enabled: true });
    else if (result === 'denied') setMessage('O navegador bloqueou as notificações para este site. Libere nas permissões do site e tente de novo.');
    else if (result === 'unsupported') setMessage('Este navegador não oferece notificações. No iPhone, instale o Focus na Tela de Início (iOS 16.4 ou superior).');
    else setMessage('A permissão não foi concedida.');
  };

  const handleTest = async () => {
    const ok = await notify({ title: 'Focus', body: 'As notificações estão funcionando.', tag: 'focus-test' });
    setMessage(ok ? 'Notificação de teste enviada.' : 'Não foi possível enviar. Confira a permissão do navegador.');
  };

  const cardCls = `p-6 rounded-[2rem] shadow-lg md:col-span-2 transition-all duration-500 ${
    isLight ? 'bg-white border border-zinc-100 shadow-zinc-200/40' : 'glass-panel'
  }`;
  const label = isLight ? 'text-zinc-700' : 'text-zinc-200';
  const hint = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const field = `px-3 py-2 rounded-xl border text-sm font-semibold outline-none transition-all ${
    isLight ? `bg-zinc-50 border-zinc-200 text-zinc-900 focus:border-${primaryColor}-500` : `bg-zinc-900/50 border-zinc-800 text-white focus:border-${primaryColor}-500`
  }`;
  const disabled = !cfg.enabled;

  const check = (checked: boolean, onChange: (v: boolean) => void, text: string, extra?: React.ReactNode) => (
    <div className={`flex flex-wrap items-center gap-3 ${disabled ? 'opacity-50' : ''}`}>
      <label className="flex items-center gap-3 cursor-pointer">
        <input type="checkbox" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} className="w-4 h-4 accent-current" />
        <span className={`text-sm font-medium ${label}`}>{text}</span>
      </label>
      {extra}
    </div>
  );

  return (
    <div className={cardCls}>
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${isMinimalist ? (isLight ? 'bg-zinc-100 text-black' : 'bg-zinc-800 text-white') : (isLight ? 'bg-amber-50 text-amber-600' : 'bg-amber-500/10 text-amber-400')}`}>
            <Bell size={18} />
          </div>
          <h2 className={`text-lg font-bold ${isLight ? 'text-zinc-800' : 'text-white'}`}>Notificações</h2>
        </div>
        <button
          role="switch"
          aria-checked={cfg.enabled}
          aria-label="Ativar notificações"
          onClick={handleMaster}
          disabled={!isNotificationSupported() && permission === 'unsupported' && !cfg.enabled}
          className={`relative w-12 h-7 rounded-full transition-colors ${cfg.enabled ? `bg-${primaryColor}-600` : (isLight ? 'bg-zinc-300' : 'bg-zinc-700')}`}
        >
          <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${cfg.enabled ? 'translate-x-5' : ''}`} />
        </button>
      </div>

      <div className="space-y-4">
        {check(cfg.dailyReminder, v => save({ dailyReminder: v }), 'Lembrete diário do que falta estudar',
          <input type="time" value={cfg.reminderTime} disabled={disabled || !cfg.dailyReminder}
            onChange={e => e.target.value && save({ reminderTime: e.target.value })} className={field} aria-label="Horário do lembrete diário" />)}

        {check(cfg.blockReminder, v => save({ blockReminder: v }), 'Avisar antes de cada bloco do cronograma',
          <select value={cfg.blockLeadMinutes} disabled={disabled || !cfg.blockReminder}
            onChange={e => save({ blockLeadMinutes: Number(e.target.value) })} className={field} aria-label="Antecedência do aviso">
            {[5, 10, 15, 30].map(m => <option key={m} value={m}>{m} min antes</option>)}
          </select>)}

        {check(cfg.pomodoroEnd, v => save({ pomodoroEnd: v }), 'Avisar quando o pomodoro ou a pausa terminar (app em segundo plano)')}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          onClick={handleTest}
          disabled={disabled}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all disabled:opacity-40 ${isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'}`}
        >
          Enviar notificação de teste
        </button>
        {message && <span className={`text-xs ${hint}`} role="status">{message}</span>}
      </div>

      <p className={`text-xs mt-4 leading-relaxed ${hint}`}>
        Os avisos chegam enquanto o Focus estiver aberto, seja em uma aba ou instalado como app, mesmo em segundo plano. Com o app totalmente fechado o navegador não entrega nada, porque isso exigiria um servidor de push.
        {permission === 'denied' && ' As notificações estão bloqueadas neste navegador.'}
      </p>
    </div>
  );
};

export default NotificationSettingsCard;
