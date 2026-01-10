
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
import { TRANSLATIONS } from './translations';
import { ACHIEVEMENTS } from './constants/achievements';
import { getData, saveData } from './services/db';
import { getTodayISO, toLocalISO } from './utils';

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
  roteiros: [
    {
      id: 'roadmap-frontend',
      titulo: 'Front End Completo',
      modulos: [
        {
          id: 'fe-mod-01',
          titulo: 'Módulo 01: Introdução',
          tarefas: [
            { id: 'fe-1-1', titulo: 'Aula 1.1: Introdução', concluido: false },
            { id: 'fe-1-2', titulo: 'Aula 1.2: O que vamos aprender', concluido: false },
            { id: 'fe-1-3', titulo: 'Aula 1.3: Ferramentas (VS Code e Plugins)', concluido: false },
            { id: 'fe-1-4', titulo: 'Aula 1.4: Como tirar dúvidas', concluido: false }
          ]
        },
        {
          id: 'fe-mod-02',
          titulo: 'Módulo 02: HTML e CSS Básico',
          tarefas: [
            { id: 'fe-2-1', titulo: 'Aula 2.1: Estrutura Inicial do HTML', concluido: false },
            { id: 'fe-2-2', titulo: 'Aula 2.2: HTML Semântico', concluido: false },
            { id: 'fe-2-3', titulo: 'Aula 2.3: Texto e Tipografia', concluido: false },
            { id: 'fe-2-4', titulo: 'Aula 2.4: Listas e Links', concluido: false },
            { id: 'fe-2-5', titulo: 'Aula 2.5: Imagens e SEO', concluido: false },
            { id: 'fe-2-6', titulo: 'Aula 2.6: Entendendo o CSS', concluido: false },
            { id: 'fe-2-7', titulo: 'Aula 2.7: Cores (Hex, RGB, HSL)', concluido: false },
            { id: 'fe-2-8', titulo: 'Aula 2.8: Box Model (Margin, Border, Padding)', concluido: false },
            { id: 'fe-2-9', titulo: 'Aula 2.9: Box Sizing', concluido: false },
            { id: 'fe-2-10', titulo: 'Aula 2.10: Display (Block, Inline, Inline-Block)', concluido: false },
            { id: 'fe-2-11', titulo: 'Aula 2.11: Background', concluido: false },
            { id: 'fe-2-12', titulo: 'Aula 2.12: Reset CSS', concluido: false },
            { id: 'fe-2-13', titulo: 'Aula 2.13: Exercício', concluido: false }
          ]
        },
        {
          id: 'fe-mod-03',
          titulo: 'Módulo 03: UI Design',
          tarefas: [
            { id: 'fe-3-1', titulo: 'Aula 3.1: Introdução ao Design', concluido: false },
            { id: 'fe-3-2', titulo: 'Aula 3.2: Figma', concluido: false },
            { id: 'fe-3-3', titulo: 'Aula 3.3: Tipografia', concluido: false },
            { id: 'fe-3-4', titulo: 'Aula 3.4: Cores', concluido: false },
            { id: 'fe-3-5', titulo: 'Aula 3.5: Grid e Espaçamentos', concluido: false },
            { id: 'fe-3-6', titulo: 'Aula 3.6: Exportar', concluido: false }
          ]
        },
        {
          id: 'fe-mod-04',
          titulo: 'Módulo 04: CSS Grid Layout',
          tarefas: [
            { id: 'fe-4-1', titulo: 'Aula 4.1: Display Grid', concluido: false },
            { id: 'fe-4-2', titulo: 'Aula 4.2: Grid Template Columns', concluido: false },
            { id: 'fe-4-3', titulo: 'Aula 4.3: Grid Gap', concluido: false },
            { id: 'fe-4-4', titulo: 'Aula 4.4: Grid Template Rows', concluido: false },
            { id: 'fe-4-5', titulo: 'Aula 4.5: Grid Template Areas', concluido: false },
            { id: 'fe-4-6', titulo: 'Aula 4.6: Align e Justify', concluido: false },
            { id: 'fe-4-7', titulo: 'Aula 4.7: Responsividade', concluido: false }
          ]
        },
        {
          id: 'fe-mod-05',
          titulo: 'Módulo 05: Flexbox',
          tarefas: [
            { id: 'fe-5-1', titulo: 'Aula 5.1: Display Flex', concluido: false },
            { id: 'fe-5-2', titulo: 'Aula 5.2: Flex Direction', concluido: false },
            { id: 'fe-5-3', titulo: 'Aula 5.3: Flex Wrap', concluido: false },
            { id: 'fe-5-4', titulo: 'Aula 5.4: Justify Content', concluido: false },
            { id: 'fe-5-5', titulo: 'Aula 5.5: Align Items', concluido: false },
            { id: 'fe-5-6', titulo: 'Aula 5.6: Align Self', concluido: false },
            { id: 'fe-5-7', titulo: 'Aula 5.7: Flex (Grow, Shrink, Basis)', concluido: false },
            { id: 'fe-5-8', titulo: 'Aula 5.8: Order', concluido: false }
          ]
        },
        {
          id: 'fe-mod-06',
          titulo: 'Módulo 06: CSS Avançado',
          tarefas: [
            { id: 'fe-6-1', titulo: 'Aula 6.1: Variáveis CSS', concluido: false },
            { id: 'fe-6-2', titulo: 'Aula 6.2: Pseudo Classes (:hover, :focus)', concluido: false },
            { id: 'fe-6-3', titulo: 'Aula 6.3: Posicionamento (Relative)', concluido: false },
            { id: 'fe-6-4', titulo: 'Aula 6.4: Posicionamento (Absolute)', concluido: false },
            { id: 'fe-6-5', titulo: 'Aula 6.5: Pseudo Elements (::before, ::after)', concluido: false },
            { id: 'fe-6-6', titulo: 'Aula 6.6: Media Queries (Conceito)', concluido: false }
          ]
        },
        {
          id: 'fe-mod-07',
          titulo: 'Módulo 07: Responsividade',
          tarefas: [
            { id: 'fe-7-1', titulo: 'Aula 7.1: Mobile First', concluido: false },
            { id: 'fe-7-2', titulo: 'Aula 7.2: Viewport Meta Tag', concluido: false },
            { id: 'fe-7-3', titulo: 'Aula 7.3: Layout Responsivo', concluido: false },
            { id: 'fe-7-4', titulo: 'Aula 7.4: Unidades Relativas (rem, vh, vw)', concluido: false },
            { id: 'fe-7-5', titulo: 'Aula 7.5: Imagens Responsivas', concluido: false }
          ]
        },
        {
          id: 'fe-mod-08',
          titulo: 'Módulo 08: Projeto Bikcraft',
          tarefas: [
            { id: 'fe-8-1', titulo: 'Aula 8.1: Estrutura Geral e Header', concluido: false },
            { id: 'fe-8-2', titulo: 'Aula 8.2: Introdução (Hero Section)', concluido: false },
            { id: 'fe-8-3', titulo: 'Aula 8.3: Lista de Bicicletas', concluido: false },
            { id: 'fe-8-4', titulo: 'Aula 8.4: Tecnologia (Grid complexo)', concluido: false },
            { id: 'fe-8-5', titulo: 'Aula 8.5: Parceiros', concluido: false },
            { id: 'fe-8-6', titulo: 'Aula 8.6: Depoimentos', concluido: false },
            { id: 'fe-8-7', titulo: 'Aula 8.7: Seguros (Tabelas e Preços)', concluido: false },
            { id: 'fe-8-8', titulo: 'Aula 8.8: Footer', concluido: false },
            { id: 'fe-8-9', titulo: 'Aula 8.9: Página de Termos', concluido: false },
            { id: 'fe-8-10', titulo: 'Aula 8.10: Página de Contato', concluido: false }
          ]
        },
        {
          id: 'fe-mod-09',
          titulo: 'Módulo 09: JavaScript Básico',
          tarefas: [
            { id: 'fe-9-1', titulo: 'Aula 9.1: O que é o DOM', concluido: false },
            { id: 'fe-9-2', titulo: 'Aula 9.2: Selecionando Elementos', concluido: false },
            { id: 'fe-9-3', titulo: 'Aula 9.3: Eventos (Click, Mouseover)', concluido: false },
            { id: 'fe-9-4', titulo: 'Aula 9.4: Classes e Atributos', concluido: false },
            { id: 'fe-9-5', titulo: 'Aula 9.5: Menu Mobile (Lógica do Hamburger)', concluido: false },
            { id: 'fe-9-6', titulo: 'Aula 9.6: Animações Simples (Plugin)', concluido: false }
          ]
        },
        {
          id: 'fe-mod-10',
          titulo: 'Módulo 10: Formulários',
          tarefas: [
            { id: 'fe-10-1', titulo: 'Aula 10.1: Tag Form', concluido: false },
            { id: 'fe-10-2', titulo: 'Aula 10.2: Input e Label', concluido: false },
            { id: 'fe-10-3', titulo: 'Aula 10.3: Tipos de Input', concluido: false },
            { id: 'fe-10-4', titulo: 'Aula 10.4: Estilizando Formulários', concluido: false },
            { id: 'fe-10-5', titulo: 'Aula 10.5: Checkbox e Radio', concluido: false },
            { id: 'fe-10-6', titulo: 'Aula 10.6: Button', concluido: false }
          ]
        },
        {
          id: 'fe-mod-11',
          titulo: 'Módulo 11: Head e SEO',
          tarefas: [
            { id: 'fe-11-1', titulo: 'Aula 11.1: Head Tags', concluido: false },
            { id: 'fe-11-2', titulo: 'Aula 11.2: Meta Tags (Description, OG Graph)', concluido: false },
            { id: 'fe-11-3', titulo: 'Aula 11.3: Favicon e Manifest', concluido: false },
            { id: 'fe-11-4', titulo: 'Aula 11.4: Sitemaps e Robots', concluido: false },
            { id: 'fe-11-5', titulo: 'Aula 11.5: Deploy (Colocar no ar)', concluido: false }
          ]
        }
      ]
    },
    {
      id: 'roadmap-java',
      titulo: 'Java Backend Developer',
      modulos: [
        {
          id: 'java-mod-01',
          titulo: 'Módulo 1 – Desmistificando o Back-End e o Front-End',
          tarefas: [
            { id: 'java-1-1', titulo: 'Aula 1.1: Quem está usando Java', concluido: false },
            { id: 'java-1-2', titulo: 'Aula 1.2: Além do mercado de trabalho', concluido: false },
            { id: 'java-1-3', titulo: 'Aula 1.3: O que é uma aplicação Back-End', concluido: false },
            { id: 'java-1-4', titulo: 'Aula 1.4: Exemplo de uma aplicação Back-End simples', concluido: false },
            { id: 'java-1-5', titulo: 'Aula 1.5: O que são aplicações Front-End', concluido: false },
            { id: 'java-1-6', titulo: 'Aula 1.6: Exemplo de uma aplicação Front-End simples', concluido: false },
            { id: 'java-1-7', titulo: 'Aula 1.7: Exercício – Conceitos de Front e Back-End', concluido: false }
          ]
        },
        {
          id: 'java-mod-02',
          titulo: 'Módulo 2 – APIs e Páginas Geradas pelo Servidor',
          tarefas: [
            { id: 'java-2-1', titulo: 'Aula 2.1: O que são APIs e por que usá-las', concluido: false },
            { id: 'java-2-2', titulo: 'Aula 2.2: Monólitos vs Microsserviços', concluido: false },
            { id: 'java-2-3', titulo: 'Aula 2.3: Exemplo de uma API simples', concluido: false },
            { id: 'java-2-4', titulo: 'Aula 2.4: Exemplo de uma aplicação web completa em Java', concluido: false },
            { id: 'java-2-5', titulo: 'Aula 2.5: Exercício – Criando sua primeira API', concluido: false }
          ]
        },
        {
          id: 'java-mod-03',
          titulo: 'Módulo 3 – Instalação e Configuração do JDK',
          tarefas: [
            { id: 'java-3-1', titulo: 'Aula 3.1: O que é a JVM', concluido: false },
            { id: 'java-3-2', titulo: 'Aula 3.2: Java Development Kit (JDK)', concluido: false },
            { id: 'java-3-3', titulo: 'Aula 3.3: Instalando o JDK', concluido: false },
            { id: 'java-3-4', titulo: 'Aula 3.4: Compilando e executando programas ("Compile and Run")', concluido: false },
            { id: 'java-3-5', titulo: 'Aula 3.5: Exercício – Primeiro código em Java', concluido: false }
          ]
        },
        {
          id: 'java-mod-04',
          titulo: 'Módulo 4 – Configurando o Ambiente de Desenvolvimento',
          tarefas: [
            { id: 'java-4-1', titulo: 'Aula 4.1: O que é uma IDE', concluido: false },
            { id: 'java-4-2', titulo: 'Aula 4.2: Instalando o Eclipse STS', concluido: false },
            { id: 'java-4-3', titulo: 'Aula 4.3: Outras IDEs para Java', concluido: false },
            { id: 'java-4-4', titulo: 'Aula 4.4: Exercício – Configurando sua IDE', concluido: false }
          ]
        },
        {
          id: 'java-mod-05',
          titulo: 'Módulo 5 – Versionamento de Código com Git',
          tarefas: [
            { id: 'java-5-1', titulo: 'Aula 5.1: Conhecendo o Git', concluido: false },
            { id: 'java-5-2', titulo: 'Aula 5.2: Comandos básicos', concluido: false },
            { id: 'java-5-3', titulo: 'Aula 5.3: Comandos avançados', concluido: false },
            { id: 'java-5-4', titulo: 'Aula 5.4: Exercício – Versionando seu projeto Java', concluido: false }
          ]
        },
        {
          id: 'java-mod-06',
          titulo: 'Módulo 6 – Conceitos Básicos e Lógica de Programação',
          tarefas: [
            { id: 'java-6-1', titulo: 'Aula 6.1: Programação procedural e POO', concluido: false },
            { id: 'java-6-2', titulo: 'Aula 6.2: Exemplos de programação procedural', concluido: false },
            { id: 'java-6-3', titulo: 'Aula 6.3: Exemplos de programação orientada a objetos', concluido: false },
            { id: 'java-6-4', titulo: 'Aula 6.4: O que é lógica de programação', concluido: false },
            { id: 'java-6-5', titulo: 'Aula 6.5: Exercício – Praticando lógica e paradigmas', concluido: false }
          ]
        },
        {
          id: 'java-mod-07',
          titulo: 'Módulo 7 – Classes, Métodos, Modificadores e Comentários',
          tarefas: [
            { id: 'java-7-1', titulo: 'Aula 7.1: Construindo classes em Java', concluido: false },
            { id: 'java-7-2', titulo: 'Aula 7.2: Adicionando métodos', concluido: false },
            { id: 'java-7-3', titulo: 'Aula 7.3: Modificadores de acesso', concluido: false },
            { id: 'java-7-4', titulo: 'Aula 7.4: Palavras reservadas', concluido: false },
            { id: 'java-7-5', titulo: 'Aula 7.5: Comentários com Javadoc', concluido: false },
            { id: 'java-7-6', titulo: 'Aula 7.6: Exercício – Criando e documentando classes', concluido: false }
          ]
        },
        {
          id: 'java-mod-08',
          titulo: 'Módulo 8 – Variáveis, Tipos e Operadores',
          tarefas: [
            { id: 'java-8-1', titulo: 'Aula 8.1: Tipos de variáveis básicas', concluido: false },
            { id: 'java-8-2', titulo: 'Aula 8.2: Variáveis de classe e método', concluido: false },
            { id: 'java-8-3', titulo: 'Aula 8.3: Operadores', concluido: false },
            { id: 'java-8-4', titulo: 'Aula 8.4: Exercício – Manipulando variáveis', concluido: false }
          ]
        },
        {
          id: 'java-mod-09',
          titulo: 'Módulo 9 – Tipos Complexos, Boxing e Casting',
          tarefas: [
            { id: 'java-9-1', titulo: 'Aula 9.1: Wrappers e tipos complexos', concluido: false },
            { id: 'java-9-2', titulo: 'Aula 9.2: Autoboxing e Unboxing', concluido: false },
            { id: 'java-9-3', titulo: 'Aula 9.3: Casting (conversão de tipos)', concluido: false },
            { id: 'java-9-4', titulo: 'Aula 9.4: Exercício – Trabalhando com conversões', concluido: false }
          ]
        },
        {
          id: 'java-mod-10',
          titulo: 'Módulo 10 – Controle de Fluxo',
          tarefas: [
            { id: 'java-10-1', titulo: 'Aula 10.1: If e Else', concluido: false },
            { id: 'java-10-2', titulo: 'Aula 10.2: Loops (for, while, do-while, break e continue)', concluido: false },
            { id: 'java-10-3', titulo: 'Aula 10.3: Switch Case', concluido: false },
            { id: 'java-10-4', titulo: 'Aula 10.4: Exercício – Controle de fluxo', concluido: false }
          ]
        },
        {
          id: 'java-mod-11',
          titulo: 'Módulo 11 – Coleções – Parte 1',
          tarefas: [
            { id: 'java-11-1', titulo: 'Aula 11.1: List – Parte 1', concluido: false },
            { id: 'java-11-2', titulo: 'Aula 11.2: List – Parte 2', concluido: false },
            { id: 'java-11-3', titulo: 'Aula 11.3: Queue', concluido: false },
            { id: 'java-11-4', titulo: 'Aula 11.4: Set', concluido: false },
            { id: 'java-11-5', titulo: 'Aula 11.5: Exercício – Coleções básicas', concluido: false }
          ]
        },
        {
          id: 'java-mod-12',
          titulo: 'Módulo 12 – Coleções – Parte 2',
          tarefas: [
            { id: 'java-12-1', titulo: 'Aula 12.1: Array – Parte 1', concluido: false },
            { id: 'java-12-2', titulo: 'Aula 12.2: Array – Parte 2', concluido: false },
            { id: 'java-12-3', titulo: 'Aula 12.3: Map', concluido: false },
            { id: 'java-12-4', titulo: 'Aula 12.4: Exercício – Arrays e Mapas', concluido: false }
          ]
        },
        {
          id: 'java-mod-13',
          titulo: 'Módulo 13 – Orientação a Objetos Avançada',
          tarefas: [
            { id: 'java-13-1', titulo: 'Aula 13.1: Interfaces são contratos', concluido: false },
            { id: 'java-13-2', titulo: 'Aula 13.2: Estendendo classes abstratas', concluido: false },
            { id: 'java-13-3', titulo: 'Aula 13.3: Composição e agregação', concluido: false },
            { id: 'java-13-4', titulo: 'Aula 13.4: Exercício – Herança e interfaces', concluido: false }
          ]
        },
        {
          id: 'java-mod-14',
          titulo: 'Módulo 14 – Projeto 1: Cadastro de Cliente (CRUD)',
          tarefas: [
            { id: 'java-14-1', titulo: 'Aula 14.1: Parte 1 – Criando cadastro em memória', concluido: false },
            { id: 'java-14-2', titulo: 'Aula 14.2: Parte 2 – Implementando persistência', concluido: false },
            { id: 'java-14-3', titulo: 'Aula 14.3: Parte 3 – Validação e interação', concluido: false },
            { id: 'java-14-4', titulo: 'Aula 14.4: Parte 4 – Finalizando o CRUD', concluido: false },
            { id: 'java-14-5', titulo: 'Aula 14.5: Exercício – Desafio CRUD completo', concluido: false }
          ]
        },
        {
          id: 'java-mod-15',
          titulo: 'Módulo 15 – Padrões de Projeto – Parte 1',
          tarefas: [
            { id: 'java-15-1', titulo: 'Aula 15.1: A importância dos padrões de projeto', concluido: false },
            { id: 'java-15-2', titulo: 'Aula 15.2: Singleton', concluido: false },
            { id: 'java-15-3', titulo: 'Aula 15.3: Builder', concluido: false },
            { id: 'java-15-4', titulo: 'Aula 15.4: Abstract Factory', concluido: false },
            { id: 'java-15-5', titulo: 'Aula 15.5: Exercício – Padrões de criação', concluido: false }
          ]
        },
        {
          id: 'java-mod-18',
          titulo: 'Módulo 18 – Annotations e Exceptions',
          tarefas: [
            { id: 'java-18-1', titulo: 'Aula 18.1: Introdução a Annotations', concluido: false },
            { id: 'java-18-2', titulo: 'Aula 18.2: Criando e utilizando Annotations personalizadas', concluido: false },
            { id: 'java-18-3', titulo: 'Aula 18.3: O que são Exceptions – Parte 1', concluido: false },
            { id: 'java-18-4', titulo: 'Aula 18.4: O que são Exceptions – Parte 2', concluido: false },
            { id: 'java-18-5', titulo: 'Aula 18.5: Implementando Exceptions', concluido: false },
            { id: 'java-18-6', titulo: 'Aula 18.6: Exercício – Tratando exceções personalizadas', concluido: false }
          ]
        },
        {
          id: 'java-mod-19',
          titulo: 'Módulo 19 – Reflections',
          tarefas: [
            { id: 'java-19-1', titulo: 'Aula 19.1: Reflections – Introdução (Parte 1)', concluido: false },
            { id: 'java-19-2', titulo: 'Aula 19.2: Reflections – Introdução (Parte 2)', concluido: false },
            { id: 'java-19-3', titulo: 'Aula 19.3: Implementando Reflections – Parte 1', concluido: false },
            { id: 'java-19-4', titulo: 'Aula 19.4: Implementando Reflections – Parte 2', concluido: false },
            { id: 'java-19-5', titulo: 'Aula 19.5: Exercício – Manipulação dinâmica com Reflection', concluido: false }
          ]
        },
        {
          id: 'java-mod-20',
          titulo: 'Módulo 20 – Expressões Lambda – Parte 1',
          tarefas: [
            { id: 'java-20-1', titulo: 'Aula 20.1: O que são expressões Lambda', concluido: false },
            { id: 'java-20-2', titulo: 'Aula 20.2: Interfaces Funcionais', concluido: false },
            { id: 'java-20-3', titulo: 'Aula 20.3: Expressões Lambda – Parte 1', concluido: false }
          ]
        },
        {
          id: 'java-mod-21',
          titulo: 'Módulo 21 – Expressões Lambda – Parte 2',
          tarefas: [
            { id: 'java-21-1', titulo: 'Aula 21.1: Expressões Lambda – Parte 2', concluido: false },
            { id: 'java-21-2', titulo: 'Aula 21.2: Parênteses, colchetes e referências de método', concluido: false },
            { id: 'java-21-3', titulo: 'Aula 21.3: Exercício – Criando funções Lambda', concluido: false }
          ]
        },
        {
          id: 'java-mod-22',
          titulo: 'Módulo 22 – Streams',
          tarefas: [
            { id: 'java-22-1', titulo: 'Aula 22.1: O que são Streams', concluido: false },
            { id: 'java-22-2', titulo: 'Aula 22.2: Operações intermediárias – Parte 1', concluido: false },
            { id: 'java-22-3', titulo: 'Aula 22.3: Operações intermediárias – Parte 2', concluido: false },
            { id: 'java-22-4', titulo: 'Aula 22.4: Operações terminais – Parte 1', concluido: false },
            { id: 'java-22-5', titulo: 'Aula 22.5: Operações terminais – Parte 2', concluido: false },
            { id: 'java-22-6', titulo: 'Aula 22.6: Valores Opcionais (Optional)', concluido: false },
            { id: 'java-22-7', titulo: 'Aula 22.7: Exercício – Trabalhando com Streams', concluido: false }
          ]
        },
        {
          id: 'java-mod-23',
          titulo: 'Módulo 23 – Testes – Parte 1',
          tarefas: [
            { id: 'java-23-1', titulo: 'Aula 23.1: Testes Unitários', concluido: false },
            { id: 'java-23-2', titulo: 'Aula 23.2: Cobertura de testes', concluido: false },
            { id: 'java-23-3', titulo: 'Aula 23.3: TDD – Test Driven Development', concluido: false },
            { id: 'java-23-4', titulo: 'Aula 23.4: Exercício – Criando testes automatizados', concluido: false }
          ]
        },
        {
          id: 'java-mod-24',
          titulo: 'Módulo 24 – Testes – Parte 2',
          tarefas: [
            { id: 'java-24-1', titulo: 'Aula 24.1: Objetos Mock', concluido: false },
            { id: 'java-24-2', titulo: 'Aula 24.2: TDD – Prática Avançada', concluido: false },
            { id: 'java-24-3', titulo: 'Aula 24.3: Exercício – Testes com Mocks', concluido: false }
          ]
        },
        {
          id: 'java-mod-25',
          titulo: 'Módulo 25 – Projeto 2: Aplicação Completa',
          tarefas: [
            { id: 'java-25-1', titulo: 'Aula 25.1: Criando novo projeto baseado no Projeto 1 – Parte 1', concluido: false },
            { id: 'java-25-2', titulo: 'Aula 25.2: Parte 2 – Expansão e melhorias', concluido: false },
            { id: 'java-25-3', titulo: 'Aula 25.3: Parte 3 – Funcionalidades avançadas', concluido: false },
            { id: 'java-25-4', titulo: 'Aula 25.4: Parte 4 – Finalizando o CRUD', concluido: false },
            { id: 'java-25-5', titulo: 'Aula 25.5: Exercício – Desafio CRUD completo', concluido: false }
          ]
        }
      ]
    }
  ],
  biblioteca: []
};

