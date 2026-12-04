
export type Tab = 
  | 'dashboard' | 'focus' | 'resumo' | 'weekly' | 'stats' | 'custom_stats'
  | 'questoes' | 'calendario' | 'conquistas' | 'settings' 
  | 'share' | 'subjects_manage'
  | 'revisoes' | 'cronograma' | 'projetos' | 'biblioteca' | 'roteiros' 
  | 'caderno' | 'aitutor' | 'ultralearning' | 'flashcards' | 'zona_de_fogo'
  | 'hoje' | 'fraquezas';

export type Language = 'pt-BR' | 'en-US' | 'es-ES' | 'ru-RU';

export interface FlashcardItem {
  id: string;
  title: string;
  subject?: string;
  description?: string;
  nextReviewDate: string; // YYYY-MM-DD
  lastReviewedDate?: string; // YYYY-MM-DD
  reviewCount: number;
  intervalDays?: number;
  createdAt: string;
}

// --- SISTEMA DE ESTUDO ---
export interface StudyLog {
  id: number;
  date: string;
  subject: string;
  topic?: string;
  duration: number; // segundos
  type: 'Pomodoro' | 'Cronômetro';
}

export interface QuestionData {
  correct: number;
  incorrect: number;
}

export interface QuestionLog {
  id: number;
  date: string;
  subject: string;
  topic?: string;
  correct: number;
  incorrect: number;
}

export interface TopicMetadata {
  notes: string;
}

// --- NOVOS MÓDULOS ---
export interface MetaTarefa {
  id: string;
  texto: string;
  concluido: boolean;
  subject?: string; // Categoria/Matéria da meta
}

export interface WeeklyLesson {
  id: string;
  dayIndex: number; // 0 = Domingo
  subject: string;
  title: string;
  completed: boolean;
  type?: 'study' | 'custom';
  tasks?: StudyBlockTask[];
}

export interface CronogramaDia {
  materias: { nome: string; blocos: number }[];
}

export interface ScheduleEvent {
  id: string;
  dayIndex: number; // 0 = Domingo, 1 = Segunda...
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  type: 'study' | 'custom';
  subject?: string; // Se type == study
  title?: string;   // Se type == custom (ou override)
  color?: string;
  tasks?: StudyBlockTask[];
}

export interface StudyBlockTask {
  id: string;
  text: string;
  done: boolean;
  linkedLessonId?: string;
}

export interface StudyBlock {
  id: string;
  scheduleId?: string; // Link to ScheduleEvent to prevent duplicates
  subject: string;
  startTime?: string; // HH:MM
  status: 'open' | 'completed';
  tasks: StudyBlockTask[];
}

export interface RevisaoItem {
  id: string;
  materia: string;
  assunto: string;
  dataUltima: string;
  dataProxima: string;
  intervaloDias: number;
  easeFactor?: number; // Fator de facilidade (SM-2)
  historicoAcertos: number[]; // % de acertos nas últimas revisões
}

export interface ProjetoTarefa {
  id: string;
  texto: string;
  status: 'todo' | 'doing' | 'done';
}

export interface Projeto {
  id: string;
  titulo: string;
  descricao: string;
  tags: string[];
  capaUrl?: string;
  githubUrl?: string;
  category?: 'idea' | 'portfolio';
  notes?: string;
  tarefas: ProjetoTarefa[];
}

export interface RoteiroTarefa {
  id: string;
  titulo: string;
  concluido: boolean;
}

export interface RoteiroModulo {
  id: string;
  titulo: string;
  tarefas: RoteiroTarefa[];
}

export interface Roteiro {
  id: string;
  titulo: string;
  modulos: RoteiroModulo[];
}

export interface BibliotecaItem {
  id: string;
  titulo: string;
  url: string;
  descricao?: string;
  tags: string[];
}

export interface Note {
  id: string;
  subject: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isPinned?: boolean;
}

// --- AI & ULTRA LEARNING TYPES ---
export interface AIAnalysis {
  status: string;
  weakness: string;
  strength: string;
  strategy: string;
  quote: string;
  weeklyTargets: string[];
}

export interface AIMonthlyAnalysis {
  monthSummary: string;
  monthlyTargets: string[];
  focusCorrection: string;
}

