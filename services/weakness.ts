import { AppState, ErrorReasonCounts, QuestionLog } from '../types';
import { ErrorReasonId } from '../constants/errorReasons';
import { logDay, toLocalISO } from '../utils';

export type WeaknessLevel = 'critical' | 'weak' | 'ok' | 'strong' | 'insufficient';

export const NO_TOPIC_LABEL = 'Sem tópico';
export const MIN_SAMPLES = 8;          // abaixo disso o acerto ainda não é confiável
const RECENT_DAYS = 30;
const HALF_LIFE_DAYS = 45;             // peso das questões cai pela metade a cada 45 dias
const TARGET_ACCURACY = 0.8;           // meta de acerto usada na prioridade
const PRIOR_WEIGHT = 5;                // "questões fantasmas" a 70% para suavizar amostras pequenas
const PRIOR_ACCURACY = 0.7;

export interface TopicStat {
  key: string;                  // `${subject}::${topic}`
  subject: string;
  topic: string;                // NO_TOPIC_LABEL quando o lote não tinha tópico
  hasTopic: boolean;
  total: number;
  correct: number;
  incorrect: number;
  accuracy: number;             // 0-100, histórico completo
  recentTotal: number;
  recentAccuracy: number | null; // últimos 30 dias (null se não houve questões)
  trend: 'up' | 'down' | 'flat' | null;
  reasons: ErrorReasonCounts;   // motivos classificados nos erros deste tópico
  topReason: ErrorReasonId | null;
  lastDate: string | null;      // YYYY-MM-DD local
  daysSince: number | null;
  weightedAccuracy: number;     // 0-100, com peso por recência e suavização
  priority: number;             // maior = mais urgente
  level: WeaknessLevel;
}

export interface SubjectStat {
  subject: string;
  total: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  untopicedTotal: number;
}

export interface WeaknessReport {
  topics: TopicStat[];          // todos, ordenados por prioridade
  weak: TopicStat[];            // critical + weak (apenas com tópico), ordenados por prioridade
  subjects: SubjectStat[];
  untopicedTotal: number;       // questões lançadas sem tópico
  totalQuestions: number;
  reasonTotals: ErrorReasonCounts;  // motivos de erro somados
  totalErrors: number;
  classifiedErrors: number;     // erros que receberam um motivo
}

const daysBetween = (fromISO: string, to: Date): number => {
  const from = new Date(fromISO + 'T12:00:00');
  const end = new Date(toLocalISO(to) + 'T12:00:00');
  return Math.max(0, Math.round((end.getTime() - from.getTime()) / 86400000));
};

const classify = (total: number, weightedAcc: number): WeaknessLevel => {
  if (total < MIN_SAMPLES) return 'insufficient';
  if (weightedAcc < 50) return 'critical';
  if (weightedAcc < 70) return 'weak';
  if (weightedAcc < 85) return 'ok';
  return 'strong';
};

