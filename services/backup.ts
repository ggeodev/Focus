import { AppState } from '../types';

export const BACKUP_APP = 'focus';
export const BACKUP_FORMAT_VERSION = 1;
export const REMINDER_EVERY_DAYS = 7;
const NEVER_EXPORTED_GRACE_DAYS = 3;   // quem nunca exportou só é lembrado depois de alguns dias de uso

export interface BackupFile {
  app: typeof BACKUP_APP;
  format: number;
  exportedAt: string;
  data: AppState;
}

export const buildBackup = (state: AppState, now: Date = new Date()): BackupFile => ({
  app: BACKUP_APP, format: BACKUP_FORMAT_VERSION, exportedAt: now.toISOString(), data: state,
});

export const backupFileName = (now: Date = new Date()): string => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `Focus-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
};

export const serializeBackup = (state: AppState, now: Date = new Date()): string =>
  JSON.stringify(buildBackup(state, now));

/** Aceita o arquivo novo (com envelope) e também os exportados antes (estado "puro"). */
export const unwrapBackup = (json: unknown): unknown => {
  if (json && typeof json === 'object' && !Array.isArray(json)) {
    const o = json as Record<string, unknown>;
    if (o.app === BACKUP_APP && o.data && typeof o.data === 'object') return o.data;
  }
  return json;
};

export const daysSince = (iso: string | undefined, now: Date = new Date()): number | null => {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.floor((now.getTime() - t) / 86400000);
};

const hasAnyData = (s: AppState) => (s.logs?.length || 0) + (s.questionLogs?.length || 0) + (s.caderno?.length || 0) + (s.revisoes?.length || 0) + (s.flashcards?.length || 0) > 0;

const earliestActivity = (s: AppState): number | null => {
  const times: number[] = [];
  for (const l of s.logs || []) times.push(new Date(l.date).getTime());
  for (const l of s.questionLogs || []) times.push(new Date(l.date).getTime());
  for (const n of s.caderno || []) times.push(new Date(n.createdAt).getTime());
  const valid = times.filter(t => !Number.isNaN(t));
  return valid.length ? Math.min(...valid) : null;
};

export interface ReminderStatus { due: boolean; neverExported: boolean; days: number | null }

/** O lembrete semanal está pendente? (passou 7 dias do último backup, respeitando "lembrar depois") */
export const backupReminderStatus = (state: AppState, now: Date = new Date()): ReminderStatus => {
  const cfg = state.settings.backup;
  const none: ReminderStatus = { due: false, neverExported: !cfg?.lastExportAt, days: daysSince(cfg?.lastExportAt, now) };
  if (cfg && cfg.reminderEnabled === false) return none;
  if (!hasAnyData(state)) return none;
  if (cfg?.snoozeUntil && new Date(cfg.snoozeUntil).getTime() > now.getTime()) return none;

  const days = daysSince(cfg?.lastExportAt, now);
  if (days !== null) return { due: days >= REMINDER_EVERY_DAYS, neverExported: false, days };

  const first = earliestActivity(state);
  const used = first === null ? 0 : Math.floor((now.getTime() - first) / 86400000);
  return { due: used >= NEVER_EXPORTED_GRACE_DAYS, neverExported: true, days: null };
};

export const approxBackupKB = (state: AppState): number => Math.round(JSON.stringify(state).length / 1024);

/** Dispara o download do arquivo de backup (somente navegador). Devolve o nome do arquivo. */
export const downloadBackup = (state: AppState, now: Date = new Date()): string => {
  const name = backupFileName(now);
  const url = URL.createObjectURL(new Blob([serializeBackup(state, now)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return name;
};