export interface UltraDrill {
  title: string;
  description: string;
}

export interface UltraPlan {
  metalearningMap: string;
  syllabus: string[];
  drills: UltraDrill[];
  directness: UltraDrill[];
}

export interface UltraWeeklyLog {
  id: string;
  date: string;
  content: string;
  feedback: string;
  rating: number;
}

export interface UltraProject {
  id: string;
  mission: string;
  months: number;
  startDate: string;
  status: 'active' | 'completed' | 'archived';
  plan: UltraPlan;
  logs: UltraWeeklyLog[];
}

// --- ESTADO GLOBAL ---
export interface ScheduleConfig {
  viewMode: 'grid' | 'planner';
  plannerScrollPos: number;
}

export type PointsLedgerType = 'GANHO_ESTUDO' | 'META_SEMANAL' | 'META_MENSAL' | 'RESGATE';

export interface PointsLedgerEntry {
  id: string;
  tipo: PointsLedgerType;
  descricao: string;
  pontos: number; // positivo para ganhos, negativo para resgates
  referencia_id: string;
  data: string; // ISO string
  subject?: string;
  durationSeconds?: number;
  isDeepWork?: boolean;
}

export interface RewardItem {
  id: string;
  title: string;
  description?: string;
  cost: number;
  tier: 1 | 2 | 3;
}

export interface AppState {
  subjects: string[];
  hiddenSubjects?: string[]; // Disciplinas passivas (aparecem no foco/cronograma, mas escondidas no manager)
  subjectColors: Record<string, string>;
  topics: Record<string, string[]>;
  topicMetadata?: Record<string, Record<string, TopicMetadata>>;
  logs: StudyLog[];
  goals: Record<string, number>;
  questions: Record<string, QuestionData>;
  questionLogs: QuestionLog[];
  unlockedAchievements?: string[];
  viewedAchievements?: string[];
  selectedAchievementId?: string;
  settings: UserSettings;
  examDate?: string;
  examName?: string;
  
  // Novos dados
  metasSemanais: MetaTarefa[];
  metasMensais: MetaTarefa[]; 
  cronograma: Record<number, CronogramaDia>; // 0-6 (Legacy Support)
  detailedSchedule?: ScheduleEvent[]; // NEW: Tabela de horários
  weeklyLessons?: WeeklyLesson[]; // NEW: Planejador de Aulas por dia
  scheduleConfig?: ScheduleConfig; // NEW: Persistência de visualização do cronograma
  studyBlocks?: StudyBlock[]; // Blocos do dia atual
  lastLoginDate?: string; // Para resetar os blocos
  lastWeeklyReset?: string; // Para resetar metas no domingo
  lastMonthlyReset?: string; // Para resetar metas no dia 1
  revisoes: RevisaoItem[];
  projetos: Projeto[];
  roteiros: Roteiro[];
  biblioteca: BibliotecaItem[];
  caderno: Note[];
  flashcards?: FlashcardItem[];
  pointsLedger?: PointsLedgerEntry[];
  rewards?: RewardItem[];
  pinnedRewardId?: string | null;
  suggestions?: string[];
  lastResetDate?: string;
  
  // AI Module
  ultraProject?: UltraProject | null;
}

export interface NotificationSettings {
  enabled: boolean;          // chave geral (depende também da permissão do navegador)
  dailyReminder: boolean;    // lembrete diário de revisões/flashcards vencidos
  reminderTime: string;      // "HH:MM"
  blockReminder: boolean;    // aviso antes de cada bloco de estudo do cronograma
  blockLeadMinutes: number;  // antecedência do aviso, em minutos
  pomodoroEnd: boolean;      // aviso quando o pomodoro/pausa termina com o app em segundo plano
}

export interface UserSettings {
  theme: 'dark' | 'light';
  username: string;
  language: Language;
  primaryColor?: string; // Global accent color
  isTestMode?: boolean;
  isEpicMode?: boolean;
  isMinimalistMode?: boolean; // Swiss Style Toggle
  defaultPomoDuration?: number;
  defaultBreakDuration?: number;
  notifications?: NotificationSettings;
}

export type TimerMode = 'pomodoro' | 'stopwatch' | 'animedoro';
export type PomoState = 'work' | 'break';
