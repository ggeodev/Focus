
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
import ExamsView from './components/ExamsView';
import ManageSubjectsView from './components/ManageSubjectsView';
import ScheduleView from './components/ScheduleView';
import RevisionView from './components/RevisionView';
import ProjectsView from './components/ProjectsView';
import RoadmapsView from './components/RoadmapsView';
import LibraryView from './components/LibraryView';
import NotebookView from './components/NotebookView';
import SummaryView from './components/SummaryView';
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
  settings: { 
    theme: 'dark', 
    username: 'Estudante', 
    language: 'pt-BR', 
    primaryColor: 'indigo', // Default Theme Color
    defaultPomoDuration: 50, 
    defaultBreakDuration: 10 
  },
  metasSemanais: [],
  metasMensais: [], 
  cronograma: { 0: { materias: [] }, 1: { materias: [] }, 2: { materias: [] }, 3: { materias: [] }, 4: { materias: [] }, 5: { materias: [] }, 6: { materias: [] } },
  studyBlocks: [],
  revisoes: [],
  projetos: [],
  roteiros: [
    {
      id: 'frontend-roadmap-origamid',
      titulo: 'Frontend Completo',
      modulos: [
        {
          id: 'fe-m1',
          titulo: 'Módulo 1: Início',
          tarefas: [
            { id: '1.1', titulo: 'Aula 1.1: HTML e CSS para Iniciantes', concluido: false },
            { id: '1.2', titulo: 'Aula 1.2: HTML, CSS e JavaScript', concluido: false },
            { id: '1.3', titulo: 'Aula 1.3: Editor de Código', concluido: false },
            { id: '1.4', titulo: 'Aula 1.4: Browser', concluido: false }
          ]
        },
        {
          id: 'fe-m2',
          titulo: 'Módulo 2: HTML e CSS Básico',
          tarefas: [
            { id: '2.1', titulo: 'Aula 2.1: Tags', concluido: false },
            { id: '2.2', titulo: 'Aula 2.2: Tags Iniciais', concluido: false },
            { id: '2.3', titulo: 'Aula 2.3: Estrutura HTML', concluido: false },
            { id: '2.4', titulo: 'Aula 2.4: Editor Plugins', concluido: false },
            { id: '2.5', titulo: 'Aula 2.5: Editor Atalhos', concluido: false },
            { id: '2.6', titulo: 'Aula 2.6: Link Caminhos', concluido: false },
            { id: '2.7', titulo: 'Aula 2.7: CSS Básico', concluido: false },
            { id: '2.8', titulo: 'Aula 2.8: CSS Seletores', concluido: false },
            { id: '2.9', titulo: 'Aula 2.9: HTML Exercício', concluido: false },
            { id: '2.10', titulo: 'Aula 2.10: Background e Cores', concluido: false },
            { id: '2.11a', titulo: 'Aula 2.11: Box Model 1', concluido: false },
            { id: '2.11b', titulo: 'Aula 2.11: Box Model 2', concluido: false },
            { id: '2.12', titulo: 'Aula 2.12: Estilos do Browser', concluido: false },
            { id: '2.13', titulo: 'Aula 2.13: Display', concluido: false },
            { id: '2.14', titulo: 'Aula 2.14: Display Exercício', concluido: false },
            { id: '2.15', titulo: 'Aula 2.15: Documentação', concluido: false },
            { id: '2.16a', titulo: 'Aula 2.16: Imagens 1', concluido: false },
            { id: '2.16b', titulo: 'Aula 2.16: Imagens 2', concluido: false }
          ]
        },
        {
          id: 'fe-m3',
          titulo: 'Módulo 3: Posicionamento e Layout',
          tarefas: [
            { id: '3.1', titulo: 'Aula 3.1: Top, Right, Bottom, Left', concluido: false },
            { id: '3.2a', titulo: 'Aula 3.2: Grid Columns 1', concluido: false },
            { id: '3.2b', titulo: 'Aula 3.2: Grid Columns 2', concluido: false },
            { id: '3.3', titulo: 'Aula 3.3: Align e Justify Content', concluido: false },
            { id: '3.4a', titulo: 'Aula 3.4: Grid Column 1', concluido: false },
            { id: '3.4b', titulo: 'Aula 3.4: Grid Column 2', concluido: false },
            { id: '3.5', titulo: 'Aula 3.5: Align e Justify Items', concluido: false },
            { id: '3.6', titulo: 'Aula 3.6: Grid Template Rows', concluido: false },
            { id: '3.7a', titulo: 'Aula 3.7: Flexbox 1', concluido: false },
            { id: '3.7b', titulo: 'Aula 3.7: Flexbox 2', concluido: false },
            { id: '3.7c', titulo: 'Aula 3.7: Flexbox 3', concluido: false },
            { id: '3.8a', titulo: 'Aula 3.8: Position 1', concluido: false },
            { id: '3.8b', titulo: 'Aula 3.8: Position 2', concluido: false },
            { id: '3.9a', titulo: 'Aula 3.9: Posicionamento Exercício 1', concluido: false },
            { id: '3.9b', titulo: 'Aula 3.9: Posicionamento Exercício 2', concluido: false },
            { id: '3.9c', titulo: 'Aula 3.9: Posicionamento Exercício 3', concluido: false }
          ]
        },
        {
          id: 'fe-m4',
          titulo: 'Módulo 4: HTML Semântico',
          tarefas: [
            { id: '4.1', titulo: 'Aula 4.1: Semântica e Acessibilidade', concluido: false },
            { id: '4.2a', titulo: 'Aula 4.2: Pontos de Referência 1', concluido: false },
            { id: '4.2b', titulo: 'Aula 4.2: Pontos de Referência 2', concluido: false },
            { id: '4.2c', titulo: 'Aula 4.2: Pontos de Referência 3', concluido: false },
            { id: '4.3', titulo: 'Aula 4.3: Listas', concluido: false },
            { id: '4.4', titulo: 'Aula 4.4: Navegação', concluido: false },
            { id: '4.5', titulo: 'Aula 4.5: blockquote, q, cite, em, strong', concluido: false }
          ]
        },
        {
          id: 'fe-m5',
          titulo: 'Módulo 5: CSS Avançado',
          tarefas: [
            { id: '5.1a', titulo: 'Aula 5.1: Unidades 1', concluido: false },
            { id: '5.1b', titulo: 'Aula 5.1: Unidades 2', concluido: false },
            { id: '5.2', titulo: 'Aula 5.2: Tipografia', concluido: false },
            { id: '5.3a', titulo: 'Aula 5.3: Background 1', concluido: false },
            { id: '5.3b', titulo: 'Aula 5.3: Background 2', concluido: false },
            { id: '5.4a', titulo: 'Aula 5.4: Pseudo Classes 1', concluido: false },
            { id: '5.4b', titulo: 'Aula 5.4: Pseudo Classes 2', concluido: false },
            { id: '5.5', titulo: 'Aula 5.5: Pseudo Elements', concluido: false },
            { id: '5.6a', titulo: 'Aula 5.6: Refatorar Exercício 1', concluido: false },
            { id: '5.6b', titulo: 'Aula 5.6: Refatorar Exercício 2', concluido: false },
            { id: '5.6c', titulo: 'Aula 5.6: Refatorar Exercício 3', concluido: false }
          ]
        },
        {
          id: 'fe-m6',
          titulo: 'Módulo 6: Responsividade',
          tarefas: [
            { id: '6.1', titulo: 'Aula 6.1: Responsivo', concluido: false },
            { id: '6.2', titulo: 'Aula 6.2: Media Queries', concluido: false },
            { id: '6.3', titulo: 'Aula 6.3: Grid', concluido: false },
            { id: '6.4', titulo: 'Aula 6.4: Object Fit', concluido: false },
            { id: '6.5', titulo: 'Aula 6.5: Max Width', concluido: false },
            { id: '6.6', titulo: 'Aula 6.6: Responsivo Exercício', concluido: false }
          ]
        },
        {
          id: 'fe-m7',
          titulo: 'Módulo 7: Prática UI',
          tarefas: [
            { id: '7.1', titulo: 'Aula 7.1: Primeiros Passos', concluido: false },
            { id: '7.2', titulo: 'Aula 7.2: Design e Código', concluido: false },
            { id: '7.3', titulo: 'Aula 7.3: Estilos Iniciais', concluido: false },
            { id: '7.4', titulo: 'Aula 7.4: Header', concluido: false },
            { id: '7.5', titulo: 'Aula 7.5: Introdução', concluido: false },
            { id: '7.6', titulo: 'Aula 7.6: Experiência HTML', concluido: false },
            { id: '7.7a', titulo: 'Aula 7.7: Experiência CSS 1', concluido: false },
            { id: '7.7b', titulo: 'Aula 7.7: Experiência CSS 2', concluido: false },
            { id: '7.8', titulo: 'Aula 7.8: Formação HTML', concluido: false },
            { id: '7.9a', titulo: 'Aula 7.9: Formação CSS 1', concluido: false },
            { id: '7.9b', titulo: 'Aula 7.9: Formação CSS 2', concluido: false },
            { id: '7.10', titulo: 'Aula 7.10: Footer', concluido: false },
            { id: '7.11', titulo: 'Aula 7.11: Otimizações', concluido: false }
          ]
        },
        {
          id: 'fe-m8',
          titulo: 'Módulo 8: Ferramentas',
          tarefas: [
            { id: '8.1', titulo: 'Aula 8.1: Instalar Ferramentas', concluido: false },
            { id: '8.2', titulo: 'Aula 8.2: Linha de Comando', concluido: false },
            { id: '8.3', titulo: 'Aula 8.3: NPM e CleanCSS', concluido: false },
            { id: '8.4a', titulo: 'Aula 8.4: Git 1', concluido: false },
            { id: '8.4b', titulo: 'Aula 8.4: Git 2', concluido: false },
            { id: '8.5', titulo: 'Aula 8.5: Fonts', concluido: false }
          ]
        },
        {
          id: 'fe-m9',
          titulo: 'Módulo 9: Formulários e CSS Avançado',
          tarefas: [
            { id: '9.1a', titulo: 'Aula 9.1: Formulários 1', concluido: false },
            { id: '9.1b', titulo: 'Aula 9.1: Formulários 2', concluido: false },
            { id: '9.1c', titulo: 'Aula 9.1: Formulários 3', concluido: false },
            { id: '9.1d', titulo: 'Aula 9.1: Formulários 4', concluido: false },
            { id: '9.2', titulo: 'Aula 9.2: Outros Seletores', concluido: false },
            { id: '9.3', titulo: 'Aula 9.3: Especificidade', concluido: false },
            { id: '9.4', titulo: 'Aula 9.4: Propriedades Customizadas', concluido: false },
            { id: '9.5', titulo: 'Aula 9.5: Modo Claro e Escuro', concluido: false },
            { id: '9.6a', titulo: 'Aula 9.6: CSS Utilitário 1', concluido: false },
            { id: '9.6b', titulo: 'Aula 9.6: CSS Utilitário 2', concluido: false }
          ]
        },
        {
          id: 'fe-m10',
          titulo: 'Módulo 10: Projeto Bikcraft',
          tarefas: [
            { id: '10.1', titulo: 'Aula 10.1: Análise Projeto', concluido: false },
            { id: '10.2', titulo: 'Aula 10.2: Estrutura Inicial', concluido: false },
            { id: '10.3', titulo: 'Aula 10.3: Repositório Git', concluido: false },
            { id: '10.4a', titulo: 'Aula 10.4: Header e Menu 1', concluido: false },
            { id: '10.4b', titulo: 'Aula 10.4: Header e Menu 2', concluido: false },
            { id: '10.5a', titulo: 'Aula 10.5: Introdução 1', concluido: false },
            { id: '10.5b', titulo: 'Aula 10.5: Introdução 2', concluido: false },
            { id: '10.6', titulo: 'Aula 10.6: Box Shadow', concluido: false },
            { id: '10.7', titulo: 'Aula 10.7: Introdução Responsiva', concluido: false },
            { id: '10.8', titulo: 'Aula 10.8: Tipografia', concluido: false },
            { id: '10.9', titulo: 'Aula 10.9: Import CSS', concluido: false },
            { id: '10.10', titulo: 'Aula 10.10: CSS Utilitário', concluido: false },
            { id: '10.11a', titulo: 'Aula 10.11: Tipografia Utilitária 1', concluido: false },
            { id: '10.11b', titulo: 'Aula 10.11: Tipografia Utilitária 2', concluido: false },
            { id: '10.12a', titulo: 'Aula 10.12: Bicicletas Lista 1', concluido: false },
            { id: '10.12b', titulo: 'Aula 10.12: Bicicletas Lista 2', concluido: false },
            { id: '10.13', titulo: 'Aula 10.13: Container', concluido: false },
            { id: '10.14a', titulo: 'Aula 10.14: Tecnologia 1', concluido: false },
            { id: '10.14b', titulo: 'Aula 10.14: Tecnologia 2', concluido: false },
            { id: '10.15', titulo: 'Aula 10.15: Parceiros', concluido: false },
            { id: '10.16', titulo: 'Aula 10.16: Depoimento', concluido: false },
            { id: '10.17', titulo: 'Aula 10.17: Seguros', concluido: false },
            { id: '10.18', titulo: 'Aula 10.18: Footer', concluido: false },
            { id: '10.19', titulo: 'Aula 10.19: Termos', concluido: false },
            { id: '10.20a', titulo: 'Aula 10.20: Bicicletas 1', concluido: false },
            { id: '10.20b', titulo: 'Aula 10.20: Bicicletas 2', concluido: false },
            { id: '10.20c', titulo: 'Aula 10.20: Bicicletas 3', concluido: false },
            { id: '10.21a', titulo: 'Aula 10.21: Seguros 1', concluido: false },
            { id: '10.21b', titulo: 'Aula 10.21: Seguros 2', concluido: false },
            { id: '10.22a', titulo: 'Aula 10.22: Bicicleta Interna 1', concluido: false },
            { id: '10.22b', titulo: 'Aula 10.22: Bicicleta Interna 2', concluido: false },
            { id: '10.23', titulo: 'Aula 10.23: Bicicleta Outras', concluido: false },
            { id: '10.24', titulo: 'Aula 10.24: Bicicleta Seguro', concluido: false },
            { id: '10.25a', titulo: 'Aula 10.25: Contato Dados 1', concluido: false },
            { id: '10.25b', titulo: 'Aula 10.25: Contato Dados 2', concluido: false },
            { id: '10.26', titulo: 'Aula 10.26: Contato Formulário', concluido: false },
            { id: '10.27', titulo: 'Aula 10.27: Contato Lojas', concluido: false },
            { id: '10.28a', titulo: 'Aula 10.28: Orçamento 1', concluido: false },
            { id: '10.28b', titulo: 'Aula 10.28: Orçamento 2', concluido: false },
            { id: '10.28c', titulo: 'Aula 10.28: Orçamento 3', concluido: false },
            { id: '10.28d', titulo: 'Aula 10.28: Orçamento 4', concluido: false },
            { id: '10.28e', titulo: 'Aula 10.28: Orçamento 5', concluido: false },
            { id: '10.29', titulo: 'Aula 10.29: Decoração', concluido: false },
            { id: '10.30', titulo: 'Aula 10.30: Otimizações', concluido: false }
          ]
        },
        {
          id: 'fe-m11',
          titulo: 'Módulo 11: JavaScript Básico',
          tarefas: [
            { id: '11.1', titulo: 'Aula 11.1: JavaScript', concluido: false },
            { id: '11.2', titulo: 'Aula 11.2: Manipular DOM', concluido: false },
            { id: '11.3', titulo: 'Aula 11.3: Tipos de Dados', concluido: false },
            { id: '11.4', titulo: 'Aula 11.4: Objetos', concluido: false },
            { id: '11.5a', titulo: 'Aula 11.5: Funções 1', concluido: false },
            { id: '11.5b', titulo: 'Aula 11.5: Funções 2', concluido: false },
            { id: '11.6a', titulo: 'Aula 11.6: Eventos 1', concluido: false },
            { id: '11.6b', titulo: 'Aula 11.6: Eventos 2', concluido: false },
            { id: '11.6c', titulo: 'Aula 11.6: Eventos 3', concluido: false },
            { id: '11.7a', titulo: 'Aula 11.7: Condicionais 1', concluido: false },
            { id: '11.7b', titulo: 'Aula 11.7: Condicionais 2', concluido: false },
            { id: '11.8a', titulo: 'Aula 11.8: Arrays e Loops 1', concluido: false },
            { id: '11.8b', titulo: 'Aula 11.8: Arrays e Loops 2', concluido: false },
            { id: '11.8c', titulo: 'Aula 11.8: Arrays e Loops 3', concluido: false },
            { id: '11.9', titulo: 'Aula 11.9: Solucionar Problemas', concluido: false }
          ]
        },
        {
          id: 'fe-m12',
          titulo: 'Módulo 12: JavaScript no Projeto',
          tarefas: [
            { id: '12.1', titulo: 'Aula 12.1: Menu Ativo', concluido: false },
            { id: '12.2', titulo: 'Aula 12.2: Parâmetros URL', concluido: false },
            { id: '12.3', titulo: 'Aula 12.3: Perguntas Frequentes', concluido: false },
            { id: '12.4', titulo: 'Aula 12.4: Galeria Imagens', concluido: false },
            { id: '12.5', titulo: 'Aula 12.5: Plugin Animar', concluido: false },
            { id: '12.6', titulo: 'Aula 12.6: Plugin Externo', concluido: false },
            { id: '12.7', titulo: 'Aula 12.7: JavaScript Desativado', concluido: false }
          ]
        },
        {
          id: 'fe-m13',
          titulo: 'Módulo 13: Publicação e Extras',
          tarefas: [
            { id: '13.1', titulo: 'Aula 13.1: Otimizar Produção', concluido: false },
            { id: '13.2a', titulo: 'Aula 13.2: Hospedagem 1', concluido: false },
            { id: '13.2b', titulo: 'Aula 13.2: Hospedagem 2', concluido: false },
            { id: '13.3', titulo: 'Aula 13.3: Acessar Servidor', concluido: false },
            { id: '13.4', titulo: 'Aula 13.4: Formulário PHP', concluido: false },
            { id: '13.5', titulo: 'Aula 13.5: Formulário JavaScript', concluido: false }
          ]
        },
        {
          id: 'fe-m14',
          titulo: 'Módulo 14: Conclusão',
          tarefas: [
            { id: '14.1', titulo: 'Aula 14.1: HTML e CSS para Iniciantes — Conclusão', concluido: false }
          ]
        }
      ]
    }
  ],
  biblioteca: [],
  caderno: [],
  suggestions: [] 
};

