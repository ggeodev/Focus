import { AppState, ErrorReasonCounts, TopicMetadata, TopicStatus } from '../types';
import { foldText } from './richText';
import { isErrorReasonId } from '../constants/errorReasons';

/** Operações sobre matérias e tópicos (funções puras: recebem o estado e devolvem um novo). */

export const SUBJECT_PALETTE = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#0ea5e9', '#a855f7', '#ef4444', '#14b8a6', '#84cc16', '#f97316'];

const sameName = (a: string, b: string) => foldText(a.trim()) === foldText(b.trim());

export const addSubject = (s: AppState, rawName: string, hoursOnly = false): AppState => {
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (!name || s.subjects.some(x => sameName(x, name))) return s;
  return {
    ...s,
    subjects: [...s.subjects, name],
    hiddenSubjects: hoursOnly ? [...(s.hiddenSubjects || []), name] : (s.hiddenSubjects || []),
    questions: { ...s.questions, [name]: { correct: 0, incorrect: 0 } },
    topics: { ...s.topics, [name]: [] },
    subjectColors: { ...s.subjectColors, [name]: SUBJECT_PALETTE[s.subjects.length % SUBJECT_PALETTE.length] },
  };
};

export const toggleHoursOnly = (s: AppState, subject: string): AppState => {
  const cur = s.hiddenSubjects || [];
  return { ...s, hiddenSubjects: cur.includes(subject) ? cur.filter(x => x !== subject) : [...cur, subject] };
};

const moveKey = <T,>(obj: Record<string, T> | undefined, from: string, to: string): Record<string, T> => {
  const out = { ...(obj || {}) };
  if (from in out) { out[to] = out[from]; delete out[from]; }
  return out;
};

/** Renomeia a matéria em TODOS os lugares onde ela aparece (histórico, notas, ciclo, planejador...). */
export const renameSubject = (s: AppState, oldN: string, rawNew: string): AppState => {
  const newN = rawNew.trim().replace(/\s+/g, ' ');
  if (!newN || newN === oldN || !s.subjects.includes(oldN)) return s;
  if (s.subjects.some(x => x !== oldN && sameName(x, newN))) return s;
  const ren = (x: string) => (x === oldN ? newN : x);
  return {
    ...s,
    subjects: s.subjects.map(ren),
    hiddenSubjects: (s.hiddenSubjects || []).map(ren),
    questions: moveKey(s.questions, oldN, newN),
    topics: moveKey(s.topics, oldN, newN),
    subjectColors: moveKey(s.subjectColors, oldN, newN),
    goals: moveKey(s.goals, oldN, newN),
    topicMetadata: moveKey(s.topicMetadata, oldN, newN),
    logs: s.logs.map(l => (l.subject === oldN ? { ...l, subject: newN } : l)),
    questionLogs: (s.questionLogs || []).map(l => (l.subject === oldN ? { ...l, subject: newN } : l)),
    revisoes: (s.revisoes || []).map(r => (r.materia === oldN ? { ...r, materia: newN } : r)),
    detailedSchedule: (s.detailedSchedule || []).map(e => (e.subject === oldN ? { ...e, subject: newN } : e)),
    studyBlocks: (s.studyBlocks || []).map(b => (b.subject === oldN ? { ...b, subject: newN } : b)),
    weeklyLessons: (s.weeklyLessons || []).map(l => (l.subject === oldN ? { ...l, subject: newN } : l)),
    caderno: (s.caderno || []).map(n => (n.subject === oldN ? { ...n, subject: newN } : n)),
    flashcards: (s.flashcards || []).map(c => (c.subject === oldN ? { ...c, subject: newN } : c)),
    cronograma: Object.fromEntries(Object.entries(s.cronograma || {}).map(([k, d]) => [k, { ...d, materias: (d.materias || []).map(m => (m.nome === oldN ? { ...m, nome: newN } : m)) }])) as AppState['cronograma'],
    studyCycle: s.studyCycle ? { ...s.studyCycle, items: s.studyCycle.items.map(i => (i.subject === oldN ? { ...i, subject: newN } : i)) } : undefined,
  };
};

/** Exclui a matéria e o que depende dela (o histórico de horas e de questões é mantido nas estatísticas). */
export const deleteSubject = (s: AppState, name: string): AppState => {
  const drop = <T,>(o: Record<string, T> | undefined) => { const c = { ...(o || {}) }; delete c[name]; return c; };
  const items = s.studyCycle ? s.studyCycle.items.filter(i => i.subject !== name) : [];
  return {
    ...s,
    subjects: s.subjects.filter(x => x !== name),
    hiddenSubjects: (s.hiddenSubjects || []).filter(x => x !== name),
    questions: drop(s.questions), topics: drop(s.topics), goals: drop(s.goals), subjectColors: drop(s.subjectColors), topicMetadata: drop(s.topicMetadata),
    revisoes: (s.revisoes || []).filter(r => r.materia !== name),
    flashcards: (s.flashcards || []).filter(c => c.subject !== name),
    studyBlocks: (s.studyBlocks || []).filter(b => !(b.subject === name && b.status === 'open')),
    studyCycle: s.studyCycle ? (items.length ? { ...s.studyCycle, items } : undefined) : undefined,
  };
};

