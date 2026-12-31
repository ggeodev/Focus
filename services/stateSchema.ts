import { AppState } from '../types';
import { isErrorReasonId } from '../constants/errorReasons';
import { createInitialState, DEFAULT_APPEARANCE, DEFAULT_NOTEBOOK_PREFS, DEFAULT_NOTIFICATION_SETTINGS } from '../constants/initialState';

const isObj = (v: unknown): v is Record<string, any> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

const asArray = <T>(v: unknown, fallback: T[]): T[] => (Array.isArray(v) ? (v as T[]) : fallback);

/** Mantém só os itens que passam no teste (descarta lixo de backups antigos/corrompidos). */
const clean = <T>(v: unknown, test: (item: any) => boolean): T[] =>
  Array.isArray(v) ? (v.filter(item => isObj(item) && test(item)) as T[]) : [];

/** Data URL de imagem estritamente válido (base64 puro). Também impede injeção quando usado em CSS url("..."). */
export const isImageDataUrl = (v: unknown): v is string =>
  typeof v === 'string' && /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

const srcSettingsRaw = (s: Record<string, any>): Record<string, any> => (isObj(s.settings) ? s.settings : {});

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
  out.hiddenSubjects = asArray<string>(src.hiddenSubjects, []).filter(s => typeof s === 'string' && out.subjects.includes(s));
  out.unlockedAchievements = asArray<string>(src.unlockedAchievements, []).filter(s => typeof s === 'string');
  out.viewedAchievements = Array.from(new Set(asArray<string>(src.viewedAchievements, [])));
  out.suggestions = asArray<string>(src.suggestions, []).filter(s => typeof s === 'string');

  // --- listas de objetos (descarta entradas quebradas) ---
  out.logs = clean(src.logs, l => typeof l.date === 'string' && Number.isFinite(l.duration) && typeof l.subject === 'string');
  out.questionLogs = clean(src.questionLogs, l => typeof l.date === 'string' && typeof l.subject === 'string')
    .map((l: any) => {
      const correct = num(l.correct), incorrect = num(l.incorrect);
      // motivos: só ids conhecidos, inteiros >= 0, e a soma nunca passa do total de erros
      const reasons: Record<string, number> = {};
      let left = incorrect;
      if (isObj(l.reasons)) {
        for (const [k, v] of Object.entries(l.reasons)) {
          if (!isErrorReasonId(k)) continue;
          const c = Math.min(left, Math.max(0, Math.floor(num(v))));
          if (c > 0) { reasons[k] = c; left -= c; }
        }
      }
      return { ...l, correct, incorrect, reasons: Object.keys(reasons).length ? reasons : undefined };
    });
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
  const nowIso = new Date().toISOString();
  out.caderno = clean<any>(src.caderno, n => typeof n.id === 'string').map((n: any) => {
    const cover = isImageDataUrl(n.cover) ? n.cover : undefined;
    return {
      ...n,
      subject: typeof n.subject === 'string' && n.subject ? n.subject : 'Geral',
      title: typeof n.title === 'string' ? n.title : '',
      content: typeof n.content === 'string' ? n.content : '',
      createdAt: typeof n.createdAt === 'string' ? n.createdAt : nowIso,
      updatedAt: typeof n.updatedAt === 'string' ? n.updatedAt : (typeof n.createdAt === 'string' ? n.createdAt : nowIso),
      tags: asArray<string>(n.tags, []).filter(t => typeof t === 'string' && t.trim() !== ''),
      cover,
      kind: n.kind === 'image' && cover ? 'image' : undefined,
      format: n.format === 'html' ? 'html' : undefined,
    };
  });
  out.noteTemplates = clean<any>(src.noteTemplates, t => typeof t.id === 'string' && typeof t.name === 'string' && typeof t.content === 'string');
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
    for (const [k, v] of Object.entries(src.topicMetadata)) {
      const perTopic: Record<string, any> = {};
      if (isObj(v)) {
        for (const [topic, meta] of Object.entries(v)) {
          if (!isObj(meta)) continue;
          perTopic[topic] = {
            notes: typeof meta.notes === 'string' ? meta.notes : '',
            status: ['todo', 'studying', 'theory', 'mastered'].includes(meta.status) ? meta.status : undefined,
            weight: [1, 2, 3].includes(meta.weight) ? meta.weight : undefined,
          };
        }
      }
      out.topicMetadata[k] = perTopic;
    }
  }
  out.cronograma = { ...base.cronograma, ...(isObj(src.cronograma) ? src.cronograma : {}) };
  out.scheduleConfig = { ...base.scheduleConfig!, ...(isObj(src.scheduleConfig) ? src.scheduleConfig : {}) };

  // --- ciclo de estudos ---
  if (isObj(src.studyCycle)) {
    const seen = new Set<string>();
    const items = clean<any>(src.studyCycle.items, i => typeof i.subject === 'string' && out.subjects.includes(i.subject))
      .filter(i => (seen.has(i.subject) ? false : (seen.add(i.subject), true)))
      .map((i: any) => ({ id: typeof i.id === 'string' ? i.id : `cy-${i.subject}`, subject: i.subject, minutes: Math.min(6000, Math.max(5, Math.round(num(i.minutes, 60)))) }));
    const lapOk = typeof src.studyCycle.lapStart === 'string' && !Number.isNaN(new Date(src.studyCycle.lapStart).getTime());
    out.studyCycle = items.length ? { items, lapStart: lapOk ? src.studyCycle.lapStart : nowIso, laps: Math.max(0, Math.floor(num(src.studyCycle.laps))) } : undefined;
  } else {
    out.studyCycle = undefined;
  }

  // --- aparência / personalização ---
  const srcApp = isObj(srcSettingsRaw(src)) && isObj(srcSettingsRaw(src).appearance) ? srcSettingsRaw(src).appearance : {};
  const wp = isObj(srcApp.wallpaper) ? srcApp.wallpaper : {};
  const dc = isObj(srcApp.decoration) ? srcApp.decoration : {};
  const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  const decoTypes = ['none', 'sakura', 'snow', 'fireflies', 'rain', 'leaves'];
  const appearance = {
    wallpaper: {
      type: wp.type === 'preset' || (wp.type === 'image' && isImageDataUrl(wp.image)) ? wp.type : 'none',
      preset: typeof wp.preset === 'string' && /^[a-z0-9-]+$/.test(wp.preset) ? wp.preset : undefined,
      image: isImageDataUrl(wp.image) ? wp.image : undefined,
      blur: clamp(wp.blur, 0, 20, DEFAULT_APPEARANCE.wallpaper.blur),
      dim: clamp(wp.dim, 0, 85, DEFAULT_APPEARANCE.wallpaper.dim),
    },
    decoration: {
      type: decoTypes.includes(dc.type) ? dc.type : 'none',
      density: clamp(dc.density, 1, 100, DEFAULT_APPEARANCE.decoration.density),
    },
    panelOpacity: clamp(srcApp.panelOpacity, 35, 100, DEFAULT_APPEARANCE.panelOpacity),
    fontPair: ['modern', 'editorial', 'soft'].includes(srcApp.fontPair) ? srcApp.fontPair : 'modern',
  };
  const srcNb = isObj(srcSettingsRaw(src)) && isObj(srcSettingsRaw(src).notebook) ? srcSettingsRaw(src).notebook : {};
  const notebook = {
    fontSize: ['sm', 'md', 'lg', 'xl'].includes(srcNb.fontSize) ? srcNb.fontSize : DEFAULT_NOTEBOOK_PREFS.fontSize,
    font: ['sans', 'serif', 'mono', 'hand'].includes(srcNb.font) ? srcNb.font : DEFAULT_NOTEBOOK_PREFS.font,
    width: ['narrow', 'wide', 'full'].includes(srcNb.width) ? srcNb.width : DEFAULT_NOTEBOOK_PREFS.width,
  };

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
    appearance: appearance as any,
    notebook: notebook as any,
    backup: {
      reminderEnabled: !isObj(srcSettings.backup) || srcSettings.backup.reminderEnabled !== false,
      lastExportAt: isObj(srcSettings.backup) && typeof srcSettings.backup.lastExportAt === 'string' && !Number.isNaN(new Date(srcSettings.backup.lastExportAt).getTime()) ? srcSettings.backup.lastExportAt : undefined,
      snoozeUntil: isObj(srcSettings.backup) && typeof srcSettings.backup.snoozeUntil === 'string' && !Number.isNaN(new Date(srcSettings.backup.snoozeUntil).getTime()) ? srcSettings.backup.snoozeUntil : undefined,
    },
    cycleEnabled: srcSettings.cycleEnabled !== false,
    avatar: isImageDataUrl(srcSettings.avatar) ? srcSettings.avatar : undefined,
    goal: isObj(srcSettings.goal) && typeof srcSettings.goal.text === 'string'
      ? { text: srcSettings.goal.text, date: typeof srcSettings.goal.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(srcSettings.goal.date) ? srcSettings.goal.date : undefined }
      : undefined,
    todayCollapsed: isObj(srcSettings.todayCollapsed)
      ? Object.fromEntries(Object.entries(srcSettings.todayCollapsed).filter(([, v]) => typeof v === 'boolean'))
      : {},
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
