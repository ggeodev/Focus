import React, { useEffect, useMemo, useState } from 'react';
import {
  Play, Layers, RotateCcw, Target, CheckCircle2, Clock, Crosshair, Plus, Check, ChevronDown, ChevronRight, ListTodo,
  NotebookPen, ChevronsDownUp, ChevronsUpDown, Undo2, Repeat,
} from 'lucide-react';
import { AppState, Tab, UserSettings } from '../types';
import { buildTodayPlan, PlanItem, PlanSection, SectionId } from '../services/dailyPlan';
import { formatTimeShort } from '../utils';
import { daysUntil } from '../services/appearance';
import { formatMinutes } from '../services/cycle';
import Avatar from './Avatar';

interface TodayViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
  primaryColor: string;
  isMinimalist?: boolean;
  onNavigate: (tab: Tab) => void;
  onStartBlock: (blockId: string) => void;
  onStartStudy: (subject: string, topic?: string) => void;
  onAddRevision: (subject: string, topic: string) => void;
  onToggleBlock: (blockId: string) => void;
  onToggleLesson: (lessonId: string) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onQuickNote?: () => void;
}

const COLLAPSED_ROWS = 5;
const SECTION_ICON: Record<SectionId, React.ComponentType<any>> = {
  blocks: Clock, planner: ListTodo, revisions: RotateCcw, flashcards: Layers, weak: Crosshair,
};

