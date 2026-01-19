
import React, { useState } from 'react';
import { Rocket, Target, Zap, Map, Crosshair, Repeat, MessageSquare, Save, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { AppState, UltraProject, UltraPlan, UltraWeeklyLog } from '../types';
import { aiService } from '../services/aiService';

interface UltralearningViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
}

const UltralearningView: React.FC<UltralearningViewProps> = ({ state, updateState, theme, t }) => {
  const isLight = theme === 'light';
  const primaryColor = state.settings.primaryColor || 'indigo';
  const project = state.ultraProject;

  // Creation State
  const [mission, setMission] = useState('');
  const [months, setMonths] = useState<number>(6);
  const [isGenerating, setIsGenerating] = useState(false);

  // Weekly Log State
  const [weeklyReport, setWeeklyReport] = useState('');
  const [isSubmittingLog, setIsSubmittingLog] = useState(false);
  const [activeTab, setActiveTab] = useState<'map' | 'drills' | 'direct' | 'feedback'>('map');

  const handleCreateProject = async () => {
    if (!mission.trim()) return;
    setIsGenerating(true);
    try {
      const plan = await aiService.generateUltraPlan(mission, months);
      const newProject: UltraProject = {
        id: Date.now().toString(),
        mission,
        months,
        startDate: new Date().toISOString(),
        status: 'active',
        plan,
        logs: []
      };
      updateState(prev => ({ ...prev, ultraProject: newProject }));
    } catch (error) {
      alert("Erro ao gerar plano. Tente novamente.");
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitLog = async () => {
    if (!project || !weeklyReport.trim()) return;
    setIsSubmittingLog(true);
    try {
      const feedback = await aiService.analyzeUltraProgress(project, weeklyReport);
      const newLog: UltraWeeklyLog = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        content: weeklyReport,
        feedback,
        rating: 5 // Default for now
      };
      
      updateState(prev => prev.ultraProject ? ({
        ...prev,
        ultraProject: {
          ...prev.ultraProject,
          logs: [newLog, ...prev.ultraProject.logs]
        }
      }) : prev);
      
      setWeeklyReport('');
      alert("Feedback recebido! Verifique a aba de Feedback.");
      setActiveTab('feedback');
    } catch (error) {
      alert("Erro ao processar feedback.");
    } finally {
      setIsSubmittingLog(false);
    }
  };

  const handleDeleteProject = () => {
    if (confirm("Tem certeza? Todo o progresso do Ultra-aprendizado será perdido.")) {
      updateState(prev => ({ ...prev, ultraProject: null }));
    }
  };

  // --- RENDER: ONBOARDING ---
  if (!project) {
    return (
      <div className="max-w-3xl mx-auto py-10 px-4 animate-fade-in text-center">
        <div className="mb-12">
          <div className={`w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-6 bg-gradient-to-br from-${primaryColor}-600 to-purple-600 shadow-[0_0_40px_rgba(79,70,229,0.3)]`}>
            <Rocket size={48} className="text-white" />
          </div>
          <h1 className={`text-4xl md:text-5xl font-black mb-4 ${isLight ? 'text-slate-900' : 'text-white'}`}>
            Ultra-aprendizagem
          </h1>
          <p className={`text-lg md:text-xl font-medium max-w-xl mx-auto ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
            Defina uma missão impossível. A IA criará um protocolo de elite para você dominá-la em tempo recorde.
          </p>
        </div>

        <div className={`p-8 md:p-12 rounded-[3rem] border shadow-2xl relative overflow-hidden ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
          {isGenerating ? (
            <div className="py-20 flex flex-col items-center gap-6 animate-pulse">
              <Loader2 className={`animate-spin text-${primaryColor}-500`} size={64} />
              <div className="space-y-2">
                <p className={`font-black text-xl uppercase tracking-widest ${isLight ? 'text-slate-800' : 'text-white'}`}>Construindo Currículo...</p>
                <p className={`text-sm font-bold ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>Analisando princípios de Metalearning e Directness</p>
              </div>
            </div>
          ) : (
            <div className="space-y-8 relative z-10">
              <div className="text-left space-y-2">
                <label className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Sua Missão</label>
                <input 
                  value={mission}
                  onChange={(e) => setMission(e.target.value)}
                  placeholder="Ex: Falar Mandarim fluente, Passar no Google, Aprender Guitarra..."
                  className={`w-full p-6 rounded-2xl text-xl md:text-2xl font-bold outline-none border transition-all ${
                    isLight 
                      ? `bg-zinc-50 border-zinc-200 text-slate-900 focus:border-${primaryColor}-500` 
                      : `bg-zinc-900/50 border-zinc-800 text-white focus:border-${primaryColor}-500`
                  }`}
                />
              </div>

              <div className="text-left space-y-2">
                <label className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>Tempo de Imersão (Meses)</label>
                <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
                  {[1, 3, 6, 9, 12].map(m => (
                    <button
                      key={m}
                      onClick={() => setMonths(m)}
                      className={`px-6 py-4 rounded-2xl font-black text-lg transition-all border ${
                        months === m 
                          ? `bg-${primaryColor}-600 text-white border-${primaryColor}-600 shadow-lg scale-105` 
                          : (isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-400 hover:bg-zinc-100' : 'bg-zinc-900 border-zinc-800 text-zinc-600 hover:bg-zinc-800')
                      }`}
                    >
                      {m} Meses
                    </button>
                  ))}
                </div>
              </div>

              <button 
                onClick={handleCreateProject}
                disabled={!mission.trim()}
                className={`w-full py-6 rounded-2xl bg-${primaryColor}-600 text-white font-black text-lg uppercase tracking-widest shadow-xl shadow-${primaryColor}-600/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Gerar Protocolo
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- RENDER: DASHBOARD ---
  const startDate = new Date(project.startDate);
  const endDate = new Date(startDate);
  endDate.setMonth(endDate.getMonth() + project.months);
  
  const today = new Date();
  const totalDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
  const daysPassed = (today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
  const progressPercent = Math.min(100, Math.max(0, (daysPassed / totalDays) * 100));

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-20 px-4">
      {/* Header */}
      <div className={`p-8 md:p-10 rounded-[3rem] border relative overflow-hidden ${
        isLight ? 'bg-white border-zinc-200 shadow-xl' : 'bg-zinc-950 border-zinc-800 shadow-2xl'
      }`}>
        <div className={`absolute top-0 right-0 p-10 opacity-5 text-${primaryColor}-500`}>
          <Target size={200} />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start gap-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-900 text-zinc-400'}`}>
                Projeto Ativo
              </div>
              <span className={`text-xs font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>
                Início: {startDate.toLocaleDateString()}
              </span>
            </div>
            <h1 className={`text-3xl md:text-5xl font-black mb-4 leading-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {project.mission}
            </h1>
            <div className="max-w-xl">
              <div className="flex justify-between text-xs font-bold uppercase tracking-widest mb-2 text-zinc-500">
                <span>Progresso Temporal</span>
                <span>{progressPercent.toFixed(1)}%</span>
              </div>
              <div className={`h-3 w-full rounded-full overflow-hidden ${isLight ? 'bg-zinc-100' : 'bg-zinc-900'}`}>
                <div className={`h-full bg-${primaryColor}-600 transition-all duration-1000`} style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </div>
          
          <button 
            onClick={handleDeleteProject}
            className={`p-3 rounded-xl border transition-all ${isLight ? 'border-zinc-200 text-zinc-400 hover:text-red-500 hover:bg-red-50' : 'border-zinc-800 text-zinc-600 hover:text-red-500 hover:bg-red-900/10'}`}
            title="Abortar Missão"
          >
            <AlertTriangle size={20} />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
        {[
          { id: 'map', label: 'Mapa (Metalearning)', icon: Map },
          { id: 'drills', label: 'Drills (Prática)', icon: Zap },
          { id: 'direct', label: 'Direto ao Ponto', icon: Crosshair },
          { id: 'feedback', label: 'Feedback Loop', icon: Repeat },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? `bg-${primaryColor}-600 text-white shadow-lg` 
                : (isLight ? 'bg-white border border-zinc-200 text-zinc-500 hover:bg-zinc-50' : 'bg-zinc-900 border border-zinc-800 text-zinc-500 hover:bg-zinc-800')
            }`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="min-h-[400px]">
        {activeTab === 'map' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-slide-in">
            <div className={`md:col-span-2 p-8 rounded-[2.5rem] border ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
              <h3 className={`text-xl font-black mb-6 ${isLight ? 'text-slate-900' : 'text-white'}`}>O Território</h3>
              <p className={`text-base leading-relaxed whitespace-pre-line ${isLight ? 'text-slate-600' : 'text-zinc-300'}`}>
                {project.plan.metalearningMap}
              </p>
            </div>
            <div className={`p-8 rounded-[2.5rem] border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/30 border-zinc-800'}`}>
              <h3 className={`text-lg font-black mb-6 ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>Syllabus</h3>
              <div className="space-y-4">
                {project.plan.syllabus.map((topic, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className={`mt-1 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${isLight ? `bg-${primaryColor}-100 text-${primaryColor}-600` : `bg-${primaryColor}-900/50 text-${primaryColor}-400`}`}>
                      {idx + 1}
                    </div>
                    <p className={`text-sm font-bold ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>{topic}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'drills' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-slide-in">
            {project.plan.drills.map((drill, idx) => (
              <div key={idx} className={`p-8 rounded-[2.5rem] border hover:scale-[1.02] transition-transform ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 ${isLight ? 'bg-amber-100 text-amber-600' : 'bg-amber-900/20 text-amber-500'}`}>
                  <Zap size={24} />
                </div>
                <h3 className={`text-xl font-black mb-3 ${isLight ? 'text-slate-900' : 'text-white'}`}>{drill.title}</h3>
                <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>{drill.description}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'direct' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-slide-in">
            {project.plan.directness.map((task, idx) => (
              <div key={idx} className={`p-8 rounded-[2.5rem] border hover:scale-[1.02] transition-transform ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 ${isLight ? 'bg-emerald-100 text-emerald-600' : 'bg-emerald-900/20 text-emerald-500'}`}>
                  <Crosshair size={24} />
                </div>
                <h3 className={`text-xl font-black mb-3 ${isLight ? 'text-slate-900' : 'text-white'}`}>{task.title}</h3>
                <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>{task.description}</p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'feedback' && (
          <div className="space-y-8 animate-slide-in">
            {/* Input Area */}
            <div className={`p-8 rounded-[2.5rem] border ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
              <h3 className={`text-xl font-black mb-2 flex items-center gap-2 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                <MessageSquare size={24} className={`text-${primaryColor}-500`} /> Relatório Semanal (Sábado)
              </h3>
              <p className={`text-sm mb-6 ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
                O que você aprendeu? Onde travou? A honestidade brutal é essencial.
              </p>
              
              <textarea 
                value={weeklyReport}
                onChange={(e) => setWeeklyReport(e.target.value)}
                placeholder="Escreva aqui seu progresso..."
                className={`w-full h-32 p-4 rounded-2xl outline-none resize-none font-medium text-sm mb-4 border ${
                  isLight 
                    ? 'bg-zinc-50 border-zinc-200 text-slate-900 focus:border-indigo-500' 
                    : 'bg-zinc-900 border-zinc-800 text-zinc-200 focus:border-indigo-500'
                }`}
              />
              
              <div className="flex justify-end">
                <button 
                  onClick={handleSubmitLog}
                  disabled={!weeklyReport.trim() || isSubmittingLog}
                  className={`px-8 py-3 rounded-xl bg-${primaryColor}-600 text-white font-black text-xs uppercase tracking-widest shadow-lg hover:bg-${primaryColor}-500 transition-all disabled:opacity-50`}
                >
                  {isSubmittingLog ? 'Enviando...' : 'Enviar para Mentor IA'}
                </button>
              </div>
            </div>

            {/* History Logs */}
            <div className="space-y-6">
              {project.logs.length > 0 && <h4 className={`text-xs font-black uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>Histórico de Feedbacks</h4>}
              
              {project.logs.map(log => (
                <div key={log.id} className={`p-8 rounded-[2.5rem] border flex flex-col gap-6 ${isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e] border-zinc-800'}`}>
                  <div className="flex justify-between items-start border-b border-zinc-500/10 pb-4">
                    <span className={`text-xs font-bold uppercase tracking-widest ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                      {new Date(log.date).toLocaleDateString()}
                    </span>
                    <CheckCircle2 size={18} className="text-emerald-500" />
                  </div>
                  
                  <div>
                    <p className={`text-xs font-black uppercase tracking-widest mb-2 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>Você disse:</p>
                    <p className={`text-sm italic ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>"{log.content}"</p>
                  </div>

                  <div className={`p-6 rounded-2xl ${isLight ? 'bg-indigo-50 text-indigo-900' : 'bg-indigo-900/10 text-indigo-200'}`}>
                    <div className="flex items-center gap-2 mb-2 text-indigo-500">
                      <Zap size={16} />
                      <span className="text-xs font-black uppercase tracking-widest">Mentor IA</span>
                    </div>
                    <p className="text-sm font-medium leading-relaxed whitespace-pre-line">
                      {log.feedback}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UltralearningView;
