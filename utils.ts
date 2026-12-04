
import { StudyLog } from './types';

export const formatTime = (s: number) => {
  const h = Math.floor(s / 3600).toString().padStart(2, '0');
  const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
  const sec = (s % 60).toString().padStart(2, '0');
  return h === '00' ? `${m}:${sec}` : `${h}:${m}:${sec}`;
};

export const formatTimeShort = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h === 0 && m === 0) return `${s}s`;
  if (h === 0) return `${m}m`;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

export const toLocalISO = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getTodayISO = () => toLocalISO(new Date());

export const getStartOfWeekISO = (from: Date = new Date()) => {
  const d = new Date(from);
  const day = d.getDay(); // 0 is Sunday
  const diff = d.getDate() - day; // Adjust to Sunday
  d.setDate(diff);
  return toLocalISO(d);
};

/**
 * Dia local (YYYY-MM-DD) de um timestamp ISO guardado nos logs.
 * Os logs são salvos em UTC (toISOString); agrupar por `split('T')[0]` joga
 * estudos feitos à noite no dia seguinte (ex.: UTC-3 depois das 21h).
 */
export const logDay = (iso: string): string => toLocalISO(new Date(iso));

/** Data local (YYYY-MM-DD) de hoje + n dias. */
export const addDaysISO = (n: number, from: Date = new Date()): string => {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return toLocalISO(d);
};

/** Converte o valor de um input numérico em contagem segura (nunca NaN/negativa). */
export const toCount = (v: number | string | undefined | null): number => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const getStartOfMonthISO = () => {
  const d = new Date();
  d.setDate(1);
  return toLocalISO(d);
};

/**
 * Calcula a sequência de dias seguidos (streak atual).
 */
export const calculateStreak = (logs: StudyLog[]): number => {
  if (!logs || logs.length === 0) return 0;

  // Extrai datas únicas locais e ordena (mais nova para mais velha)
  const uniqueDays = Array.from(
    new Set(logs.map(l => toLocalISO(new Date(l.date))))
  ).sort((a, b) => b.localeCompare(a)); // Descending sort ensures latest date is first

  if (uniqueDays.length === 0) return 0;

  const today = getTodayISO();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = toLocalISO(yesterdayDate);

  // Se o dia mais recente não for hoje nem ontem, a sequência quebrou
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) {
    return 0;
  }

  let streak = 0;
  // Convert most recent log date string back to Date object for calculation
  let checkDate = new Date(uniqueDays[0] + 'T12:00:00'); 

  for (const dayStr of uniqueDays) {
    const currentCheckStr = toLocalISO(checkDate);
    
    if (dayStr === currentCheckStr) {
      streak++;
      // Go back one day
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
};

/**
 * Calcula o recorde histórico de sequência (Max Streak).
 */
export const calculateMaxStreak = (logs: StudyLog[]): number => {
  if (!logs || logs.length === 0) return 0;

  const uniqueDays = Array.from(
    new Set(logs.map(l => toLocalISO(new Date(l.date))))
  ).sort((a, b) => a.localeCompare(b)); // Ordena do mais antigo para o mais novo

  if (uniqueDays.length === 0) return 0;

  let maxStreak = 1;
  let currentStreak = 1;

  for (let i = 1; i < uniqueDays.length; i++) {
    const prevDate = new Date(uniqueDays[i - 1] + 'T12:00:00');
    const currDate = new Date(uniqueDays[i] + 'T12:00:00');
    
    const diffTime = Math.abs(currDate.getTime() - prevDate.getTime());
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 

    if (diffDays === 1) {
      currentStreak++;
    } else {
      currentStreak = 1;
    }
    
    if (currentStreak > maxStreak) {
      maxStreak = currentStreak;
    }
  }

  return maxStreak;
};
