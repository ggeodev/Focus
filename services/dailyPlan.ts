import { AppState } from '../types';
import { analyzeWeaknesses, TopicStat, WeaknessReport } from './weakness';
import { getWeeklyGoalStatus, PeriodGoalStatus } from './pointsEngine';
import { logDay, toLocalISO } from '../utils';

export type PlanItemKind = 'block' | 'revision' | 'flashcards' | 'weak';
export type BadgeTone = 'late' | 'now' | 'info';

export interface PlanItem {
  id: string;
  kind: PlanItemKind;
  title: string;
  subtitle?: string;
  subject?: string;
  topic?: string;
  blockId?: string;
  count?: number;
  timeLabel?: string;
  badge?: { text: string; tone: BadgeTone };
}

export interface TodayPlan {
  today: string;
  blocks: PlanItem[];
  revisions: PlanItem[];
  flashcards: PlanItem[];
  weak: PlanItem[];
  weakStats: TopicStat[];
  report: WeaknessReport;
  counts: {
    blocksOpen: number;
    blocksDone: number;
    revisionsDue: number;
    revisionsDone: number;
    flashcardsDue: number;
    flashcardsDone: number;
  };
  pending: number;            // itens que ainda faltam hoje (sem contar sugestões de reforço)
  done: number;               // itens já feitos hoje
  progress: number;           // 0-100
  studiedSecondsToday: number;
  weekly: PeriodGoalStatus;
}

const toMin = (hhmm?: string): number | null => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

const daysBetween = (fromISO: string, toISO: string): number => {
  const a = new Date(fromISO + 'T12:00:00').getTime();
  const b = new Date(toISO + 'T12:00:00').getTime();
  return Math.max(0, Math.round((b - a) / 86400000));
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Monta a fila do dia a partir do que o app já sabe:
 * blocos do cronograma (por horário) → revisões vencidas (mais atrasadas primeiro)
 * → flashcards vencidos (agrupados por matéria) → reforço dos tópicos mais fracos.
 */
export const buildTodayPlan = (state: AppState, now: Date = new Date()): TodayPlan => {
  const today = toLocalISO(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const schedule = state.detailedSchedule || [];
  const allBlocks = state.studyBlocks || [];

  // ---- Blocos do cronograma ----
  const openBlocks = allBlocks
    .filter(b => b.status === 'open')
    .slice()
    .sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'));
  const blocksDone = allBlocks.filter(b => b.status === 'completed').length;

  const blocks: PlanItem[] = openBlocks.map(b => {
    const ev = schedule.find(e => e.id === b.scheduleId);
    const start = toMin(b.startTime);
    const end = toMin(ev?.endTime);
    const tasks = b.tasks || [];
    const tasksDone = tasks.filter(t => t.done).length;

    let badge: PlanItem['badge'];
    if (start !== null && end !== null && nowMin >= start && nowMin < end) badge = { text: 'Agora', tone: 'now' };
    else if (end !== null && nowMin >= end) badge = { text: 'Passou do horário', tone: 'late' };
    else if (start !== null && start > nowMin && start - nowMin <= 30) badge = { text: `em ${start - nowMin} min`, tone: 'info' };

    return {
      id: `block:${b.id}`,
      kind: 'block',
      title: b.subject,
      subject: b.subject,
      blockId: b.id,
      subtitle: tasks.length > 0 ? `${tasksDone}/${tasks.length} tarefas` : undefined,
      timeLabel: b.startTime ? (ev?.endTime ? `${b.startTime}–${ev.endTime}` : b.startTime) : 'Sem horário',
      badge,
    };
  });

  // ---- Revisões ----
  const revisoes = state.revisoes || [];
  const dueRevisions = revisoes
    .filter(r => r.dataProxima <= today)
    .slice()
    .sort((a, b) => a.dataProxima.localeCompare(b.dataProxima) || a.materia.localeCompare(b.materia));
  const revisionsDone = revisoes.filter(r => r.dataUltima === today && r.dataProxima > today).length;

  const revisions: PlanItem[] = dueRevisions.map(r => {
    const late = daysBetween(r.dataProxima, today);
    return {
      id: `rev:${r.id}`,
      kind: 'revision',
      title: r.assunto,
      subject: r.materia,
      topic: r.assunto,
      subtitle: r.materia,
      badge: late > 0 ? { text: `atrasada ${late} d`, tone: 'late' } : { text: 'hoje', tone: 'info' },
    };
  });

  // ---- Flashcards ----
  const cards = state.flashcards || [];
  const dueCards = cards.filter(c => c.nextReviewDate <= today);
  const flashcardsDone = cards.filter(c => c.lastReviewedDate === today && c.nextReviewDate > today).length;

  const bySubject = new Map<string, number>();
  dueCards.forEach(c => {
    const s = c.subject || 'Geral';
    bySubject.set(s, (bySubject.get(s) || 0) + 1);
  });
  const flashcards: PlanItem[] = Array.from(bySubject.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([subject, count]) => ({
      id: `fc:${subject}`,
      kind: 'flashcards',
      title: subject,
      subject: subject === 'Geral' ? undefined : subject,
      count,
      subtitle: plural(count, 'cartão', 'cartões'),
    }));

  // ---- Reforço (fraquezas), sem repetir o que já está nas revisões de hoje ----
  const report = analyzeWeaknesses(state, now);
  const dueTopics = new Set(dueRevisions.map(r => `${r.materia}::${r.assunto}`));
  const weakStats = report.weak.filter(w => !dueTopics.has(w.key)).slice(0, 3);
  const weak: PlanItem[] = weakStats.map(w => ({
    id: `weak:${w.key}`,
    kind: 'weak',
    title: w.topic,
    subject: w.subject,
    topic: w.topic,
    subtitle: `${w.subject} · ${Math.round(w.accuracy)}% em ${plural(w.total, 'questão', 'questões')}`,
    badge: w.level === 'critical' ? { text: 'crítico', tone: 'late' } : undefined,
  }));

  // ---- Totais ----
  const counts = {
    blocksOpen: openBlocks.length,
    blocksDone,
    revisionsDue: dueRevisions.length,
    revisionsDone,
    flashcardsDue: dueCards.length,
    flashcardsDone,
  };
  const pending = counts.blocksOpen + counts.revisionsDue + counts.flashcardsDue;
  const done = counts.blocksDone + counts.revisionsDone + counts.flashcardsDone;
  const total = pending + done;
  const progress = total > 0 ? Math.round((done / total) * 100) : 0;

  const studiedSecondsToday = (state.logs || [])
    .filter(l => logDay(l.date) === today)
    .reduce((acc, l) => acc + l.duration, 0);

  return {
    today, blocks, revisions, flashcards, weak, weakStats, report,
    counts, pending, done, progress, studiedSecondsToday,
    weekly: getWeeklyGoalStatus(state, now),
  };
};

/** Texto curto para notificação / resumo ("2 blocos, 3 revisões e 5 flashcards"). */
export const planSummaryText = (plan: TodayPlan): string => {
  const parts: string[] = [];
  if (plan.counts.blocksOpen > 0) parts.push(plural(plan.counts.blocksOpen, 'bloco de estudo', 'blocos de estudo'));
  if (plan.counts.revisionsDue > 0) parts.push(plural(plan.counts.revisionsDue, 'revisão', 'revisões'));
  if (plan.counts.flashcardsDue > 0) parts.push(plural(plan.counts.flashcardsDue, 'flashcard', 'flashcards'));
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`;
};
