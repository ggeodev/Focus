
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Menu } from 'lucide-react';
import { 
  Tab, AppState, StudyLog, QuestionData, UserSettings, 
  TimerMode, PomoState, StudyBlock, TopicMetadata, RevisaoItem, ScheduleEvent
} from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import FocusTimer from './components/FocusTimer';
import CustomStatsView from './components/CustomStatsView';
import WeeklyGoals from './components/WeeklyGoals';
import Stats from './components/Stats';
import CalendarView from './components/CalendarView';
import Achievements from './components/Achievements';
import Settings from './components/Settings';
import ShareView from './components/ShareView';
import ManageSubjectsView from './components/ManageSubjectsView';
import ScheduleView from './components/ScheduleView';
import RevisionView from './components/RevisionView';
import ProjectsView from './components/ProjectsView';
import RoadmapsView from './components/RoadmapsView';
import LibraryView from './components/LibraryView';
import NotebookView from './components/NotebookView';
import SummaryView from './components/SummaryView';
import MiniTimer from './components/MiniTimer';
import CommandPalette from './components/CommandPalette'; 
import QuestionsView from './components/QuestionsView';
import FlashcardsView from './components/FlashcardsView';
import ZonaDeFogoView from './components/ZonaDeFogoView';
import TodayView from './components/TodayView';
import WeaknessView from './components/WeaknessView';
import AmbientDecor from './components/AmbientDecor';
import CycleView from './components/CycleView';
import BackupBanner from './components/BackupBanner';
import { NotebookIntent } from './components/NotebookView';
import { applyAppearance, WALLPAPER_PRESETS } from './services/appearance';
import { deleteSubject as deleteSubjectOp, markTopicStudying } from './services/subjectOps';
import { downloadBackup, unwrapBackup, backupReminderStatus } from './services/backup';
import { TRANSLATIONS } from './translations';
import { ACHIEVEMENTS } from './constants/achievements';
import { getData, saveData } from './services/db';
import { getTodayISO, toLocalISO, getStartOfWeekISO, getStartOfMonthISO, addDaysISO, toCount } from './utils';
import { createInitialState } from './constants/initialState';
import { normalizeState, isValidStateShape } from './services/stateSchema';
import { useNotificationScheduler } from './hooks/useNotificationScheduler';
import { notify } from './services/notifications';
import { initAuth, triggerAutoBackup, googleSignIn, logout, restoreFromDrive } from './services/driveBackup';
import { reconcilePointsLedger } from './services/pointsEngine';

// Só reconcilia pontos quando algo que afeta os pontos mudou (evita varrer todos os logs a cada atualização).
const needsReconcile = (a: AppState, b: AppState): boolean =>
  a.logs !== b.logs || a.goals !== b.goals || a.metasSemanais !== b.metasSemanais ||
  a.metasMensais !== b.metasMensais || a.pointsLedger !== b.pointsLedger ||
  a.rewards !== b.rewards || a.pinnedRewardId !== b.pinnedRewardId;

// Registra uma sessão: log de estudo + acertos/erros (agregado e histórico por tópico).
// Antes, as questões lançadas no timer entravam só no agregado e nunca no histórico (sem data/tópico).
const withSessionResult = (
  prev: AppState,
  log: StudyLog,
  correct: number | string,
  incorrect: number | string
): AppState => {
  const c = toCount(correct);
  const i = toCount(incorrect);
  const withLog: AppState = markTopicStudying({ ...prev, logs: [...prev.logs, log] }, log.subject, log.topic);
  if (c === 0 && i === 0) return withLog;
  const current = prev.questions[log.subject] || { correct: 0, incorrect: 0 };
  return {
    ...withLog,
    questions: { ...prev.questions, [log.subject]: { correct: current.correct + c, incorrect: current.incorrect + i } },
    questionLogs: [
      ...(prev.questionLogs || []),
      { id: log.id, date: log.date, subject: log.subject, topic: log.topic || undefined, correct: c, incorrect: i },
    ],
  };
};

const VALID_TABS = new Set<string>([
  'dashboard', 'focus', 'hoje', 'ciclo', 'fraquezas', 'weekly', 'cronograma', 'zona_de_fogo', 'subjects_manage',
  'caderno', 'questoes', 'revisoes', 'flashcards', 'stats', 'calendario', 'resumo', 'projetos', 'roteiros',
  'biblioteca', 'conquistas', 'custom_stats', 'share', 'settings',
]);

const ALARM_SOUND_URL = 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';

const SOUNDS = {
  rain: 'https://actions.google.com/sounds/v1/weather/rain_heavy_loud.ogg',
  coffee: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg',
  ocean: 'https://actions.google.com/sounds/v1/water/waves_crashing_on_rock_beach.ogg'
};

// --- DEFINIÇÃO DOS HUBS E SUB-ABAS ---
const HUB_MAPPING: Record<string, { label: string, tabs: { id: Tab, label: string }[] }> = {
  'dashboard': { label: 'Painel', tabs: [] },
  'focus': { 
    label: 'Zona de Foco', 
    tabs: [
      { id: 'hoje', label: 'Hoje' },
      { id: 'ciclo', label: 'Ciclo' },
      { id: 'focus', label: 'Timer' },
      { id: 'weekly', label: 'Metas' },
      { id: 'cronograma', label: 'Cronograma' },
      { id: 'zona_de_fogo', label: 'Zona de Fogo' }
    ] 
  },
  'academic': { 
    label: 'Acadêmico', 
    tabs: [
      { id: 'subjects_manage', label: 'Matérias' },
      { id: 'caderno', label: 'Caderno' },
      { id: 'questoes', label: 'Questões' },
      { id: 'fraquezas', label: 'Fraquezas' },
      { id: 'revisoes', label: 'Revisões' },
      { id: 'flashcards', label: 'Flashcards' }
    ] 
  },
  'ti': { 
    label: 'TI', 
    tabs: [
      { id: 'projetos', label: 'Projetos' },
      { id: 'roteiros', label: 'Roteiros' },
      { id: 'biblioteca', label: 'Biblioteca' }
    ] 
  },
  'config_stats': { 
    label: 'Config & Stats', 
    tabs: [
      { id: 'resumo', label: 'Resumo Geral' },
      { id: 'calendario', label: 'Calendário' },
      { id: 'stats', label: 'Estatísticas' },
      { id: 'custom_stats', label: 'Histórico' },
      { id: 'conquistas', label: 'Conquistas' },
      { id: 'share', label: 'Compartilhar' },
      { id: 'settings', label: 'Configurações' }
    ] 
  }
};

const getHubForTab = (tab: Tab): string => {
  for (const [hub, data] of Object.entries(HUB_MAPPING)) {
    if (data.tabs.some(t => t.id === tab)) return hub;
  }
  return 'dashboard';
};

