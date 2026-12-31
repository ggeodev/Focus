import { AppState, CycleItem, StudyCycle } from '../types';

export interface CycleItemProgress {
  item: CycleItem;
  studiedSec: number;
  targetSec: number;
  ratio: number;      // 0..1
  done: boolean;
}

export interface CycleStatus {
  items: CycleItemProgress[];
  current: CycleItemProgress | null;   // primeira matéria (na ordem) que ainda não bateu a meta
  completed: boolean;
  totalTargetSec: number;
  totalStudiedSec: number;             // limitado à meta de cada matéria
  percent: number;
  laps: number;
}

/** Progresso do ciclo: tempo estudado em cada matéria desde o início da volta atual. */
export const cycleStatus = (state: Pick<AppState, 'logs' | 'studyCycle'>): CycleStatus | null => {
  const cycle = state.studyCycle;
  if (!cycle || cycle.items.length === 0) return null;
  const start = new Date(cycle.lapStart).getTime();
  const bySubject = new Map<string, number>();
  for (const l of state.logs || []) {
    if (new Date(l.date).getTime() >= start) bySubject.set(l.subject, (bySubject.get(l.subject) || 0) + l.duration);
  }
  const items: CycleItemProgress[] = cycle.items.map(item => {
    const studiedSec = bySubject.get(item.subject) || 0;
    const targetSec = item.minutes * 60;
    return { item, studiedSec, targetSec, ratio: Math.min(1, studiedSec / targetSec), done: studiedSec >= targetSec };
  });
  const totalTargetSec = items.reduce((a, i) => a + i.targetSec, 0);
  const totalStudiedSec = items.reduce((a, i) => a + Math.min(i.studiedSec, i.targetSec), 0);
  return {
    items,
    current: items.find(i => !i.done) || null,
    completed: items.every(i => i.done),
    totalTargetSec, totalStudiedSec,
    percent: totalTargetSec ? Math.round((totalStudiedSec / totalTargetSec) * 100) : 0,
    laps: cycle.laps,
  };
};

export interface CycleBuildEntry { subject: string; peso: number; dificuldade: number }

/**
 * Distribui o tempo total do ciclo entre as matérias proporcionalmente a peso x dificuldade,
 * arredondando para múltiplos de `step` minutos (mínimo de um passo por matéria).
 */
export const buildCycleItems = (entries: CycleBuildEntry[], totalMinutes: number, step = 15): CycleItem[] => {
  const valid = entries.filter(e => e.peso > 0 && e.dificuldade > 0);
  const sum = valid.reduce((a, e) => a + e.peso * e.dificuldade, 0);
  if (valid.length === 0 || sum === 0) return [];
  return valid.map(e => {
    const raw = (totalMinutes * (e.peso * e.dificuldade)) / sum;
    return { id: `cy-${e.subject}`, subject: e.subject, minutes: Math.max(step, Math.round(raw / step) * step) };
  });
};

export const startNewLap = (cycle: StudyCycle, now: Date = new Date()): StudyCycle => ({
  ...cycle, lapStart: now.toISOString(), laps: cycle.laps + 1,
});

/** Texto "2h30" / "45min" a partir de minutos. */
export const formatMinutes = (min: number): string => {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
};
