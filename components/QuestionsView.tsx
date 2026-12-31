
import React, { useState, useMemo, useEffect } from 'react';
import { 
  CheckCircle2, XCircle, TrendingUp, Target, AlertTriangle, 
  Crosshair, CalendarDays, BarChart3, Filter, ArrowLeft, BrainCircuit, Search, Microscope
} from 'lucide-react';
import { AppState, QuestionLog } from '../types';
import { logDay, toLocalISO } from '../utils';
import { studySubjects } from '../services/edital';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  ScatterChart, Scatter, ZAxis, ReferenceLine, Cell
} from 'recharts';

interface QuestionsViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
}

type TimeRange = '7d' | '30d' | 'year' | 'all';

const QuestionsView: React.FC<QuestionsViewProps> = ({ state, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const primaryColor = state.settings.primaryColor || 'indigo';
  
  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

  // Resetar seleção se a matéria for excluída
  useEffect(() => {
    if (selectedSubject && !studySubjects(state).includes(selectedSubject)) {
        setSelectedSubject(null);
    }
  }, [state.subjects, state.hiddenSubjects, selectedSubject]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- FILTRAGEM DE DADOS (DATA E EXISTÊNCIA) ---
  const filteredLogs = useMemo(() => {
    const now = new Date();
    let startDate = new Date(0); // Epoch

    if (timeRange === '7d') {
      startDate = new Date();
      startDate.setDate(now.getDate() - 7);
    } else if (timeRange === '30d') {
      startDate = new Date();
      startDate.setDate(now.getDate() - 30);
    } else if (timeRange === 'year') {
      startDate = new Date();
      startDate.setFullYear(now.getFullYear() - 1);
    }

    return state.questionLogs.filter(log => {
        const matchesDate = new Date(log.date) >= startDate;
        const subjectExists = studySubjects(state).includes(log.subject);
        return matchesDate && subjectExists;
    });
  }, [state.questionLogs, timeRange, state.subjects, state.hiddenSubjects]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- FILTRAGEM DE DADOS (SUJEITO) ---
  const subjectLogs = useMemo(() => {
    if (!selectedSubject) return filteredLogs;
    return filteredLogs.filter(l => l.subject === selectedSubject);
  }, [filteredLogs, selectedSubject]);

  // --- AGREGAR POR MATÉRIA (Para lista lateral e scatter) ---
  const subjectStats = useMemo(() => {
    const map: Record<string, { correct: number, incorrect: number, total: number }> = {};
    
    filteredLogs.forEach(l => {
        if (!map[l.subject]) map[l.subject] = { correct: 0, incorrect: 0, total: 0 };
        map[l.subject].correct += l.correct;
        map[l.subject].incorrect += l.incorrect;
        map[l.subject].total += l.correct + l.incorrect;
    });

    return Object.entries(map).map(([name, stats]) => ({
        name,
        ...stats,
        accuracy: stats.total > 0 ? (stats.correct / stats.total) * 100 : 0
    })).sort((a, b) => b.total - a.total); // Ordenar por volume
  }, [filteredLogs]);

  // --- AGREGAR POR TÓPICO (Para visão detalhada) ---
  const topicStats = useMemo(() => {
    if (!selectedSubject) return [];
    
    const map: Record<string, { correct: number, incorrect: number, total: number }> = {};
    
    subjectLogs.forEach(l => {
        const topic = l.topic || 'Geral';
        if (!map[topic]) map[topic] = { correct: 0, incorrect: 0, total: 0 };
        map[topic].correct += l.correct;
        map[topic].incorrect += l.incorrect;
        map[topic].total += l.correct + l.incorrect;
    });

    return Object.entries(map)
        .map(([name, stats]) => ({
            name,
            ...stats,
            accuracy: stats.total > 0 ? (stats.correct / stats.total) * 100 : 0
        }))
        .sort((a, b) => a.accuracy - b.accuracy); // Ordenar por Pior desempenho primeiro (Crítico)
  }, [subjectLogs, selectedSubject]);

  // --- DADOS PARA O GRÁFICO SCATTER ---
  const scatterData = useMemo(() => {
    return subjectStats.map(s => ({
        name: s.name,
        x: s.total,
        y: s.accuracy,
        z: 1
    })).filter(i => i.x > 0);
  }, [subjectStats]);

  // --- DADOS EVOLUÇÃO (GLOBAL OU ESPECÍFICA) ---
  const evolutionData = useMemo(() => {
    const dataMap: Record<string, { date: string, correct: number, incorrect: number }> = {};
    
    // Preencher lacunas de datas
    if (timeRange === '7d' || timeRange === '30d') {
        const days = timeRange === '7d' ? 7 : 30;
        const now = new Date();
        for (let i = days; i >= 0; i--) {
            const d = new Date();
            d.setDate(now.getDate() - i);
            const key = toLocalISO(d);
            dataMap[key] = { date: key, correct: 0, incorrect: 0 };
        }
    }

    subjectLogs.forEach(log => {
        const key = logDay(log.date);
        if (!dataMap[key]) dataMap[key] = { date: key, correct: 0, incorrect: 0 };
        dataMap[key].correct += log.correct;
        dataMap[key].incorrect += log.incorrect;
    });

    return Object.values(dataMap).sort((a, b) => a.date.localeCompare(b.date));
  }, [subjectLogs, timeRange]);

  // --- DIAGNÓSTICO TEXTUAL ---
  const diagnosis = useMemo(() => {
    if (!selectedSubject) return null;
    
    const totalQ = topicStats.reduce((a, b) => a + b.total, 0);
    if (totalQ < 10) return { title: "Dados Insuficientes", text: "Continue resolvendo questões desta matéria para gerar um diagnóstico preciso.", type: "neutral" };

    const criticalTopic = topicStats.find(t => t.total > 3 && t.accuracy < 60);
    const bestTopic = [...topicStats].sort((a,b) => b.accuracy - a.accuracy).find(t => t.total > 3 && t.accuracy > 80);
    
    if (criticalTopic) {
        return {
            title: "Alerta de Conteúdo",
            text: `Sua média em "${criticalTopic.name}" é de apenas ${criticalTopic.accuracy.toFixed(0)}%. Pare de fazer questões aleatórias e revise a teoria deste tópico urgentemente.`,
            type: "danger"
        };
    }
    
    if (bestTopic && !criticalTopic) {
        return {
            title: "Excelente Domínio",
            text: `Você domina "${bestTopic.name}" (${bestTopic.accuracy.toFixed(0)}%). Considere diminuir a frequência de revisão deste tópico e focar em outras matérias.`,
            type: "success"
        };
    }

    return {
        title: "Desempenho Estável",
        text: "Seu desempenho está equilibrado. Aumente a dificuldade das questões para encontrar novos pontos de melhoria.",
        type: "info"
    };
  }, [topicStats, selectedSubject]);

  // --- CORES ---
  const getAccColor = (acc: number) => {
    if (acc >= 80) return isLight ? 'text-emerald-600 bg-emerald-100 border-emerald-200' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (acc >= 60) return isLight ? 'text-yellow-600 bg-yellow-100 border-yellow-200' : 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
    return isLight ? 'text-rose-600 bg-rose-100 border-rose-200' : 'text-rose-400 bg-rose-500/10 border-rose-500/20';
  };

  const getBarColor = (acc: number) => {
    if (acc >= 80) return '#10b981';
    if (acc >= 60) return '#eab308';
    return '#f43f5e';
  };

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col gap-6 animate-fade-in">
      
      {/* --- HEADER --- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div className="flex items-center gap-3">
          {selectedSubject ? (
            <button 
                onClick={() => setSelectedSubject(null)}
                className={`p-3 rounded-2xl transition-all hover:scale-105 shadow-lg ${isLight ? 'bg-white text-zinc-600' : 'bg-zinc-800 text-white'}`}
            >
                <ArrowLeft size={24} />
            </button>
          ) : (
            <div className={`p-3 rounded-2xl shadow-lg ${isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-${primaryColor}-600/20`}`}>
              <Crosshair size={24} />
            </div>
          )}
          <div>
            <h1 className={`text-3xl font-black ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {selectedSubject || 'Inteligência de Questões'}
            </h1>
            {!selectedSubject && <p className={`${isLight ? 'text-slate-500' : 'text-zinc-500'} font-medium`}>Análise de precisão e pontos cegos.</p>}
          </div>
        </div>

        {/* TIME FILTER */}
        <div className={`flex p-1 rounded-2xl border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`}>
            {(['7d', '30d', 'year', 'all'] as TimeRange[]).map((range) => (
                <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                        timeRange === range 
                            ? (isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white shadow-lg`)
                            : (isLight ? 'text-zinc-400 hover:text-zinc-600' : 'text-zinc-500 hover:text-zinc-300')
                    }`}
                >
                    {range === '7d' ? '7 Dias' : range === '30d' ? '30 Dias' : range === 'year' ? 'Ano' : 'Tudo'}
                </button>
            ))}
        </div>
      </div>

      {/* --- CONTENT GRID --- */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0 overflow-hidden">
        
        {/* LEFT COLUMN: LISTA DE MATÉRIAS (Navigation) */}
        <div className={`lg:col-span-4 flex flex-col gap-4 overflow-hidden rounded-[2.5rem] border shadow-2xl ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
            <div className={`p-6 border-b shrink-0 flex items-center justify-between ${isLight ? 'border-zinc-100' : 'border-zinc-800'}`}>
                <h3 className={`font-black uppercase tracking-widest text-xs flex items-center gap-2 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                    <Filter size={14} /> Matérias por Risco
                </h3>
                <span className="text-[10px] bg-zinc-500/10 px-2 py-1 rounded text-zinc-500 font-bold">
                    {subjectStats.length} encontradas
                </span>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
                {subjectStats.map(sub => {
                    const isSelected = sub.name === selectedSubject;
                    const isCritical = sub.accuracy < 60 && sub.total > 10;
                    
                    return (
                        <button
                            key={sub.name}
                            onClick={() => setSelectedSubject(sub.name)}
                            className={`w-full p-4 rounded-2xl border transition-all text-left group relative overflow-hidden ${
                                isSelected 
                                    ? (isLight ? `bg-${primaryColor}-50 border-${primaryColor}-200` : `bg-${primaryColor}-900/20 border-${primaryColor}-500/50`) 
                                    : (isLight ? 'bg-zinc-50 hover:bg-white hover:shadow-md border-zinc-100' : 'bg-zinc-900/30 hover:bg-zinc-900 border-zinc-800')
                            }`}
                        >
                            {isCritical && (
                                <div className="absolute right-0 top-0 p-2 opacity-50">
                                    <AlertTriangle size={16} className="text-rose-500" />
                                </div>
                            )}
                            <div className="flex justify-between items-center mb-2 relative z-10">
                                <span className={`font-bold text-sm ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>{sub.name}</span>
                                <span className={`text-xs font-black font-mono ${
                                    sub.accuracy >= 80 ? 'text-emerald-500' : (sub.accuracy < 60 ? 'text-rose-500' : 'text-amber-500')
                                }`}>
                                    {sub.accuracy.toFixed(0)}%
                                </span>
                            </div>
                            
                            <div className={`w-full h-1.5 rounded-full overflow-hidden relative z-10 ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}>
                                <div 
                                    className={`h-full rounded-full ${
                                        sub.accuracy >= 80 ? 'bg-emerald-500' : (sub.accuracy < 60 ? 'bg-rose-500' : 'bg-amber-500')
                                    }`}
                                    style={{ width: `${sub.accuracy}%` }}
                                />
                            </div>
                            <div className="mt-2 flex justify-between items-center text-[10px] font-bold text-zinc-500 relative z-10">
                                <span>{sub.total} Questões</span>
                                {isSelected && <span className={`text-${primaryColor}-500`}>Selecionado</span>}
                            </div>
                        </button>
                    );
                })}
                {subjectStats.length === 0 && (
                    <div className="text-center py-10 opacity-40">
                        <BarChart3 size={32} className="mx-auto mb-2" />
                        <p className="text-xs font-bold uppercase">Sem dados no período</p>
                    </div>
                )}
            </div>
        </div>

        {/* RIGHT COLUMN: DETAIL OR OVERVIEW */}
        <div className="lg:col-span-8 flex flex-col gap-6 overflow-hidden min-h-0">
            
            {/* VIEW MODE: GLOBAL OVERVIEW */}
            {!selectedSubject && (
                <>
                    {/* SCATTER PLOT */}
                    <div className={`flex-1 p-6 rounded-[2.5rem] border shadow-2xl relative overflow-hidden flex flex-col ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                        <div className="flex justify-between items-start mb-4 z-10 relative">
                            <div>
                                <h3 className={`font-black uppercase tracking-widest text-xs flex items-center gap-2 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                                    <Microscope size={16} /> Matriz de Desempenho Global
                                </h3>
                                <p className={`text-[10px] mt-1 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                                    Clique em uma bolha para ver detalhes da matéria.
                                </p>
                            </div>
                        </div>
                        
                        <div className="flex-1 w-full min-h-0 relative z-10">
                            <ResponsiveContainer width="100%" height="100%">
                                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }} onClick={(e) => {
                                    if (e && e.activePayload && e.activePayload[0]) {
                                        setSelectedSubject(e.activePayload[0].payload.name);
                                    }
                                }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={isLight ? "#f4f4f5" : "#27272a"} />
                                    <XAxis type="number" dataKey="x" name="Volume" unit="q" stroke={isLight ? "#a1a1aa" : "#52525b"} fontSize={10} tickLine={false} axisLine={false} />
                                    <YAxis type="number" dataKey="y" name="Precisão" unit="%" domain={[0, 100]} stroke={isLight ? "#a1a1aa" : "#52525b"} fontSize={10} tickLine={false} axisLine={false} />
                                    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => {
                                        if (active && payload && payload.length) {
                                            const data = payload[0].payload;
                                            return (
                                                <div className={`p-3 rounded-xl shadow-xl text-xs font-bold ${isLight ? 'bg-white text-zinc-800' : 'bg-zinc-900 text-white'}`}>
                                                    <p className={`mb-1 text-${primaryColor}-500 font-black uppercase`}>{data.name}</p>
                                                    <p>Precisão: {data.y.toFixed(1)}%</p>
                                                    <p>Volume: {data.x} questões</p>
                                                    <p className="mt-2 text-[9px] opacity-60">Clique para abrir detalhes</p>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }} />
                                    <ReferenceLine y={80} stroke="#10b981" strokeDasharray="3 3" />
                                    <ReferenceLine x={50} stroke="#6366f1" strokeDasharray="3 3" />
                                    <Scatter name="Matérias" data={scatterData} fill="#8884d8" cursor="pointer">
                                        {scatterData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.y >= 80 ? '#10b981' : (entry.y < 60 ? '#f43f5e' : '#f59e0b')} />
                                        ))}
                                    </Scatter>
                                </ScatterChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* EVOLUTION CHART (Small) */}
                    <div className={`h-48 p-6 rounded-[2.5rem] border shadow-lg ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                        <h3 className={`font-black uppercase tracking-widest text-xs mb-4 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>Evolução Geral</h3>
                        <div className="w-full h-full pb-6">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={evolutionData}>
                                    <defs>
                                        <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={primaryColor === 'indigo' ? '#6366f1' : '#10b981'} stopOpacity={0.3}/>
                                            <stop offset="95%" stopColor={primaryColor === 'indigo' ? '#6366f1' : '#10b981'} stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="date" hide />
                                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', background: isLight ? '#fff' : '#18181b', color: isLight ? '#000' : '#fff' }} />
                                    <Area type="monotone" dataKey="correct" stroke={primaryColor === 'indigo' ? '#6366f1' : '#10b981'} fill="url(#gradTotal)" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </>
            )}

            {/* VIEW MODE: SUBJECT DETAIL */}
            {selectedSubject && (
                <div className="flex flex-col gap-6 h-full overflow-hidden animate-slide-in">
                    
                    {/* DIAGNOSTIC CARD */}
                    {diagnosis && (
                        <div className={`p-6 rounded-[2rem] border shadow-lg shrink-0 flex items-start gap-4 ${
                            diagnosis.type === 'danger' ? (isLight ? 'bg-rose-50 border-rose-100' : 'bg-rose-900/20 border-rose-900/50') :
                            diagnosis.type === 'success' ? (isLight ? 'bg-emerald-50 border-emerald-100' : 'bg-emerald-900/20 border-emerald-900/50') :
                            (isLight ? 'bg-blue-50 border-blue-100' : 'bg-blue-900/20 border-blue-900/50')
                        }`}>
                            <div className={`p-3 rounded-xl shrink-0 ${
                                diagnosis.type === 'danger' ? 'bg-rose-500 text-white' :
                                diagnosis.type === 'success' ? 'bg-emerald-500 text-white' :
                                'bg-blue-500 text-white'
                            }`}>
                                <BrainCircuit size={24} />
                            </div>
                            <div>
                                <h3 className={`text-sm font-black uppercase tracking-widest mb-1 ${
                                    diagnosis.type === 'danger' ? 'text-rose-600' :
                                    diagnosis.type === 'success' ? 'text-emerald-600' :
                                    'text-blue-600'
                                }`}>{diagnosis.title}</h3>
                                <p className={`text-sm font-medium leading-relaxed ${isLight ? 'text-slate-700' : 'text-zinc-200'}`}>
                                    {diagnosis.text}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* TOPIC BREAKDOWN (SCROLLABLE) */}
                    <div className={`flex-1 rounded-[2.5rem] border shadow-xl overflow-hidden flex flex-col ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                        <div className={`p-6 border-b shrink-0 ${isLight ? 'border-zinc-100' : 'border-zinc-800'}`}>
                            <h3 className={`font-black uppercase tracking-widest text-xs flex items-center gap-2 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                                <Target size={14} /> Detalhamento por Tópico
                            </h3>
                        </div>
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {topicStats.map(topic => (
                                    <div key={topic.name} className={`p-4 rounded-2xl border transition-all hover:scale-[1.01] ${isLight ? 'bg-zinc-50 border-zinc-100' : 'bg-zinc-900/30 border-zinc-800'}`}>
                                        <div className="flex justify-between items-start mb-3">
                                            <h4 className={`text-xs font-bold leading-tight ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>{topic.name}</h4>
                                            <span className={`text-[10px] font-black px-2 py-1 rounded border ${getAccColor(topic.accuracy)}`}>
                                                {topic.accuracy.toFixed(0)}%
                                            </span>
                                        </div>
                                        
                                        {/* Progress Bar Segmented */}
                                        <div className="flex h-1.5 w-full rounded-full overflow-hidden gap-0.5 bg-zinc-500/10">
                                            <div style={{ width: `${topic.accuracy}%`, backgroundColor: getBarColor(topic.accuracy) }} />
                                        </div>
                                        
                                        <div className="mt-3 flex justify-between items-center text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
                                            <span>{topic.correct} Acertos</span>
                                            <span>{topic.incorrect} Erros</span>
                                        </div>
                                    </div>
                                ))}
                                {topicStats.length === 0 && (
                                    <div className="col-span-full text-center py-10 opacity-40">
                                        <p className="text-xs font-bold">Sem dados de tópicos para esta matéria.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* EVOLUTION CHART FOR SUBJECT */}
                    <div className={`h-40 p-5 rounded-[2rem] border shadow-lg shrink-0 ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                        <h3 className={`font-black uppercase tracking-widest text-[10px] mb-2 ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Evolução em {selectedSubject}</h3>
                        <div className="w-full h-full pb-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={evolutionData}>
                                    <XAxis dataKey="date" hide />
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', background: isLight ? '#fff' : '#18181b', fontSize: '10px' }} />
                                    <Area type="monotone" dataKey="correct" stroke="#10b981" fill="#10b981" fillOpacity={0.1} strokeWidth={2} />
                                    <Area type="monotone" dataKey="incorrect" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.1} strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                </div>
            )}

        </div>

      </div>
    </div>
  );
};

export default React.memo(QuestionsView);
