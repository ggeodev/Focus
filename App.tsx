
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Menu } from 'lucide-react';
import { 
  Tab, AppState, StudyLog, QuestionData, UserSettings, 
  TimerMode, PomoState, StudyBlock, TopicMetadata
} from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import FocusTimer from './components/FocusTimer';
import WeeklyGoals from './components/WeeklyGoals';
import Stats from './components/Stats';
import CalendarView from './components/CalendarView';
import DailySummary from './components/DailySummary';
import Achievements from './components/Achievements';
import Settings from './components/Settings';
import ShareView from './components/ShareView';
import HelpView from './components/HelpView';
import ExamsView from './components/ExamsView';
import ManageSubjectsView from './components/ManageSubjectsView';
import AITutorView from './components/AITutorView';
import ScheduleView from './components/ScheduleView';
import RevisionView from './components/RevisionView';
import ProjectsView from './components/ProjectsView';
import RoadmapsView from './components/RoadmapsView';
import LibraryView from './components/LibraryView';
import NotebookView from './components/NotebookView';
import { TRANSLATIONS } from './translations';
import { ACHIEVEMENTS } from './constants/achievements';
import { getData, saveData } from './services/db';
import { getTodayISO, toLocalISO, getStartOfWeekISO } from './utils';

const INITIAL_STATE: AppState = {
  subjects: ['Português', 'Matemática', 'Direito Constitucional', 'Direito Administrativo', 'Inglês', 'Programação', 'Banco de Dados'],
  subjectColors: { 
    'Português': '#3b82f6', 
    'Matemática': '#6366f1', 
    'Direito Constitucional': '#eab308',
    'Direito Administrativo': '#f97316',
    'Inglês': '#f43f5e',
    'Programação': '#10b981',
    'Banco de Dados': '#8b5cf6'
  },
  topics: { 
    'Português': ['Crase', 'Sintaxe', 'Morfologia'], 
    'Matemática': ['Lógica', 'Porcentagem', 'Probabilidade'], 
    'Inglês': [],
    'Programação': [],
    'Banco de Dados': [],
    'Direito Constitucional': ['Direitos Fundamentais', 'Poder Executivo'],
    'Direito Administrativo': ['Atos Administrativos', 'Licitações']
  },
  topicMetadata: {},
  logs: [],
  goals: { 'Matemática': 0, 'Programação': 0, 'Inglês': 0 },
  questions: { 
    'Matemática': { correct: 0, incorrect: 0 }, 
    'Português': { correct: 0, incorrect: 0 },
    'Direito Constitucional': { correct: 0, incorrect: 0 },
    'Direito Administrativo': { correct: 0, incorrect: 0 },
    'Programação': { correct: 0, incorrect: 0 }, 
    'Inglês': { correct: 0, incorrect: 0 },
    'Banco de Dados': { correct: 0, incorrect: 0 }
  },
  questionLogs: [],
  unlockedAchievements: [],
  viewedAchievements: [],
  settings: { theme: 'dark', username: 'Estudante', language: 'pt-BR' },
  metasSemanais: [],
  cronograma: { 0: { materias: [] }, 1: { materias: [] }, 2: { materias: [] }, 3: { materias: [] }, 4: { materias: [] }, 5: { materias: [] }, 6: { materias: [] } },
  studyBlocks: [],
  revisoes: [],
  projetos: [],
  roteiros: [],
  biblioteca: [],
  caderno: [] // Initialize notebook
};

