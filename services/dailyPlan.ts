import { AppState } from '../types';
import { analyzeWeaknesses, TopicStat, WeaknessReport } from './weakness';
import { getWeeklyGoalStatus, PeriodGoalStatus } from './pointsEngine';
import { logDay, toLocalISO } from '../utils';
import { cycleStatus } from './cycle';
import { overallEdital } from './edital';

export type PlanItemKind = 'block' | 'planner' | 'revision' | 'flashcards' | 'weak';
export type BadgeTone = 'late' | 'now' | 'info';
export type SectionId = 'blocks' | 'planner' | 'revisions' | 'flashcards' | 'weak';

export interface PlanItem {
  id: string;
  kind: PlanItemKind;
  title: string;
  subtitle?: string;
  subject?: string;
  topic?: string;
  blockId?: string;
  lessonId?: string;
  count?: number;
  timeLabel?: string;
  badge?: { text: string; tone: BadgeTone };
  done: boolean;
}

export interface PlanSection {
  id: SectionId;
  title: string;
  items: PlanItem[];     // pendentes e concluídos, na ordem de exibição
  pending: number;
  done: number;
  complete: boolean;     // tem itens e nenhum pendente -> a lista some e vira um resumo
}

export interface TodayPlan {
  today: string;
  sections: PlanSection[];
  // listas só com o que falta (usadas por notificações e testes)
  blocks: PlanItem[];
  planner: PlanItem[];
  revisions: PlanItem[];
  flashcards: PlanItem[];
  weak: PlanItem[];
  weakStats: TopicStat[];
  report: WeaknessReport;
  counts: {
    blocksOpen: number; blocksDone: number;
    plannerOpen: number; plannerDone: number;
    revisionsDue: number; revisionsDone: number;
    flashcardsDue: number; flashcardsDone: number;
  };
  pending: number;            // itens que ainda faltam hoje (sem contar sugestões de reforço)
  done: number;               // itens já feitos hoje
  progress: number;           // 0-100
  studiedSecondsToday: number;
  weekly: PeriodGoalStatus;
  cycle: { subject: string; remainingMin: number; percent: number; lap: number } | null;   // próxima matéria do ciclo
  edital: { percent: number; done: number; total: number } | null;                        // cobertura do edital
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

const section = (id: SectionId, title: string, items: PlanItem[]): PlanSection => {
  const done = items.filter(i => i.done).length;
  const pending = items.length - done;
  return { id, title, items, pending, done, complete: id !== 'weak' && items.length > 0 && pending === 0 };
};

/**
 * Monta o plano do dia a partir do que o app já sabe:
 * blocos do cronograma (por horário), tarefas do Planejador, revisões vencidas (mais atrasadas primeiro),
 * flashcards vencidos (agrupados por matéria) e reforço dos tópicos mais fracos.
 * Itens já concluídos hoje continuam na lista (riscados) até que a seção inteira esteja concluída.
 */
export const buildTodayPlan = (state: AppState, now: Date = new Date()): TodayPlan => {
  const today = toLocalISO(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const schedule = state.detailedSchedule || [];
  const allBlocks = state.studyBlocks || [];

  // ---- Blocos do cronograma (abertos e concluídos, por horário) ----
  const sortedBlocks = allBlocks.slice().sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'));
  const blockItems: PlanItem[] = sortedBlocks.map(b => {
    const ev = schedule.find(e => e.id === b.scheduleId);
    const start = toMin(b.startTime);
    const end = toMin(ev?.endTime);
    const tasks = b.tasks || [];
    const tasksDone = tasks.filter(t => t.done).length;
    const done = b.status === 'completed';

    let badge: PlanItem['badge'];
    if (!done) {
      if (start !== null && end !== null && nowMin >= start && nowMin < end) badge = { text: 'Agora', tone: 'now' };
      else if (end !== null && nowMin >= end) badge = { text: 'Passou do horário', tone: 'late' };
      else if (start !== null && start > nowMin && start - nowMin <= 30) badge = { text: `em ${start - nowMin} min`, tone: 'info' };
    }

    return {
      id: `block:${b.id}`, kind: 'block', title: b.subject, subject: b.subject, blockId: b.id, done,
      subtitle: tasks.length > 0 ? `${tasksDone}/${tasks.length} tarefas` : undefined,
      timeLabel: b.startTime ? (ev?.endTime ? `${b.startTime}–${ev.endTime}` : b.startTime) : 'Sem horário',
      badge,
    };
  });

  // ---- Tarefas do Planejador (aulas/tarefas planejadas para hoje) ----
  const dayIndex = now.getDay();
  const plannerItems: PlanItem[] = (state.weeklyLessons || [])
    .filter(l => l.dayIndex === dayIndex)
    .map(l => {
      const tasks = l.tasks || [];
      const td = tasks.filter(t => t.done).length;
      return {
        id: `lesson:${l.id}`, kind: 'planner' as const, title: l.title || l.subject, subject: l.subject, lessonId: l.id, done: !!l.completed,
        subtitle: [l.title && l.subject !== l.title ? l.subject : '', tasks.length > 0 ? `${td}/${tasks.length} tarefas` : ''].filter(Boolean).join(' · ') || undefined,
      };
    });

  // ---- Revisões ----
  const revisoes = state.revisoes || [];
  const dueRevisions = revisoes
    .filter(r => r.dataProxima <= today)
    .slice()
    .sort((a, b) => a.dataProxima.localeCompare(b.dataProxima) || a.materia.localeCompare(b.materia));
  const doneRevisions = revisoes.filter(r => r.dataUltima === today && r.dataProxima > today);

  const revisionItems: PlanItem[] = [
    ...dueRevisions.map(r => {
      const late = daysBetween(r.dataProxima, today);
      return {
        id: `rev:${r.id}`, kind: 'revision' as const, title: r.assunto, subject: r.materia, topic: r.assunto, subtitle: r.materia, done: false,
        badge: late > 0 ? { text: `atrasada ${late} d`, tone: 'late' as const } : { text: 'hoje', tone: 'info' as const },
      };
    }),
    ...doneRevisions.map(r => ({
      id: `rev:${r.id}`, kind: 'revision' as const, title: r.assunto, subject: r.materia, topic: r.assunto, subtitle: r.materia, done: true,
    })),
  ];

  // ---- Flashcards ----
  const cards = state.flashcards || [];
  const dueCards = cards.filter(c => c.nextReviewDate <= today);
  const doneCards = cards.filter(c => c.lastReviewedDate === today && c.nextReviewDate > today);
  const group = (list: typeof cards) => {
    const m = new Map<string, number>();
    list.forEach(c => { const s = c.subject || 'Geral'; m.set(s, (m.get(s) || 0) + 1); });
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  };
  const flashItems: PlanItem[] = [
    ...group(dueCards).map(([subject, count]) => ({
      id: `fc:${subject}`, kind: 'flashcards' as const, title: subject, subject: subject === 'Geral' ? undefined : subject,
      count, subtitle: plural(count, 'cartão', 'cartões'), done: false,
    })),
    ...group(doneCards).map(([subject, count]) => ({
      id: `fc-done:${subject}`, kind: 'flashcards' as const, title: subject, subject: subject === 'Geral' ? undefined : subject,
      count, subtitle: plural(count, 'revisado', 'revisados'), done: true,
    })),
  ];

  // ---- Reforço (fraquezas), sem repetir o que já está nas revisões de hoje ----
  const report = analyzeWeaknesses(state, now);
  const dueTopics = new Set(dueRevisions.map(r => `${r.materia}::${r.assunto}`));
  const weakStats = report.weak.filter(w => !dueTopics.has(w.key)).slice(0, 3);
  const weakItems: PlanItem[] = weakStats.map(w => ({
    id: `weak:${w.key}`, kind: 'weak', title: w.topic, subject: w.subject, topic: w.topic, done: false,
    subtitle: `${w.subject} · ${Math.round(w.accuracy)}% em ${plural(w.total, 'questão', 'questões')}`,
    badge: w.level === 'critical' ? { text: 'crítico', tone: 'late' } : undefined,
  }));

  // ---- Totais ----
  const counts = {
    blocksOpen: blockItems.filter(i => !i.done).length, blocksDone: blockItems.filter(i => i.done).length,
    plannerOpen: plannerItems.filter(i => !i.done).length, plannerDone: plannerItems.filter(i => i.done).length,
    revisionsDue: dueRevisions.length, revisionsDone: doneRevisions.length,
    flashcardsDue: dueCards.length, flashcardsDone: doneCards.length,
  };
  const pending = counts.blocksOpen + counts.plannerOpen + counts.revisionsDue + counts.flashcardsDue;
  const done = counts.blocksDone + counts.plannerDone + counts.revisionsDone + counts.flashcardsDone;
  const total = pending + done;

  const sections = [
    section('blocks', 'Blocos de estudo', blockItems),
    section('planner', 'Tarefas do Planejador', plannerItems),
    section('revisions', 'Revisões', revisionItems),
    section('flashcards', 'Flashcards', flashItems),
    section('weak', 'Reforço sugerido', weakItems),
  ].filter(s => s.items.length > 0);

  const studiedSecondsToday = (state.logs || [])
    .filter(l => logDay(l.date) === today)
    .reduce((acc, l) => acc + l.duration, 0);

  return {
    today, sections,
    blocks: blockItems.filter(i => !i.done),
    planner: plannerItems.filter(i => !i.done),
    revisions: revisionItems.filter(i => !i.done),
    flashcards: flashItems.filter(i => !i.done),
    weak: weakItems,
    weakStats, report, counts, pending, done,
    progress: total > 0 ? Math.round((done / total) * 100) : 0,
    studiedSecondsToday,
    weekly: getWeeklyGoalStatus(state, now),
    cycle: (() => {
      if (state.settings?.cycleEnabled === false) return null;
      const st = cycleStatus(state);
      if (!st || !st.current) return null;
      return { subject: st.current.item.subject, remainingMin: Math.max(1, Math.ceil((st.current.targetSec - st.current.studiedSec) / 60)), percent: st.percent, lap: st.laps + 1 };
    })(),
    edital: (() => {
      const o = overallEdital(state);
      return o.total > 0 ? { percent: o.percent, done: o.done, total: o.total } : null;
    })(),
  };
};

/** Texto curto para notificação / resumo ("2 blocos, 3 revisões e 5 flashcards"). */
export const planSummaryText = (plan: TodayPlan): string => {
  const parts: string[] = [];
  if (plan.counts.blocksOpen > 0) parts.push(plural(plan.counts.blocksOpen, 'bloco de estudo', 'blocos de estudo'));
  if (plan.counts.plannerOpen > 0) parts.push(plural(plan.counts.plannerOpen, 'tarefa do planejador', 'tarefas do planejador'));
  if (plan.counts.revisionsDue > 0) parts.push(plural(plan.counts.revisionsDue, 'revisão', 'revisões'));
  if (plan.counts.flashcardsDue > 0) parts.push(plural(plan.counts.flashcardsDue, 'flashcard', 'flashcards'));
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`;
};
