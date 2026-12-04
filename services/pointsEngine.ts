import { AppState, PointsLedgerEntry, RewardItem, StudyLog } from '../types';
import { formatTimeShort, getStartOfWeekISO, toLocalISO } from '../utils';

export const WEEKLY_GOAL_BONUS = 150;
export const MONTHLY_GOAL_BONUS = 600;
export const BASE_POINTS_PER_HOUR = 10;
export const DEEP_WORK_THRESHOLD_SECONDS = 50 * 60; // > 50 minutos contínuos
export const DEEP_WORK_MULTIPLIER = 1.2; // 12 pts/hora

export const DEFAULT_REWARDS: RewardItem[] = [
  // Tier 1 (Micro-pausas diárias)
  {
    id: 'reward_t1_anime',
    title: 'Ver 1 episódio de anime (~25 min)',
    description: 'Micro-pausa diária para relaxar entre blocos de estudo.',
    cost: 40,
    tier: 1,
  },
  {
    id: 'reward_t1_game',
    title: 'Jogar 30 min de videogame',
    description: 'Descompressão rápida após cumprir sessões de foco.',
    cost: 50,
    tier: 1,
  },
  // Tier 2 (Recompensas de fim de semana)
  {
    id: 'reward_t2_movie',
    title: 'Assistir a 1 filme',
    description: 'Sessão cinema merecida no fim de semana.',
    cost: 150,
    tier: 2,
  },
  {
    id: 'reward_t2_snack',
    title: 'Comer algo gostoso / pedir lanche',
    description: 'Recompensa gastronômica pela consistência semanal.',
    cost: 250,
    tier: 2,
  },
  // Tier 3 (Objetivos de longo prazo — exigem poupar saldo)
  {
    id: 'reward_t3_wish',
    title: 'Comprar um jogo novo / livro / item de desejo',
    description: 'Objetivo de médio/longo prazo — poupe saldo remanescente.',
    cost: 1500,
    tier: 3,
  },
  {
    id: 'reward_t3_dayoff',
    title: 'Dia inteiro livre / compra grande',
    description: 'Conquista máxima de disciplina acumulada.',
    cost: 3000,
    tier: 3,
  },
];

/**
 * Formata números de pontos de forma limpa (ex.: 150, 5, 12.5).
 */
export const formatPoints = (pts: number): string => {
  const rounded = Math.round(pts * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.005) {
    return Math.round(rounded).toLocaleString('pt-BR');
  }
  return rounded.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
};

/**
 * Retorna a chave única da semana alinhada ao início de semana do app (Domingo–Sábado),
 * produzindo o formato YYYY-Www (ex.: 2026-W47).
 */