export const analyzeWeaknesses = (
  state: Pick<AppState, 'questionLogs' | 'subjects'> & { hiddenSubjects?: string[] },
  now: Date = new Date()
): WeaknessReport => {
  // matérias "só horas" não têm questões: ficam de fora da análise
  const subjectsSet = new Set((state.subjects || []).filter(s => !(state.hiddenSubjects || []).includes(s)));
  const logs: QuestionLog[] = (state.questionLogs || []).filter(
    l => subjectsSet.has(l.subject) && (l.correct + l.incorrect) > 0
  );

  interface Acc {
    subject: string; topic: string; hasTopic: boolean;
    correct: number; incorrect: number;
    wCorrect: number; wIncorrect: number;
    recentCorrect: number; recentIncorrect: number;
    prevCorrect: number; prevIncorrect: number;
    reasons: Record<string, number>;
    lastDate: string | null;
  }
  const map = new Map<string, Acc>();
  const subjMap = new Map<string, SubjectStat>();
  let untopicedTotal = 0;
  const reasonTotals: Record<string, number> = {};
  let totalErrors = 0, classifiedErrors = 0;

  for (const l of logs) {
    const day = logDay(l.date);
    const age = daysBetween(day, now);
    const weight = Math.pow(0.5, age / HALF_LIFE_DAYS);
    const hasTopic = !!(l.topic && l.topic.trim() && l.topic !== 'Geral');
    const topic = hasTopic ? l.topic!.trim() : NO_TOPIC_LABEL;
    const key = `${l.subject}::${topic}`;

    let a = map.get(key);
    if (!a) {
      a = {
        subject: l.subject, topic, hasTopic,
        correct: 0, incorrect: 0, wCorrect: 0, wIncorrect: 0,
        recentCorrect: 0, recentIncorrect: 0, prevCorrect: 0, prevIncorrect: 0,
        reasons: {},
        lastDate: null,
      };
      map.set(key, a);
    }
    a.correct += l.correct;
    a.incorrect += l.incorrect;
    totalErrors += l.incorrect;
    for (const [k, v] of Object.entries(l.reasons || {})) {
      const c = Math.max(0, Math.floor(Number(v) || 0));
      if (!c) continue;
      a.reasons[k] = (a.reasons[k] || 0) + c;
      reasonTotals[k] = (reasonTotals[k] || 0) + c;
      classifiedErrors += c;
    }
    a.wCorrect += l.correct * weight;
    a.wIncorrect += l.incorrect * weight;
    if (age <= RECENT_DAYS) {
      a.recentCorrect += l.correct;
      a.recentIncorrect += l.incorrect;
    } else if (age <= RECENT_DAYS * 3) {
      a.prevCorrect += l.correct;
      a.prevIncorrect += l.incorrect;
    }
    if (!a.lastDate || day > a.lastDate) a.lastDate = day;

    let s = subjMap.get(l.subject);
    if (!s) {
      s = { subject: l.subject, total: 0, correct: 0, incorrect: 0, accuracy: 0, untopicedTotal: 0 };
      subjMap.set(l.subject, s);
    }
    s.correct += l.correct;
    s.incorrect += l.incorrect;
    s.total += l.correct + l.incorrect;
    if (!hasTopic) {
      s.untopicedTotal += l.correct + l.incorrect;
      untopicedTotal += l.correct + l.incorrect;
    }
  }

  const topics: TopicStat[] = Array.from(map.entries()).map(([key, a]) => {
    const total = a.correct + a.incorrect;
    const recentTotal = a.recentCorrect + a.recentIncorrect;
    const prevTotal = a.prevCorrect + a.prevIncorrect;
    const accuracy = total > 0 ? (a.correct / total) * 100 : 0;
    const recentAccuracy = recentTotal > 0 ? (a.recentCorrect / recentTotal) * 100 : null;

    let trend: TopicStat['trend'] = null;
    if (recentTotal >= 5 && prevTotal >= 5) {
      const diff = recentAccuracy! - (a.prevCorrect / prevTotal) * 100;
      trend = diff >= 8 ? 'up' : diff <= -8 ? 'down' : 'flat';
    }

    const wTotal = a.wCorrect + a.wIncorrect;
    const adj = (a.wCorrect + PRIOR_ACCURACY * PRIOR_WEIGHT) / (wTotal + PRIOR_WEIGHT);
    const weightedAccuracy = adj * 100;
    const level = classify(total, weightedAccuracy);

    const daysSince = a.lastDate ? daysBetween(a.lastDate, now) : null;
    // Prioridade: distância da meta × volume (raiz, para não premiar só quantidade) + bônus por abandono.
    const gap = Math.max(0, TARGET_ACCURACY - adj);
    const staleBonus = daysSince !== null && daysSince > 14 && gap > 0 ? Math.min(0.5, (daysSince - 14) / 60) : 0;
    const priority = gap * Math.sqrt(Math.max(wTotal, 1)) + gap * staleBonus;

    const topReason = (Object.entries(a.reasons).sort((x, y) => y[1] - x[1])[0]?.[0] as ErrorReasonId | undefined) || null;
    return {
      key, subject: a.subject, topic: a.topic, hasTopic: a.hasTopic,
      total, correct: a.correct, incorrect: a.incorrect, accuracy,
      recentTotal, recentAccuracy, trend, reasons: a.reasons as ErrorReasonCounts, topReason,
      lastDate: a.lastDate, daysSince,
      weightedAccuracy, priority, level,
    };
  }).sort((x, y) => y.priority - x.priority);

  const weak = topics.filter(t => t.hasTopic && (t.level === 'critical' || t.level === 'weak'));

  const subjects = Array.from(subjMap.values())
    .map(s => ({ ...s, accuracy: s.total > 0 ? (s.correct / s.total) * 100 : 0 }))
    .sort((a, b) => b.total - a.total);

  return {
    topics, weak, subjects,
    untopicedTotal,
    totalQuestions: subjects.reduce((acc, s) => acc + s.total, 0),
    reasonTotals: reasonTotals as ErrorReasonCounts, totalErrors, classifiedErrors,
  };
};

/**
 * Intervalo máximo (em dias) para a próxima revisão de um tópico, conforme o acerto.
 * Tópico com baixo acerto volta mais cedo. Devolve null quando não há dados suficientes
 * ou quando o desempenho é bom (sem limite).
 */
export const maxIntervalForTopic = (
  report: WeaknessReport,
  subject: string,
  topic: string
): number | null => {
  const stat = report.topics.find(t => t.subject === subject && t.topic === topic && t.hasTopic);
  if (!stat || stat.level === 'insufficient') return null;
  if (stat.level === 'critical') return 3;
  if (stat.level === 'weak') return 7;
  if (stat.weightedAccuracy < 80) return 14;
  return null;
};

export const LEVEL_LABEL: Record<WeaknessLevel, string> = {
  critical: 'Crítico',
  weak: 'Fraco',
  ok: 'Em evolução',
  strong: 'Forte',
  insufficient: 'Poucos dados',
};