export const addTopics = (s: AppState, subject: string, names: string[]): AppState => {
  const cur = s.topics[subject] || [];
  const seen = new Set(cur.map(x => foldText(x)));
  const add: string[] = [];
  for (const raw of names) {
    const t = raw.trim().replace(/\s+/g, ' ');
    if (!t || seen.has(foldText(t))) continue;
    seen.add(foldText(t)); add.push(t);
  }
  if (!add.length) return s;
  return { ...s, topics: { ...s.topics, [subject]: [...cur, ...add] } };
};

/** Renomeia o tópico levando junto status, notas, revisões, histórico e anotações. */
export const renameTopic = (s: AppState, subject: string, oldT: string, rawNew: string): AppState => {
  const newT = rawNew.trim().replace(/\s+/g, ' ');
  const cur = s.topics[subject] || [];
  if (!newT || newT === oldT || !cur.includes(oldT)) return s;
  if (cur.some(x => x !== oldT && sameName(x, newT))) return s;
  const meta = { ...(s.topicMetadata?.[subject] || {}) };
  if (oldT in meta) { meta[newT] = meta[oldT]; delete meta[oldT]; }
  return {
    ...s,
    topics: { ...s.topics, [subject]: cur.map(x => (x === oldT ? newT : x)) },
    topicMetadata: { ...(s.topicMetadata || {}), [subject]: meta },
    revisoes: (s.revisoes || []).map(r => (r.materia === subject && r.assunto === oldT ? { ...r, assunto: newT } : r)),
    logs: s.logs.map(l => (l.subject === subject && l.topic === oldT ? { ...l, topic: newT } : l)),
    questionLogs: (s.questionLogs || []).map(l => (l.subject === subject && l.topic === oldT ? { ...l, topic: newT } : l)),
    caderno: (s.caderno || []).map(n => (n.subject === subject && n.topic === oldT ? { ...n, topic: newT } : n)),
  };
};

export const deleteTopic = (s: AppState, subject: string, topic: string): AppState => {
  const meta = { ...(s.topicMetadata?.[subject] || {}) };
  delete meta[topic];
  return {
    ...s,
    topics: { ...s.topics, [subject]: (s.topics[subject] || []).filter(x => x !== topic) },
    topicMetadata: { ...(s.topicMetadata || {}), [subject]: meta },
    revisoes: (s.revisoes || []).filter(r => !(r.materia === subject && r.assunto === topic)),
  };
};

export const setTopicMeta = (s: AppState, subject: string, topic: string, patch: Partial<TopicMetadata>): AppState => {
  const prev: TopicMetadata = s.topicMetadata?.[subject]?.[topic] || { notes: '' };
  return { ...s, topicMetadata: { ...(s.topicMetadata || {}), [subject]: { ...(s.topicMetadata?.[subject] || {}), [topic]: { ...prev, ...patch } } } };
};

/** Estudar um tópico "não visto" o move para "estudando" (nunca rebaixa um status mais avançado). */
export const markTopicStudying = (s: AppState, subject: string, topic?: string): AppState => {
  if (!topic || !(s.topics[subject] || []).includes(topic)) return s;
  const cur: TopicStatus = s.topicMetadata?.[subject]?.[topic]?.status || 'todo';
  return cur === 'todo' ? setTopicMeta(s, subject, topic, { status: 'studying' }) : s;
};

const cleanReasons = (reasons: ErrorReasonCounts | undefined, incorrect: number): ErrorReasonCounts | undefined => {
  if (!reasons) return undefined;
  const out: Record<string, number> = {};
  let left = incorrect;
  for (const [k, v] of Object.entries(reasons)) {
    if (!isErrorReasonId(k)) continue;
    const c = Math.min(left, Math.max(0, Math.floor(Number(v) || 0)));
    if (c > 0) { out[k] = c; left -= c; }
  }
  return Object.keys(out).length ? (out as ErrorReasonCounts) : undefined;
};

/** Registra um lote de questões (totais da matéria + histórico por tópico, com motivos dos erros). */
export const recordQuestions = (
  s: AppState, subject: string, topic: string | undefined, correctRaw: number, incorrectRaw: number,
  reasons?: ErrorReasonCounts, now: Date = new Date()
): AppState => {
  const correct = Math.max(0, Math.floor(Number(correctRaw) || 0));
  const incorrect = Math.max(0, Math.floor(Number(incorrectRaw) || 0));
  if (correct + incorrect === 0 || !s.subjects.includes(subject)) return s;
  const cur = s.questions[subject] || { correct: 0, incorrect: 0 };
  const next: AppState = {
    ...s,
    questions: { ...s.questions, [subject]: { correct: cur.correct + correct, incorrect: cur.incorrect + incorrect } },
    questionLogs: [...(s.questionLogs || []), {
      id: now.getTime(), date: now.toISOString(), subject, topic: topic || undefined, correct, incorrect, reasons: cleanReasons(reasons, incorrect),
    }],
  };
  return markTopicStudying(next, subject, topic);
};
