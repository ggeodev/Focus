import { AppState } from '../types';
import { createInitialState, DEFAULT_NOTIFICATION_SETTINGS } from '../constants/initialState';

const isObj = (v: unknown): v is Record<string, any> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

const asArray = <T>(v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? (v as T[]) : fallback);

/** Mantém só os itens que passam no teste (descarta lixo de backups antigos/corrompidos). */
const clean = <T>(v: unknown, test: (item: any) => boolean): T[] =>
  Array.isArray(v) ? (v.filter(item => isObj(item) && test(item)) as T[]) : [];

const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export const isValidStateShape = (raw: unknown): boolean => {
  if (!isObj(raw)) return false;
  // Um backup do Focus tem pelo menos uma destas chaves; evita importar um JSON qualquer.
  return ['logs', 'subjects', 'settings', 'questions', 'revisoes'].some(k => k in raw);
};

/**
 * Recebe qualquer coisa (dados do IndexedDB, JSON importado) e devolve um AppState
 * completo e seguro: chaves ausentes ganham o padrão, tipos errados são corrigidos,
 * itens inválidos nas listas são descartados e cada matéria recebe suas estruturas.
 * Não altera o objeto recebido.
 */
export const normalizeState = (raw: unknown): AppState => {
  const base = createInitialState();
  if (!isObj(raw)) return base;

  const src = raw as Record<string, any>;
  const out: AppState = { ...base, ...src } as AppState;

  // --- listas simples ---
  out.subjects = asArray<string>(src.subjects, base.subjects).filter(s => typeof s === 'string' && s.trim() !== '');
  out.hiddenSubjects = asArray<string>(src.hiddenSubjects, []).filter(s => typeof s === 'string');
  out.unlockedAchievements = asArray<string>(src.unlockedAchievements, []).filter(s => typeof s === 'string');
  out.viewedAchievements = Array.from(new Set(asArray<string>(src.viewedAchievements, [])));
  out.suggestions = asArray<string>(src.suggestions, []).filter(s => typeof s === 'string');

  // --- listas de objetos (descarta entradas quebradas) ---
  out.logs = clean(src.logs, l => typeof l.date === 'string' && Number.isFinite(l.duration) && typeof l.subject === 'string');
  out.questionLogs = clean(src.questionLogs, l => typeof l.date === 'string' && typeof l.subject === 'string')
    .map((l: any) => ({ ...l, correct: num(l.correct), incorrect: num(l.incorrect) }));
  out.revisoes = clean(src.revisoes, r => typeof r.materia === 'string' && typeof r.assunto === 'string' && typeof r.dataProxima === 'string')
    .map((r: any) => ({ ...r, historicoAcertos: asArray<number>(r.historicoAcertos, []), intervaloDias: num(r.intervaloDias, 1) || 1 }));
  out.flashcards = clean(src.flashcards, c => typeof c.id === 'string' && typeof c.nextReviewDate === 'string');
  out.metasSemanais = clean(src.metasSemanais, () => true);
  out.metasMensais = clean(src.metasMensais, () => true);
  out.detailedSchedule = clean(src.detailedSchedule, () => true);
  out.weeklyLessons = clean(src.weeklyLessons, () => true);
  out.studyBlocks = clean(src.studyBlocks, b => typeof b.id === 'string')
    .map((b: any) => ({ ...b, tasks: asArray(b.tasks, []) }));
  out.projetos = clean(src.projetos, () => true);
  out.roteiros = clean(src.roteiros, () => true);
  out.biblioteca = clean(src.biblioteca, () => true);
  out.caderno = clean(src.caderno, () => true);
  out.pointsLedger = clean(src.pointsLedger, e => typeof e.id === 'string' && Number.isFinite(e.pontos));
  out.rewards = Array.isArray(src.rewards) ? clean(src.rewards, r => typeof r.id === 'string') : base.rewards;

  // --- dicionários ---
  out.subjectColors = { ...(isObj(src.subjectColors) ? src.subjectColors : {}) };
  out.topics = {};
  if (isObj(src.topics)) {
    for (const [k, v] of Object.entries(src.topics)) out.topics[k] = asArray<string>(v, []).filter(t => typeof t === 'string');
  }
  out.goals = {};
  if (isObj(src.goals)) {
    for (const [k, v] of Object.entries(src.goals)) out.goals[k] = num(v);
  } else {
    out.goals = { ...base.goals };
  }
  out.questions = {};
  if (isObj(src.questions)) {
    for (const [k, v] of Object.entries(src.questions)) {
      out.questions[k] = { correct: num((v as any)?.correct), incorrect: num((v as any)?.incorrect) };
    }
  }
  out.topicMetadata = {};
  if (isObj(src.topicMetadata)) {
    for (const [k, v] of Object.entries(src.topicMetadata)) out.topicMetadata[k] = isObj(v) ? { ...v } as any : {};
  }
  out.cronograma = { ...base.cronograma, ...(isObj(src.cronograma) ? src.cronograma : {}) };
  out.scheduleConfig = { ...base.scheduleConfig!, ...(isObj(src.scheduleConfig) ? src.scheduleConfig : {}) };

  // --- configurações (merge profundo, inclusive notificações) ---
  const srcSettings = isObj(src.settings) ? src.settings : {};
  out.settings = {
    ...base.settings,
    ...srcSettings,
    primaryColor: srcSettings.primaryColor || 'indigo',
    notifications: {
      ...DEFAULT_NOTIFICATION_SETTINGS,
      ...(isObj(srcSettings.notifications) ? srcSettings.notifications : {}),
    },
  };

  // --- estruturas obrigatórias por matéria (antigo "auto-repair" do App) ---
  for (const s of out.subjects) {
    if (!out.subjectColors[s]) out.subjectColors[s] = '#6366f1';
    if (!out.questions[s]) out.questions[s] = { correct: 0, incorrect: 0 };
    if (!out.topics[s]) out.topics[s] = [];
    if (out.goals[s] === undefined) out.goals[s] = 0;
    if (!out.topicMetadata[s]) out.topicMetadata[s] = {};
  }

  return out;
};
