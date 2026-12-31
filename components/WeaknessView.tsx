import React, { useMemo, useState } from 'react';
import { Play, Plus, Check, TrendingUp, TrendingDown, Minus, Crosshair, NotebookPen } from 'lucide-react';
import { AppState, Tab } from '../types';
import { analyzeWeaknesses, LEVEL_LABEL, MIN_SAMPLES, TopicStat, WeaknessLevel } from '../services/weakness';
import { ERROR_REASONS, ERROR_REASON_BY_ID } from '../constants/errorReasons';

interface WeaknessViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t?: any;
  primaryColor: string;
  isMinimalist?: boolean;
  onNavigate: (tab: Tab) => void;
  onStartStudy: (subject: string, topic?: string) => void;
  onAddRevision: (subject: string, topic: string) => void;
  onCreateNote?: (subject: string, topic: string) => void;
}

const LEVEL_BAR: Record<WeaknessLevel, string> = {
  critical: 'bg-rose-500',
  weak: 'bg-amber-500',
  ok: 'bg-sky-500',
  strong: 'bg-emerald-500',
  insufficient: 'bg-zinc-500',
};

const LEVEL_TEXT: Record<WeaknessLevel, string> = {
  critical: 'text-rose-500',
  weak: 'text-amber-500',
  ok: 'text-sky-500',
  strong: 'text-emerald-500',
  insufficient: 'text-zinc-500',
};

const sinceLabel = (days: number | null) => {
  if (days === null) return '';
  if (days === 0) return 'praticado hoje';
  if (days === 1) return 'praticado ontem';
  return `praticado há ${days} dias`;
};

