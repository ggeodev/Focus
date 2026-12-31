import { AppState, AppearanceSettings, NotebookPrefs } from '../types';
import { DEFAULT_REWARDS } from '../services/pointsEngine';

export const DEFAULT_SUBJECTS: string[] = [
  'Português', 'Matemática', 'Direito Constitucional', 'Direito Administrativo',
  'Inglês', 'Programação', 'Banco de Dados'
];

export const DEFAULT_SUBJECT_COLORS: Record<string, string> = {
  'Português': '#3b82f6',
  'Matemática': '#6366f1',
  'Direito Constitucional': '#eab308',
  'Direito Administrativo': '#f97316',
  'Inglês': '#f43f5e',
  'Programação': '#10b981',
  'Banco de Dados': '#8b5cf6'
};

export const DEFAULT_TOPICS: Record<string, string[]> = {
  'Português': ['Crase', 'Sintaxe', 'Morfologia'],
  'Matemática': ['Lógica', 'Porcentagem', 'Probabilidade'],
  'Inglês': [],
  'Programação': [],
  'Banco de Dados': [],
  'Direito Constitucional': ['Direitos Fundamentais', 'Poder Executivo'],
  'Direito Administrativo': ['Atos Administrativos', 'Licitações']
};

export const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: false,
  dailyReminder: true,
  reminderTime: '09:00',
  blockReminder: true,
  blockLeadMinutes: 10,
  pomodoroEnd: true,
};

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  wallpaper: { type: 'none', blur: 0, dim: 45 },
  decoration: { type: 'none', density: 40 },
  panelOpacity: 75,
  fontPair: 'modern',
};

export const DEFAULT_NOTEBOOK_PREFS: NotebookPrefs = { fontSize: 'md', font: 'sans', width: 'wide' };

/**
 * Fábrica do estado inicial. Devolve objetos novos a cada chamada para que nenhuma
 * parte do app mute (sem querer) uma constante compartilhada de módulo.
 */
export const createInitialState = (): AppState => ({
  subjects: [...DEFAULT_SUBJECTS],
  hiddenSubjects: [],
  subjectColors: { ...DEFAULT_SUBJECT_COLORS },
  topics: Object.fromEntries(Object.entries(DEFAULT_TOPICS).map(([k, v]) => [k, [...v]])),
  topicMetadata: {},
  logs: [],
  goals: { 'Matemática': 0, 'Programação': 0, 'Inglês': 0 },
  questions: Object.fromEntries(DEFAULT_SUBJECTS.map(s => [s, { correct: 0, incorrect: 0 }])),
  questionLogs: [],
  unlockedAchievements: [],
  viewedAchievements: [],
  settings: {
    theme: 'dark',
    username: 'Estudante',
    language: 'pt-BR',
    primaryColor: 'indigo',
    defaultPomoDuration: 50,
    defaultBreakDuration: 10,
    notifications: { ...DEFAULT_NOTIFICATION_SETTINGS },
    appearance: { ...DEFAULT_APPEARANCE, wallpaper: { ...DEFAULT_APPEARANCE.wallpaper }, decoration: { ...DEFAULT_APPEARANCE.decoration } },
    notebook: { ...DEFAULT_NOTEBOOK_PREFS },
    todayCollapsed: {},
    backup: { reminderEnabled: true },
    cycleEnabled: true,
  },
  metasSemanais: [],
  metasMensais: [],
  cronograma: { 0: { materias: [] }, 1: { materias: [] }, 2: { materias: [] }, 3: { materias: [] }, 4: { materias: [] }, 5: { materias: [] }, 6: { materias: [] } },
  detailedSchedule: [],
  weeklyLessons: [],
  scheduleConfig: { viewMode: 'grid', plannerScrollPos: 0 },
  studyBlocks: [],
  revisoes: [],
  projetos: [],
  roteiros: [],
  biblioteca: [],
  caderno: [],
  noteTemplates: [],
  flashcards: [],
  pointsLedger: [],
  rewards: DEFAULT_REWARDS.map(r => ({ ...r })),
  pinnedRewardId: 'reward_t3_wish',
  suggestions: [],
});