export const getWeekKey = (date: Date = new Date()): string => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayOfWeek = d.getDay(); // 0 = Domingo ... 6 = Sábado
  const thursday = new Date(d);
  thursday.setDate(d.getDate() - dayOfWeek + 4);
  const yearStart = new Date(thursday.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${thursday.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

/**
 * Retorna a chave única do mês no formato YYYY-MM (ex.: 2026-11).
 */
export const getMonthKey = (date: Date = new Date()): string => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

/**
 * Calcula pontos de uma única sessão contínua:
 * - 10 pts/hora proporcional aos minutos/segundos
 * - > 50 minutos contínuos -> multiplicador 1.2x (12 pts/hora)
 */
export const calculateSessionPoints = (
  durationSeconds: number
): { points: number; isDeepWork: boolean; ratePerHour: number } => {
  if (!durationSeconds || durationSeconds <= 0) {
    return { points: 0, isDeepWork: false, ratePerHour: BASE_POINTS_PER_HOUR };
  }
  const isDeepWork = durationSeconds > DEEP_WORK_THRESHOLD_SECONDS;
  const ratePerHour = isDeepWork ? BASE_POINTS_PER_HOUR * DEEP_WORK_MULTIPLIER : BASE_POINTS_PER_HOUR;
  const raw = (durationSeconds / 3600) * ratePerHour;
  const points = Math.round(raw * 100) / 100;
  return { points, isDeepWork, ratePerHour };
};

export interface PeriodGoalStatus {
  key: string;
  isConfigured: boolean;
  isCompleted: boolean;
  progressPercent: number;
  alreadyCredited: boolean;
  details: string;
}

export const getWeeklyGoalStatus = (state: AppState, now: Date = new Date()): PeriodGoalStatus => {
  const key = getWeekKey(now);
  const startOfWeek = getStartOfWeekISO(now);
  const logsThisWeek = (state.logs || []).filter(l => toLocalISO(new Date(l.date)) >= startOfWeek);

  const totalGoalHours = (Object.values(state.goals || {}) as number[]).reduce(
    (sum, val) => sum + (Number(val) || 0),
    0
  );
  const totalStudiedHours = logsThisWeek.reduce((sum, l) => sum + l.duration, 0) / 3600;
  const weeklyTasks = state.metasSemanais || [];

  const hasHoursGoal = totalGoalHours > 0;
  const hasTasks = weeklyTasks.length > 0;
  const isConfigured = hasHoursGoal || hasTasks;

  const hoursPercent = hasHoursGoal ? Math.min(100, (totalStudiedHours / totalGoalHours) * 100) : 0;
  const tasksDone = weeklyTasks.filter(m => m.concluido).length;
  const tasksPercent = hasTasks ? (tasksDone / weeklyTasks.length) * 100 : 0;

  let progressPercent = 0;
  if (hasHoursGoal && hasTasks) {
    progressPercent = (hoursPercent + tasksPercent) / 2;
  } else if (hasHoursGoal) {
    progressPercent = hoursPercent;
  } else if (hasTasks) {
    progressPercent = tasksPercent;
  }

  const hoursCompleted = !hasHoursGoal || totalStudiedHours >= totalGoalHours;
  const tasksCompleted = !hasTasks || tasksDone === weeklyTasks.length;
  const isCompleted = isConfigured && hoursCompleted && tasksCompleted;

  const alreadyCredited = (state.pointsLedger || []).some(
    e => e.tipo === 'META_SEMANAL' && e.referencia_id === key
  );

  const parts: string[] = [];
  if (hasHoursGoal) parts.push(`${totalStudiedHours.toFixed(1)}h / ${totalGoalHours}h`);
  if (hasTasks) parts.push(`${tasksDone}/${weeklyTasks.length} tarefas`);
  const details = parts.length > 0 ? parts.join(' • ') : 'Sem meta definida em Metas';

  return { key, isConfigured, isCompleted, progressPercent, alreadyCredited, details };
};

export const getMonthlyGoalStatus = (state: AppState, now: Date = new Date()): PeriodGoalStatus => {
  const key = getMonthKey(now);
  const monthlyTasks = state.metasMensais || [];
  const isConfigured = monthlyTasks.length > 0;
  const tasksDone = monthlyTasks.filter(m => m.concluido).length;
  const progressPercent = isConfigured ? (tasksDone / monthlyTasks.length) * 100 : 0;
  const isCompleted = isConfigured && tasksDone === monthlyTasks.length;

  const alreadyCredited = (state.pointsLedger || []).some(
    e => e.tipo === 'META_MENSAL' && e.referencia_id === key
  );

  const details = isConfigured ? `${tasksDone}/${monthlyTasks.length} tarefas` : 'Sem meta mensal definida';

  return { key, isConfigured, isCompleted, progressPercent, alreadyCredited, details };
};

/**
 * Reconcilia de forma idempotente o extrato (PointsLedger) com:
 * - StudyLogs (GANHO_ESTUDO)
 * - Meta Semanal 100% (META_SEMANAL vinculada a YYYY-Www)
 * - Meta Mensal 100% (META_MENSAL vinculada a YYYY-MM)
 * Também garante a inicialização das recompensas padrão.
 */
export const reconcilePointsLedger = (
  state: AppState,
  now: Date = new Date()
): { nextState: AppState; changed: boolean } => {
  let changed = false;
  let nextRewards = state.rewards;
  let nextPinnedRewardId = state.pinnedRewardId;

  if (nextRewards === undefined) {
    nextRewards = DEFAULT_REWARDS.map(r => ({ ...r }));
    changed = true;
  }

  if (nextPinnedRewardId === undefined) {
    const defaultPin = nextRewards.find(r => r.id === 'reward_t3_wish') || nextRewards[0];
    nextPinnedRewardId = defaultPin ? defaultPin.id : null;
    changed = true;
  }

  const prevLedger = state.pointsLedger || [];
  const logs = state.logs || [];

  // Mapa de referencia_id válidos de estudo
  const logsByRef = new Map<string, StudyLog>();
  for (const log of logs) {
    logsByRef.set(`study_${log.id}`, log);
  }

  // 1. Remover entradas GANHO_ESTUDO órfãs (caso um log tenha sido apagado/resetado)
  let nextLedger: PointsLedgerEntry[] = [];
  for (const entry of prevLedger) {
    if (entry.tipo === 'GANHO_ESTUDO') {
      const matchingLog = logsByRef.get(entry.referencia_id);
      if (!matchingLog) {
        changed = true;
        continue;
      }
      // Se a matéria do log foi renomeada, atualizar descrição/subject mantendo idempotência
      if (entry.subject !== matchingLog.subject) {
        const { points, isDeepWork } = calculateSessionPoints(matchingLog.duration);
        nextLedger.push({
          ...entry,
          subject: matchingLog.subject,
          pontos: points,
          isDeepWork,
          descricao: `${matchingLog.subject}${matchingLog.topic ? ` (${matchingLog.topic})` : ''} — ${formatTimeShort(matchingLog.duration)}${isDeepWork ? ' • Bônus Deep Work 1.2x' : ''}`,
        });
        changed = true;
      } else {
        nextLedger.push(entry);
      }
    } else {
      nextLedger.push(entry);
    }
  }

  // 2. Creditar novos StudyLogs ainda não presentes no ledger
  const existingStudyRefs = new Set(
    nextLedger.filter(e => e.tipo === 'GANHO_ESTUDO').map(e => e.referencia_id)
  );

  for (const log of logs) {
    const refId = `study_${log.id}`;
    if (!existingStudyRefs.has(refId)) {
      const { points, isDeepWork } = calculateSessionPoints(log.duration);
      if (points > 0) {
        nextLedger.push({
          id: `led_${refId}`,
          tipo: 'GANHO_ESTUDO',
          descricao: `${log.subject}${log.topic ? ` (${log.topic})` : ''} — ${formatTimeShort(log.duration)}${isDeepWork ? ' • Bônus Deep Work 1.2x' : ''}`,
          pontos: points,
          referencia_id: refId,
          data: log.date,
          subject: log.subject,
          durationSeconds: log.duration,
          isDeepWork,
        });
        existingStudyRefs.add(refId);
        changed = true;
      }
    }
  }

  // 3. Idempotência Meta Semanal (+150 pts por chave única YYYY-Www)
  const weeklyStatus = getWeeklyGoalStatus({ ...state, pointsLedger: nextLedger }, now);
  if (weeklyStatus.isCompleted && !weeklyStatus.alreadyCredited) {
    nextLedger.push({
      id: `led_weekly_${weeklyStatus.key}`,
      tipo: 'META_SEMANAL',
      descricao: `Meta Semanal Concluída (100% — ${weeklyStatus.key})`,
      pontos: WEEKLY_GOAL_BONUS,
      referencia_id: weeklyStatus.key,
      data: now.toISOString(),
    });
    changed = true;
  }

  // 4. Idempotência Meta Mensal (+600 pts por chave única YYYY-MM)
  const monthlyStatus = getMonthlyGoalStatus({ ...state, pointsLedger: nextLedger }, now);
  if (monthlyStatus.isCompleted && !monthlyStatus.alreadyCredited) {
    nextLedger.push({
      id: `led_monthly_${monthlyStatus.key}`,
      tipo: 'META_MENSAL',
      descricao: `Meta Mensal Concluída (100% — ${monthlyStatus.key})`,
      pontos: MONTHLY_GOAL_BONUS,
      referencia_id: monthlyStatus.key,
      data: now.toISOString(),
    });
    changed = true;
  }

  if (!changed && state.pointsLedger !== undefined) {
    return { nextState: state, changed: false };
  }

  return {
    nextState: {
      ...state,
      pointsLedger: nextLedger,
      rewards: nextRewards,
      pinnedRewardId: nextPinnedRewardId,
    },
    changed: true,
  };
};

/**
 * Calcula saldo atual dinamicamente a partir do extrato (Total Ganho - Total Gasto).
 */
export const calculatePointsBalance = (
  ledger: PointsLedgerEntry[] = []
): { balance: number; totalEarned: number; totalSpent: number } => {
  let totalEarned = 0;
  let totalSpent = 0;

  for (const entry of ledger) {
    if (entry.pontos >= 0) {
      totalEarned += entry.pontos;
    } else {
      totalSpent += Math.abs(entry.pontos);
    }
  }

  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    balance: round2(totalEarned - totalSpent),
    totalEarned: round2(totalEarned),
    totalSpent: round2(totalSpent),
  };
};

export interface ActiveSubjectSummary {
  subject: string;
  color: string;
  totalSeconds: number;
  totalHours: number;
  totalPoints: number;
  sessionsCount: number;
  deepWorkCount: number;
}

/**
 * Filtro Inteligente de Matérias:
 * Considera e retorna APENAS matérias com tempo registrado (> 0).
 */
export const getActiveSubjectsSummary = (
  logs: StudyLog[] = [],
  subjectColors: Record<string, string> = {}
): ActiveSubjectSummary[] => {
  const map = new Map<string, ActiveSubjectSummary>();

  for (const log of logs) {
    if (!log.duration || log.duration <= 0) continue;
    const sub = log.subject || 'Geral';
    const { points, isDeepWork } = calculateSessionPoints(log.duration);

    const existing = map.get(sub);
    if (existing) {
      existing.totalSeconds += log.duration;
      existing.totalHours = existing.totalSeconds / 3600;
      existing.totalPoints = Math.round((existing.totalPoints + points) * 100) / 100;
      existing.sessionsCount += 1;
      if (isDeepWork) existing.deepWorkCount += 1;
    } else {
      map.set(sub, {
        subject: sub,
        color: subjectColors[sub] || '#6366f1',
        totalSeconds: log.duration,
        totalHours: log.duration / 3600,
        totalPoints: points,
        sessionsCount: 1,
        deepWorkCount: isDeepWork ? 1 : 0,
      });
    }
  }

  return Array.from(map.values())
    .filter(item => item.totalSeconds > 0)
    .sort((a, b) => b.totalSeconds - a.totalSeconds);
};