const App: React.FC = () => {
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [appData, setAppDataState] = useState<AppState>(INITIAL_STATE);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // --- TIMER STATE ---
  const [timerMode, setTimerMode] = useState<TimerMode>('pomodoro');
  const [pomoPreset, setPomoPreset] = useState(25);
  const [breakPreset, setBreakPreset] = useState(5);
  const [pomoTimeLeft, setPomoTimeLeft] = useState(25 * 60);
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

  // --- DAILY RESET & BLOCK GENERATION LOGIC ---
  useEffect(() => {
    if (!isDataLoaded) return;

    const today = getTodayISO();
    const dayOfWeek = new Date().getDay(); // 0 = Domingo, 6 = Sábado
    const scheduleForToday = appData.cronograma?.[dayOfWeek]?.materias || [];
    
    let shouldUpdate = false;
    let newBlocks = [...(appData.studyBlocks || [])];
    let newLastLoginDate = appData.lastLoginDate;

    // Se for um novo dia (data salva diferente de hoje)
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
        studyBlocks: newBlocks
      }));
    }
  }, [isDataLoaded, appData.lastLoginDate, appData.cronograma, updateState, appData.studyBlocks.length]);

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
            onUpdateBlocks={(newBlocks) => updateState(p => ({ ...p, studyBlocks: newBlocks }))}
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
        {activeTab === 'calendario' && <CalendarView logs={appData.logs} theme={appData.settings.theme} t={t} />}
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
              a.download = `focus_backup_${getTodayISO()}.json`;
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
