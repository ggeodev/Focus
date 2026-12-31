import React, { useMemo, useState } from 'react';
import { RefreshCw, ArrowUp, ArrowDown, Plus, Trash2, Play, Check, Pencil, Repeat, Trophy, Target } from 'lucide-react';
import { AppState, CycleItem } from '../types';
import { buildCycleItems, cycleStatus, formatMinutes, startNewLap } from '../services/cycle';
import { studySubjects } from '../services/edital';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  primaryColor: string;
  isMinimalist?: boolean;
  onStartStudy: (subject: string, topic?: string) => void;
}

type Mode = 'view' | 'setup' | 'edit';
interface Entry { subject: string; on: boolean; peso: number; dificuldade: number }

const CycleView: React.FC<Props> = ({ state, updateState, theme, primaryColor, isMinimalist, onStartStudy }) => {
  const isLight = theme === 'light';
  const cycle = state.studyCycle;
  const status = useMemo(() => cycleStatus(state), [state.logs, state.studyCycle]); // eslint-disable-line react-hooks/exhaustive-deps
  const [mode, setMode] = useState<Mode>('view');
  const [totalHours, setTotalHours] = useState('20');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draftItems, setDraftItems] = useState<CycleItem[]>([]);

  const card = isMinimalist
    ? `p-6 border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `p-6 md:p-8 rounded-[2.5rem] border ${isLight ? 'bg-white border-zinc-100 shadow-lg shadow-zinc-200/40' : 'glass-panel'}`;
  const accent = isMinimalist ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200') : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  const ghost = isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const rowBg = isLight ? 'bg-zinc-50' : 'bg-white/5';
  const field = `px-3 py-2 rounded-xl border text-sm font-semibold outline-none ${isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'}`;
  const btn = (on = false) => `px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all active:scale-95 ${on ? accent : ghost}`;
  const colorOf = (s: string) => (isMinimalist ? '#71717a' : state.subjectColors[s] || '#6366f1');
  const barColor = (s: string) => colorOf(s);

  /* ---------- assistente ---------- */
  const openSetup = () => {
    const inCycle = new Map((cycle?.items || []).map(i => [i.subject, i]));
    const study = studySubjects(state);
    setEntries(state.subjects.map(s => ({
      subject: s,
      on: cycle ? inCycle.has(s) : study.includes(s),
      peso: 3,
      dificuldade: 3,
    })));
    setMode('setup');
  };

  const previewItems = useMemo(
    () => buildCycleItems(entries.filter(e => e.on).map(e => ({ subject: e.subject, peso: e.peso, dificuldade: e.dificuldade })), Math.max(1, Number(totalHours) || 0) * 60, 15),
    [entries, totalHours]
  );
  const previewTotal = previewItems.reduce((a, i) => a + i.minutes, 0);

  const createCycle = () => {
    if (previewItems.length === 0) return;
    updateState(s => ({ ...s, studyCycle: { items: previewItems, lapStart: new Date().toISOString(), laps: s.studyCycle?.laps || 0 } }));
    setMode('view');
  };

  const setEntry = (subject: string, patch: Partial<Entry>) => setEntries(es => es.map(e => (e.subject === subject ? { ...e, ...patch } : e)));

  /* ---------- edição direta ---------- */
  const openEdit = () => { setDraftItems((cycle?.items || []).map(i => ({ ...i }))); setMode('edit'); };
  const saveEdit = () => {
    const clean = draftItems.filter(i => state.subjects.includes(i.subject)).map(i => ({ ...i, minutes: Math.min(6000, Math.max(5, Math.round(i.minutes))) }));
    updateState(s => ({ ...s, studyCycle: clean.length && s.studyCycle ? { ...s.studyCycle, items: clean } : (clean.length ? { items: clean, lapStart: new Date().toISOString(), laps: 0 } : undefined) }));
    setMode('view');
  };
  const move = (idx: number, d: -1 | 1) => setDraftItems(items => {
    const j = idx + d; if (j < 0 || j >= items.length) return items;
    const n = [...items]; [n[idx], n[j]] = [n[j], n[idx]]; return n;
  });
  const missing = state.subjects.filter(s => !draftItems.some(i => i.subject === s));

  const stepper = (label: string, value: number, onChange: (v: number) => void) => (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <button type="button" aria-label={`Diminuir ${label}`} disabled={value <= 1} onClick={() => onChange(value - 1)} className={`w-7 h-7 rounded-lg text-sm font-bold disabled:opacity-30 ${ghost}`}>−</button>
      <span className="w-5 text-center text-sm font-black tabular-nums" aria-label={`${label}: ${value}`}>{value}</span>
      <button type="button" aria-label={`Aumentar ${label}`} disabled={value >= 5} onClick={() => onChange(value + 1)} className={`w-7 h-7 rounded-lg text-sm font-bold disabled:opacity-30 ${ghost}`}>+</button>
    </div>
  );

  /* ---------- telas ---------- */
  if (mode === 'setup') {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-16">
        <section className={card}>
          <h1 className={`font-display text-3xl font-black ${strong}`}>Montar o ciclo</h1>
          <p className={`text-sm mt-2 ${muted}`}>O tempo é dividido entre as matérias conforme <b className={strong}>peso</b> (importância na prova) × <b className={strong}>dificuldade</b> (para você). Você ajusta os minutos depois, se quiser.</p>
          <label className={`block text-xs font-bold mt-5 ${muted}`}>
            Tempo total de uma volta do ciclo (horas)
            <input type="number" min={1} max={200} value={totalHours} onChange={e => setTotalHours(e.target.value)} className={`${field} mt-1.5 w-32 block`} aria-label="Horas totais do ciclo" />
          </label>
        </section>

        <section className={card}>
          <ul className="space-y-2">
            {entries.map(e => {
              const item = previewItems.find(i => i.subject === e.subject);
              return (
                <li key={e.subject} className={`flex flex-wrap items-center gap-x-4 gap-y-2 p-3 pl-4 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg} ${e.on ? '' : 'opacity-60'}`}>
                  <label className="flex items-center gap-3 flex-1 min-w-[10rem] cursor-pointer">
                    <input type="checkbox" checked={e.on} onChange={ev => setEntry(e.subject, { on: ev.target.checked })} className="w-4 h-4" aria-label={`Incluir ${e.subject} no ciclo`} />
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: colorOf(e.subject) }} aria-hidden="true" />
                    <span className={`text-sm font-semibold truncate ${strong}`}>{e.subject}</span>
                  </label>
                  {e.on && (
                    <>
                      <div className="flex items-center gap-2 text-[11px] font-bold"><span className={muted}>Peso</span>{stepper(`peso de ${e.subject}`, e.peso, v => setEntry(e.subject, { peso: v }))}</div>
                      <div className="flex items-center gap-2 text-[11px] font-bold"><span className={muted}>Dificuldade</span>{stepper(`dificuldade de ${e.subject}`, e.dificuldade, v => setEntry(e.subject, { dificuldade: v }))}</div>
                      <span className={`w-16 text-right text-sm font-black tabular-nums ${strong}`} aria-label={`Tempo de ${e.subject}`}>{item ? formatMinutes(item.minutes) : '—'}</span>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {state.subjects.length === 0 && <p className={`text-sm ${muted}`}>Crie matérias primeiro, na aba Matérias.</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
            <p className={`text-sm ${muted}`} role="status">{previewItems.length > 0 ? <>Volta completa: <b className={strong}>{formatMinutes(previewTotal)}</b> em {previewItems.length} {previewItems.length === 1 ? 'matéria' : 'matérias'}</> : 'Marque pelo menos uma matéria.'}</p>
            <div className="flex gap-2">
              <button onClick={() => setMode('view')} className={btn()}>Cancelar</button>
              <button onClick={createCycle} disabled={previewItems.length === 0} className={`${btn(true)} disabled:opacity-40`}>{cycle ? 'Refazer ciclo' : 'Criar ciclo'}</button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (mode === 'edit') {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-16">
        <section className={card}>
          <h1 className={`font-display text-3xl font-black ${strong}`}>Editar ciclo</h1>
          <p className={`text-sm mt-2 ${muted}`}>Reordene, ajuste os minutos de cada matéria ou adicione e remova matérias.</p>
          <ul className="space-y-2 mt-5">
            {draftItems.map((it, idx) => (
              <li key={it.subject} className={`flex items-center gap-3 p-3 pl-4 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg}`}>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: colorOf(it.subject) }} aria-hidden="true" />
                <span className={`flex-1 min-w-0 text-sm font-semibold truncate ${strong}`}>{it.subject}</span>
                <label className={`flex items-center gap-1.5 text-xs ${muted}`}>
                  <input type="number" min={5} step={5} value={it.minutes} aria-label={`Minutos de ${it.subject}`}
                    onChange={e => setDraftItems(items => items.map((x, i) => (i === idx ? { ...x, minutes: Number(e.target.value) || 0 } : x)))} className={`${field} w-20 !py-1.5`} /> min
                </label>
                <button onClick={() => move(idx, -1)} disabled={idx === 0} aria-label={`Subir ${it.subject}`} className={`p-2 rounded-lg disabled:opacity-30 ${ghost}`}><ArrowUp size={14} /></button>
                <button onClick={() => move(idx, 1)} disabled={idx === draftItems.length - 1} aria-label={`Descer ${it.subject}`} className={`p-2 rounded-lg disabled:opacity-30 ${ghost}`}><ArrowDown size={14} /></button>
                <button onClick={() => setDraftItems(items => items.filter((_, i) => i !== idx))} aria-label={`Remover ${it.subject} do ciclo`} className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
          {missing.length > 0 && (
            <label className={`flex items-center gap-2 mt-4 text-xs font-bold ${muted}`}>
              <Plus size={14} /> Adicionar matéria
              <select value="" onChange={e => { if (e.target.value) setDraftItems(items => [...items, { id: `cy-${e.target.value}`, subject: e.target.value, minutes: 60 }]); }} className={field} aria-label="Adicionar matéria ao ciclo">
                <option value="">Escolher…</option>
                {missing.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
          )}
          <div className="flex flex-wrap justify-between gap-3 mt-6">
            <button onClick={openSetup} className={btn()}><RefreshCw size={14} /> Refazer pelo assistente</button>
            <div className="flex gap-2">
              <button onClick={() => setMode('view')} className={btn()}>Cancelar</button>
              <button onClick={saveEdit} className={btn(true)}>Salvar</button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ---- sem ciclo ainda ----
  if (!cycle || !status) {
    return (
      <div className="max-w-2xl mx-auto animate-fade-in pb-16">
        <section className={`${card} text-center`}>
          <Repeat size={38} className={`mx-auto ${muted}`} />
          <h1 className={`font-display text-3xl font-black mt-4 ${strong}`}>Ciclo de estudos</h1>
          <p className={`text-sm mt-3 max-w-md mx-auto leading-relaxed ${muted}`}>Em vez de um horário fixo, você define quanto tempo cada matéria merece por volta. Estude na ordem que preferir: quando todas baterem a meta, o ciclo recomeça. É opcional, só use se combinar com o seu jeito de estudar.</p>
          <button onClick={openSetup} className={`${btn(true)} mt-6`} disabled={state.subjects.length === 0}>Montar meu ciclo</button>
          {state.subjects.length === 0 && <p className={`text-xs mt-3 ${muted}`}>Crie suas matérias na aba Matérias primeiro.</p>}
        </section>
      </div>
    );
  }

  // ---- ciclo ativo ----
  const remainingSec = Math.max(0, status.totalTargetSec - status.totalStudiedSec);
  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-16">
      <section className={card}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className={`text-sm font-medium ${muted}`}>Ciclo de estudos · volta {status.laps + 1}</p>
            <h1 className={`font-display text-3xl font-black mt-1 ${strong}`}>{status.completed ? 'Volta concluída!' : `${status.percent}% da volta`}</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={openEdit} className={btn()}><Pencil size={14} /> Editar</button>
          </div>
        </div>
        <div className={`mt-4 h-2.5 w-full overflow-hidden ${isMinimalist ? '' : 'rounded-full'} ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={status.percent} aria-label="Progresso da volta">
          <div className={`h-full transition-all duration-500 ${isMinimalist ? (isLight ? 'bg-black' : 'bg-white') : 'bg-emerald-500'} ${isMinimalist ? '' : 'rounded-full'}`} style={{ width: `${status.percent}%` }} />
        </div>
        <p className={`text-xs mt-2 ${muted}`}>{status.completed ? 'Todas as matérias bateram a meta.' : `Faltam ${formatMinutes(Math.ceil(remainingSec / 60))} para fechar esta volta.`}</p>

        <div className="mt-5 flex flex-wrap gap-3">
          {status.completed ? (
            <button onClick={() => updateState(s => (s.studyCycle ? { ...s, studyCycle: startNewLap(s.studyCycle) } : s))} className={btn(true)}><Trophy size={14} /> Começar a volta {status.laps + 2}</button>
          ) : status.current && (
            <button onClick={() => onStartStudy(status.current!.item.subject)} className={btn(true)}><Play size={14} /> Estudar {status.current.item.subject}</button>
          )}
          {!status.completed && (
            <button onClick={() => { if (confirm('Reiniciar esta volta? O tempo estudado até agora deixa de contar para o ciclo (o histórico continua).')) updateState(s => (s.studyCycle ? { ...s, studyCycle: { ...s.studyCycle, lapStart: new Date().toISOString() } } : s)); }} className={btn()}><RefreshCw size={14} /> Reiniciar volta</button>
          )}
        </div>
      </section>

      <section className={card} aria-label="Matérias do ciclo">
        <ul className="space-y-2">
          {status.items.map(p => {
            const isCurrent = status.current?.item.id === p.item.id;
            return (
              <li key={p.item.id} className={`p-3 pl-4 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg} ${isCurrent ? 'ring-2 ring-offset-0' : ''}`} style={isCurrent ? { boxShadow: `0 0 0 2px ${colorOf(p.item.subject)}66` } : undefined}>
                <div className="flex items-center gap-3">
                  {p.done
                    ? <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0" aria-label="Meta batida"><Check size={13} strokeWidth={3} /></span>
                    : <span className="w-2.5 h-2.5 rounded-full shrink-0 ml-1.5 mr-0.5" style={{ background: colorOf(p.item.subject) }} aria-hidden="true" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-semibold truncate ${p.done ? muted : strong}`}>{p.item.subject}</span>
                      {isCurrent && <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500">próxima</span>}
                    </div>
                    <p className={`text-xs mt-0.5 ${muted}`}>{formatMinutes(Math.floor(p.studiedSec / 60))} de {formatMinutes(p.item.minutes)}</p>
                  </div>
                  {!p.done && <button onClick={() => onStartStudy(p.item.subject)} className={`p-2 rounded-lg ${ghost}`} aria-label={`Estudar ${p.item.subject}`} title="Estudar agora"><Play size={14} /></button>}
                </div>
                <div className={`mt-2.5 h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.ratio * 100)} aria-label={`Progresso de ${p.item.subject}`}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${p.ratio * 100}%`, background: p.done ? '#10b981' : barColor(p.item.subject) }} />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex items-start gap-2 mt-4">
          <Target size={14} className={`mt-0.5 shrink-0 ${muted}`} />
          <p className={`text-xs leading-relaxed ${muted}`}>O ciclo conta o tempo registrado em cada matéria desde o início da volta. A ordem é só uma sugestão: estude como preferir.</p>
        </div>
        <div className="mt-4 flex justify-end">
          <button onClick={() => { if (confirm('Excluir o ciclo de estudos? O histórico de horas não é afetado.')) updateState(s => ({ ...s, studyCycle: undefined })); }} className="text-xs font-semibold text-rose-500 hover:underline underline-offset-4">Excluir ciclo</button>
        </div>
      </section>
    </div>
  );
};

export default React.memo(CycleView);