const App: React.FC = () => {
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [appData, setAppDataState] = useState<AppState>(createInitialState);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [driveUser, setDriveUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => setDriveUser(user),
      () => setDriveUser(null)
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isDataLoaded && driveUser) {
      triggerAutoBackup(appData);
    }
  }, [appData, isDataLoaded, driveUser]);
  
  // Command Palette State
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // --- GLOBAL AUDIO STATE ---
  const [activeSound, setActiveSound] = useState<'rain' | 'coffee' | 'ocean' | 'youtube' | null>(null);
  const [youtubeId, setYoutubeId] = useState('jfKfPfyJRdk'); // Default Lofi Girl
  const [volume, setVolume] = useState(0.5);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);

  // Audio Effect Handler
  useEffect(() => {
    const audioEl = ambientAudioRef.current;

    // 1. Stop Audio if Muted or YouTube selected
    if (!activeSound || activeSound === 'youtube') {
      if (audioEl) {
        audioEl.pause();
        audioEl.currentTime = 0; // Reset completely to avoid leaking sound
      }
      return;
    }

    // 2. Play Ambient Sound
    if (activeSound) {
      if (!ambientAudioRef.current) {
        ambientAudioRef.current = new Audio(SOUNDS[activeSound]);
        ambientAudioRef.current.loop = true;
      } else {
        // Change track if needed
        if (ambientAudioRef.current.src !== SOUNDS[activeSound]) {
           ambientAudioRef.current.src = SOUNDS[activeSound];
           ambientAudioRef.current.currentTime = 0;
        }
      }
      
      // Calculate Volume with Equalization
      let adjustedVolume = volume;
      if (activeSound === 'rain') {
        adjustedVolume = volume * 0.7; // Reduce rain (too loud)
      } else if (activeSound === 'coffee' || activeSound === 'ocean') {
        adjustedVolume = Math.min(1, volume * 1.8); // Boost others (too quiet)
      }
      
      ambientAudioRef.current.volume = adjustedVolume;
      
      const playPromise = ambientAudioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => console.log("Ambient Audio play blocked", error));
      }
    } 
  }, [activeSound]);

  // Real-time Volume Adjustment
  useEffect(() => {
    if (ambientAudioRef.current && activeSound && activeSound !== 'youtube') {
      let adjustedVolume = volume;
      if (activeSound === 'rain') {
        adjustedVolume = volume * 0.7;
      } else if (activeSound === 'coffee' || activeSound === 'ocean') {
        adjustedVolume = Math.min(1, volume * 1.8);
      }
      ambientAudioRef.current.volume = adjustedVolume;
    }
  }, [volume, activeSound]);

  // --- SHORTCUT LISTENER (Command Palette & Navigation) ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Command Palette (Ctrl+K)
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
        return;
      }

      // 2. Global Navigation Shortcuts (Shift + Key)
      // Ignore if user is typing
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName) || (e.target as HTMLElement).isContentEditable) {
        return;
      }

      if (e.shiftKey) {
        const key = e.key.toUpperCase();
        switch (key) {
          case 'R':
            setActiveTab('roteiros');
            break;
          case 'M':
            setActiveTab('subjects_manage');
            break;
          case 'T':
            setActiveTab('focus');
            break;
          case 'H':
            setActiveTab('hoje');
            break;
          case 'N':
            e.preventDefault();
            handleQuickNote();
            break;
          case 'C':
            setActiveTab('cronograma');
            updateState(prev => ({
              ...prev,
              scheduleConfig: { ...(prev.scheduleConfig || { viewMode: 'grid', plannerScrollPos: 0 }), viewMode: 'grid' }
            }));
            break;
          case 'P':
            setActiveTab('cronograma');
            updateState(prev => ({
              ...prev,
              scheduleConfig: { ...(prev.scheduleConfig || { viewMode: 'grid', plannerScrollPos: 0 }), viewMode: 'planner' }
            }));
            break;
          case 'D':
            setActiveTab('dashboard');
            break;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []); // Remove dependency on updateState to avoid re-attaching, since updateState is stable (useCallback)


  // --- TIMER STATE ---
  const [timerMode, setTimerMode] = useState<TimerMode>('pomodoro');
  const [pomoPreset, setPomoPreset] = useState(50);
  const [breakPreset, setBreakPreset] = useState(10);
  const [pomoTimeLeft, setPomoTimeLeft] = useState(50 * 60);
  const [pomoActive, setPomoActive] = useState(false);
  const [pomoState, setPomoState] = useState<PomoState>('work');

  const handleSetTimerMode = useCallback((mode: TimerMode) => {
    setTimerMode(mode);
    if (mode === 'animedoro') {
       setPomoPreset(40);
       setBreakPreset(20);
       if (!pomoActive && pomoState === 'work') {
           setPomoTimeLeft(40 * 60);
       }
    } else if (mode === 'pomodoro') {
       setPomoPreset(appData.settings.defaultPomoDuration || 50);
       setBreakPreset(appData.settings.defaultBreakDuration || 10);
       if (!pomoActive && pomoState === 'work') {
           setPomoTimeLeft((appData.settings.defaultPomoDuration || 50) * 60);
       }
    }
  }, [pomoActive, pomoState, appData.settings]);

  const [stopwatchActive, setStopwatchActive] = useState(false);
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [sessionCorrect, setSessionCorrect] = useState<number | string>(0);
  const [sessionIncorrect, setSessionIncorrect] = useState<number | string>(0);
  
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [focusStartTime, setFocusStartTime] = useState<string | null>(null);
  const [focusBlockCount, setFocusBlockCount] = useState(4);
  const [blocksStudiedInFocus, setBlocksStudiedInFocus] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pomoTargetRef = useRef<number | null>(null);
  const stopwatchStartRef = useRef<number | null>(null);

  // --- PERSISTENCE ---
  // O estado "de verdade" fica em uma ref: assim `updateState` é síncrono e sem efeitos colaterais
  // (antes gravava no IndexedDB de dentro do updater do setState, que o React pode executar duas vezes).
  // A gravação acontece num efeito com debounce.
  const stateRef = useRef<AppState>(appData);
  const persistEnabledRef = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const commitState = useCallback((next: AppState) => {
    stateRef.current = next;
    setAppDataState(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const saved = await getData('focus-app-data');
        if (cancelled) return;
        // normalizeState completa o que faltar, corrige tipos e descarta itens inválidos.
        const loaded = reconcilePointsLedger(normalizeState(saved ?? undefined)).nextState;
        commitState(loaded);

        if (loaded.settings.defaultPomoDuration) {
          setPomoPreset(loaded.settings.defaultPomoDuration);
          setPomoTimeLeft(loaded.settings.defaultPomoDuration * 60);
        }
        if (loaded.settings.defaultBreakDuration) {
          setBreakPreset(loaded.settings.defaultBreakDuration);
        }
        persistEnabledRef.current = true;
        setLoadError(null);
        setIsDataLoaded(true);
      } catch (err) {
        // Não seguimos com o estado padrão: o próximo salvamento sobrescreveria os dados reais.
        console.error('Falha ao carregar dados', err);
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Erro desconhecido ao abrir o banco de dados.');
      }
    };
    load();
    return () => { cancelled = true; };
  }, [loadAttempt, commitState]);

  useEffect(() => {
    if (!isDataLoaded) return;
    const id = window.setTimeout(() => {
      saveData('focus-app-data', appData).catch(err => console.error('Falha ao salvar dados', err));
    }, 300);
    return () => window.clearTimeout(id);
  }, [appData, isDataLoaded]);

  // Grava na hora o que ainda estiver aguardando o debounce quando o app é ocultado ou fechado.
  useEffect(() => {
    const flush = () => {
      if (persistEnabledRef.current) saveData('focus-app-data', stateRef.current).catch(() => {});
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    const prev = stateRef.current;
    const updated = updater(prev);
    if (updated === prev) return;
    commitState(needsReconcile(prev, updated) ? reconcilePointsLedger(updated).nextState : updated);
  }, [commitState]);

  const handleTogglePlannerLesson = useCallback((id: string) => {
    updateState(prev => ({
      ...prev,
      weeklyLessons: (prev.weeklyLessons || []).map(l => l.id === id ? { ...l, completed: !l.completed } : l)
    }));
  }, [updateState]);

  // --- SYNC ENGINE: SCHEDULE TO FOCUS ---
  const syncScheduleToFocus = useCallback(() => {
    updateState(prev => {
      const dayOfWeek = new Date().getDay();

      // Eventos de estudo de hoje no cronograma
      const sources = (prev.detailedSchedule || [])
        .filter(ev => ev.dayIndex === dayOfWeek && ev.type === 'study')
        .map(e => ({ id: e.id, subject: e.subject!, startTime: e.startTime, tasks: e.tasks || [] }));

      const blocks = [...(prev.studyBlocks || [])];
      let hasChanges = false;

      // 1. Cria blocos que faltam e atualiza (sem mutar) os que mudaram na origem
      sources.forEach(src => {
        const idx = blocks.findIndex(b => b.scheduleId === src.id);
        if (idx === -1) {
          if (src.subject) {
            blocks.push({
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              scheduleId: src.id,
              subject: src.subject,
              startTime: src.startTime,
              status: 'open',
              tasks: src.tasks,
            });
            hasChanges = true;
          }
          return;
        }
        const existing = blocks[idx];
        const subjectChanged = !!src.subject && existing.subject !== src.subject;
        const timeChanged = !!src.startTime && existing.startTime !== src.startTime;
        // Tarefas só são atualizadas enquanto o bloco está aberto
        const tasksChanged = existing.status === 'open' && JSON.stringify(existing.tasks) !== JSON.stringify(src.tasks);
        if (subjectChanged || timeChanged || tasksChanged) {
          blocks[idx] = {
            ...existing,
            subject: src.subject || existing.subject,
            startTime: src.startTime || existing.startTime,
            tasks: existing.status === 'open' ? src.tasks : existing.tasks,
          };
          hasChanges = true;
        }
      });

      // 2. Remove blocos abertos cuja origem foi apagada do cronograma (exceto o que está em andamento)
      const validSourceIds = new Set(sources.map(s => s.id));
      const kept = blocks.filter(b => {
        if (b.scheduleId && !validSourceIds.has(b.scheduleId) && b.status === 'open' && b.id !== activeBlockId) {
          hasChanges = true;
          return false;
        }
        return true;
      });

      if (!hasChanges) return prev;

      kept.sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'));
      return { ...prev, studyBlocks: kept };
    });
  }, [activeBlockId, updateState]);

  const handleDeleteSubject = useCallback((name: string) => {
    if (!confirm(`Tem certeza que deseja excluir "${name}", com seus tópicos, revisões e metas? O histórico de horas estudadas é mantido nas estatísticas.`)) return;
    updateState(prev => deleteSubjectOp(prev, name));
  }, [updateState]);

  useEffect(() => {
    if (!isDataLoaded) return;
    const today = getTodayISO();
    const startOfWeek = getStartOfWeekISO();
    const startOfMonth = getStartOfMonthISO();
    
    let shouldUpdate = false;
    let newLastWeeklyReset = appData.lastWeeklyReset;
    let newLastMonthlyReset = appData.lastMonthlyReset;
    let newMetas = appData.metasSemanais;
    let newMetasMensais = appData.metasMensais;

    if (!newLastWeeklyReset || newLastWeeklyReset < startOfWeek) {
      newMetas = [];
      newLastWeeklyReset = startOfWeek;
      shouldUpdate = true;
    }

    if (!newLastMonthlyReset || newLastMonthlyReset < startOfMonth) {
      newMetasMensais = [];
      newLastMonthlyReset = startOfMonth;
      shouldUpdate = true;
    }

    if (appData.lastLoginDate !== today) {
      // New Day: Force full sync/reset
      updateState(prev => {
         return {
           ...prev,
           lastLoginDate: today,
           lastWeeklyReset: newLastWeeklyReset,
           lastMonthlyReset: newLastMonthlyReset,
           metasSemanais: newMetas,
           metasMensais: newMetasMensais,
           studyBlocks: [] // Clear first, then sync will populate
         };
      });
      syncScheduleToFocus();
    } else {
      if (shouldUpdate) {
        updateState(prev => ({
          ...prev,
          lastWeeklyReset: newLastWeeklyReset,
          lastMonthlyReset: newLastMonthlyReset,
          metasSemanais: newMetas,
          metasMensais: newMetasMensais
        }));
      }
      syncScheduleToFocus();
    }
  }, [isDataLoaded, appData.lastLoginDate, appData.lastWeeklyReset, appData.lastMonthlyReset]);

  // --- TIMER LOGIC (GLOBAL) ---
  useEffect(() => {
    if (pomoActive && !isFocusMode) {
      if (!pomoTargetRef.current) {
         pomoTargetRef.current = Date.now() + (pomoTimeLeft * 1000);
      }
    } else if (!pomoActive) {
      pomoTargetRef.current = null;
    }
  }, [pomoActive, isFocusMode]);

  useEffect(() => {
    if (stopwatchActive) {
      stopwatchStartRef.current = Date.now() - (stopwatchTime * 1000);
    } else {
      stopwatchStartRef.current = null;
    }
  }, [stopwatchActive]);

  useEffect(() => {
    if (activeBlockId && (timerMode === 'pomodoro' || timerMode === 'animedoro') && !pomoActive && !isFocusMode) {
       if (pomoState === 'work') {
           setPomoTimeLeft(pomoPreset * 60);
           pomoTargetRef.current = Date.now() + (pomoPreset * 60 * 1000);
           setPomoActive(true);
       }
    }
  }, [activeBlockId, isFocusMode]);

  const completeActiveBlock = useCallback(() => {
    if (!activeBlockId) return;

    // Descobre o próximo bloco aberto a partir do estado atual (fora do updater, que deve ser puro)
    const blocks = stateRef.current.studyBlocks || [];
    const currentIdx = blocks.findIndex(b => b.id === activeBlockId);
    const nextBlock =
      blocks.find((b, idx) => idx > currentIdx && b.status === 'open') ||
      blocks.find(b => b.status === 'open' && b.id !== activeBlockId);
    const nextBlockId = nextBlock ? nextBlock.id : null;

    updateState(prev => ({
      ...prev,
      studyBlocks: (prev.studyBlocks || []).map(b =>
        b.id === activeBlockId
          ? { ...b, status: 'completed', tasks: b.tasks.map(t => ({ ...t, done: true })) } as StudyBlock
          : b
      ),
    }));

    if (!nextBlockId) setIsFocusMode(false);
    setActiveBlockId(nextBlockId);
  }, [activeBlockId, updateState]);

  const playAlarm = () => {
    try {
      const audio = new Audio(ALARM_SOUND_URL);
      audio.volume = 1.0; 
      audio.play().catch(e => console.log("Audio play blocked", e));
      
      // Play a second time after 1.5 seconds for "louder" effect
      setTimeout(() => {
        const audio2 = new Audio(ALARM_SOUND_URL);
        audio2.volume = 1.0;
        audio2.play().catch(e => console.log("Audio play blocked", e));
      }, 1500);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    if (!pomoActive && !stopwatchActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      const now = Date.now();

      if (pomoActive) {
        // Check if we are in focus mode and if it's time to start
        if (isFocusMode && focusStartTime) {
          const [h, m] = focusStartTime.split(':').map(Number);
          const nowTime = new Date();
          const startAt = new Date();
          startAt.setHours(h, m, 0, 0);
          
          if (nowTime < startAt) {
             // Not yet time to start focus mode
             return;
          }

          // If we reached start time but target is not set, set it
          if (!pomoTargetRef.current) {
            pomoTargetRef.current = now + (pomoTimeLeft * 1000);
          }
        }

        if (pomoTargetRef.current) {
          const diff = Math.ceil((pomoTargetRef.current - now) / 1000);
          
          if (diff <= 0) {
          playAlarm();
          if (stateRef.current.settings.notifications?.enabled && stateRef.current.settings.notifications.pomodoroEnd) {
            notify(pomoState === 'work'
              ? { title: 'Pomodoro concluído', body: 'Hora de registrar a sessão e fazer uma pausa.', tag: 'focus-timer', tab: 'focus', requireHidden: true }
              : { title: 'Pausa encerrada', body: 'Vamos voltar ao foco?', tag: 'focus-timer', tab: 'focus', requireHidden: true });
          }
          
          if (pomoState === 'work') {
            if (isFocusMode) {
              // Increment blocks studied
              setBlocksStudiedInFocus(prev => prev + 1);
              
              // Save study log automatically
              updateState(prev => {
                const currentBlock = prev.studyBlocks.find(b => b.id === activeBlockId);
                const logSubject = currentBlock?.subject || selectedSubject || 'Geral';
                const logTopic = selectedTopic || '';
                
                const newLog: StudyLog = {
                  id: Date.now(),
                  date: new Date().toISOString(),
                  subject: logSubject,
                  topic: logTopic,
                  duration: pomoPreset * 60,
                  type: 'Pomodoro'
                };
                
                return withSessionResult(prev, newLog, sessionCorrect, sessionIncorrect);
              });

              setSessionCorrect(0);
              setSessionIncorrect(0);
              
              // Auto-start break
              setPomoState('break');
              const breakSeconds = breakPreset * 60;
              setPomoTimeLeft(breakSeconds);
              pomoTargetRef.current = Date.now() + (breakSeconds * 1000);
              setPomoActive(true);
              
              // Also complete the block
              completeActiveBlock();
            } else {
              // STOP at 0 and wait for user decision
              setPomoActive(false);
              setPomoTimeLeft(0);
              pomoTargetRef.current = null;
            }
          } else {
            // BREAK ENDED
            if (isFocusMode) {
              if (blocksStudiedInFocus < focusBlockCount) {
                // Reset to work automatically for next block
                setPomoState('work');
                const workSeconds = pomoPreset * 60;
                setPomoTimeLeft(workSeconds);
                pomoTargetRef.current = Date.now() + (workSeconds * 1000);
                setPomoActive(true);
              } else {
                // Focus mode finished
                setIsFocusMode(false);
                setPomoActive(false);
                setPomoTimeLeft(0);
                pomoTargetRef.current = null;
              }
            } else {
              // Normal break end
              setPomoTimeLeft(0);
              setPomoState('work');
              setPomoTimeLeft(pomoPreset * 60);
              
              if (activeBlockId) {
                 pomoTargetRef.current = Date.now() + (pomoPreset * 60 * 1000);
                 setPomoActive(true);
              } else {
                 setPomoActive(false); 
                 pomoTargetRef.current = null;
              }
            }
          }
        } else {
          setPomoTimeLeft(diff);
        }
      }
    }

      if (stopwatchActive && stopwatchStartRef.current) {
        const diff = Math.floor((now - stopwatchStartRef.current) / 1000);
        setStopwatchTime(diff);
      }
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [pomoActive, stopwatchActive, pomoState, activeBlockId, pomoPreset, breakPreset, selectedSubject, selectedTopic, sessionCorrect, sessionIncorrect, completeActiveBlock, updateState, isFocusMode, focusStartTime, focusBlockCount, blocksStudiedInFocus]);

  useEffect(() => {
    if (activeBlockId) {
      const block = appData.studyBlocks?.find(b => b.id === activeBlockId);
      if (block) {
        setSelectedSubject(block.subject);
      }
    }
  }, [activeBlockId, appData.studyBlocks]);

  // --- ACTIONS FOR POMODORO FINISH ---
  const handleFinishPomo = useCallback(() => {
    const sessionDuration = pomoPreset * 60; 
    const newLog: StudyLog = {
        id: Date.now(),
        date: new Date().toISOString(),
        subject: selectedSubject || 'Geral',
        topic: selectedTopic,
        duration: sessionDuration,
        type: 'Pomodoro'
    };

    updateState(prev => withSessionResult(prev, newLog, sessionCorrect, sessionIncorrect));
    
    if (activeBlockId) {
        completeActiveBlock();
    }

    // Switch to Break
    setPomoState('break');
    const breakSeconds = breakPreset * 60;
    setPomoTimeLeft(breakSeconds);
    // Don't auto-start break, let user click start if they want? Or auto-start.
    // Usually auto-start break is convenient after clicking "Finish".
    pomoTargetRef.current = Date.now() + (breakSeconds * 1000);
    setPomoActive(true); 
    
    setSessionCorrect(0);
    setSessionIncorrect(0);
  }, [pomoPreset, breakPreset, selectedSubject, selectedTopic, sessionCorrect, sessionIncorrect, activeBlockId, completeActiveBlock, updateState]);

  const handleContinueFocus = useCallback(() => {
    // 1. Switch to stopwatch
    setTimerMode('stopwatch');
    // 2. Set accumulated time to the pomodoro duration (so it counts UP from there)
    const durationSoFar = pomoPreset * 60;
    setStopwatchTime(durationSoFar);
    // 3. Set start ref so the interval calculates correctly
    // now - startRef = stopwatchTime  =>  startRef = now - stopwatchTime
    stopwatchStartRef.current = Date.now() - (durationSoFar * 1000);
    // 4. Start
    setStopwatchActive(true);
    // 5. Reset Pomo state for next time (in background)
    setPomoState('work');
    setPomoTimeLeft(pomoPreset * 60);
    pomoTargetRef.current = null;
    setPomoActive(false);
  }, [pomoPreset]);

  const handleStartFocusMode = useCallback((startTime: string, blockCount: number) => {
    setIsFocusMode(true);
    setFocusStartTime(startTime);
    setFocusBlockCount(blockCount);
    setBlocksStudiedInFocus(0);
    
    // Ensure timer is ready
    setTimerMode('pomodoro');
    setPomoState('work');
    setPomoTimeLeft(pomoPreset * 60);
    setPomoActive(true);
    pomoTargetRef.current = null; // Will be set by interval when start time is reached
    
    // Auto-select the first incomplete block
    const firstIncomplete = appData.studyBlocks?.find(b => b.status === 'open');
    if (firstIncomplete) {
      setActiveBlockId(firstIncomplete.id);
    }
  }, [appData.studyBlocks, pomoPreset]);

  const onSaveSession = useCallback(() => {
    if ((timerMode === 'pomodoro' || timerMode === 'animedoro') && pomoState === 'break') {
      setPomoActive(false);
      setPomoState('work');
      setPomoTimeLeft(pomoPreset * 60);
      pomoTargetRef.current = null;
      return; 
    }

    const duration = (timerMode === 'pomodoro' || timerMode === 'animedoro') ? (pomoPreset * 60 - pomoTimeLeft) : stopwatchTime;
    
    if (duration < 10 && !activeBlockId) return; // Allow saving small duration if it's a block completion

    const newLog: StudyLog = {
      id: Date.now(),
      date: new Date().toISOString(),
      subject: selectedSubject || 'Geral',
      topic: selectedTopic,
      duration: duration,
      type: (timerMode === 'pomodoro' || timerMode === 'animedoro') ? 'Pomodoro' : 'Cronômetro'
    };

    updateState(prev => withSessionResult(prev, newLog, sessionCorrect, sessionIncorrect));

    if (activeBlockId) {
      if (isFocusMode) {
        setBlocksStudiedInFocus(prev => prev + 1);
      }
      completeActiveBlock();
      // Switch to Break automatically as requested
      if ((timerMode === 'pomodoro' || timerMode === 'animedoro')) {
        setPomoState('break');
        setPomoTimeLeft(breakPreset * 60);
        pomoTargetRef.current = Date.now() + (breakPreset * 60 * 1000);
        setPomoActive(true);
      } else {
        setStopwatchActive(false);
        setStopwatchTime(0);
      }
    } else {
      if (timerMode === 'stopwatch') {
        setStopwatchActive(false);
        setStopwatchTime(0);
      } else {
          setPomoActive(false);
          setPomoState('work'); 
          setPomoTimeLeft(pomoPreset * 60);
          pomoTargetRef.current = null;
      }
    }
    
    setSessionCorrect(0);
    setSessionIncorrect(0);
  }, [timerMode, pomoState, pomoPreset, pomoTimeLeft, stopwatchTime, selectedSubject, selectedTopic, sessionCorrect, sessionIncorrect, updateState, activeBlockId, completeActiveBlock, breakPreset, isFocusMode]);

  const handleResetTimer = useCallback(() => {
    setPomoActive(false);
    pomoTargetRef.current = null;
    
    if (timerMode === 'stopwatch') {
      setStopwatchActive(false);
      setStopwatchTime(0);
    } else {
      const duration = pomoState === 'work' ? pomoPreset : breakPreset;
      setPomoTimeLeft(duration * 60);
    }
  }, [timerMode, pomoState, pomoPreset, breakPreset]);

  const handleAddManualSession = useCallback((subject: string, duration: number, date: string) => {
    const newLog: StudyLog = {
      id: Date.now(),
      date: new Date(date + 'T12:00:00').toISOString(),
      subject,
      topic: '',
      duration,
      type: 'Cronômetro'
    };
    updateState(prev => ({ ...prev, logs: [...prev.logs, newLog] }));
  }, [updateState]);

  const handleDeleteLog = useCallback((logId: number) => {
    if (!confirm("Tem certeza que deseja excluir este registro? Isso afetará suas estatísticas.")) return;
    updateState(prev => ({ ...prev, logs: prev.logs.filter(l => l.id !== logId) }));
  }, [updateState]);

  const handleResetStudyLogs = useCallback(() => {
    if (!confirm("Tem certeza que deseja resetar TODAS as horas de estudo? Esta ação não pode ser desfeita.")) return;
    updateState(prev => ({
      ...prev,
      logs: [],
      questionLogs: [],
      questions: Object.keys(prev.questions).reduce((acc, subject) => {
        acc[subject] = { correct: 0, incorrect: 0 };
        return acc;
      }, {} as { [key: string]: QuestionData })
    }));
  }, [updateState]);

  const handleToggleTopicRevision = useCallback((subject: string, topicName: string) => {
    updateState(prev => {
      const exists = prev.revisoes.some(r => r.materia === subject && r.assunto === topicName);
      let newRevisoes = [...prev.revisoes];
      
      if (exists) {
        newRevisoes = newRevisoes.filter(r => !(r.materia === subject && r.assunto === topicName));
      } else {
        const newItem: RevisaoItem = {
          id: Date.now().toString(),
          materia: subject,
          assunto: topicName,
          dataUltima: getTodayISO(),
          dataProxima: addDaysISO(1),
          intervaloDias: 1,
          historicoAcertos: []
        };
        newRevisoes.push(newItem);
      }
      return { ...prev, revisoes: newRevisoes };
    });
  }, [updateState]);

  const handleDeleteRevision = useCallback((id: string) => {
    updateState(prev => ({
      ...prev,
      revisoes: prev.revisoes.filter(r => r.id !== id)
    }));
  }, [updateState]);

  const checkAchievements = useCallback(() => {
    const newlyUnlocked: string[] = [];
    ACHIEVEMENTS.forEach(ach => {
      if (!appData.unlockedAchievements?.includes(ach.id) && ach.check?.(appData)) {
        newlyUnlocked.push(ach.id);
      }
    });
    if (newlyUnlocked.length > 0) {
      updateState(prev => ({ ...prev, unlockedAchievements: [...(prev.unlockedAchievements || []), ...newlyUnlocked] }));
    }
  }, [appData, updateState]);

  useEffect(() => { if (isDataLoaded) checkAchievements(); }, [appData, isDataLoaded]);

  const t = useMemo(() => TRANSLATIONS[appData.settings.language || 'pt-BR'], [appData.settings.language]);

  // --- SYNC FOCUS BLOCKS WITH SCHEDULE ---
  const handleUpdateBlocks = useCallback((newBlocks: StudyBlock[]) => {
    updateState(prev => {
        let newSchedule = prev.detailedSchedule || [];
        let newLessons = prev.weeklyLessons || [];
        const prevBlocks = prev.studyBlocks || [];

        // 1. Check for DELETED blocks that had a scheduleId
        const deletedBlocks = prevBlocks.filter(pb => 
            pb.scheduleId && !newBlocks.find(nb => nb.id === pb.id)
        );

        if (deletedBlocks.length > 0) {
            const deletedScheduleIds = new Set(deletedBlocks.map(b => b.scheduleId));
            newSchedule = newSchedule.filter(ev => !deletedScheduleIds.has(ev.id));
            newLessons = newLessons.filter(lsn => !deletedScheduleIds.has(lsn.id));
        }

        // 2. Sync changes from Focus back to Schedule/Planner
        newBlocks.forEach(block => {
            if (block.scheduleId) {
                // Check Grid
                const evtIndex = newSchedule.findIndex(e => e.id === block.scheduleId);
                if (evtIndex >= 0) {
                    const evt = newSchedule[evtIndex];
                    let updatedEvt = { ...evt, tasks: block.tasks };

                    // If block start time changed
                    if (evt.startTime !== block.startTime && block.startTime) {
                        const oldStartH = parseInt(evt.startTime.split(':')[0]);
                        const oldStartM = parseInt(evt.startTime.split(':')[1]);
                        const oldEndH = parseInt(evt.endTime.split(':')[0]);
                        const oldEndM = parseInt(evt.endTime.split(':')[1]);
                        
                        let durationM = (oldEndH * 60 + oldEndM) - (oldStartH * 60 + oldStartM);
                        if (durationM < 0) durationM += 24 * 60;

                        const newStartH = parseInt(block.startTime.split(':')[0]);
                        const newStartM = parseInt(block.startTime.split(':')[1]);
                        const newEndTotal = (newStartH * 60 + newStartM) + durationM;
                        const newEndH = Math.floor(newEndTotal / 60) % 24;
                        const newEndM = newEndTotal % 60;

                        updatedEvt.startTime = block.startTime;
                        updatedEvt.endTime = `${newEndH.toString().padStart(2, '0')}:${newEndM.toString().padStart(2, '0')}`;
                    }
                    
                    newSchedule = newSchedule.map((e, idx) => idx === evtIndex ? updatedEvt : e);
                }

                // Check Planner
                const lsnIndex = newLessons.findIndex(l => l.id === block.scheduleId);
                if (lsnIndex >= 0) {
                    newLessons = newLessons.map((l, idx) => idx === lsnIndex ? { ...l, tasks: block.tasks } : l);
                }
            }
        });
        
        return { ...prev, studyBlocks: newBlocks, detailedSchedule: newSchedule, weeklyLessons: newLessons };
    });
  }, [updateState]);

  const handleTabChange = useCallback((t: Tab) => {
    setActiveTab(t);
    setIsSidebarOpen(false);
  }, []);

  const handleSetGoal = useCallback((s: string, h: number) => updateState(p => ({ ...p, goals: { ...p.goals, [s]: h } })), [updateState]);
  
  // Atualizado para receber (text, subject?)
  const handleAddMeta = useCallback((text: string, subject?: string) => 
    updateState(p => ({ ...p, metasSemanais: [...(p.metasSemanais || []), { id: Date.now().toString(), texto: text, concluido: false, subject }] })), 
  [updateState]);
  
  const handleToggleMeta = useCallback((id: string) => updateState(p => ({ ...p, metasSemanais: (p.metasSemanais || []).map(m => m.id === id ? { ...m, concluido: !m.concluido } : m) })), [updateState]);
  const handleDeleteMeta = useCallback((id: string) => updateState(p => ({ ...p, metasSemanais: (p.metasSemanais || []).filter(m => m.id !== id) })), [updateState]);
  
  const handleAddMetaMensal = useCallback((text: string, subject?: string) => 
    updateState(p => ({ ...p, metasMensais: [...(p.metasMensais || []), { id: Date.now().toString(), texto: text, concluido: false, subject }] })), 
  [updateState]);
  
  const handleToggleMetaMensal = useCallback((id: string) => updateState(p => ({ ...p, metasMensais: (p.metasMensais || []).map(m => m.id === id ? { ...m, concluido: !m.concluido } : m) })), [updateState]);
  const handleDeleteMetaMensal = useCallback((id: string) => updateState(p => ({ ...p, metasMensais: (p.metasMensais || []).filter(m => m.id !== id) })), [updateState]);

  // --- PLANO DO DIA / MAPA DE FRAQUEZAS: ações ---
  const handleStartBlock = useCallback((blockId: string) => {
    setActiveTab('focus');
    setActiveBlockId(blockId); // o efeito de activeBlockId já inicia o pomodoro
  }, []);

  const handleStartStudy = useCallback((subject: string, topic?: string) => {
    setSelectedSubject(subject);
    setSelectedTopic(topic || '');
    setActiveTab('focus');
  }, []);

  const handleAddRevisionIfMissing = useCallback((subject: string, topic: string) => {
    updateState(prev => {
      if ((prev.revisoes || []).some(r => r.materia === subject && r.assunto === topic)) return prev;
      const item: RevisaoItem = {
        id: Date.now().toString(),
        materia: subject,
        assunto: topic,
        dataUltima: getTodayISO(),
        dataProxima: addDaysISO(1),
        intervaloDias: 1,
        historicoAcertos: [],
      };
      return { ...prev, revisoes: [...(prev.revisoes || []), item] };
    });
  }, [updateState]);

  // --- CADERNO: pedidos vindos de outras telas (nota rápida, criar nota de um tópico, abrir pela busca) ---
  const [notebookIntent, setNotebookIntent] = useState<NotebookIntent | null>(null);

  const handleQuickNote = useCallback(() => {
    setNotebookIntent({ type: 'new', templateId: 'blank', title: 'Nota rápida', subject: undefined });
    setActiveTab('caderno');
    setIsSidebarOpen(false);
  }, []);

  const handleOpenNote = useCallback((id: string) => {
    setNotebookIntent({ type: 'open', noteId: id });
    setActiveTab('caderno');
    setIsSidebarOpen(false);
  }, []);

  const handleCreateNoteFor = useCallback((subject: string, topic?: string, templateId = 'questao-errada') => {
    setNotebookIntent({ type: 'new', subject, topic, templateId });
    setActiveTab('caderno');
  }, []);

  // --- HOJE: concluir bloco manualmente e recolher seções ---
  const handleToggleBlock = useCallback((blockId: string) => {
    updateState(prev => ({
      ...prev,
      studyBlocks: (prev.studyBlocks || []).map(b => {
        if (b.id !== blockId) return b;
        return b.status === 'completed'
          ? ({ ...b, status: 'open' } as StudyBlock)
          : ({ ...b, status: 'completed', tasks: (b.tasks || []).map(t => ({ ...t, done: true })) } as StudyBlock);
      }),
    }));
  }, [updateState]);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    updateState(prev => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, [updateState]);

  // --- BACKUP em arquivo + versão anterior (desfazer importação/reset) ---
  const [undoInfo, setUndoInfo] = useState<string | null>(null);
  const [backupTick, setBackupTick] = useState(0);

  useEffect(() => {
    getData('focus-app-data-previous').then(rec => { if (rec && rec.savedAt && rec.state) setUndoInfo(rec.savedAt); }).catch(() => {});
    const id = window.setInterval(() => setBackupTick(t => t + 1), 30 * 60 * 1000); // reavalia o lembrete de tempos em tempos
    return () => window.clearInterval(id);
  }, []);

  const withBackupSettings = (prev: AppState, patch: Partial<NonNullable<UserSettings['backup']>>): AppState => ({
    ...prev, settings: { ...prev.settings, backup: { reminderEnabled: true, ...(prev.settings.backup || {}), ...patch } },
  });

  const handleExportBackup = useCallback(() => {
    downloadBackup(stateRef.current);
    updateState(prev => withBackupSettings(prev, { lastExportAt: new Date().toISOString(), snoozeUntil: undefined }));
  }, [updateState]);

  const handleSnoozeBackup = useCallback((days: number) => {
    updateState(prev => withBackupSettings(prev, { snoozeUntil: new Date(Date.now() + days * 86400000).toISOString() }));
  }, [updateState]);

  /** Guarda o estado atual antes de uma ação destrutiva (importar/resetar) para poder desfazer. */
  const snapshotPrevious = useCallback(async (state: AppState) => {
    try {
      const savedAt = new Date().toISOString();
      await saveData('focus-app-data-previous', { savedAt, state });
      setUndoInfo(savedAt);
    } catch (err) { console.warn('Não foi possível guardar a versão anterior', err); }
  }, []);

  const handleUndoImport = useCallback(async () => {
    try {
      const rec = await getData('focus-app-data-previous');
      if (!rec || !rec.state) { alert('Não há versão anterior guardada.'); return; }
      const when = new Date(rec.savedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      if (!confirm(`Voltar para a versão de ${when}?\n\nOs dados atuais também ficam guardados, então dá para desfazer de novo.`)) return;
      const current = stateRef.current;
      commitState(reconcilePointsLedger(normalizeState(rec.state)).nextState);
      await snapshotPrevious(current);
    } catch { alert('Não foi possível restaurar a versão anterior.'); }
  }, [commitState, snapshotPrevious]);

  const backupStatus = useMemo(
    () => backupReminderStatus(appData),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [appData.settings.backup, appData.logs.length, appData.caderno?.length, appData.questionLogs?.length, backupTick]
  );

  // Fonte, transparência dos painéis e demais variáveis de aparência
  useEffect(() => {
    applyAppearance(appData.settings.appearance, !!appData.settings.isMinimalistMode);
  }, [appData.settings.appearance, appData.settings.isMinimalistMode]);

  // Um tópico só vale para a matéria a que pertence: ao trocar de matéria, descarta o tópico antigo.
  // (Antes, o tópico anterior ficava "preso" e as sessões eram registradas no tópico errado.)
  useEffect(() => {
    if (selectedTopic && !(appData.topics[selectedSubject] || []).includes(selectedTopic)) {
      setSelectedTopic('');
    }
  }, [selectedSubject, selectedTopic, appData.topics]);

  // Notificações locais (lembrete diário e aviso de bloco)
  useNotificationScheduler(stateRef, isDataLoaded);

  // Abre a aba pedida por ?tab= (atalho do app instalado) ou pelo clique em uma notificação
  useEffect(() => {
    const open = (tab?: string | null) => { if (tab && VALID_TABS.has(tab)) setActiveTab(tab as Tab); };
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab) {
      open(tab);
      window.history.replaceState({}, '', window.location.pathname + window.location.hash);
    }
    const onMessage = (e: MessageEvent) => { if (e.data?.type === 'NAVIGATE') open(e.data.tab); };
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage);
  }, []);

  // Mini Timer Display Logic
  const showMiniTimer = activeTab !== 'focus' && (pomoActive || stopwatchActive || ((timerMode === 'pomodoro' || timerMode === 'animedoro') && pomoTimeLeft !== pomoPreset * 60 && pomoTimeLeft !== 0));

  const isMinimalist = appData.settings.isMinimalistMode;
  const primaryColor = appData.settings.primaryColor || 'indigo';

  // Papel de parede e decoração (desativados no modo minimalista)
  const wp = appData.settings.appearance?.wallpaper;
  const wpPreset = wp?.type === 'preset' ? WALLPAPER_PRESETS.find(pr => pr.id === wp.preset) : undefined;
  const wallpaperOn = !isMinimalist && !!wp && ((wp.type === 'image' && !!wp.image) || !!wpPreset);
  const wallpaperCss = wallpaperOn ? (wp!.type === 'image' ? `url("${wp!.image}") center / cover no-repeat` : wpPreset!.css) : '';
  const deco = appData.settings.appearance?.decoration;
  const activeHub = getHubForTab(activeTab);
  const currentHubTabs = (HUB_MAPPING[activeHub]?.tabs || []).filter(tb => !(tb.id === 'ciclo' && appData.settings.cycleEnabled === false));

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 bg-zinc-950 text-zinc-100">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-bold">Não consegui abrir seus dados</h1>
          <p className="text-sm text-zinc-400">
            Nada foi apagado nem alterado. Feche outras abas do Focus e tente de novo. Se persistir, verifique se o navegador permite armazenamento para este site.
          </p>
          <p className="text-xs text-zinc-500 break-words">{loadError}</p>
          <button
            onClick={() => { setLoadError(null); setLoadAttempt(n => n + 1); }}
            className="px-5 py-2.5 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 transition-colors"
          >
            Tentar de novo
          </button>
        </div>
      </div>
    );
  }

  if (!isDataLoaded) return null;

  return (
    <div className={`flex h-screen overflow-hidden ${wallpaperOn ? 'app-has-wallpaper ' : ''}${
      isMinimalist 
        ? (appData.settings.theme === 'light' ? 'bg-white text-black light-theme' : 'bg-black text-white')
        : (appData.settings.theme === 'light' ? `${wallpaperOn ? '' : 'bg-[#f8fafc]'} text-zinc-900 light-theme` : `text-[#f4f4f5]`)
    }`}>
      
      {wallpaperOn && (
        <>
          <div className="app-wallpaper" style={{ background: wallpaperCss, filter: wp!.blur > 0 ? `blur(${wp!.blur}px)` : undefined }} aria-hidden="true" />
          <div className="app-wallpaper-dim" style={{ opacity: wp!.dim / 100 }} aria-hidden="true" />
        </>
      )}

      {!isMinimalist && !wallpaperOn && (
        <div className="blob-cont">
          {/* Subtle Ambient Background - "Aurora Effect" */}
          <div className={`blob w-[800px] h-[800px] top-[-20%] left-[-20%] bg-${primaryColor}-500/30 opacity-20 mix-blend-screen`}></div>
          <div className="blob w-[600px] h-[600px] bottom-[-10%] right-[-10%] bg-blue-500/20 opacity-10 animation-delay-4000"></div>
          <div className={`blob w-[400px] h-[400px] top-[40%] left-[30%] bg-${primaryColor}-400/20 opacity-15 animation-delay-8000`}></div>
        </div>
      )}

      {isMinimalist && (
        <div className="fixed inset-0 z-[-1] bg-dots pointer-events-none" />
      )}

      {/* Hidden YouTube Player */}
      {activeSound === 'youtube' && (
        <div className="hidden">
          <iframe 
            width="1" height="1" 
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&loop=1&playlist=${youtubeId}&controls=0`} 
            title="YouTube audio player" 
            frameBorder="0" 
            allow="autoplay" 
          />
        </div>
      )}

      <Sidebar 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        settings={appData.settings}
        unlockedAchievements={appData.unlockedAchievements || []}
        t={t}
        isOpen={isSidebarOpen}
        onExport={() => {}}
        isMinimalist={isMinimalist}
      />
      
      <main className="flex-1 overflow-y-auto p-4 md:p-10 max-w-7xl mx-auto w-full relative custom-scrollbar z-10 animate-fade-in flex flex-col">
        <button onClick={() => setIsSidebarOpen(true)} className={`md:hidden mb-6 p-3 rounded-xl w-fit ${isMinimalist ? 'border border-white/20' : 'bg-white/10 backdrop-blur-md border border-white/5'}`}>
          <Menu />
        </button>

        {/* TOP SUB-NAVIGATION BAR */}
        {currentHubTabs.length > 0 && (
          <div className="flex gap-2 mb-8 overflow-x-auto custom-scrollbar shrink-0 pb-2">
            {currentHubTabs.map(tabItem => (
              <button
                key={tabItem.id}
                onClick={() => setActiveTab(tabItem.id)}
                className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${
                  activeTab === tabItem.id 
                    ? (isMinimalist 
                        ? (appData.settings.theme === 'light' ? 'bg-black text-white' : 'bg-white text-black')
                        : `bg-${primaryColor}-600 text-white shadow-lg`)
                    : (appData.settings.theme === 'light' ? 'bg-white text-zinc-500 hover:bg-zinc-100 border border-zinc-200' : 'bg-zinc-900/50 text-zinc-400 hover:bg-zinc-800 border border-zinc-800')
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 min-h-0">
          {activeTab === 'dashboard' && (
            <Dashboard 
              logs={appData.logs} 
              subjects={appData.subjects} 
              revisoes={appData.revisoes || []}
              questions={appData.questions}
              questionLogs={appData.questionLogs}
              detailedSchedule={appData.detailedSchedule || []} 
              weeklyLessons={appData.weeklyLessons || []}
              onToggleLesson={handleTogglePlannerLesson}
              onNavigate={setActiveTab}
              onDeleteRevision={handleDeleteRevision}
              username={appData.settings.username} 
              avatar={appData.settings.avatar}
              goal={appData.settings.goal}
              t={t} 
              theme={appData.settings.theme} 
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
            />
          )}
          
          {activeTab === 'focus' && (
            <FocusTimer 
              subjects={appData.subjects} 
              topics={appData.topics} 
              studyBlocks={appData.studyBlocks || []}
              onUpdateBlocks={handleUpdateBlocks}
              theme={appData.settings.theme} 
              t={t} 
              mode={timerMode}
              setMode={handleSetTimerMode}
              pomoTimeLeft={pomoTimeLeft}
              setPomoTimeLeft={setPomoTimeLeft}
              pomoActive={pomoActive}
              setPomoActive={setPomoActive}
              pomoPreset={pomoPreset}
              setPomoPreset={(p) => { setPomoPreset(p); setPomoTimeLeft(p * 60); }}
              pomoState={pomoState}
              setPomoState={setPomoState}
              stopwatchTimeLeft={stopwatchTime}
              stopwatchActive={stopwatchActive}
              setStopwatchActive={setStopwatchActive}
              breakPreset={breakPreset}
              setBreakPreset={setBreakPreset}
              selectedSubject={selectedSubject}
              setSelectedSubject={setSelectedSubject}
              selectedTopic={selectedTopic}
              setSelectedTopic={setSelectedTopic}
              sessionCorrect={sessionCorrect}
              setSessionCorrect={setSessionCorrect}
              sessionIncorrect={sessionIncorrect}
              setSessionIncorrect={setSessionIncorrect}
              onSaveSession={onSaveSession}
              onStartBreak={() => { setPomoState('break'); setPomoTimeLeft(breakPreset * 60); setPomoActive(true); }}
              onReset={handleResetTimer}
              onFinishPomo={handleFinishPomo}
              onContinueFocus={handleContinueFocus}
              onStartFocusMode={handleStartFocusMode}
              isFocusMode={isFocusMode}
              setIsFocusMode={setIsFocusMode}
              focusStartTime={focusStartTime}
              focusBlockCount={focusBlockCount}
              setFocusBlockCount={setFocusBlockCount}
              activeBlockId={activeBlockId}
              setActiveBlockId={setActiveBlockId}
              activeSound={activeSound}
              setActiveSound={setActiveSound}
              volume={volume}
              setVolume={setVolume}
              youtubeId={youtubeId}
              setYoutubeId={setYoutubeId}
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
            />
          )}

          {activeTab === 'hoje' && (
            <TodayView
              state={appData}
              theme={appData.settings.theme}
              t={t}
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
              onNavigate={setActiveTab}
              onStartBlock={handleStartBlock}
              onStartStudy={handleStartStudy}
              onAddRevision={handleAddRevisionIfMissing}
              onToggleBlock={handleToggleBlock}
              onToggleLesson={handleTogglePlannerLesson}
              onUpdateSettings={handleUpdateSettings}
              onQuickNote={handleQuickNote}
            />
          )}
          {activeTab === 'ciclo' && (
            <CycleView
              state={appData}
              updateState={updateState}
              theme={appData.settings.theme}
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
              onStartStudy={handleStartStudy}
            />
          )}
          {activeTab === 'fraquezas' && (
            <WeaknessView
              state={appData}
              theme={appData.settings.theme}
              t={t}
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
              onNavigate={setActiveTab}
              onStartStudy={handleStartStudy}
              onAddRevision={handleAddRevisionIfMissing}
              onCreateNote={(s, tp) => handleCreateNoteFor(s, tp)}
            />
          )}
          {activeTab === 'revisoes' && <RevisionView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
          {activeTab === 'flashcards' && <FlashcardsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} isMinimalist={isMinimalist} />}
          {activeTab === 'cronograma' && <ScheduleView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} onSync={syncScheduleToFocus} isMinimalist={isMinimalist} />}
          {activeTab === 'zona_de_fogo' && (
            <ZonaDeFogoView
              state={appData}
              updateState={updateState}
              theme={appData.settings.theme}
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
            />
          )}
          {activeTab === 'projetos' && <ProjectsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
          {activeTab === 'roteiros' && <RoadmapsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
          {activeTab === 'biblioteca' && <LibraryView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
          {activeTab === 'caderno' && <NotebookView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} intent={notebookIntent} onIntentHandled={() => setNotebookIntent(null)} />}
          {activeTab === 'calendario' && <CalendarView logs={appData.logs} onDeleteLog={handleDeleteLog} theme={appData.settings.theme} t={t} primaryColor={primaryColor} isMinimalist={isMinimalist} />}
          {activeTab === 'resumo' && <SummaryView state={appData} theme={appData.settings.theme} t={t} />}
          {activeTab === 'conquistas' && <Achievements state={appData} onSelectHighlight={(id) => updateState(p => ({...p, selectedAchievementId: id}))} onMarkSeen={(id) => updateState(p => (p.viewedAchievements || []).includes(id) ? p : ({...p, viewedAchievements: [...(p.viewedAchievements || []), id]}))} theme={appData.settings.theme} t={t} />}
          
          {activeTab === 'questoes' && (
            <QuestionsView 
              state={appData} 
              theme={appData.settings.theme} 
              t={t} 
            />
          )}

          {activeTab === 'weekly' && (
            <WeeklyGoals 
              subjects={appData.subjects} 
              logs={appData.logs} 
              goals={appData.goals} 
              onSetGoal={handleSetGoal}
              metas={appData.metasSemanais || []}
              metasMensais={appData.metasMensais || []} 
              onAddMeta={handleAddMeta}
              onToggleMeta={handleToggleMeta}
              onDeleteMeta={handleDeleteMeta}
              onAddMetaMensal={handleAddMetaMensal}
              onToggleMetaMensal={handleToggleMetaMensal}
              onDeleteMetaMensal={handleDeleteMetaMensal}
              theme={appData.settings.theme} 
              t={t} 
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
              subjectColors={appData.subjectColors}
            />
          )}

          {activeTab === 'stats' && (
            <Stats 
              subjects={appData.subjects} 
              logs={appData.logs} 
              subjectColors={appData.subjectColors} 
              theme={appData.settings.theme} 
              t={t} 
              onAddSession={handleAddManualSession}
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
            />
          )}
          {activeTab === 'custom_stats' && (
            <CustomStatsView 
              state={appData} 
              theme={appData.settings.theme} 
              t={t} 
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
            />
          )}
          {activeTab === 'share' && <ShareView state={appData} theme={appData.settings.theme} t={t} />}

          {activeTab === 'subjects_manage' && (
            <ManageSubjectsView
              state={appData}
              updateState={updateState}
              theme={appData.settings.theme}
              t={t}
              primaryColor={primaryColor}
              isMinimalist={isMinimalist}
              onStartStudy={handleStartStudy}
              onCreateNote={(s, tp) => handleCreateNoteFor(s, tp, 'aula')}
              onToggleTopicRevision={handleToggleTopicRevision}
              onDeleteSubject={handleDeleteSubject}
            />
          )}

          {activeTab === 'settings' && (
            <Settings 
              driveUser={driveUser}
              onDriveLogin={async () => { await googleSignIn(); }}
              onDriveLogout={async () => { await logout(); }}
              onDriveRestore={async () => {
                const data = await restoreFromDrive();
                if (data) {
                  const reconciled = reconcilePointsLedger(normalizeState(data)).nextState;
                  commitState(reconciled);
                  saveData('focus-app-data', reconciled);
                  alert(TRANSLATIONS[appData.settings.language].importSuccess || "Backup importado com sucesso do Google Drive!");
                } else {
                  alert("Nenhum backup encontrado no Google Drive ou erro ao restaurar.");
                }
              }}
              settings={appData.settings} 
              onUpdate={(s) => {
                updateState(p => ({...p, settings: {...p.settings, ...s}}));
                if (s.defaultPomoDuration) {
                  setPomoPreset(s.defaultPomoDuration);
                  if (pomoState === 'work' && !pomoActive) setPomoTimeLeft(s.defaultPomoDuration * 60);
                }
                if (s.defaultBreakDuration) {
                  setBreakPreset(s.defaultBreakDuration);
                  if (pomoState === 'break' && !pomoActive) setPomoTimeLeft(s.defaultBreakDuration * 60);
                }
              }} 
              appState={appData} 
              t={t} 
              theme={appData.settings.theme} 
              onExport={handleExportBackup}
              undoInfo={undoInfo}
              onUndoImport={handleUndoImport}
              onImport={(raw) => {
                const d = unwrapBackup(raw);
                if (!isValidStateShape(d)) {
                  alert('Este arquivo não parece ser um backup do Focus. Nenhum dado foi alterado.');
                  return false;
                }
                const incoming = normalizeState(d);
                const summary = `${incoming.logs.length} sessões de estudo, ${incoming.revisoes.length} revisões e ${incoming.subjects.length} matérias`;
                if (!confirm(`Importar este arquivo substitui TODOS os dados atuais.\n\nO arquivo contém ${summary}.\n\nContinuar?`)) return false;
                snapshotPrevious(stateRef.current);
                updateState(() => incoming);
                return true;
              }} 
              onReset={() => { if(confirm('Resetar tudo? Isso apaga todos os seus dados. Exporte um backup antes se quiser guardá-los (depois ainda dá para desfazer em Configurações > Backup).')) { snapshotPrevious(stateRef.current); updateState(() => createInitialState()); } }} 
              onResetStudyLogs={handleResetStudyLogs}
              onAddSuggestion={(text) => updateState(p => ({...p, suggestions: [...(p.suggestions || []), text]}))}
              onDeleteSuggestion={(index) => updateState(p => ({...p, suggestions: (p.suggestions || []).filter((_, i) => i !== index)}))}
            />
          )}
        </div>

        {/* Global Mini Timer Overlay */}
        {showMiniTimer && (
          <MiniTimer 
            time={(timerMode === 'pomodoro' || timerMode === 'animedoro') ? pomoTimeLeft : stopwatchTime}
            mode={timerMode}
            pomoState={pomoState}
            isActive={(timerMode === 'pomodoro' || timerMode === 'animedoro') ? pomoActive : stopwatchActive}
            onToggle={() => (timerMode === 'pomodoro' || timerMode === 'animedoro') ? setPomoActive(!pomoActive) : setStopwatchActive(!stopwatchActive)}
            onMaximize={() => setActiveTab('focus')}
            onClose={() => {
              if ((timerMode === 'pomodoro' || timerMode === 'animedoro')) setPomoActive(false);
              else setStopwatchActive(false);
            }}
            theme={appData.settings.theme}
            primaryColor={primaryColor}
            isMinimalist={isMinimalist}
          />
        )}

        {/* Command Palette Overlay */}
        <CommandPalette 
          isOpen={isCommandPaletteOpen} 
          onClose={() => setIsCommandPaletteOpen(false)}
          onNavigate={(tab) => { setActiveTab(tab); setIsSidebarOpen(false); }}
          onToggleTheme={() => updateState(p => ({...p, settings: {...p.settings, theme: p.settings.theme === 'light' ? 'dark' : 'light'}}))}
          theme={appData.settings.theme}
          t={t}
          notes={appData.caderno || []}
          onOpenNote={handleOpenNote}
          onQuickNote={handleQuickNote}
        />
      </main>

      {backupStatus.due && (
        <BackupBanner
          days={backupStatus.days}
          neverExported={backupStatus.neverExported}
          theme={appData.settings.theme}
          primaryColor={primaryColor}
          isMinimalist={isMinimalist}
          onExport={handleExportBackup}
          onSnooze={handleSnoozeBackup}
        />
      )}

      {!isMinimalist && deco && deco.type !== 'none' && (
        <AmbientDecor type={deco.type} density={deco.density} theme={appData.settings.theme} />
      )}
    </div>
  );
};

export default App;