const WeaknessView: React.FC<WeaknessViewProps> = ({
  state, theme, primaryColor, isMinimalist, onNavigate, onStartStudy, onAddRevision, onCreateNote,
}) => {
  const isLight = theme === 'light';
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [showOthers, setShowOthers] = useState(false);

  const report = useMemo(
    () => analyzeWeaknesses({ questionLogs: state.questionLogs || [], subjects: state.subjects, hiddenSubjects: state.hiddenSubjects }),
    [state.questionLogs, state.subjects, state.hiddenSubjects]
  );

  const card = isMinimalist
    ? `p-6 border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `p-6 md:p-8 rounded-[2.5rem] border ${isLight ? 'bg-white border-zinc-100 shadow-lg shadow-zinc-200/40' : 'glass-panel'}`;
  const accent = isMinimalist
    ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200')
    : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  const ghost = isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const track = isLight ? 'bg-zinc-200' : 'bg-zinc-800';
  const rowBg = isLight ? 'bg-zinc-50' : 'bg-white/5';

  const matches = (t: TopicStat) => subjectFilter === 'all' || t.subject === subjectFilter;

  const reasonAgg = useMemo(() => {
    const totals: Record<string, number> = {};
    let errors = 0, classified = 0;
    for (const tp of report.topics) {
      if (subjectFilter !== 'all' && tp.subject !== subjectFilter) continue;
      errors += tp.incorrect;
      for (const [k, v] of Object.entries(tp.reasons)) { totals[k] = (totals[k] || 0) + (v || 0); classified += v || 0; }
    }
    const rows = ERROR_REASONS.map(r => ({ r, n: totals[r.id] || 0 })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
    return { rows, errors, classified };
  }, [report, subjectFilter]);
  const weak = report.weak.filter(matches);
  const others = report.topics.filter(t => t.hasTopic && !weak.includes(t) && matches(t));
  const subjectsWithData = report.subjects.map(s => s.subject);

  const revisionFor = (subject: string, topic: string) =>
    (state.revisoes || []).find(r => r.materia === subject && r.assunto === topic);

  const btn = (label: string, onClick: () => void, primary = false, icon?: React.ReactNode) => (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
        isMinimalist ? '' : 'rounded-xl'
      } ${primary ? accent : ghost}`}
    >
      {icon}{label}
    </button>
  );

  const TrendIcon = ({ trend }: { trend: TopicStat['trend'] }) => {
    if (trend === 'up') return <span className="inline-flex items-center gap-1 text-emerald-500"><TrendingUp size={13} />melhorando</span>;
    if (trend === 'down') return <span className="inline-flex items-center gap-1 text-rose-500"><TrendingDown size={13} />piorando</span>;
    if (trend === 'flat') return <span className={`inline-flex items-center gap-1 ${muted}`}><Minus size={13} />estável</span>;
    return null;
  };

  const bar = (value: number, level: WeaknessLevel) => (
    <div
      className={`h-2 w-full overflow-hidden ${isMinimalist ? '' : 'rounded-full'} ${track}`}
      role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}
    >
      <div className={`h-full ${LEVEL_BAR[level]} ${isMinimalist ? '' : 'rounded-full'}`} style={{ width: `${Math.max(2, value)}%` }} />
    </div>
  );

  const topicRow = (tp: TopicStat, withActions: boolean) => {
    const rev = revisionFor(tp.subject, tp.topic);
    return (
      <li key={tp.key} className={`p-4 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: state.subjectColors[tp.subject] || '#71717a' }} />
              <span className={`font-semibold text-sm ${strong}`}>{tp.topic}</span>
              <span className={`text-[11px] font-semibold ${LEVEL_TEXT[tp.level]}`}>{LEVEL_LABEL[tp.level]}</span>
            </div>
            <p className={`text-xs mt-1 ${muted}`}>{tp.subject}</p>
          </div>
          <p className={`font-display text-2xl font-black tabular-nums shrink-0 ${LEVEL_TEXT[tp.level]}`}>{Math.round(tp.accuracy)}%</p>
        </div>

        <div className="mt-3">{bar(tp.accuracy, tp.level)}</div>

        <p className={`text-xs mt-2 flex flex-wrap gap-x-3 gap-y-1 ${muted}`}>
          <span>{tp.correct} certas, {tp.incorrect} erradas</span>
          {tp.recentAccuracy !== null && <span>últimos 30 dias: {Math.round(tp.recentAccuracy)}% em {tp.recentTotal}</span>}
          {tp.daysSince !== null && <span>{sinceLabel(tp.daysSince)}</span>}
          {tp.topReason && <span style={{ color: ERROR_REASON_BY_ID[tp.topReason].color }} className="font-semibold">erra mais por: {ERROR_REASON_BY_ID[tp.topReason].short.toLowerCase()}</span>}
          <TrendIcon trend={tp.trend} />
        </p>

        {withActions && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {btn('Estudar agora', () => onStartStudy(tp.subject, tp.topic), true, <Play size={13} />)}
            {rev
              ? <span className={`inline-flex items-center gap-1.5 text-xs ${muted}`}><Check size={13} className="text-emerald-500" />Em revisão, próxima em {rev.dataProxima.split('-').reverse().join('/')}</span>
              : btn('Adicionar às revisões', () => onAddRevision(tp.subject, tp.topic), false, <Plus size={13} />)}
            {onCreateNote && btn('Anotar erro', () => onCreateNote(tp.subject, tp.topic), false, <NotebookPen size={13} />)}
          </div>
        )}
      </li>
    );
  };

  const hasAnyData = report.totalQuestions > 0;
  const untopicedPct = report.totalQuestions > 0 ? Math.round((report.untopicedTotal / report.totalQuestions) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-16">
      <section className={card}>
        <div className="flex items-center gap-3">
          <Crosshair size={22} className={muted} />
          <h1 className={`font-display text-3xl font-black tracking-tight ${strong}`}>Mapa de fraquezas</h1>
        </div>
        <p className={`text-sm mt-2 max-w-xl ${muted}`}>
          Mostra onde seus erros se concentram, tópico por tópico. A prioridade considera o acerto recente, quantas questões você fez e há quanto tempo não pratica. Tópicos com menos de {MIN_SAMPLES} questões ainda não entram no ranking.
        </p>

        {hasAnyData && (
          <div className="mt-5 flex flex-wrap gap-2">
            {['all', ...subjectsWithData].map(s => (
              <button
                key={s}
                onClick={() => setSubjectFilter(s)}
                className={`px-3.5 py-1.5 text-xs font-semibold transition-all ${isMinimalist ? '' : 'rounded-full'} ${
                  subjectFilter === s ? accent : ghost
                }`}
              >
                {s === 'all' ? 'Todas as matérias' : s}
              </button>
            ))}
          </div>
        )}
      </section>

      {!hasAnyData && (
        <section className={`${card} text-center`}>
          <h2 className={`font-display text-xl font-bold ${strong}`}>Ainda não há questões registradas</h2>
          <p className={`text-sm mt-2 max-w-md mx-auto ${muted}`}>
            No Timer, escolha a matéria e o tópico antes de lançar seus acertos e erros. É por eles que o mapa descobre o que reforçar.
          </p>
          <div className="mt-5 flex justify-center">{btn('Abrir o timer', () => onNavigate('focus'), true, <Play size={14} />)}</div>
        </section>
      )}

      {hasAnyData && report.untopicedTotal > 0 && untopicedPct >= 20 && (
        <section className={`${card} !py-4`}>
          <p className={`text-sm ${muted}`}>
            <span className={`font-semibold ${strong}`}>{untopicedPct}% das questões não têm tópico</span> ({report.untopicedTotal} de {report.totalQuestions}). Escolher o tópico ao lançar acertos e erros deixa este mapa mais preciso.
          </p>
        </section>
      )}

      {hasAnyData && (
        <section className={card}>
          <h2 className={`font-display text-lg font-bold mb-4 ${strong}`}>
            {weak.length > 0 ? `Pedem reforço (${weak.length})` : 'Nenhum tópico pedindo reforço'}
          </h2>
          {weak.length > 0 ? (
            <ul className="space-y-3">{weak.map(tp => topicRow(tp, true))}</ul>
          ) : (
            <p className={`text-sm ${muted}`}>
              Nenhum tópico com {MIN_SAMPLES}+ questões está abaixo de 70% de acerto{subjectFilter !== 'all' ? ' nesta matéria' : ''}. Continue registrando questões por tópico para manter o mapa atualizado.
            </p>
          )}
        </section>
      )}

      {hasAnyData && reasonAgg.errors > 0 && (
        <section className={card} aria-labelledby="why-title">
          <h2 id="why-title" className={`font-display text-lg font-bold ${strong}`}>Por que você erra</h2>
          {reasonAgg.rows.length > 0 ? (
            <>
              <p className={`text-xs mt-1 mb-4 ${muted}`}>{reasonAgg.classified} de {reasonAgg.errors} {reasonAgg.errors === 1 ? 'erro tem' : 'erros têm'} motivo registrado.</p>
              <ul className="space-y-3">
                {reasonAgg.rows.map(({ r, n }) => (
                  <li key={r.id}>
                    <div className="flex items-baseline justify-between gap-3 mb-1.5">
                      <span className={`text-sm font-semibold ${strong}`}>{r.label}</span>
                      <span className={`text-xs ${muted}`}>{n} {n === 1 ? 'erro' : 'erros'} · {Math.round((n / reasonAgg.classified) * 100)}%</span>
                    </div>
                    <div className={`h-2 w-full overflow-hidden ${isMinimalist ? '' : 'rounded-full'} ${track}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((n / reasonAgg.classified) * 100)} aria-label={r.label}>
                      <div className={`h-full ${isMinimalist ? '' : 'rounded-full'}`} style={{ width: `${Math.max(3, (n / reasonAgg.classified) * 100)}%`, background: r.color }} />
                    </div>
                  </li>
                ))}
              </ul>
              <p className={`text-sm mt-5 p-4 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg} ${strong}`}>
                <span className="font-bold">Seu maior vilão: {reasonAgg.rows[0].r.label.toLowerCase()}.</span> <span className={muted}>{reasonAgg.rows[0].r.tip}</span>
              </p>
              {reasonAgg.classified < reasonAgg.errors * 0.5 && (
                <p className={`text-xs mt-3 ${muted}`}>Menos da metade dos erros foi classificada. Em Matérias, ao registrar questões, marque por que errou para o quadro ficar mais fiel.</p>
              )}
            </>
          ) : (
            <p className={`text-sm mt-2 ${muted}`}>Ainda não há motivos registrados. Em <b>Matérias</b>, ao registrar questões, escolha por que errou (atenção, pegadinha, lacuna…) e o padrão aparece aqui.</p>
          )}
        </section>
      )}

      {hasAnyData && others.length > 0 && (
        <section className={card}>
          <button
            onClick={() => setShowOthers(v => !v)}
            className="w-full flex items-center justify-between text-left"
            aria-expanded={showOthers}
          >
            <h2 className={`font-display text-lg font-bold ${strong}`}>Demais tópicos ({others.length})</h2>
            <span className={`text-xs font-semibold ${muted}`}>{showOthers ? 'Ocultar' : 'Mostrar'}</span>
          </button>
          {showOthers && <ul className="space-y-3 mt-4">{others.map(tp => topicRow(tp, false))}</ul>}
        </section>
      )}

      {hasAnyData && (
        <section className={card}>
          <h2 className={`font-display text-lg font-bold mb-4 ${strong}`}>Acerto por matéria</h2>
          <ul className="space-y-3">
            {report.subjects.filter(s => subjectFilter === 'all' || s.subject === subjectFilter).map(s => {
              const level: WeaknessLevel = s.total < MIN_SAMPLES ? 'insufficient' : s.accuracy < 50 ? 'critical' : s.accuracy < 70 ? 'weak' : s.accuracy < 85 ? 'ok' : 'strong';
              return (
                <li key={s.subject}>
                  <div className="flex items-baseline justify-between gap-3 mb-1.5">
                    <span className={`text-sm font-semibold ${strong}`}>{s.subject}</span>
                    <span className={`text-xs ${muted}`}>{s.total} questões, <span className={`font-semibold ${LEVEL_TEXT[level]}`}>{Math.round(s.accuracy)}%</span></span>
                  </div>
                  {bar(s.accuracy, level)}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};

export default React.memo(WeaknessView);
