
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Menu } from 'lucide-react';
import { 
  Tab, AppState, StudyLog, QuestionData, UserSettings, 
  TimerMode, PomoState, StudyBlock, TopicMetadata, RevisaoItem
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
import SummaryView from './components/SummaryView'; // Importado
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
  metasMensais: [], // Added
  cronograma: { 0: { materias: [] }, 1: { materias: [] }, 2: { materias: [] }, 3: { materias: [] }, 4: { materias: [] }, 5: { materias: [] }, 6: { materias: [] } },
  studyBlocks: [],
  revisoes: [],
  projetos: [],
  roteiros: [],
  biblioteca: [],
  caderno: [],
  suggestions: [] 
};

const ALARM_SOUND_URL = 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';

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
  
  // Elevado para o App para controle global de vinculação
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);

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
      const newQuestions = { ...prev.questions }; delete newQuestions[name];
      const newTopics = { ...prev.topics }; delete newTopics[name];
      const newGoals = { ...prev.goals }; delete newGoals[name];
      return { ...prev, subjects: newSubjects, questions: newQuestions, topics: newTopics, goals: newGoals };
    });
  };

  // --- DAILY & WEEKLY RESET LOGIC ---
  useEffect(() => {
    if (!isDataLoaded) return;
    const today = getTodayISO();
    const startOfWeek = getStartOfWeekISO();
    const dayOfWeek = new Date().getDay();
    const scheduleForToday = appData.cronograma?.[dayOfWeek]?.materias || [];
    
    let shouldUpdate = false;
    let newBlocks = [...(appData.studyBlocks || [])];
    let newLastLoginDate = appData.lastLoginDate;
    let newLastWeeklyReset = appData.lastWeeklyReset;
    let newMetas = appData.metasSemanais;

    if (!newLastWeeklyReset || newLastWeeklyReset < startOfWeek) {
      newMetas = [];
      newLastWeeklyReset = startOfWeek;
      shouldUpdate = true;
    }

    if (appData.lastLoginDate !== today) {
      newBlocks = [];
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
    } else if (appData.studyBlocks.length === 0 && scheduleForToday.length > 0) {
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

  // --- TIMER LOGIC (GLOBAL) ---
  
  // 1. Sync Refs
  useEffect(() => {
    if (pomoActive) {
      // If we are starting/resuming, set the target
      if (!pomoTargetRef.current) {
         pomoTargetRef.current = Date.now() + (pomoTimeLeft * 1000);
      }
    } else {
      pomoTargetRef.current = null;
    }
  }, [pomoActive]); // Dependency only on active state toggling

  // Ensure target ref updates when preset changes or manual adjustment
  useEffect(() => {
      if (!pomoActive) {
          // If not active, just let the state sit. 
          // If active, the interval handles the countdown.
      }
  }, [pomoTimeLeft]);

  useEffect(() => {
    if (stopwatchActive) {
      stopwatchStartRef.current = Date.now() - (stopwatchTime * 1000);
    } else {
      stopwatchStartRef.current = null;
    }
  }, [stopwatchActive]);

  // --- AUTO START ON LINKING ---
  // Se um bloco for vinculado (activeBlockId muda) e o modo for trabalho e o timer estiver parado, inicia o timer
  useEffect(() => {
    if (activeBlockId && timerMode === 'pomodoro' && !pomoActive) {
       if (pomoState === 'work') {
           // Reseta o tempo para o preset do bloco e inicia
           setPomoTimeLeft(pomoPreset * 60);
           pomoTargetRef.current = Date.now() + (pomoPreset * 60 * 1000);
           setPomoActive(true);
       }
    }
  }, [activeBlockId]);

  const completeActiveBlock = () => {
    if (!activeBlockId) return;
    
    // 1. Calculate Next Block Synchronously using current AppState
    // This fixes the issue where calculations inside updateState were not available for setActiveBlockId immediately
    const blocks = appData.studyBlocks || [];
    const currentBlockIndex = blocks.findIndex(b => b.id === activeBlockId);
    
    let nextBlockId: string | null = null;

    // Find next open block (looking ahead)
    const nextBlock = blocks.find((b, idx) => idx > currentBlockIndex && b.status === 'open');
    if (nextBlock) {
      nextBlockId = nextBlock.id;
    } else {
      // Fallback: Check if there are any open blocks at all (wrapping around or missed), excluding current
      const anyOpen = blocks.find((b) => b.status === 'open' && b.id !== activeBlockId);
      if (anyOpen) nextBlockId = anyOpen.id;
    }

    // 2. Mark current block as completed in State/DB
    updateState(prev => {
      const newBlocks = (prev.studyBlocks || []).map(b => 
        b.id === activeBlockId 
          ? { ...b, status: 'completed', tasks: b.tasks.map(t => ({...t, done: true})) } as StudyBlock
          : b
      );
      return { ...prev, studyBlocks: newBlocks };
    });
    
    // 3. Auto-link next block (This triggers the useEffect above to auto-start if in work mode)
    setActiveBlockId(nextBlockId);
  };

  const playAlarm = () => {
    try {
      const audio = new Audio(ALARM_SOUND_URL);
      audio.play().catch(e => console.log("Audio play blocked", e));
    } catch (e) { console.error(e); }
  };

  // 2. The Interval Loop & Completion Check
  useEffect(() => {
    if (!pomoActive && !stopwatchActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      const now = Date.now();

      if (pomoActive && pomoTargetRef.current) {
        const diff = Math.ceil((pomoTargetRef.current - now) / 1000);
        
        if (diff <= 0) {
          // --- TIMER FINISHED ---
          playAlarm(); // Emitir som
          
          if (pomoState === 'work') {
            // WORK ENDED -> AUTO START BREAK
            const sessionDuration = pomoPreset * 60; 
            
            // Logic to save session manually inside the interval context
            const newLog: StudyLog = {
                id: Date.now(),
                date: new Date().toISOString(),
                subject: selectedSubject || 'Geral',
                topic: selectedTopic,
                duration: sessionDuration,
                type: 'Pomodoro'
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
            
            // Handle Block Completion (Finds next block AND sets activeBlockId for the NEXT cycle)
            // This happens BEFORE break starts, so the UI updates to "Linked: Next Subject" during break
            if (activeBlockId) {
                completeActiveBlock();
            }

            // Transition to Break
            setPomoState('break');
            const breakSeconds = breakPreset * 60;
            setPomoTimeLeft(breakSeconds);
            
            // Manually update the Ref immediately so the NEXT tick sees the correct target.
            pomoTargetRef.current = Date.now() + (breakSeconds * 1000);
            
            // Reset Session Stats
            setSessionCorrect(0);
            setSessionIncorrect(0);
            
            // Keep Active = True for auto-start break
            setPomoActive(true); 
            
          } else {
            // BREAK ENDED -> STOP AND WAIT FOR USER
            setPomoTimeLeft(0);
            setPomoState('work');
            setPomoTimeLeft(pomoPreset * 60);
            
            // CONTINUOUS FLOW: If there's a next block (activeBlockId is set from previous step), auto-start Work
            // The activeBlockId was updated when the previous Work session finished.
            if (activeBlockId) {
               pomoTargetRef.current = Date.now() + (pomoPreset * 60 * 1000);
               setPomoActive(true);
            } else {
               setPomoActive(false); 
               pomoTargetRef.current = null;
            }
          }
        } else {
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
  }, [pomoActive, stopwatchActive, pomoState, activeBlockId, pomoPreset, breakPreset, selectedSubject, selectedTopic, sessionCorrect, sessionIncorrect]);

  // Handle active block selection sync
  useEffect(() => {
    if (activeBlockId) {
      const block = appData.studyBlocks?.find(b => b.id === activeBlockId);
      if (block) {
        setSelectedSubject(block.subject);
      }
    }
  }, [activeBlockId, appData.studyBlocks]);

  const onSaveSession = () => {
    // Manual save button logic (User clicked stop/save early)
    const duration = timerMode === 'pomodoro' ? (pomoPreset * 60 - pomoTimeLeft) : stopwatchTime;
    
    if (duration < 10) return;

    const newLog: StudyLog = {
      id: Date.now(),
      date: new Date().toISOString(),
      subject: selectedSubject || 'Geral',
      topic: selectedTopic,
      duration: duration,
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

    if (timerMode === 'stopwatch') {
      setStopwatchActive(false);
      setStopwatchTime(0);
    } else {
        // If saving early in Pomodoro, we reset to initial state
        setPomoActive(false);
        setPomoTimeLeft(pomoPreset * 60);
        pomoTargetRef.current = null;
    }
    
    setSessionCorrect(0);
    setSessionIncorrect(0);
  };

  const handleAddManualSession = (subject: string, duration: number, date: string) => {
    const newLog: StudyLog = {
      id: Date.now(),
      date: new Date(date + 'T12:00:00').toISOString(),
      subject,
      topic: '',
      duration,
      type: 'Cronômetro'
    };
    updateState(prev => ({ ...prev, logs: [...prev.logs, newLog] }));
  };

  const handleDeleteLog = (logId: number) => {
    if (!confirm("Tem certeza que deseja excluir este registro? Isso afetará suas estatísticas.")) return;
    updateState(prev => ({ ...prev, logs: prev.logs.filter(l => l.id !== logId) }));
  };

  const handleToggleTopicRevision = (subject: string, topicName: string) => {
    updateState(prev => {
      const exists = prev.revisoes.some(r => r.materia === subject && r.assunto === topicName);
      let newRevisoes = [...prev.revisoes];
      
      if (exists) {
        // Remove if unchecked
        newRevisoes = newRevisoes.filter(r => !(r.materia === subject && r.assunto === topicName));
      } else {
        // Add if checked
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const newItem: RevisaoItem = {
          id: Date.now().toString(),
          materia: subject,
          assunto: topicName,
          dataUltima: new Date().toISOString().split('T')[0],
          dataProxima: tomorrow.toISOString().split('T')[0],
          intervaloDias: 1,
          historicoAcertos: []
        };
        newRevisoes.push(newItem);
      }
      return { ...prev, revisoes: newRevisoes };
    });
  };

  const handleUpdateQuestion = (subject: string, data: QuestionData, logChange: { correct: number, incorrect: number, topic?: string }) => {
    updateState(prev => ({
      ...prev, 
      questions: {...prev.questions, [subject]: data}, 
      questionLogs: [...prev.questionLogs, {id: Date.now(), date: new Date().toISOString(), subject: subject, ...logChange}]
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
      updateState(prev => ({ ...prev, unlockedAchievements: [...(prev.unlockedAchievements || []), ...newlyUnlocked] }));
    }
  }, [appData, updateState]);

  useEffect(() => { if (isDataLoaded) checkAchievements(); }, [appData.logs, appData.questions, isDataLoaded]);

  const t = useMemo(() => TRANSLATIONS[appData.settings.language || 'pt-BR'], [appData.settings.language]);

  const handleUpdateBlocks = (newBlocks: StudyBlock[]) => {
    updateState(prev => {
      const oldBlocks = prev.studyBlocks || [];
      if (newBlocks.length < oldBlocks.length) {
        const missingBlock = oldBlocks.find(ob => !newBlocks.some(nb => nb.id === ob.id));
        if (missingBlock) {
          const currentDayIndex = new Date().getDay();
          const daySchedule = prev.cronograma[currentDayIndex] || { materias: [] };
          const newMaterias = daySchedule.materias.map(m => {
            if (m.nome === missingBlock.subject) {
              return { ...m, blocos: Math.max(0, m.blocos - 1) };
            }
            return m;
          }).filter(m => m.blocos > 0);
          return { ...prev, studyBlocks: newBlocks, cronograma: { ...prev.cronograma, [currentDayIndex]: { materias: newMaterias } } };
        }
      }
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
            activeBlockId={activeBlockId}
            setActiveBlockId={setActiveBlockId}
          />
        )}

        {activeTab === 'aitutor' && (
          <AITutorView 
            state={appData} 
            theme={appData.settings.theme} 
            t={t} 
            onUpdateStats={handleUpdateQuestion}
          />
        )}
        {activeTab === 'revisoes' && <RevisionView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'cronograma' && <ScheduleView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'projetos' && <ProjectsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'roteiros' && <RoadmapsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'biblioteca' && <LibraryView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'caderno' && <NotebookView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'calendario' && <CalendarView logs={appData.logs} onDeleteLog={handleDeleteLog} theme={appData.settings.theme} t={t} />}
        {activeTab === 'resumo' && <SummaryView state={appData} theme={appData.settings.theme} t={t} />}
        {activeTab === 'conquistas' && <Achievements state={appData} onSelectHighlight={(id) => updateState(p => ({...p, selectedAchievementId: id}))} onMarkSeen={(id) => updateState(p => ({...p, viewedAchievements: [...(p.viewedAchievements || []), id]}))} theme={appData.settings.theme} t={t} />}
        
        {activeTab === 'weekly' && (
          <WeeklyGoals 
            subjects={appData.subjects} 
            logs={appData.logs} 
            goals={appData.goals} 
            onSetGoal={(s, h) => updateState(p => ({ ...p, goals: { ...p.goals, [s]: h } }))}
            metas={appData.metasSemanais || []}
            metasMensais={appData.metasMensais || []} // Pass monthly metas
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
            onAddMetaMensal={(text) => updateState(p => ({ 
              ...p, 
              metasMensais: [...(p.metasMensais || []), { id: Date.now().toString(), texto: text, concluido: false }] 
            }))}
            onToggleMetaMensal={(id) => updateState(p => ({
              ...p,
              metasMensais: (p.metasMensais || []).map(m => m.id === id ? { ...m, concluido: !m.concluido } : m)
            }))}
            onDeleteMetaMensal={(id) => updateState(p => ({
              ...p,
              metasMensais: (p.metasMensais || []).filter(m => m.id !== id)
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
            revisions={appData.revisoes || []}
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
            onUpdateQuestion={handleUpdateQuestion}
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
            onToggleTopicRevision={handleToggleTopicRevision}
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
              // Alterado para apenas "Focus.json" conforme solicitado
              a.download = `Focus.json`;
              a.click();
            }} 
            onImport={(d) => updateState(() => d)} 
            onReset={() => { if(confirm('Resetar tudo?')) updateState(() => INITIAL_STATE); }} 
            onAddSuggestion={(text) => updateState(p => ({...p, suggestions: [...(p.suggestions || []), text]}))}
            onDeleteSuggestion={(index) => updateState(p => ({...p, suggestions: (p.suggestions || []).filter((_, i) => i !== index)}))}
          />
        )}
      </main>
    </div>
  );
};

export default App;
