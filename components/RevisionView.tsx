
import React, { useState, useMemo } from 'react';
import { BookCheck, Calendar, AlertCircle, CheckCircle2, History, TrendingUp, Info, Calculator, Layers, X, Save, Edit, Clock, EyeOff, Trash2 } from 'lucide-react';
import { AppState, RevisaoItem, QuestionData, QuestionLog } from '../types';
import { addDaysISO, getTodayISO } from '../utils';
import { analyzeWeaknesses, maxIntervalForTopic } from '../services/weakness';
import { studySubjects } from '../services/edital';

interface RevisionViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const RevisionView: React.FC<RevisionViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const [activeTab, setActiveTab] = useState<'priorities' | 'tomorrow' | 'agenda'>('priorities');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  
  // Modal States
  const [reviewingItem, setReviewingItem] = useState<RevisaoItem | null>(null);
  const [reviewMode, setReviewMode] = useState<'flashcard' | 'questions' | null>(null);
  const [qCorrect, setQCorrect] = useState('');
  const [qIncorrect, setQIncorrect] = useState('');

  // Date Edit State
  const [editingDateId, setEditingDateId] = useState<string | null>(null);

  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accentClass = isMinimalist 
    ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
    : `bg-${primaryColor}-600 text-white`;

  const todayStr = getTodayISO();
  const tomorrowStr = addDaysISO(1);

  // Mapa de fraquezas: tópicos com baixo acerto voltam mais cedo (limite no intervalo)
  const weaknessReport = useMemo(
    () => analyzeWeaknesses({ questionLogs: state.questionLogs || [], subjects: state.subjects, hiddenSubjects: state.hiddenSubjects }),
    [state.questionLogs, state.subjects, state.hiddenSubjects]
  );

  const filteredRevisions = useMemo(() => {
    if (!subjectFilter) return [];
    
    let list = state.revisoes || [];
    
    if (subjectFilter !== 'all') {
      list = list.filter(r => r.materia === subjectFilter);
    }

    if (activeTab === 'priorities') {
      return list.filter(r => r.dataProxima <= todayStr).sort((a, b) => a.dataProxima.localeCompare(b.dataProxima));
    }
    if (activeTab === 'tomorrow') {
      return list.filter(r => r.dataProxima === tomorrowStr);
    }
    return [...list].sort((a, b) => a.dataProxima.localeCompare(b.dataProxima));
  }, [state.revisoes, activeTab, todayStr, tomorrowStr, subjectFilter]);

  /**
   * Refactored SRS Logic (SM-2 Adapted) & Global Stats Update
   * @param accuracy Percentual de acerto (0 a 100)
   * @param correctDelta Qtd de acertos para somar no global
   * @param incorrectDelta Qtd de erros para somar no global
   */
  const applyRevision = (accuracy: number, correctDelta: number = 0, incorrectDelta: number = 0) => {
    if (!reviewingItem) return;

    // Converte 0-100 para 0.0-1.0
    const performance = accuracy / 100;
    
    // Recupera estado atual ou valores padrão
    const currentInterval = reviewingItem.intervaloDias || 1;
    const currentEase = reviewingItem.easeFactor || 2.5;

    let newInterval: number;
    let newEase: number;

    // Lógica SRS Adaptada
    if (performance < 0.30) {
        // Cenário de Falha Crítica: Reset Total
        newInterval = 1;
        newEase = Math.max(1.3, currentEase - 0.25);
    } else if (performance < 0.60) {
        // Cenário de Lapso Parcial: Redução Significativa, mas não reset
        // Diminui o intervalo em 50% para aumentar a frequência de contato
        newInterval = Math.max(1, currentInterval * 0.5);
        newEase = Math.max(1.3, currentEase - 0.15);
    } else {
        // Cenário de Sucesso
        // Ajuste suave do Ease Factor
        const easeDelta = 0.1 - (1.0 - performance) * 0.8;
        newEase = Math.max(1.3, currentEase + easeDelta);

        // Cálculo do novo intervalo
        newInterval = currentInterval * newEase;

        // Bônus para 100% de acerto
        if (performance === 1.0) {
            newInterval = newInterval * 1.1;
        }
    }

    // Arredonda intervalo para inteiro
    const baseInterval = Math.max(1, Math.round(newInterval));

    // Tópico com baixo acerto nas questões volta mais cedo (3, 7 ou 14 dias no máximo)
    const topicCap = maxIntervalForTopic(weaknessReport, reviewingItem.materia, reviewingItem.assunto);
    const finalInterval = topicCap ? Math.min(baseInterval, topicCap) : baseInterval;

    // Calcula próxima data (data local, não UTC)
    const nextDateStr = addDaysISO(finalInterval);

    // Atualiza estado (Revisões + Estatísticas Globais + Log Detalhado)
    updateState(prev => {
        // 1. Atualizar item de revisão
        const newRevisoes = prev.revisoes.map(r => r.id === reviewingItem.id ? {
            ...r,
            dataUltima: todayStr,
            dataProxima: nextDateStr,
            intervaloDias: finalInterval,
            easeFactor: newEase,
            historicoAcertos: [...(r.historicoAcertos || []), accuracy]
        } : r);

        let newQuestions = prev.questions;
        let newLogs = prev.questionLogs;

        // 2. Atualizar Estatísticas Globais e Logs se houver delta
        if (correctDelta > 0 || incorrectDelta > 0) {
            const subject = reviewingItem.materia;
            
            // Agregado
            const currentData = prev.questions[subject] || { correct: 0, incorrect: 0 };
            newQuestions = {
                ...prev.questions,
                [subject]: {
                    correct: currentData.correct + correctDelta,
                    incorrect: currentData.incorrect + incorrectDelta
                }
            };

            // Log Histórico (Crucial para visualização por tópicos)
            const newLogEntry: QuestionLog = {
                id: Date.now(),
                date: new Date().toISOString(),
                subject: subject,
                topic: reviewingItem.assunto,
                correct: correctDelta,
                incorrect: incorrectDelta
            };
            newLogs = [...prev.questionLogs, newLogEntry];
        }

        return {
            ...prev,
            revisoes: newRevisoes,
            questions: newQuestions,
            questionLogs: newLogs
        };
    });

    closeModal();
  };

  const deleteRevision = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Remover esta revisão permanentemente?")) {
        updateState(prev => ({
            ...prev,
            revisoes: prev.revisoes.filter(r => r.id !== id)
        }));
    }
  };

  const handleFlashcardReview = (quality: 'hard' | 'good' | 'easy') => {
    let accuracy = 0;
    let c = 0;
    let i = 0;

    // Mapeia qualidade para porcentagem e contagem de questões
    if (quality === 'easy') { 
        accuracy = 100; 
        c = 1; 
    } else if (quality === 'good') { 
        accuracy = 75; // Acima de 60% (Sucesso)
        c = 1; 
    } else { 
        accuracy = 40; // Abaixo de 60% (Falha)
        i = 1; 
    }

    applyRevision(accuracy, c, i);
  };

  const handleQuestionReview = () => {
    const c = parseInt(qCorrect) || 0;
    const i = parseInt(qIncorrect) || 0;
    const total = c + i;
    
    if (total === 0) return;

    const percentage = (c / total) * 100;
    
    applyRevision(percentage, c, i);
  };

  const updateDate = (id: string, newDate: string) => {
    if (!newDate) return;
    updateState(prev => ({
      ...prev,
      revisoes: prev.revisoes.map(r => r.id === id ? { ...r, dataProxima: newDate } : r)
    }));
  };

  const closeModal = () => {
    setReviewingItem(null);
    setReviewMode(null);
    setQCorrect('');
    setQIncorrect('');
  };

  const questionPreview = useMemo(() => {
    const c = parseInt(qCorrect) || 0;
    const i = parseInt(qIncorrect) || 0;
    const total = c + i;
    if (total === 0) return null;
    
    const pct = (c / total) * 100;
    let action = "";
    let color = "";

    // Visual feedback based on new SRS rules
    if (pct < 30) {
        action = "Crítico (Reset 1 dia)";
        color = isMinimalist ? (isLight ? "text-zinc-500" : "text-zinc-600") : "text-rose-600";
    } else if (pct < 60) {
        action = "Reduzir Intervalo (Reforço)";
        color = isMinimalist ? (isLight ? "text-zinc-400" : "text-zinc-500") : "text-amber-500";
    } else {
        action = "Aumentar Intervalo";
        if (pct === 100) {
            action += " (+ Bônus)";
            color = isMinimalist ? (isLight ? "text-black" : "text-white") : "text-emerald-500";
        } else {
            color = isMinimalist ? (isLight ? "text-zinc-600" : "text-zinc-300") : "text-blue-500";
        }
    }

    return { pct, action, color };
  }, [qCorrect, qIncorrect, isMinimalist, isLight]);

  return (
    <div className="space-y-10 animate-fade-in pb-20">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
            <BookCheck size={24} />
          </div>
          <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>Revisões</h1>
        </div>
        <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Sistema de repetição espaçada com base em performance.</p>
      </div>

      <div className={`flex gap-2 p-1 rounded-2xl w-fit ${isLight ? 'bg-zinc-100 border border-zinc-200' : 'bg-zinc-900 border border-zinc-800'}`}>
        {[
          { id: 'priorities', label: 'Prioridades', icon: AlertCircle },
          { id: 'tomorrow', label: 'Amanhã', icon: Calendar },
          { id: 'agenda', label: 'Agenda', icon: History }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
              activeTab === tab.id 
                ? (isMinimalist 
                    ? (isLight ? 'bg-black text-white' : 'bg-white text-black') 
                    : `bg-${primaryColor}-600 text-white shadow-lg`)
                : (isLight ? 'text-zinc-500 hover:bg-white' : 'text-zinc-500 hover:bg-zinc-800')
            }`}
          >
            <tab.icon size={14} /> {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <label className={`text-[10px] font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Filtrar por Matéria</label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubjectFilter('all')}
            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
              subjectFilter === 'all'
                ? accentClass
                : (isLight ? 'bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700')
            }`}
          >
            Geral
          </button>
          {studySubjects(state).map(sub => (
            <button
              key={sub}
              onClick={() => setSubjectFilter(sub)}
              className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${
                subjectFilter === sub
                  ? accentClass
                  : (isLight ? 'bg-white border-zinc-200 text-zinc-500 hover:border-zinc-300' : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700')
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRevisions.length > 0 ? filteredRevisions.map(rev => {
          const isOverdue = rev.dataProxima < todayStr;
          const history = rev.historicoAcertos || [];
          const lastAcc = history.length > 0 ? history[history.length - 1] : null;
          const isPassive = state.hiddenSubjects?.includes(rev.materia);
          const easeDisplay = rev.easeFactor ? rev.easeFactor.toFixed(2) : '2.50';
          
          return (
            <div key={rev.id} className={`p-8 rounded-[2.5rem] border shadow-xl flex flex-col justify-between group transition-all hover:scale-[1.02] ${
              isLight 
                ? `bg-white border-zinc-100 hover:border-${primaryColor}-200` 
                : `bg-[#0c0c0e] border-zinc-800 hover:border-${primaryColor}-500/20`
            } ${isPassive ? 'opacity-80 border-dashed bg-opacity-50' : ''}`}>
              <div className="mb-6">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-900 text-zinc-500'}`}>{rev.materia}</span>
                    {isPassive && (
                        <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg bg-zinc-800 text-zinc-400 flex items-center gap-1 border border-zinc-700">
                            <EyeOff size={10} /> Passiva
                        </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {isOverdue && (
                        <div className={`px-3 py-1 border rounded-full text-[10px] font-black uppercase animate-pulse flex items-center gap-1 ${
                          isMinimalist 
                            ? (isLight ? 'bg-black text-white border-black' : 'bg-white text-black border-white')
                            : 'bg-rose-500/10 border-rose-500/20 text-rose-500'
                        }`}>
                        <Clock size={10} /> Atrasada
                        </div>
                    )}
                    <button 
                        onClick={(e) => deleteRevision(e, rev.id)}
                        className={`p-1.5 rounded-lg transition-all opacity-0 group-hover:opacity-100 ${isLight ? 'hover:bg-rose-100 text-zinc-400 hover:text-rose-500' : 'hover:bg-rose-900/30 text-zinc-600 hover:text-rose-500'}`}
                        title="Excluir Revisão"
                    >
                        <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <h3 className={`font-black text-xl leading-tight ${isLight ? 'text-slate-800' : 'text-white'}`}>{rev.assunto}</h3>
              </div>

              {/* Retention Health Bar */}
              <div className="mb-6">
                 <div className="flex justify-between text-[9px] font-bold uppercase tracking-widest mb-1 opacity-60">
                    <span>Saúde {lastAcc !== null ? `(${lastAcc.toFixed(0)}%)` : ''}</span>
                    <span title="Fator de Facilidade">EF: {easeDisplay}</span>
                 </div>
                 <div className="flex gap-0.5 h-1.5 w-full rounded-full overflow-hidden bg-zinc-500/10">
                    {history.slice(-10).map((val, idx) => (
                       <div 
                         key={idx} 
                         className={`flex-1 ${
                           isMinimalist 
                             ? (val >= 80 ? (isLight ? 'bg-black' : 'bg-white') : (val >= 60 ? 'bg-zinc-400' : 'bg-zinc-700'))
                             : (val >= 80 ? 'bg-emerald-500' : (val >= 60 ? 'bg-amber-500' : 'bg-rose-500'))
                         }`}
                       />
                    ))}
                    {history.length === 0 && <div className="w-full bg-zinc-500/20" />}
                 </div>
              </div>

              <div className="space-y-4">
                <div className={`p-4 rounded-2xl flex items-center justify-between border ${isLight ? 'bg-zinc-50 border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
                  <div className="flex flex-col flex-1 relative">
                    <span className="text-[9px] font-black text-zinc-500 uppercase mb-1">Próxima</span>
                    {editingDateId === rev.id ? (
                      <input 
                        type="date"
                        value={rev.dataProxima}
                        onChange={(e) => updateDate(rev.id, e.target.value)}
                        onBlur={() => setEditingDateId(null)}
                        onKeyDown={(e) => e.key === 'Enter' && setEditingDateId(null)}
                        className={`bg-transparent text-sm font-bold outline-none border-b border-${primaryColor}-500 w-full z-10 ${isLight ? 'text-slate-900' : 'text-white'}`}
                        autoFocus
                      />
                    ) : (
                      <div className="flex items-center gap-2 cursor-pointer group/date" onClick={() => setEditingDateId(rev.id)}>
                        <span className={`text-sm font-bold ${isLight ? 'text-slate-700' : 'text-zinc-200'}`}>
                          {new Date(rev.dataProxima + 'T12:00:00').toLocaleDateString(t.locale)}
                        </span>
                        <Edit size={12} className={`opacity-0 group-hover/date:opacity-100 transition-opacity text-${primaryColor}-500`} />
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-black text-zinc-500 uppercase">Intervalo</span>
                    <span className={`block text-sm font-black ${isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`}`}>{rev.intervaloDias} dias</span>
                  </div>
                </div>

                <button 
                  onClick={() => setReviewingItem(rev)}
                  className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg active:scale-95 ${accentClass} flex items-center justify-center gap-2`}
                >
                  <CheckCircle2 size={16} /> Revisar Agora
                </button>
              </div>
            </div>
          );
        }) : (
          <div className={`col-span-full py-24 flex flex-col items-center justify-center gap-6 rounded-[3rem] border border-dashed ${isLight ? 'border-zinc-200 bg-zinc-50/50' : 'border-zinc-800 bg-zinc-900/20'}`}>
            <div className={`p-6 rounded-full ${isLight ? 'bg-white shadow-sm' : 'bg-zinc-800'}`}>
               <Layers size={48} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`} />
            </div>
            <div className="text-center space-y-2">
               <p className="font-black uppercase tracking-widest text-xs opacity-50">
                {!subjectFilter ? 'Selecione uma matéria para ver as revisões' : 'Nenhuma revisão pendente para este filtro.'}
               </p>
               {!subjectFilter && (
                 <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-tight">Utilize os filtros acima para começar</p>
               )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE REVISÃO */}
      {reviewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in bg-black/80 backdrop-blur-md">
          <div className={`w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl border flex flex-col gap-6 animate-slide-in relative ${
            isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'
          }`}>
            <div className="flex justify-between items-center mb-2">
               <span className={`text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-lg ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400'}`}>{reviewingItem.materia}</span>
               <button 
                onClick={closeModal} 
                className={`p-2 rounded-full transition-colors ${isLight ? 'hover:bg-zinc-100 text-zinc-400' : 'hover:bg-zinc-800 text-zinc-500'}`}
              >
                <X size={20} />
              </button>
            </div>

            <div className="text-center mb-6">
              <h3 className={`text-2xl font-black mb-2 leading-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>{reviewingItem.assunto}</h3>
              <p className="text-xs font-medium text-zinc-500">Como foi seu desempenho?</p>
            </div>

            {!reviewMode ? (
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setReviewMode('flashcard')}
                  className={`p-8 rounded-[2rem] border-2 border-dashed flex flex-col items-center gap-4 transition-all hover:border-${primaryColor}-500 group ${
                    isLight ? `border-zinc-300 hover:bg-${primaryColor}-50` : `border-zinc-700 hover:bg-${primaryColor}-900/20`
                  }`}
                >
                  <div className={`p-4 rounded-full ${isLight ? 'bg-white shadow-sm' : 'bg-zinc-800 group-hover:bg-zinc-700'} transition-colors`}>
                     <Layers size={32} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : `text-${primaryColor}-500`} />
                  </div>
                  <span className={`font-black text-xs uppercase tracking-widest ${isLight ? 'text-zinc-600' : 'text-zinc-300'}`}>Flashcards</span>
                </button>
                <button 
                  onClick={() => setReviewMode('questions')}
                  className={`p-8 rounded-[2rem] border-2 border-dashed flex flex-col items-center gap-4 transition-all ${
                    isMinimalist 
                      ? (isLight ? 'hover:border-black hover:bg-zinc-100' : 'hover:border-white hover:bg-zinc-900')
                      : 'hover:border-emerald-500 group'
                  } ${isLight ? 'border-zinc-300' : 'border-zinc-700'}`}
                >
                  <div className={`p-4 rounded-full ${isLight ? 'bg-white shadow-sm' : 'bg-zinc-800'} transition-colors`}>
                     <Calculator size={32} className={isMinimalist ? (isLight ? 'text-black' : 'text-white') : "text-emerald-500"} />
                  </div>
                  <span className={`font-black text-xs uppercase tracking-widest ${isLight ? 'text-zinc-600' : 'text-zinc-300'}`}>Questões</span>
                </button>
              </div>
            ) : reviewMode === 'flashcard' ? (
              <div className="space-y-4 animate-slide-in">
                <div className="grid grid-cols-3 gap-3">
                  <button onClick={() => handleFlashcardReview('easy')} className={`p-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : 'bg-emerald-500 text-white shadow-emerald-500/30'}`}>Fácil (100%)</button>
                  <button onClick={() => handleFlashcardReview('good')} className={`p-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform shadow-lg ${isMinimalist ? (isLight ? 'bg-zinc-200 text-black' : 'bg-zinc-800 text-white') : 'bg-blue-500 text-white shadow-blue-500/30'}`}>Bom (75%)</button>
                  <button onClick={() => handleFlashcardReview('hard')} className={`p-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform shadow-lg ${isMinimalist ? (isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-900 text-zinc-500') : 'bg-rose-500 text-white shadow-rose-500/30'}`}>Difícil (Falha)</button>
                </div>
                <button onClick={() => setReviewMode(null)} className="w-full py-3 text-xs font-bold text-zinc-500 hover:text-zinc-300">Voltar</button>
              </div>
            ) : (
              <div className="space-y-6 animate-slide-in">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Acertos</label>
                    <input 
                      type="number" 
                      value={qCorrect} 
                      onChange={e => setQCorrect(e.target.value)}
                      className={`w-full p-4 rounded-2xl font-bold text-2xl outline-none border text-center ${isLight ? 'bg-zinc-50 border-zinc-200 text-emerald-600 focus:border-emerald-500' : 'bg-zinc-900 border-zinc-800 text-emerald-500 focus:border-emerald-500'}`}
                      placeholder="0"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className={`text-[10px] font-black uppercase tracking-widest mb-1.5 block ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Erros</label>
                    <input 
                      type="number" 
                      value={qIncorrect} 
                      onChange={e => setQIncorrect(e.target.value)}
                      className={`w-full p-4 rounded-2xl font-bold text-2xl outline-none border text-center ${isLight ? 'bg-zinc-50 border-zinc-200 text-rose-600 focus:border-rose-500' : 'bg-zinc-900 border-zinc-800 text-rose-500 focus:border-rose-500'}`}
                      placeholder="0"
                    />
                  </div>
                </div>

                {questionPreview && (
                  <div className={`p-4 rounded-2xl text-center border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
                    <div className={`text-4xl font-black mb-1 ${questionPreview.color}`}>{questionPreview.pct.toFixed(0)}%</div>
                    <div className={`text-[10px] font-black uppercase tracking-widest ${questionPreview.color}`}>{questionPreview.action}</div>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button onClick={() => setReviewMode(null)} className={`px-6 py-4 rounded-2xl font-bold border transition-all ${isLight ? 'border-zinc-200 text-zinc-500' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-900'}`}>Voltar</button>
                  <button onClick={handleQuestionReview} disabled={!questionPreview} className={`flex-1 py-4 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl font-black uppercase tracking-widest shadow-lg transition-all flex items-center justify-center gap-2 ${accentClass}`}>
                    <Save size={18} /> Salvar Resultado
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {!isMinimalist && (
        <div className={`p-8 rounded-[2.5rem] bg-${primaryColor}-600/10 border border-${primaryColor}-500/20 flex gap-6 items-center`}>
          <Info className={`text-${primaryColor}-500 shrink-0`} size={32} />
          <div className="text-sm">
            <p className={`font-bold text-${primaryColor}-100 mb-1`}>Algoritmo SRS (Ciência das Revisões)</p>
            <ul className={`text-${primaryColor}-400 space-y-1 text-xs leading-relaxed list-disc pl-4`}>
              <li><span className="font-black text-rose-500">&lt; 30%</span>: Reset para 1 dia (Esquecimento Total)</li>
              <li><span className="font-black text-amber-500">30% - 59%</span>: Reduz intervalo em 50% (Dificuldade/Reforço)</li>
              <li><span className="font-black text-blue-500">60% - 99%</span>: Avança conforme o Fator de Facilidade</li>
              <li><span className="font-black text-emerald-500">100%</span>: Bônus de 10% no intervalo final</li>
              <li><span className="font-black text-rose-400">Tópico fraco</span>: se o acerto nas questões do tópico está baixo, o intervalo é limitado (3, 7 ou 14 dias) para ele voltar mais cedo</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(RevisionView);