const TodayView: React.FC<TodayViewProps> = ({
  state, theme, t, primaryColor, isMinimalist, onNavigate, onStartBlock, onStartStudy, onAddRevision,
  onToggleBlock, onToggleLesson, onUpdateSettings, onQuickNote,
}) => {
  const isLight = theme === 'light';

  // Atualiza a cada minuto para os avisos "Agora" / "em 10 min" acompanharem o relógio.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const [showAll, setShowAll] = useState<Record<string, boolean>>({});          // seção com muitos itens
  const [reveal, setReveal] = useState<Record<string, boolean>>({});            // seção concluída: ver os itens

  const plan = useMemo(
    () => buildTodayPlan(state, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now, state.studyBlocks, state.detailedSchedule, state.weeklyLessons, state.revisoes, state.flashcards,
     state.questionLogs, state.subjects, state.hiddenSubjects, state.logs, state.goals, state.metasSemanais, state.studyCycle, state.topics, state.topicMetadata, state.settings.cycleEnabled]
  );

  const collapsedMap = state.settings.todayCollapsed || {};
  const toggleCollapse = (id: SectionId) => onUpdateSettings({ todayCollapsed: { ...collapsedMap, [id]: !collapsedMap[id] } });
  const allCollapsed = plan.sections.length > 0 && plan.sections.every(s => collapsedMap[s.id]);
  const setAllCollapsed = (value: boolean) =>
    onUpdateSettings({ todayCollapsed: Object.fromEntries(plan.sections.map(s => [s.id, value])) });

  const card = isMinimalist
    ? `p-6 border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `p-6 md:p-8 rounded-[2.5rem] border ${isLight ? 'bg-white border-zinc-100 shadow-lg shadow-zinc-200/40' : 'glass-panel'}`;
  const accent = isMinimalist
    ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
    : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  const ghost = isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const rowBg = isLight ? 'bg-zinc-50' : 'bg-white/5';

  const dateLabel = now.toLocaleDateString(t?.locale || 'pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateTitle = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);
  const goal = state.settings.goal;
  const goalLeft = daysUntil(goal?.date, now);

  const total = plan.pending + plan.done;
  const nextBlock = plan.blocks[0];
  const nothingPending = plan.pending === 0;

  const badgeClass = (tone: 'late' | 'now' | 'info') =>
    tone === 'late' ? 'bg-rose-500/15 text-rose-500'
    : tone === 'now' ? 'bg-emerald-500/15 text-emerald-500'
    : (isLight ? 'bg-zinc-200 text-zinc-600' : 'bg-zinc-700/60 text-zinc-300');

  const btn = (label: string, onClick: () => void, primary = false, icon?: React.ReactNode, aria?: string) => (
    <button
      onClick={onClick}
      aria-label={aria}
      className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        isMinimalist ? '' : 'rounded-xl'
      } ${primary ? accent : ghost}`}
    >
      {icon}{label}
    </button>
  );

  const iconBtn = (label: string, onClick: () => void, icon: React.ReactNode) => (
    <button
      onClick={onClick} aria-label={label} title={label}
      className={`shrink-0 p-2 transition-all active:scale-95 focus:outline-none focus-visible:ring-2 ${isMinimalist ? '' : 'rounded-xl'} ${ghost}`}
    >{icon}</button>
  );

  /* ---------- uma linha do plano ---------- */
  const renderRow = (item: PlanItem) => {
    const lead = item.done
      ? <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
      : <span className="w-2.5 h-2.5 rounded-full shrink-0 ml-1.5 mr-0.5" style={{ backgroundColor: (item.subject && state.subjectColors[item.subject]) || '#71717a' }} />;

    let action: React.ReactNode = null;
    if (item.kind === 'block' && item.blockId) {
      action = item.done
        ? iconBtn('Reabrir bloco', () => onToggleBlock(item.blockId!), <Undo2 size={14} />)
        : <div className="flex gap-2">
            {iconBtn('Marcar bloco como concluído', () => onToggleBlock(item.blockId!), <Check size={14} />)}
            {btn('Começar', () => onStartBlock(item.blockId!), false, <Play size={13} />)}
          </div>;
    } else if (item.kind === 'planner' && item.lessonId) {
      action = item.done
        ? iconBtn('Reabrir tarefa', () => onToggleLesson(item.lessonId!), <Undo2 size={14} />)
        : btn('Concluir', () => onToggleLesson(item.lessonId!), false, <Check size={13} />);
    } else if (item.kind === 'revision' && !item.done) {
      action = btn('Revisar', () => onNavigate('revisoes'));
    } else if (item.kind === 'flashcards' && !item.done) {
      action = btn('Revisar', () => onNavigate('flashcards'));
    } else if (item.kind === 'weak') {
      const inRevision = (state.revisoes || []).some(r => r.materia === item.subject && r.assunto === item.topic);
      action = (
        <div className="flex gap-2">
          {!inRevision && btn('Revisar depois', () => onAddRevision(item.subject!, item.topic!), false, <Plus size={13} />)}
          {btn('Estudar', () => onStartStudy(item.subject!, item.topic), true, <Play size={13} />)}
        </div>
      );
    }

    return (
      <li
        key={item.id}
        className={`flex items-center gap-3 p-3 pl-4 transition-opacity ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg} ${item.done ? 'plan-done opacity-60' : ''}`}
      >
        {lead}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`plan-title font-semibold text-sm truncate ${item.done ? muted : strong}`}>{item.title}</span>
            {item.badge && (
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass(item.badge.tone)}`}>{item.badge.text}</span>
            )}
          </div>
          {(item.timeLabel || item.subtitle) && (
            <p className={`text-xs mt-0.5 truncate ${muted}`}>{[item.timeLabel, item.subtitle].filter(Boolean).join('  ·  ')}</p>
          )}
        </div>
        {action}
      </li>
    );
  };

  /* ---------- uma seção (recolhível) ---------- */
  const renderSection = (s: PlanSection) => {
    const collapsed = !!collapsedMap[s.id];
    const Icon = SECTION_ICON[s.id];
    const bodyId = `plan-section-${s.id}`;
    const limit = s.id === 'revisions' || s.id === 'planner' ? COLLAPSED_ROWS : 99;
    const expanded = !!showAll[s.id];
    const shown = s.complete || expanded ? s.items : s.items.slice(0, limit);
    const hidden = s.items.length - shown.length;
    const summary = s.id === 'weak' ? '' : `${s.done} de ${s.items.length} concluídos`;

    return (
      <section key={s.id} className={card} aria-labelledby={`${bodyId}-title`}>
        <button
          onClick={() => toggleCollapse(s.id)}
          aria-expanded={!collapsed} aria-controls={bodyId}
          className="w-full flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 rounded-lg"
        >
          <span className={muted}>{collapsed ? <ChevronRight size={18} /> : <ChevronDown size={18} />}</span>
          <span className={muted}><Icon size={18} /></span>
          <h2 id={`${bodyId}-title`} className={`font-display text-lg font-bold ${strong}`}>{s.title}</h2>
          {s.complete && <CheckCircle2 size={16} className="text-emerald-500" aria-label="Tudo concluído" />}
          <span className={`ml-auto text-xs font-semibold ${muted}`}>{summary || `${s.items.length}`}</span>
        </button>

        {!collapsed && (
          <div id={bodyId} className="mt-4">
            {s.id === 'weak' && <p className={`text-xs -mt-1 mb-3 ${muted}`}>Tópicos com mais erros recentes nas suas questões.</p>}

            {s.complete && !reveal[s.id] ? (
              <div className={`flex items-center justify-between gap-3 p-3 pl-4 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg}`}>
                <span className="flex items-center gap-2 text-sm font-semibold text-emerald-500"><Check size={16} strokeWidth={3} /> Tudo concluído por hoje ({s.items.length})</span>
                <button onClick={() => setReveal(r => ({ ...r, [s.id]: true }))} className={`text-xs font-semibold underline-offset-4 hover:underline ${muted}`}>Ver itens</button>
              </div>
            ) : (
              <>
                <ul className="space-y-2">{shown.map(renderRow)}</ul>
                {s.complete && (
                  <button onClick={() => setReveal(r => ({ ...r, [s.id]: false }))} className={`mt-3 text-xs font-semibold underline-offset-4 hover:underline ${muted}`}>Ocultar itens concluídos</button>
                )}
                {!s.complete && s.items.length > limit && (
                  <button onClick={() => setShowAll(a => ({ ...a, [s.id]: !a[s.id] }))} className={`mt-3 text-xs font-semibold underline-offset-4 hover:underline ${muted}`}>
                    {expanded ? 'Mostrar menos' : `Mostrar mais ${hidden}`}
                  </button>
                )}
                {s.id === 'weak' && (
                  <button onClick={() => onNavigate('fraquezas')} className={`mt-3 block text-xs font-semibold underline-offset-4 hover:underline ${muted}`}>Ver mapa de fraquezas completo</button>
                )}
              </>
            )}
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Resumo do dia */}
      <section className={card}>
        <div className="flex items-start gap-4">
          <Avatar src={state.settings.avatar} name={state.settings.username} size={56} ring />
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-medium ${muted}`}>Plano de hoje</p>
            <h1 className={`font-display text-3xl md:text-4xl font-black tracking-tight mt-1 ${strong}`}>{dateTitle}</h1>
            {goal?.text && (
              <p className={`text-sm font-semibold mt-2 flex items-center gap-2 flex-wrap ${muted}`}>
                <Target size={14} className="shrink-0" />
                <span className="truncate">{goal.text}</span>
                {goalLeft !== null && (
                  <span className={`px-2 py-0.5 rounded-full text-[11px] ${isLight ? 'bg-zinc-100' : 'bg-white/10'}`}>
                    {goalLeft > 0 ? `faltam ${goalLeft} ${goalLeft === 1 ? 'dia' : 'dias'}` : goalLeft === 0 ? 'é hoje' : `há ${-goalLeft} dias`}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-4">
            <p className={`text-sm font-semibold ${strong}`}>
              {total === 0 ? 'Nada agendado para hoje' : `${plan.done} de ${total} ${total === 1 ? 'item concluído' : 'itens concluídos'}`}
            </p>
            <p className={`text-xs ${muted}`}>
              <Clock size={12} className="inline -mt-0.5 mr-1" />
              {plan.studiedSecondsToday > 0 ? `${formatTimeShort(plan.studiedSecondsToday)} estudados hoje` : 'Nenhum estudo registrado hoje'}
            </p>
          </div>
          <div
            className={`mt-2 h-2 w-full overflow-hidden ${isMinimalist ? '' : 'rounded-full'} ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`}
            role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={plan.progress} aria-label="Progresso do dia"
          >
            <div
              className={`h-full transition-all duration-500 ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-emerald-500'} ${isMinimalist ? '' : 'rounded-full'}`}
              style={{ width: `${plan.progress}%` }}
            />
          </div>
          {plan.edital && (
            <p className={`text-xs mt-3 ${muted}`}>
              <ListTodo size={12} className="inline -mt-0.5 mr-1" />
              Edital: {plan.edital.percent}% concluído ({plan.edital.done} de {plan.edital.total} tópicos)
            </p>
          )}
          {plan.weekly.isConfigured && (
            <p className={`text-xs mt-3 ${muted}`}>
              <Target size={12} className="inline -mt-0.5 mr-1" />
              Meta da semana: {plan.weekly.details} ({Math.round(plan.weekly.progressPercent)}%)
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {!nothingPending && (
            nextBlock?.blockId
              ? btn(`Começar ${nextBlock.title}`, () => onStartBlock(nextBlock.blockId!), true, <Play size={14} />)
              : plan.revisions.length > 0
                ? btn('Fazer revisões', () => onNavigate('revisoes'), true, <RotateCcw size={14} />)
                : plan.flashcards.length > 0
                  ? btn('Revisar flashcards', () => onNavigate('flashcards'), true, <Layers size={14} />)
                  : null
          )}
          {onQuickNote && btn('Nota rápida', onQuickNote, false, <NotebookPen size={14} />)}
          {plan.sections.length > 0 && (
            <button
              onClick={() => setAllCollapsed(!allCollapsed)}
              className={`ml-auto inline-flex items-center gap-1.5 text-xs font-semibold ${muted} hover:underline underline-offset-4`}
            >
              {allCollapsed ? <ChevronsUpDown size={14} /> : <ChevronsDownUp size={14} />}
              {allCollapsed ? 'Expandir tudo' : 'Recolher tudo'}
            </button>
          )}
        </div>
      </section>

      {/* Ciclo de estudos (se configurado) */}
      {plan.cycle && (
        <section className={`${card} !py-5 flex items-center gap-4`} aria-label="Ciclo de estudos">
          <span className={muted}><Repeat size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-medium ${muted}`}>Ciclo de estudos · volta {plan.cycle.lap} · {plan.cycle.percent}%</p>
            <p className={`font-display text-lg font-bold truncate ${strong}`}>Próxima: {plan.cycle.subject}</p>
            <p className={`text-xs ${muted}`}>Faltam {formatMinutes(plan.cycle.remainingMin)} nesta matéria</p>
          </div>
          {btn('Estudar', () => onStartStudy(plan.cycle!.subject), true, <Play size={13} />)}
        </section>
      )}

      {/* Seções */}
      {plan.sections.map(renderSection)}

      {/* Nada pendente */}
      {nothingPending && (
        <section className={`${card} text-center`}>
          <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
          <h2 className={`font-display text-xl font-bold mt-3 ${strong}`}>
            {plan.done > 0 ? 'Tudo em dia por hoje' : 'Nada pendente por enquanto'}
          </h2>
          <p className={`text-sm mt-1 max-w-md mx-auto ${muted}`}>
            {plan.done > 0
              ? 'Você concluiu o que estava previsto. Dá para registrar mais uma sessão ou reforçar um tópico fraco.'
              : 'Adicione blocos no cronograma, tarefas no planejador ou crie revisões nos tópicos para o plano do dia se montar sozinho.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {btn('Abrir o timer', () => onNavigate('focus'), true, <Play size={14} />)}
            {btn('Ver cronograma', () => onNavigate('cronograma'))}
          </div>
        </section>
      )}
    </div>
  );
};

export default React.memo(TodayView);