const ALARM_SOUND_URL = 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';

const SOUNDS = {
  rain: 'https://actions.google.com/sounds/v1/weather/rain_heavy_loud.ogg',
  coffee: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg',
  ocean: 'https://actions.google.com/sounds/v1/water/waves_crashing_on_rock_beach.ogg'
};

const App: React.FC = () => {
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [appData, setAppDataState] = useState<AppState>(INITIAL_STATE);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // --- GLOBAL AUDIO STATE ---
  const [activeSound, setActiveSound] = useState<'rain' | 'coffee' | 'ocean' | null>(null);
  const [volume, setVolume] = useState(0.5);
  const ambientAudioRef = useRef<HTMLAudioElement | null>(null);

  // Audio Effect Handler
  useEffect(() => {
    if (ambientAudioRef.current) {
      ambientAudioRef.current.pause();
    }

    if (activeSound) {
      if (!ambientAudioRef.current) {
        ambientAudioRef.current = new Audio(SOUNDS[activeSound]);
        ambientAudioRef.current.loop = true;
      } else {
        if (ambientAudioRef.current.src !== SOUNDS[activeSound]) {
           ambientAudioRef.current.src = SOUNDS[activeSound];
        }
      }
      
      const adjustedVolume = activeSound === 'coffee' ? volume * 0.8 : volume;
      ambientAudioRef.current.volume = adjustedVolume;
      
      const playPromise = ambientAudioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => console.log("Ambient Audio play blocked", error));
      }
    } 
    
    if (!activeSound && ambientAudioRef.current) {
       ambientAudioRef.current.pause();
    }
  }, [activeSound]);

  useEffect(() => {
    if (ambientAudioRef.current) {
      const adjustedVolume = activeSound === 'coffee' ? volume * 0.8 : volume;
      ambientAudioRef.current.volume = adjustedVolume;
    }
  }, [volume, activeSound]);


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
  
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pomoTargetRef = useRef<number | null>(null);
  const stopwatchStartRef = useRef<number | null>(null);

  // --- PERSISTENCE ---
  useEffect(() => {
    const load = async () => {
      const saved = await getData('focus-app-data');
      if (saved) {
        setAppDataState(prev => {
          const newState = { ...prev, ...saved };
          // Load default timer settings if available
          if (newState.settings.defaultPomoDuration) {
             setPomoPreset(newState.settings.defaultPomoDuration);
             if (!pomoActive && pomoState === 'work') setPomoTimeLeft(newState.settings.defaultPomoDuration * 60);
          }
          if (newState.settings.defaultBreakDuration) {
             setBreakPreset(newState.settings.defaultBreakDuration);
          }
          // Ensure primaryColor default exists if loaded from old data
          if (!newState.settings.primaryColor) {
             newState.settings.primaryColor = 'indigo';
          }
          
          // Ensure Frontend Roadmap is present (Migration for existing users)
          const defaultRoadmap = INITIAL_STATE.roteiros[0];
          const currentRoadmaps = newState.roteiros || [];
          if (!currentRoadmaps.some((r: any) => r.id === defaultRoadmap.id)) {
             newState.roteiros = [...currentRoadmaps, defaultRoadmap];
          }

          return newState;
        });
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

  const handleDeleteSubject = useCallback((name: string) => {
    if (!confirm(`Tem certeza que deseja excluir "${name}" e todos os seus dados?`)) return;
    updateState(prev => {
      const newSubjects = prev.subjects.filter(s => s !== name);
      const newQuestions = { ...prev.questions }; delete newQuestions[name];
      const newTopics = { ...prev.topics }; delete newTopics[name];
      const newGoals = { ...prev.goals }; delete newGoals[name];
      return { ...prev, subjects: newSubjects, questions: newQuestions, topics: newTopics, goals: newGoals };
    });
  }, [updateState]);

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
  
  useEffect(() => {
    if (pomoActive) {
      if (!pomoTargetRef.current) {
         pomoTargetRef.current = Date.now() + (pomoTimeLeft * 1000);
      }
    } else {
      pomoTargetRef.current = null;
    }
  }, [pomoActive]);

  useEffect(() => {
      if (!pomoActive) {
          // Passive state
      }
  }, [pomoTimeLeft]);

  useEffect(() => {
    if (stopwatchActive) {
      stopwatchStartRef.current = Date.now() - (stopwatchTime * 1000);
    } else {
      stopwatchStartRef.current = null;
    }
  }, [stopwatchActive]);

  useEffect(() => {
    if (activeBlockId && timerMode === 'pomodoro' && !pomoActive) {
       if (pomoState === 'work') {
           setPomoTimeLeft(pomoPreset * 60);
           pomoTargetRef.current = Date.now() + (pomoPreset * 60 * 1000);
           setPomoActive(true);
       }
    }
  }, [activeBlockId]);

  const completeActiveBlock = useCallback(() => {
    if (!activeBlockId) return;
    
    // We need to use functional update to get latest state inside callback if used in interval?
    // Actually this is called inside the interval effect which depends on activeBlockId.
    // But since this function is inside the component, it captures state.
    // To make it stable for use in effects without re-triggering, we rely on the effect dependencies.
    
    updateState(prev => {
        const blocks = prev.studyBlocks || [];
        const currentBlockIndex = blocks.findIndex(b => b.id === activeBlockId);
        
        let nextBlockId: string | null = null;
        const nextBlock = blocks.find((b, idx) => idx > currentBlockIndex && b.status === 'open');
        if (nextBlock) {
          nextBlockId = nextBlock.id;
        } else {
          const anyOpen = blocks.find((b) => b.status === 'open' && b.id !== activeBlockId);
          if (anyOpen) nextBlockId = anyOpen.id;
        }
        
        // This is a side effect inside setState updater - ideally we should set nextBlockId outside.
        // But since we need `prev` state to determine next block... 
        // We will schedule the setActiveBlockId update.
        setTimeout(() => setActiveBlockId(nextBlockId), 0);

        const newBlocks = (prev.studyBlocks || []).map(b => 
            b.id === activeBlockId 
            ? { ...b, status: 'completed', tasks: b.tasks.map(t => ({...t, done: true})) } as StudyBlock
            : b
        );
        return { ...prev, studyBlocks: newBlocks };
    });
  }, [activeBlockId, updateState]);

  const playAlarm = () => {
    try {
      const audio = new Audio(ALARM_SOUND_URL);
      audio.volume = 1.0; 
      audio.play().catch(e => console.log("Audio play blocked", e));
    } catch (e) { console.error(e); }
  };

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
          playAlarm();
          
          if (pomoState === 'work') {
            const sessionDuration = pomoPreset * 60; 
            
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
            
            if (activeBlockId) {
                completeActiveBlock();
            }

            setPomoState('break');
            const breakSeconds = breakPreset * 60;
            setPomoTimeLeft(breakSeconds);
            pomoTargetRef.current = Date.now() + (breakSeconds * 1000);
            
            setSessionCorrect(0);
            setSessionIncorrect(0);
            setPomoActive(true); 
            
          } else {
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
  }, [pomoActive, stopwatchActive, pomoState, activeBlockId, pomoPreset, breakPreset, selectedSubject, selectedTopic, sessionCorrect, sessionIncorrect, completeActiveBlock, updateState]);

  useEffect(() => {
    if (activeBlockId) {
      const block = appData.studyBlocks?.find(b => b.id === activeBlockId);
      if (block) {
        setSelectedSubject(block.subject);
      }
    }
  }, [activeBlockId, appData.studyBlocks]);

  const onSaveSession = useCallback(() => {
    if (timerMode === 'pomodoro' && pomoState === 'break') {
      setPomoActive(false);
      setPomoState('work');
      setPomoTimeLeft(pomoPreset * 60);
      pomoTargetRef.current = null;
      return; 
    }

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
        setPomoActive(false);
        setPomoState('work'); 
        setPomoTimeLeft(pomoPreset * 60);
        pomoTargetRef.current = null;
    }
    
    setSessionCorrect(0);
    setSessionIncorrect(0);
  }, [timerMode, pomoState, pomoPreset, pomoTimeLeft, stopwatchTime, selectedSubject, selectedTopic, sessionCorrect, sessionIncorrect, updateState]);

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

  const handleToggleTopicRevision = useCallback((subject: string, topicName: string) => {
    updateState(prev => {
      const exists = prev.revisoes.some(r => r.materia === subject && r.assunto === topicName);
      let newRevisoes = [...prev.revisoes];
      
      if (exists) {
        newRevisoes = newRevisoes.filter(r => !(r.materia === subject && r.assunto === topicName));
      } else {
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
  }, [updateState]);

  const handleUpdateQuestion = useCallback((subject: string, data: QuestionData, logChange: { correct: number, incorrect: number, topic?: string }) => {
    updateState(prev => ({
      ...prev, 
      questions: {...prev.questions, [subject]: data}, 
      questionLogs: [...prev.questionLogs, {id: Date.now(), date: new Date().toISOString(), subject: subject, ...logChange}]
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

  useEffect(() => { if (isDataLoaded) checkAchievements(); }, [appData.logs, appData.questions, isDataLoaded]);

  const t = useMemo(() => TRANSLATIONS[appData.settings.language || 'pt-BR'], [appData.settings.language]);

  const handleUpdateBlocks = useCallback((newBlocks: StudyBlock[]) => {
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
  }, [updateState]);

  const handleTabChange = useCallback((t: Tab) => {
    setActiveTab(t);
    setIsSidebarOpen(false);
  }, []);

  // Stable handlers for WeeklyGoals
  const handleSetGoal = useCallback((s: string, h: number) => updateState(p => ({ ...p, goals: { ...p.goals, [s]: h } })), [updateState]);
  const handleAddMeta = useCallback((text: string) => updateState(p => ({ ...p, metasSemanais: [...(p.metasSemanais || []), { id: Date.now().toString(), texto: text, concluido: false }] })), [updateState]);
  const handleToggleMeta = useCallback((id: string) => updateState(p => ({ ...p, metasSemanais: (p.metasSemanais || []).map(m => m.id === id ? { ...m, concluido: !m.concluido } : m) })), [updateState]);
  const handleDeleteMeta = useCallback((id: string) => updateState(p => ({ ...p, metasSemanais: (p.metasSemanais || []).filter(m => m.id !== id) })), [updateState]);
  const handleAddMetaMensal = useCallback((text: string) => updateState(p => ({ ...p, metasMensais: [...(p.metasMensais || []), { id: Date.now().toString(), texto: text, concluido: false }] })), [updateState]);
  const handleToggleMetaMensal = useCallback((id: string) => updateState(p => ({ ...p, metasMensais: (p.metasMensais || []).map(m => m.id === id ? { ...m, concluido: !m.concluido } : m) })), [updateState]);
  const handleDeleteMetaMensal = useCallback((id: string) => updateState(p => ({ ...p, metasMensais: (p.metasMensais || []).filter(m => m.id !== id) })), [updateState]);

  if (!isDataLoaded) return null;

  return (
    <div className={`flex h-screen overflow-hidden ${appData.settings.theme === 'light' ? 'bg-[#f4f4f5] text-zinc-900' : 'bg-[#09090b] text-[#f4f4f5]'}`}>
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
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
            primaryColor={appData.settings.primaryColor || 'indigo'}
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
            onReset={handleResetTimer}
            activeBlockId={activeBlockId}
            setActiveBlockId={setActiveBlockId}
            // Audio Props passing
            activeSound={activeSound}
            setActiveSound={setActiveSound}
            volume={volume}
            setVolume={setVolume}
            primaryColor={appData.settings.primaryColor || 'indigo'}
          />
        )}

        {activeTab === 'revisoes' && <RevisionView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'cronograma' && <ScheduleView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'projetos' && <ProjectsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'roteiros' && <RoadmapsView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'biblioteca' && <LibraryView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'caderno' && <NotebookView state={appData} updateState={updateState} theme={appData.settings.theme} t={t} />}
        {activeTab === 'calendario' && <CalendarView logs={appData.logs} onDeleteLog={handleDeleteLog} theme={appData.settings.theme} t={t} primaryColor={appData.settings.primaryColor || 'indigo'} />}
        {activeTab === 'resumo' && <SummaryView state={appData} theme={appData.settings.theme} t={t} />}
        {activeTab === 'conquistas' && <Achievements state={appData} onSelectHighlight={(id) => updateState(p => ({...p, selectedAchievementId: id}))} onMarkSeen={(id) => updateState(p => ({...p, viewedAchievements: [...(p.viewedAchievements || []), id]}))} theme={appData.settings.theme} t={t} />}
        
        {activeTab === 'weekly' && (
          <WeeklyGoals 
            subjects={appData.subjects} 
            logs={appData.logs} 
            goals={appData.goals} 
            onSetGoal={handleSetGoal}
            metas={appData.metasSemanais || []}
            metasMensais={appData.metasMensais || []} // Pass monthly metas
            onAddMeta={handleAddMeta}
            onToggleMeta={handleToggleMeta}
            onDeleteMeta={handleDeleteMeta}
            onAddMetaMensal={handleAddMetaMensal}
            onToggleMetaMensal={handleToggleMetaMensal}
            onDeleteMetaMensal={handleDeleteMetaMensal}
            theme={appData.settings.theme} 
            t={t} 
            primaryColor={appData.settings.primaryColor || 'indigo'}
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
            primaryColor={appData.settings.primaryColor || 'indigo'}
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
            onUpdateTopicMetadata={(subject, topic, meta) => updateState(p => {
              const currentSubMeta = p.topicMetadata?.[subject] || {};
              return {
                ...p,
                topicMetadata: {
                  ...p.topicMetadata,
                  [subject]: {
                    ...currentSubMeta,
                    [topic]: meta
                  }
                }
              };
            })}
            onToggleTopicRevision={handleToggleTopicRevision}
            t={t}
            theme={appData.settings.theme}
            primaryColor={appData.settings.primaryColor || 'indigo'}
          />
        )}

        {activeTab === 'settings' && (
          <Settings 
            settings={appData.settings} 
            onUpdate={(s) => {
              updateState(p => ({...p, settings: {...p.settings, ...s}}));
              // Atualização reativa dos presets do timer
              if (s.defaultPomoDuration) {
                 setPomoPreset(s.defaultPomoDuration);
                 // Se o timer não estiver rodando e estiver no modo Foco, atualiza o tempo restante também
                 if (pomoState === 'work' && !pomoActive) setPomoTimeLeft(s.defaultPomoDuration * 60);
              }
              if (s.defaultBreakDuration) {
                 setBreakPreset(s.defaultBreakDuration);
                 // Se o timer não estiver rodando e estiver no modo Pausa, atualiza o tempo restante também
                 if (pomoState === 'break' && !pomoActive) setPomoTimeLeft(s.defaultBreakDuration * 60);
              }
            }} 
            appState={appData} 
            t={t} 
            theme={appData.settings.theme} 
            onExport={() => {
              const blob = new Blob([JSON.stringify(appData, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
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
