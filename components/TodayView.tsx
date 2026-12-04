import React, { useEffect, useMemo, useState } from 'react';
import { Play, Layers, RotateCcw, Target, CheckCircle2, Clock, Crosshair, Plus, Check } from 'lucide-react';
import { AppState, Tab } from '../types';
import { buildTodayPlan, PlanItem } from '../services/dailyPlan';
import { formatTimeShort } from '../utils';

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
}

const REVISIONS_COLLAPSED = 5;

const TodayView: React.FC<TodayViewProps> = ({
  state, theme, t, primaryColor, isMinimalist, onNavigate, onStartBlock, onStartStudy, onAddRevision,
}) => {
  const isLight = theme === 'light';

  // Atualiza a cada minuto para os avisos "Agora" / "em 10 min" acompanharem o relógio.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const [showAllRevisions, setShowAllRevisions] = useState(false);

  const plan = useMemo(
    () => buildTodayPlan(state, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [now, state.studyBlocks, state.detailedSchedule, state.revisoes, state.flashcards,
     state.questionLogs, state.subjects, state.logs, state.goals, state.metasSemanais]
  );

  const card = isMinimalist
    ? `p-6 border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `p-6 md:p-8 rounded-[2.5rem] border ${isLight ? 'bg-white border-zinc-100 shadow-lg shadow-zinc-200/40' : 'glass-panel'}`;
  const accent = isMinimalist
    ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
    : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  const ghost = isLight
    ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
    : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const rowBg = isLight ? 'bg-zinc-50' : 'bg-white/5';

  const dateLabel = now.toLocaleDateString(t?.locale || 'pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateTitle = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);

  const total = plan.pending + plan.done;
  const nextBlock = plan.blocks[0];
  const nothingPending = plan.pending === 0;

  const badgeClass = (tone: 'late' | 'now' | 'info') =>
    tone === 'late' ? 'bg-rose-500/15 text-rose-500'
    : tone === 'now' ? 'bg-emerald-500/15 text-emerald-500'
    : (isLight ? 'bg-zinc-200 text-zinc-600' : 'bg-zinc-700/60 text-zinc-300');

  const dot = (subject?: string) => (
    <span
      className="w-2.5 h-2.5 rounded-full shrink-0"
      style={{ backgroundColor: (subject && state.subjectColors[subject]) || '#71717a' }}
    />
  );

  const renderRow = (item: PlanItem, action: React.ReactNode) => (
    <li key={item.id} className={`flex items-center gap-3 p-3 pl-4 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg}`}>
      {dot(item.subject)}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`font-semibold text-sm truncate ${strong}`}>{item.title}</span>
          {item.badge && (
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeClass(item.badge.tone)}`}>
              {item.badge.text}
            </span>
          )}
        </div>
        {(item.timeLabel || item.subtitle) && (
          <p className={`text-xs mt-0.5 truncate ${muted}`}>
            {[item.timeLabel, item.subtitle].filter(Boolean).join('  ·  ')}
          </p>
        )}
      </div>
      {action}
    </li>
  );

  const btn = (label: string, onClick: () => void, primary = false, icon?: React.ReactNode) => (
    <button
      onClick={onClick}
      className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        isMinimalist ? '' : 'rounded-xl'
      } ${primary ? accent : ghost}`}
    >
      {icon}{label}
    </button>
  );

  const sectionTitle = (icon: React.ReactNode, label: string, count?: number) => (
    <div className="flex items-center gap-2.5 mb-4">
      <span className={muted}>{icon}</span>
      <h2 className={`font-display text-lg font-bold ${strong}`}>{label}</h2>
      {count !== undefined && (
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400'}`}>{count}</span>
      )}
    </div>
  );

  const visibleRevisions = showAllRevisions ? plan.revisions : plan.revisions.slice(0, REVISIONS_COLLAPSED);
  const hiddenRevisions = plan.revisions.length - visibleRevisions.length;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-16">
      {/* Resumo do dia */}
      <section className={card}>
        <p className={`text-sm font-medium ${muted}`}>Plano de hoje</p>
        <h1 className={`font-display text-3xl md:text-4xl font-black tracking-tight mt-1 ${strong}`}>{dateTitle}</h1>

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-4">
            <p className={`text-sm font-semibold ${strong}`}>
              {total === 0
                ? 'Nada agendado para hoje'
                : `${plan.done} de ${total} ${total === 1 ? 'item concluído' : 'itens concluídos'}`}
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
          {plan.weekly.isConfigured && (
            <p className={`text-xs mt-3 ${muted}`}>
              <Target size={12} className="inline -mt-0.5 mr-1" />
              Meta da semana: {plan.weekly.details} ({Math.round(plan.weekly.progressPercent)}%)
            </p>
          )}
        </div>

        {!nothingPending && (
          <div className="mt-6 flex flex-wrap gap-3">
            {nextBlock?.blockId ? (
              btn(`Começar ${nextBlock.title}`, () => onStartBlock(nextBlock.blockId!), true, <Play size={14} />)
            ) : plan.revisions.length > 0 ? (
              btn('Fazer revisões', () => onNavigate('revisoes'), true, <RotateCcw size={14} />)
            ) : (
              btn('Revisar flashcards', () => onNavigate('flashcards'), true, <Layers size={14} />)
            )}
          </div>
        )}
      </section>

      {/* Blocos de estudo */}
      {plan.blocks.length > 0 && (
        <section className={card}>
          {sectionTitle(<Clock size={18} />, 'Blocos de estudo', plan.blocks.length)}
          <ul className="space-y-2">
            {plan.blocks.map(item => (
              renderRow(item, btn('Começar', () => onStartBlock(item.blockId!), false, <Play size={13} />))
            ))}
          </ul>
        </section>
      )}

      {/* Revisões */}
      {plan.revisions.length > 0 && (
        <section className={card}>
          {sectionTitle(<RotateCcw size={18} />, 'Revisões', plan.revisions.length)}
          <ul className="space-y-2">
            {visibleRevisions.map(item => (
              renderRow(item, btn('Revisar', () => onNavigate('revisoes')))
            ))}
          </ul>
          {(hiddenRevisions > 0 || showAllRevisions) && plan.revisions.length > REVISIONS_COLLAPSED && (
            <button onClick={() => setShowAllRevisions(v => !v)} className={`mt-3 text-xs font-semibold underline-offset-4 hover:underline ${muted}`}>
              {showAllRevisions ? 'Mostrar menos' : `Mostrar mais ${hiddenRevisions}`}
            </button>
          )}
        </section>
      )}

      {/* Flashcards */}
      {plan.flashcards.length > 0 && (
        <section className={card}>
          {sectionTitle(<Layers size={18} />, 'Flashcards vencidos', plan.counts.flashcardsDue)}
          <ul className="space-y-2">
            {plan.flashcards.map(item => (
              renderRow(item, btn('Revisar', () => onNavigate('flashcards')))
            ))}
          </ul>
        </section>
      )}

      {/* Reforço sugerido (mapa de fraquezas) */}
      {plan.weak.length > 0 && (
        <section className={card}>
          {sectionTitle(<Crosshair size={18} />, 'Reforço sugerido')}
          <p className={`text-xs -mt-2 mb-4 ${muted}`}>Tópicos com mais erros recentes nas suas questões.</p>
          <ul className="space-y-2">
            {plan.weak.map(item => {
              const inRevision = (state.revisoes || []).some(r => r.materia === item.subject && r.assunto === item.topic);
              return (
                renderRow(
                  item,
                  <div className="flex gap-2">
                    {!inRevision && btn('Revisar depois', () => onAddRevision(item.subject!, item.topic!), false, <Plus size={13} />)}
                    {btn('Estudar', () => onStartStudy(item.subject!, item.topic), true, <Play size={13} />)}
                  </div>
                )
              );
            })}
          </ul>
          <button onClick={() => onNavigate('fraquezas')} className={`mt-3 text-xs font-semibold underline-offset-4 hover:underline ${muted}`}>
            Ver mapa de fraquezas completo
          </button>
        </section>
      )}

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
              : 'Adicione blocos no cronograma ou crie revisões nos tópicos para o plano do dia se montar sozinho.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {btn('Abrir o timer', () => onNavigate('focus'), true, <Play size={14} />)}
            {btn('Ver cronograma', () => onNavigate('cronograma'))}
          </div>
        </section>
      )}

      {/* Concluído hoje */}
      {plan.done > 0 && (
        <p className={`text-xs text-center ${muted}`}>
          <Check size={12} className="inline -mt-0.5 mr-1 text-emerald-500" />
          Hoje: {[
            plan.counts.blocksDone > 0 && `${plan.counts.blocksDone} ${plan.counts.blocksDone === 1 ? 'bloco' : 'blocos'}`,
            plan.counts.revisionsDone > 0 && `${plan.counts.revisionsDone} ${plan.counts.revisionsDone === 1 ? 'revisão' : 'revisões'}`,
            plan.counts.flashcardsDone > 0 && `${plan.counts.flashcardsDone} ${plan.counts.flashcardsDone === 1 ? 'flashcard' : 'flashcards'}`,
          ].filter(Boolean).join(', ')} concluídos
        </p>
      )}
    </div>
  );
};

export default React.memo(TodayView);