const App: React.FC = () => {
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [appData, setAppDataState] = useState<AppState>(INITIAL_STATE);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // --- TIMER STATE ---
  const [timerMode, setTimerMode] = useState<TimerMode>('pomodoro');
  const [pomoPreset, setPomoPreset] = useState(50);
  const [breakPreset, setBreakPreset] = useState(10);
  const [pomoTimeLeft, setPomoTimeLeft] = useState(50 * 60);
  const [pomoActive, setPomoActive] = useState(false);
  const [pomoState, setPomoState] = useState<PomoState>('work');
  const [stopwatchActive, setStopwatchActive] = useState(false);
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [sessionCorrect, setSessionCorrect] = useState<number | string>(0);
  const [sessionIncorrect, setSessionIncorrect] = useState<number | string>(0);

  // REFACTOR: Use refs for absolute time tracking to solve background throttling issues
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pomoTargetRef = useRef<number | null>(null);
  const stopwatchStartRef = useRef<number | null>(null);

  // --- PERSISTENCE ---
  useEffect(() => {
    const load = async () => {
      const saved = await getData('focus-app-data');
      if (saved) {
        setAppDataState(prev => ({ ...prev, ...saved }));
      }
      setIsDataLoaded(true);
    };
    load();
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setAppDataState(prev => {
      const next = updater(prev);
      saveData('focus-app-data', next);
      return next;
    });
  }, []);

  // --- SUBJECT MANAGEMENT LOGIC ---
  const handleDeleteSubject = (name: string) => {
    if (!confirm(`Tem certeza que deseja excluir "${name}" e todos os seus dados?`)) return;
    
    updateState(prev => {
      const newSubjects = prev.subjects.filter(s => s !== name);
      const newQuestions = { ...prev.questions };
      delete newQuestions[name];
      
      const newTopics = { ...prev.topics };
      delete newTopics[name];

      const newGoals = { ...prev.goals };
      delete newGoals[name];

      return {
        ...prev,
        subjects: newSubjects,
        questions: newQuestions,
        topics: newTopics,
        goals: newGoals,
        // Optional: filter logs if you want to completely erase history
      };
    });
  };

  // --- DAILY & WEEKLY RESET LOGIC ---
  useEffect(() => {
    if (!isDataLoaded) return;

    const today = getTodayISO();
    const startOfWeek = getStartOfWeekISO();
    const dayOfWeek = new Date().getDay(); // 0 = Domingo, 6 = Sábado
    const scheduleForToday = appData.cronograma?.[dayOfWeek]?.materias || [];
    
    let shouldUpdate = false;
    let newBlocks = [...(appData.studyBlocks || [])];
    let newLastLoginDate = appData.lastLoginDate;
    let newLastWeeklyReset = appData.lastWeeklyReset;
    let newMetas = appData.metasSemanais;

    // 1. Weekly Reset Check (Reset Sunday)
    // Se o lastWeeklyReset for anterior ao Domingo atual, significa que mudou a semana
    if (!newLastWeeklyReset || newLastWeeklyReset < startOfWeek) {
      console.log("Nova semana detectada. Resetando tarefas...");
      
      // Reset checklist items (tasks) but keep time goals (user targets)
      newMetas = [];
      
      newLastWeeklyReset = startOfWeek;
      shouldUpdate = true;
    }

    // 2. Daily Reset Check
    if (appData.lastLoginDate !== today) {
      console.log("Novo dia detectado. Gerando blocos...");
      newBlocks = []; // Limpa blocos antigos
      scheduleForToday.forEach(materia => {
        for (let i = 0; i < materia.blocos; i++) {
          newBlocks.push({
            id: Date.now().toString() + Math.random(),
            subject: materia.nome,
            status: 'open',
            tasks: []
          });
        }
      });
      newLastLoginDate = today;
      shouldUpdate = true;
    } 
    // Caso especial: Usuário configurou o cronograma para HOJE mas os blocos estão vazios
    else if (appData.studyBlocks.length === 0 && scheduleForToday.length > 0) {
       console.log("Cronograma atualizado hoje. Gerando blocos...");
       scheduleForToday.forEach(materia => {
        for (let i = 0; i < materia.blocos; i++) {
          newBlocks.push({
            id: Date.now().toString() + Math.random(),
            subject: materia.nome,
            status: 'open',
            tasks: []
          });
        }
      });
      shouldUpdate = true;
    }

    if (shouldUpdate) {
      updateState(prev => ({
        ...prev,
        lastLoginDate: newLastLoginDate,
        lastWeeklyReset: newLastWeeklyReset,
        studyBlocks: newBlocks,
        metasSemanais: newMetas
      }));
    }
  }, [isDataLoaded, appData.lastLoginDate, appData.lastWeeklyReset, appData.cronograma, updateState, appData.studyBlocks.length, appData.metasSemanais]);

  // --- TIMER LOGIC (REFACTORED FOR BACKGROUND SUPPORT) ---
  
  // 1. Sync Refs when Active state changes or specific resets happen
  useEffect(() => {
    if (pomoActive) {
      // Calculate target time based on current remaining seconds
      // If we are resuming, we calculate the new target from NOW + Remaining
      pomoTargetRef.current = Date.now() + (pomoTimeLeft * 1000);
    } else {
      pomoTargetRef.current = null;
    }
  }, [pomoActive]); // Re-calc target when pausing/playing

  useEffect(() => {
    if (stopwatchActive) {
      // Calculate start time based on current elapsed
      // Start = Now - Elapsed
      stopwatchStartRef.current = Date.now() - (stopwatchTime * 1000);
    } else {
      stopwatchStartRef.current = null;
    }
  }, [stopwatchActive]);

  // 2. The Interval Loop (Checks absolute time difference)
  useEffect(() => {
    // Only run interval if something is active
    if (!pomoActive && !stopwatchActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      const now = Date.now();

      if (pomoActive && pomoTargetRef.current) {
        const diff = Math.ceil((pomoTargetRef.current - now) / 1000);
        
        if (diff <= 0) {
          setPomoTimeLeft(0);
          // Logic for finishing is handled in the next useEffect reacting to pomoTimeLeft === 0
        } else {
          // Only update if value is different to prevent unnecessary renders (though diff changes every sec)
          setPomoTimeLeft(diff);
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
  }, [pomoActive, stopwatchActive]);

  // 3. Handle Pomodoro Completion (Reacting to state change)
  useEffect(() => {
    if (pomoActive && pomoTimeLeft === 0) {
      setPomoActive(false);
      pomoTargetRef.current = null;
      
      if (pomoState === 'work') {
        const audio = new Audio('https://actions.google.com/sounds/v1/alarms/alarm_clock_ringing_short.ogg');
        audio.play().catch(() => {});
      }
    }
  }, [pomoActive, pomoTimeLeft, pomoState]);

  const onSaveSession = () => {
    const duration = timerMode === 'pomodoro' ? (pomoPreset * 60 - pomoTimeLeft) : stopwatchTime;
    if (duration < 10) return; // Mínimo 10 segundos

    const newLog: StudyLog = {
      id: Date.now(),
      date: new Date().toISOString(),
      subject: selectedSubject || 'Geral',
      topic: selectedTopic,
      duration,
      type: timerMode === 'pomodoro' ? 'Pomodoro' : 'Cronômetro'
    };

    updateState(prev => ({
      ...prev,
      logs: [...prev.logs, newLog],
      questions: {
        ...prev.questions,
        [newLog.subject]: {
          correct: (prev.questions[newLog.subject]?.correct || 0) + Number(sessionCorrect),
          incorrect: (prev.questions[newLog.subject]?.incorrect || 0) + Number(sessionIncorrect)
        }
      }
    }));

    // Reset local
    setPomoActive(false);
    setStopwatchActive(false);
    pomoTargetRef.current = null; // Clear refs
    stopwatchStartRef.current = null;
    setPomoTimeLeft(pomoPreset * 60);
    setStopwatchTime(0);
    setSessionCorrect(0);
    setSessionIncorrect(0);
  };

  const handleAddManualSession = (subject: string, duration: number, date: string) => {
    // date comes as YYYY-MM-DD
    // Create date object treating input as local date (noon to be safe against timezone shifts)
    const newLog: StudyLog = {
      id: Date.now(),
      date: new Date(date + 'T12:00:00').toISOString(),
      subject,
      topic: '',
      duration,
      type: 'Cronômetro'
    };

    updateState(prev => ({
      ...prev,
      logs: [...prev.logs, newLog]
    }));
  };

  const handleDeleteLog = (logId: number) => {
    if (!confirm("Tem certeza que deseja excluir este registro? Isso afetará suas estatísticas.")) return;
    updateState(prev => ({
      ...prev,
      logs: prev.logs.filter(l => l.id !== logId)
    }));
  };

  const checkAchievements = useCallback(() => {
    const newlyUnlocked: string[] = [];
    ACHIEVEMENTS.forEach(ach => {
      if (!appData.unlockedAchievements?.includes(ach.id) && ach.check?.(appData)) {
        newlyUnlocked.push(ach.id);
      }
    });

    if (newlyUnlocked.length > 0) {
      updateState(prev => ({
        ...prev,
        unlockedAchievements: [...(prev.unlockedAchievements || []), ...newlyUnlocked]
      }));
    }
  }, [appData, updateState]);

  useEffect(() => { if (isDataLoaded) checkAchievements(); }, [appData.logs, appData.questions, isDataLoaded]);

  const t = useMemo(() => TRANSLATIONS[appData.settings.language || 'pt-BR'], [appData.settings.language]);

  // Novo manipulador para atualização de blocos em Foco com sincronização do Cronograma
  const handleUpdateBlocks = (newBlocks: StudyBlock[]) => {
    updateState(prev => {
      const oldBlocks = prev.studyBlocks || [];
      
      // Detecção de Remoção de Bloco
      if (newBlocks.length < oldBlocks.length) {
        // Encontrar qual bloco foi removido
        const missingBlock = oldBlocks.find(ob => !newBlocks.some(nb => nb.id === ob.id));
        
        if (missingBlock) {
          // Atualizar o Cronograma para o dia de hoje
          const currentDayIndex = new Date().getDay();
          const daySchedule = prev.cronograma[currentDayIndex] || { materias: [] };
          
          const newMaterias = daySchedule.materias.map(m => {
            if (m.nome === missingBlock.subject) {
              return { ...m, blocos: Math.max(0, m.blocos - 1) };
            }
            return m;
          }).filter(m => m.blocos > 0); // Remove do cronograma se zerar

          return {
            ...prev,
            studyBlocks: newBlocks,
            cronograma: {
              ...prev.cronograma,
              [currentDayIndex]: { materias: newMaterias }
            }
          };
        }
      }

      // Caso padrão: Apenas atualização de estado do bloco (conclusão, tarefas, etc)
      return { ...prev, studyBlocks: newBlocks };
    });
  };

  if (!isDataLoaded) return null;

  return (
    <div className={`flex h-screen overflow-hidden ${appData.settings.theme === 'light' ? 'bg-[#f4f4f5] text-zinc-900' : 'bg-[#09090b] text-[#f4f4f5]'}`}>
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={(t) => { setActiveTab(t); setIsSidebarOpen(false); }} 
        settings={appData.settings}
        unlockedAchievements={appData.unlockedAchievements || []}
        t={t}
        isOpen={isSidebarOpen}
        onExport={() => {}}
      />
      
      <main className="flex-1 overflow-y-auto p-6 md:p-10 max-w-7xl mx-auto w-full relative">
        <button onClick={() => setIsSidebarOpen(true)} className="md:hidden mb-6 p-2 bg-zinc-900 border border-zinc-800 rounded-lg">
          <Menu />
        </button>

        {activeTab === 'dashboard' && (
          <Dashboard 
            logs={appData.logs} 
            subjects={appData.subjects} 
            questions={appData.questions}
            username={appData.settings.username} 
            t={t} 
            theme={appData.settings.theme} 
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
            setMode={setTimerMode}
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
          />
        )}

        {activeTab === 'aitutor' && <AITutorView state={appData} theme={appData.settings.theme} t={t} />}
        {activeTab === 'revisoes' && <RevisionView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'cronograma' && <ScheduleView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'projetos' && <ProjectsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'roteiros' && <RoadmapsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'biblioteca' && <LibraryView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'caderno' && <NotebookView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'calendario' && <CalendarView logs={appData.logs} onDeleteLog={handleDeleteLog} theme={appData.settings.theme} t={t} />}
        {activeTab === 'conquistas' && <Achievements state={appData} onSelectHighlight={(id) => updateState(p => ({...p, selectedAchievementId: id}))} onMarkSeen={(id) => updateState(p => ({...p, viewedAchievements: [...(p.viewedAchievements || []), id]}))} theme={appData.settings.theme} t={t} />}
        
        {activeTab === 'weekly' && (
          <WeeklyGoals 
            subjects={appData.subjects} 
            logs={appData.logs} 
            goals={appData.goals} 
            onSetGoal={(s, h) => updateState(p => ({ ...p, goals: { ...p.goals, [s]: h } }))}
            metas={appData.metasSemanais || []}
            onAddMeta={(text) => updateState(p => ({ 
              ...p, 
              metasSemanais: [...(p.metasSemanais || []), { id: Date.now().toString(), texto: text, concluido: false }] 
            }))}
            onToggleMeta={(id) => updateState(p => ({
              ...p,
              metasSemanais: (p.metasSemanais || []).map(m => m.id === id ? { ...m, concluido: !m.concluido } : m)
            }))}
            onDeleteMeta={(id) => updateState(p => ({
              ...p,
              metasSemanais: (p.metasSemanais || []).filter(m => m.id !== id)
            }))}
            theme={appData.settings.theme} 
            t={t} 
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
          />
        )}
        {activeTab === 'share' && <ShareView state={appData} theme={appData.settings.theme} t={t} />}

        {activeTab === 'subjects_manage' && (
          <ManageSubjectsView 
            subjects={appData.subjects} 
            topics={appData.topics} 
            questions={appData.questions}
            questionLogs={appData.questionLogs}
            topicMetadata={appData.topicMetadata || {}}
            subjectColors={appData.subjectColors}
            onAddSubject={(name) => updateState(p => ({ ...p, subjects: [...p.subjects, name] }))}
            onDeleteSubject={handleDeleteSubject}
            onRenameSubject={(oldN, newN) => updateState(p => {
              const newS = p.subjects.map(s => s === oldN ? newN : s);
              const newQ = { ...p.questions, [newN]: p.questions[oldN] }; delete newQ[oldN];
              const newT = { ...p.topics, [newN]: p.topics[oldN] }; delete newT[oldN];
              return { ...p, subjects: newS, questions: newQ, topics: newT };
            })}
            onSetColor={(s, c) => updateState(p => ({ ...p, subjectColors: { ...p.subjectColors, [s]: c } }))}
            onAddTopic={(s, t) => updateState(p => ({ ...p, topics: { ...p.topics, [s]: [...(p.topics[s] || []), t] } }))}
            onDeleteTopic={(s, t) => updateState(p => ({ ...p, topics: { ...p.topics, [s]: p.topics[s].filter(i => i !== t) } }))}
            onRenameTopic={(s, oldT, newT) => updateState(p => ({ ...p, topics: { ...p.topics, [s]: p.topics[s].map(i => i === oldT ? newT : i) } }))}
            onUpdateQuestion={(s, d, l) => updateState(p => ({
              ...p, 
              questions: {...p.questions, [s]: d}, 
              questionLogs: [...p.questionLogs, {id: Date.now(), date: new Date().toISOString(), subject: s, ...l}]
            }))}
            onUpdateTopicMetadata={(subject, topic, meta) => updateState(p => ({
              ...p,
              topicMetadata: {
                ...p.topicMetadata,
                [subject]: {
                  ...(p.topicMetadata?.[subject] || {}),
                  [topic]: meta
                }
              }
            }))}
            t={t}
            theme={appData.settings.theme}
          />
        )}

        {activeTab === 'settings' && (
          <Settings 
            settings={appData.settings} 
            onUpdate={(s) => updateState(p => ({...p, settings: {...p.settings, ...s}}))} 
            appState={appData} 
            t={t} 
            theme={appData.settings.theme} 
            onExport={() => {
              const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              const date = new Date();
              const month = String(date.getMonth() + 1).padStart(2, '0');
              const day = String(date.getDate()).padStart(2, '0');
              const year = date.getFullYear();
              a.download = `focus_backup_${month}-${day}-${year}.json`;
              a.click();
            }} 
            onImport={(d) => updateState(() => d)} 
            onReset={() => { if(confirm('Resetar tudo?')) updateState(() => INITIAL_STATE); }} 
          />
        )}
      </main>
    </div>
  );
};

export default App;
