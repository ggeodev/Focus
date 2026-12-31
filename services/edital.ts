import { AppState, TopicStatus } from '../types';
import { foldText } from './richText';

export interface StatusInfo { id: TopicStatus; label: string; short: string; color: string }

export const TOPIC_STATUSES: StatusInfo[] = [
  { id: 'todo', label: 'Não visto', short: 'Não visto', color: '#71717a' },
  { id: 'studying', label: 'Estudando', short: 'Estudando', color: '#f59e0b' },
  { id: 'theory', label: 'Teoria concluída', short: 'Teoria ok', color: '#0ea5e9' },
  { id: 'mastered', label: 'Dominado', short: 'Dominado', color: '#10b981' },
];

export const STATUS_BY_ID: Record<TopicStatus, StatusInfo> =
  Object.fromEntries(TOPIC_STATUSES.map(s => [s.id, s])) as Record<TopicStatus, StatusInfo>;

/** Próximo status ao clicar no botão de status (cicla). */
export const nextStatus = (s: TopicStatus): TopicStatus => {
  const i = TOPIC_STATUSES.findIndex(x => x.id === s);
  return TOPIC_STATUSES[(i + 1) % TOPIC_STATUSES.length].id;
};

/** Matéria "só horas": registra tempo, mas não tem edital, questões nem revisões. */
export const isHoursOnly = (state: Pick<AppState, 'hiddenSubjects'>, subject: string): boolean =>
  (state.hiddenSubjects || []).includes(subject);

/** Matérias com edital e questões (tudo menos as "só horas"). */
export const studySubjects = (state: Pick<AppState, 'subjects' | 'hiddenSubjects'>): string[] =>
  state.subjects.filter(s => !(state.hiddenSubjects || []).includes(s));

export const hoursOnlySubjects = (state: Pick<AppState, 'subjects' | 'hiddenSubjects'>): string[] =>
  state.subjects.filter(s => (state.hiddenSubjects || []).includes(s));

export const getTopicMeta = (state: Pick<AppState, 'topicMetadata'>, subject: string, topic: string) => {
  const m = state.topicMetadata?.[subject]?.[topic];
  return { notes: m?.notes || '', status: (m?.status || 'todo') as TopicStatus, weight: (m?.weight || 2) as 1 | 2 | 3 };
};

export interface SubjectEdital {
  subject: string;
  total: number;
  counts: Record<TopicStatus, number>;
  percent: number;          // % de tópicos com teoria concluída ou dominados
  masteredPercent: number;  // % de tópicos dominados
}

export const subjectEdital = (state: Pick<AppState, 'topics' | 'topicMetadata'>, subject: string): SubjectEdital => {
  const topics = state.topics?.[subject] || [];
  const counts: Record<TopicStatus, number> = { todo: 0, studying: 0, theory: 0, mastered: 0 };
  for (const t of topics) counts[getTopicMeta(state, subject, t).status]++;
  const total = topics.length;
  return {
    subject, total, counts,
    percent: total ? Math.round(((counts.theory + counts.mastered) / total) * 100) : 0,
    masteredPercent: total ? Math.round((counts.mastered / total) * 100) : 0,
  };
};

export interface OverallEdital { total: number; done: number; mastered: number; percent: number; subjects: SubjectEdital[] }

export const overallEdital = (state: Pick<AppState, 'topics' | 'topicMetadata' | 'subjects' | 'hiddenSubjects'>): OverallEdital => {
  const subjects = studySubjects(state).map(s => subjectEdital(state, s));
  const total = subjects.reduce((a, s) => a + s.total, 0);
  const done = subjects.reduce((a, s) => a + s.counts.theory + s.counts.mastered, 0);
  const mastered = subjects.reduce((a, s) => a + s.counts.mastered, 0);
  return { total, done, mastered, percent: total ? Math.round((done / total) * 100) : 0, subjects };
};

/** Segundos estudados por tópico (chave `matéria::tópico`), a partir dos logs de estudo. */
export const topicSeconds = (state: Pick<AppState, 'logs'>): Map<string, number> => {
  const m = new Map<string, number>();
  for (const l of state.logs || []) {
    if (!l.topic) continue;
    const k = `${l.subject}::${l.topic}`;
    m.set(k, (m.get(k) || 0) + l.duration);
  }
  return m;
};

export const subjectSeconds = (state: Pick<AppState, 'logs'>): Map<string, number> => {
  const m = new Map<string, number>();
  for (const l of state.logs || []) m.set(l.subject, (m.get(l.subject) || 0) + l.duration);
  return m;
};

/**
 * Transforma um texto colado (um tópico por linha) em lista de tópicos.
 * Remove numeração e marcadores ("1.", "1.2", "a)", "-", "•"), ignora linhas vazias e repetidas.
 */
export const parseEditalText = (text: string, existing: string[] = []): string[] => {
  const seen = new Set(existing.map(foldText));
  const out: string[] = [];
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    let line = raw.trim();
    // numeração hierárquica (1.2.3), numeração simples com pontuação (1. / 1) / 1- / 1:), letras (a) / A.) e marcadores
    line = line.replace(/^(?:[-–—•·▪●◦*]+|\(?\d+(?:\.\d+)+[.)]?|\(?\d+[.)\-:]|\(?[a-zA-Z][.)])\s+/, '').replace(/\s+/g, ' ').trim();
    if (line.length < 2) continue;
    if (line.length > 200) line = line.slice(0, 200).trim();
    const key = foldText(line);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line);
  }
  return out;
};
