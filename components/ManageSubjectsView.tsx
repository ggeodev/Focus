import React, { useMemo, useState } from 'react';
import {
  ChevronDown, ChevronRight, Plus, GripVertical, Play, ClipboardCheck, RotateCcw, Ellipsis, Trash2, Pencil, Palette,
  ClipboardPaste, Search, Clock, Target, Hourglass, BookOpen, X, Check,
} from 'lucide-react';
import { AppState, RevisaoItem, TopicStatus } from '../types';
import { formatTimeShort, getStartOfWeekISO, getTodayISO, logDay } from '../utils';
import { foldText } from '../services/richText';
import {
  TOPIC_STATUSES, STATUS_BY_ID, nextStatus, getTopicMeta, overallEdital, subjectEdital, subjectSeconds, topicSeconds, studySubjects, hoursOnlySubjects,
} from '../services/edital';
import {
  SUBJECT_PALETTE, addSubject, addTopics, deleteTopic, renameSubject, renameTopic, setTopicMeta, toggleHoursOnly, recordQuestions,
} from '../services/subjectOps';
import { QuestionEntryModal, EditalImportModal, TopicDetailModal } from './SubjectModals';

interface Props {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t?: any;
  primaryColor: string;
  isMinimalist?: boolean;
  onStartStudy: (subject: string, topic?: string) => void;
  onCreateNote: (subject: string, topic?: string) => void;
  onToggleTopicRevision: (subject: string, topic: string) => void;
  onDeleteSubject: (name: string) => void;
}

type SortMode = 'edital' | 'prioridade';
const STATUS_ORDER: Record<TopicStatus, number> = { todo: 0, studying: 1, theory: 2, mastered: 3 };

const ManageSubjectsView: React.FC<Props> = ({
  state, updateState, theme, primaryColor, isMinimalist, onStartStudy, onCreateNote, onToggleTopicRevision, onDeleteSubject,
}) => {
  const isLight = theme === 'light';
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<'study' | 'hours'>('study');
  const [addErr, setAddErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<Record<string, TopicStatus | 'all'>>({});
  const [sort, setSort] = useState<Record<string, SortMode>>({});
  const [menu, setMenu] = useState<string | null>(null);
  const [colorFor, setColorFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [renameErr, setRenameErr] = useState<string | null>(null);
  const [qModal, setQModal] = useState<{ subject: string; topic?: string } | null>(null);
  const [importFor, setImportFor] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ subject: string; topic: string } | null>(null);
  const [topicDraft, setTopicDraft] = useState<Record<string, string>>({});
  const [drag, setDrag] = useState<{ subject: string; index: number } | null>(null);

  const study = studySubjects(state);
  const hoursOnly = hoursOnlySubjects(state);
  const overall = useMemo(() => overallEdital(state), [state.topics, state.topicMetadata, state.subjects, state.hiddenSubjects]); // eslint-disable-line react-hooks/exhaustive-deps
  const secSubject = useMemo(() => subjectSeconds(state), [state.logs]); // eslint-disable-line react-hooks/exhaustive-deps
  const secTopic = useMemo(() => topicSeconds(state), [state.logs]); // eslint-disable-line react-hooks/exhaustive-deps
  const weekSec = useMemo(() => {
    const start = getStartOfWeekISO();
    const m = new Map<string, number>();
    for (const l of state.logs || []) if (logDay(l.date) >= start) m.set(l.subject, (m.get(l.subject) || 0) + l.duration);
    return m;
  }, [state.logs]);
  const topicQ = useMemo(() => {
    const m = new Map<string, { c: number; e: number }>();
    for (const l of state.questionLogs || []) {
      if (!l.topic) continue;
      const k = `${l.subject}::${l.topic}`;
      const cur = m.get(k) || { c: 0, e: 0 };
      m.set(k, { c: cur.c + l.correct, e: cur.e + l.incorrect });
    }
    return m;
  }, [state.questionLogs]);
  const revMap = useMemo(() => {
    const m = new Map<string, RevisaoItem>();
    for (const r of state.revisoes || []) m.set(`${r.materia}::${r.assunto}`, r);
    return m;
  }, [state.revisoes]);
  const today = getTodayISO();

  /* ---------- estilos ---------- */
  const card = isMinimalist
    ? `border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `rounded-[2rem] border ${isLight ? 'bg-white border-zinc-100 shadow-lg shadow-zinc-200/40' : 'glass-panel'}`;
  const accent = isMinimalist ? (isLight ? 'bg-black text-white hover:bg-zinc-800' : 'bg-white text-black hover:bg-zinc-200') : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  const ghost = isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const rowBg = isLight ? 'bg-zinc-50' : 'bg-white/5';
  const field = `px-4 py-2.5 rounded-xl border text-sm font-semibold outline-none ${isLight ? 'bg-white border-zinc-200 text-zinc-900 focus:border-zinc-400' : 'bg-zinc-900/60 border-zinc-800 text-white focus:border-zinc-600'}`;
  const iconBtn = (on = false) => `p-2 rounded-lg transition-colors ${on ? (isLight ? 'bg-zinc-200 text-zinc-900' : 'bg-white/15 text-white') : (isLight ? 'text-zinc-500 hover:bg-zinc-200' : 'text-zinc-400 hover:bg-white/10')}`;
  const colorOf = (s: string) => (isMinimalist ? '#71717a' : state.subjectColors[s] || '#6366f1');

  /* ---------- ações ---------- */
  const submitSubject = () => {
    const name = newName.trim();
    if (!name) return;
    if (state.subjects.some(s => foldText(s) === foldText(name))) { setAddErr('Essa matéria já existe.'); return; }
    updateState(s => addSubject(s, name, newKind === 'hours'));
    setNewName(''); setAddErr(null);
    setExpanded(e => ({ ...e, [name]: newKind === 'study' }));
  };

  const commitRename = (subject: string) => {
    const v = renameVal.trim();
    if (!v || v === subject) { setRenaming(null); setRenameErr(null); return; }
    if (state.subjects.some(s => s !== subject && foldText(s) === foldText(v))) { setRenameErr('Já existe uma matéria com esse nome.'); return; }
    updateState(s => renameSubject(s, subject, v));
    setExpanded(e => { const n = { ...e, [v]: e[subject] }; delete n[subject]; return n; });
    setRenaming(null); setRenameErr(null);
  };

  const addTopicTo = (subject: string) => {
    const v = (topicDraft[subject] || '').trim();
    if (!v) return;
    updateState(s => addTopics(s, subject, [v]));
    setTopicDraft(d => ({ ...d, [subject]: '' }));
  };

  const q = foldText(query.trim());
  const matches = (subject: string, topic: string) => !q || foldText(subject).includes(q) || foldText(topic).includes(q);

  /* ---------- peças ---------- */
  const statusPill = (subject: string, topic: string, status: TopicStatus) => {
    const info = STATUS_BY_ID[status];
    return (
      <button
        onClick={() => updateState(s => setTopicMeta(s, subject, topic, { status: nextStatus(status) }))}
        aria-label={`Situação de ${topic}: ${info.label}. Clique para mudar.`} title={`${info.label} (clique para mudar)`}
        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold transition-all active:scale-95 min-w-[5.6rem] justify-center"
        style={{ background: info.color + '24', color: info.color, boxShadow: `inset 0 0 0 1px ${info.color}55` }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: info.color }} aria-hidden="true" />{info.short}
      </button>
    );
  };

  const renderTopic = (subject: string, topic: string, index: number, canDrag: boolean) => {
    const meta = getTopicMeta(state, subject, topic);
    const secs = secTopic.get(`${subject}::${topic}`) || 0;
    const qs = topicQ.get(`${subject}::${topic}`);
    const qTotal = qs ? qs.c + qs.e : 0;
    const rev = revMap.get(`${subject}::${topic}`);
    const revDue = rev && rev.dataProxima <= today;
    const w = meta.weight;
    return (
      <li
        key={topic}
        draggable={canDrag}
        onDragStart={() => canDrag && setDrag({ subject, index })}
        onDragOver={e => { if (drag && drag.subject === subject) e.preventDefault(); }}
        onDrop={() => {
          if (!drag || drag.subject !== subject || drag.index === index) return;
          updateState(s => {
            const list = [...(s.topics[subject] || [])];
            const [moved] = list.splice(drag.index, 1);
            list.splice(index, 0, moved);
            return { ...s, topics: { ...s.topics, [subject]: list } };
          });
          setDrag(null);
        }}
        onDragEnd={() => setDrag(null)}
        className={`group flex flex-wrap sm:flex-nowrap items-center gap-x-2 gap-y-1 sm:gap-3 p-2.5 pl-2 ${isMinimalist ? '' : 'rounded-2xl'} ${rowBg} ${drag?.subject === subject && drag.index === index ? 'opacity-40' : ''}`}
      >
        <span className={`${canDrag ? 'cursor-grab' : 'opacity-0 pointer-events-none'} ${muted} hidden sm:block`} aria-hidden="true"><GripVertical size={16} /></span>
        {statusPill(subject, topic, meta.status)}
        <div className="min-w-0 flex-1 basis-[9rem]">
          <button onClick={() => setDetail({ subject, topic })} className={`text-sm font-semibold text-left sm:truncate max-w-full hover:underline underline-offset-4 ${meta.status === 'mastered' ? muted : strong}`} title="Abrir detalhes">{topic}</button>
          <p className={`text-[11px] mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 ${muted}`}>
            <span title={`Peso no edital: ${['', 'baixo', 'médio', 'alto'][w]}`} aria-label={`Peso ${['', 'baixo', 'médio', 'alto'][w]}`}>{'●'.repeat(w)}<span className="opacity-30">{'●'.repeat(3 - w)}</span></span>
            {secs > 0 && <span className="inline-flex items-center gap-1"><Clock size={10} />{formatTimeShort(secs)}</span>}
            {qTotal > 0 && <span className="inline-flex items-center gap-1"><Target size={10} />{Math.round((qs!.c / qTotal) * 100)}% em {qTotal} q.</span>}
            {rev && <span className={revDue ? 'text-rose-500 font-semibold' : ''}>revisão {revDue ? 'vencida' : `em ${Math.max(1, Math.round((new Date(rev.dataProxima + 'T12:00:00').getTime() - new Date(today + 'T12:00:00').getTime()) / 86400000))} d`}</span>}
            {meta.notes && <span title={meta.notes}>• tem observações</span>}
          </p>
        </div>
        <div className="flex items-center shrink-0 ml-auto">
          <button onClick={() => onStartStudy(subject, topic)} className={iconBtn()} aria-label={`Estudar ${topic}`} title="Estudar agora"><Play size={15} /></button>
          <button onClick={() => setQModal({ subject, topic })} className={iconBtn()} aria-label={`Registrar questões de ${topic}`} title="Registrar questões"><ClipboardCheck size={15} /></button>
          <button onClick={() => onToggleTopicRevision(subject, topic)} className={iconBtn(!!rev)} aria-label={rev ? `Remover revisão de ${topic}` : `Criar revisão de ${topic}`} aria-pressed={!!rev} title={rev ? 'Em revisão (clique para remover)' : 'Criar revisão'}><RotateCcw size={15} /></button>
          <button onClick={() => setDetail({ subject, topic })} className={iconBtn()} aria-label={`Detalhes de ${topic}`} title="Detalhes"><Ellipsis size={15} /></button>
        </div>
      </li>
    );
  };

  const renderSubject = (subject: string) => {
    const ed = subjectEdital(state, subject);
    const topics = state.topics[subject] || [];
    const f = filter[subject] || 'all';
    const sm = sort[subject] || 'edital';
    const searching = !!q;
    const subjectHit = !q || foldText(subject).includes(q);
    const visibleIdx = topics.map((tp, i) => ({ tp, i }))
      .filter(({ tp }) => (f === 'all' || getTopicMeta(state, subject, tp).status === f) && (subjectHit || matches(subject, tp)));
    if (searching && !subjectHit && visibleIdx.length === 0) return null;
    if (sm === 'prioridade') visibleIdx.sort((a, b) => {
      const ma = getTopicMeta(state, subject, a.tp), mb = getTopicMeta(state, subject, b.tp);
      return STATUS_ORDER[ma.status] - STATUS_ORDER[mb.status] || mb.weight - ma.weight || a.i - b.i;
    });
    const open = searching || !!expanded[subject];
    const canDrag = f === 'all' && sm === 'edital' && !searching;
    const qa = state.questions[subject];
    const qTotal = qa ? qa.correct + qa.incorrect : 0;
    const dueRevs = (state.revisoes || []).filter(r => r.materia === subject && r.dataProxima <= today).length;
    const color = colorOf(subject);
    const bodyId = `subject-body-${foldText(subject).replace(/\W+/g, '-')}`;

    return (
      <section key={subject} className={`${card} p-4 sm:p-5 relative ${menu === subject || colorFor === subject ? 'z-20' : ''}`} aria-label={`Matéria ${subject}`}>
        <div className="flex items-center gap-3">
          <button onClick={() => setColorFor(colorFor === subject ? null : subject)} aria-label={`Mudar a cor de ${subject}`} title="Mudar a cor"
            className="w-5 h-5 rounded-full shrink-0 ring-2 ring-offset-2 ring-transparent hover:ring-white/40 transition" style={{ background: color }} />
          {renaming === subject ? (
            <div className="flex-1 min-w-0">
              <input autoFocus value={renameVal} onChange={e => { setRenameVal(e.target.value); setRenameErr(null); }} onBlur={() => commitRename(subject)}
                onKeyDown={e => { if (e.key === 'Enter') commitRename(subject); if (e.key === 'Escape') { setRenaming(null); setRenameErr(null); } }}
                aria-label="Novo nome da matéria" className={`${field} w-full !py-1.5`} />
              {renameErr && <p role="alert" className="text-xs text-rose-500 mt-1">{renameErr}</p>}
            </div>
          ) : (
            <button onClick={() => setExpanded(e => ({ ...e, [subject]: !open }))} aria-expanded={open} aria-controls={bodyId} className="flex-1 min-w-0 flex items-center gap-2 text-left">
              <span className={muted}>{open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}</span>
              <h3 className={`font-display text-lg font-bold truncate ${strong}`}>{subject}</h3>
            </button>
          )}
          <div className="relative shrink-0">
            <button onClick={() => setMenu(menu === subject ? null : subject)} aria-label={`Mais opções de ${subject}`} aria-haspopup="menu" aria-expanded={menu === subject} className={iconBtn(menu === subject)}><Ellipsis size={18} /></button>
            {menu === subject && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setMenu(null)} />
                <div role="menu" className={`absolute right-0 top-full mt-1 z-30 w-60 p-1.5 rounded-2xl border shadow-2xl ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-700'}`}>
                  {([
                    [<Pencil size={14} key="a" />, 'Renomear', () => { setRenaming(subject); setRenameVal(subject); setRenameErr(null); }],
                    [<ClipboardPaste size={14} key="b" />, 'Colar conteúdo do edital', () => setImportFor(subject)],
                    [<Palette size={14} key="c" />, 'Mudar a cor', () => setColorFor(subject)],
                    [<Hourglass size={14} key="d" />, 'Tornar "só horas"', () => updateState(s => toggleHoursOnly(s, subject))],
                  ] as [React.ReactNode, string, () => void][]).map(([icon, label, fn]) => (
                    <button key={label} role="menuitem" onClick={() => { setMenu(null); fn(); }} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left ${isLight ? 'hover:bg-zinc-100 text-zinc-700' : 'hover:bg-white/10 text-zinc-200'}`}>{icon}{label}</button>
                  ))}
                  <button role="menuitem" onClick={() => { setMenu(null); onDeleteSubject(subject); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left text-rose-500 hover:bg-rose-500/10"><Trash2 size={14} />Excluir matéria</button>
                </div>
              </>
            )}
          </div>
        </div>

        {colorFor === subject && (
          <div className={`mt-3 flex flex-wrap items-center gap-2 p-3 rounded-2xl ${rowBg}`}>
            {SUBJECT_PALETTE.map(c => (
              <button key={c} onClick={() => updateState(s => ({ ...s, subjectColors: { ...s.subjectColors, [subject]: c } }))} aria-label={`Cor ${c}`}
                className="w-7 h-7 rounded-full transition-transform hover:scale-110" style={{ background: c, boxShadow: c.toLowerCase() === color.toLowerCase() ? `0 0 0 3px ${isLight ? '#fff' : '#18181b'}, 0 0 0 5px ${c}` : undefined }} />
            ))}
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#6366f1'} aria-label="Escolher outra cor"
              onChange={e => updateState(s => ({ ...s, subjectColors: { ...s.subjectColors, [subject]: e.target.value } }))} className="w-8 h-8 rounded-lg bg-transparent cursor-pointer" />
            <button onClick={() => setColorFor(null)} className={`ml-auto text-xs font-semibold ${muted} hover:underline`}>Fechar</button>
          </div>
        )}

        {/* resumo da matéria */}
        <div className="mt-3 pl-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className={`font-bold ${strong}`}>{ed.total === 0 ? 'Edital vazio' : `${ed.percent}% do edital`}</span>
            {ed.total > 0 && <span className={muted}>{ed.counts.theory + ed.counts.mastered} de {ed.total} tópicos</span>}
            <span className={`inline-flex items-center gap-1 ${muted}`}><Clock size={11} />{formatTimeShort(secSubject.get(subject) || 0)}</span>
            {qTotal > 0 && <span className={`inline-flex items-center gap-1 ${muted}`}><Target size={11} />{Math.round((qa!.correct / qTotal) * 100)}% em {qTotal} questões</span>}
            {dueRevs > 0 && <span className="text-rose-500 font-semibold">{dueRevs} {dueRevs === 1 ? 'revisão vencida' : 'revisões vencidas'}</span>}
          </div>
          {ed.total > 0 && (
            <div className={`mt-2 h-1.5 rounded-full overflow-hidden flex ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`} role="progressbar" aria-valuenow={ed.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`Edital de ${subject}`}>
              <div style={{ width: `${(ed.counts.mastered / ed.total) * 100}%`, background: STATUS_BY_ID.mastered.color }} />
              <div style={{ width: `${(ed.counts.theory / ed.total) * 100}%`, background: STATUS_BY_ID.theory.color }} />
              <div style={{ width: `${(ed.counts.studying / ed.total) * 100}%`, background: STATUS_BY_ID.studying.color, opacity: 0.8 }} />
            </div>
          )}
        </div>

        {open && (
          <div id={bodyId} className="mt-4">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="flex-1 min-w-[12rem] flex gap-2">
                <input value={topicDraft[subject] || ''} onChange={e => setTopicDraft(d => ({ ...d, [subject]: e.target.value }))}
                  onKeyDown={e => { if (e.key === 'Enter') addTopicTo(subject); }} placeholder="Novo tópico do edital…" aria-label={`Novo tópico de ${subject}`} className={`${field} flex-1 min-w-0 !py-2`} />
                <button onClick={() => addTopicTo(subject)} disabled={!(topicDraft[subject] || '').trim()} aria-label="Adicionar tópico" className={`px-3 rounded-xl disabled:opacity-40 ${accent}`}><Plus size={16} /></button>
              </div>
              <button onClick={() => setImportFor(subject)} className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold ${ghost}`}><ClipboardPaste size={14} /> Colar edital</button>
            </div>

            {topics.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mb-3">
                {([['all', 'Todos', topics.length] as const, ...TOPIC_STATUSES.map(s => [s.id, s.label, ed.counts[s.id]] as const)]).map(([id, label, n]) => (
                  <button key={id} onClick={() => setFilter(x => ({ ...x, [subject]: id as TopicStatus | 'all' }))} aria-pressed={f === id}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${f === id ? (isMinimalist ? (isLight ? 'bg-black text-white border-black' : 'bg-white text-black border-white') : `bg-${primaryColor}-600 text-white border-transparent`) : (isLight ? 'border-zinc-200 text-zinc-600 hover:bg-zinc-50' : 'border-zinc-800 text-zinc-400 hover:bg-zinc-800')}`}>{label} <span className="opacity-70">{n}</span></button>
                ))}
                <label className={`ml-auto flex items-center gap-1.5 text-[11px] font-semibold ${muted}`}>
                  Ordem
                  <select value={sm} onChange={e => setSort(x => ({ ...x, [subject]: e.target.value as SortMode }))} className={`rounded-lg px-2 py-1 border text-[11px] font-semibold ${isLight ? 'bg-white border-zinc-200 text-zinc-700' : 'bg-zinc-900 border-zinc-800 text-zinc-300'}`}>
                    <option value="edital">Do edital</option>
                    <option value="prioridade">Prioridade</option>
                  </select>
                </label>
              </div>
            )}

            {topics.length === 0 ? (
              <div className={`text-center py-8 ${rowBg} ${isMinimalist ? '' : 'rounded-2xl'}`}>
                <BookOpen size={28} className={`mx-auto mb-2 ${muted}`} />
                <p className={`text-sm font-semibold ${strong}`}>Nenhum tópico ainda</p>
                <p className={`text-xs mt-1 mb-3 ${muted}`}>Adicione um por um ou cole o conteúdo programático inteiro de uma vez.</p>
                <button onClick={() => setImportFor(subject)} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold ${accent}`}><ClipboardPaste size={14} /> Colar edital</button>
              </div>
            ) : visibleIdx.length === 0 ? (
              <p className={`text-sm text-center py-6 ${muted}`}>Nenhum tópico neste filtro.</p>
            ) : (
              <ul className="space-y-1.5">{visibleIdx.map(({ tp, i }) => renderTopic(subject, tp, i, canDrag))}</ul>
            )}
          </div>
        )}
      </section>
    );
  };

  const renderHoursCard = (subject: string) => {
    if (q && !foldText(subject).includes(q)) return null;
    const color = colorOf(subject);
    return (
      <section key={subject} className={`${card} p-4 flex items-center gap-3 relative ${menu === subject || colorFor === subject ? 'z-20' : ''}`} aria-label={`Matéria só de horas ${subject}`}>
        <button onClick={() => setColorFor(colorFor === subject ? null : subject)} aria-label={`Mudar a cor de ${subject}`} className="w-5 h-5 rounded-full shrink-0" style={{ background: color }} />
        <div className="min-w-0 flex-1">
          {renaming === subject ? (
            <input autoFocus value={renameVal} onChange={e => { setRenameVal(e.target.value); setRenameErr(null); }} onBlur={() => commitRename(subject)}
              onKeyDown={e => { if (e.key === 'Enter') commitRename(subject); if (e.key === 'Escape') { setRenaming(null); setRenameErr(null); } }} aria-label="Novo nome" className={`${field} w-full !py-1.5`} />
          ) : <h3 className={`font-display font-bold truncate ${strong}`}>{subject}</h3>}
          {renameErr && renaming === subject && <p role="alert" className="text-xs text-rose-500 mt-1">{renameErr}</p>}
          <p className={`text-xs mt-0.5 ${muted}`}>{formatTimeShort(secSubject.get(subject) || 0)} no total · {formatTimeShort(weekSec.get(subject) || 0)} esta semana</p>
        </div>
        <button onClick={() => onStartStudy(subject)} className={iconBtn()} aria-label={`Estudar ${subject}`} title="Estudar agora"><Play size={16} /></button>
        <div className="relative">
          <button onClick={() => setMenu(menu === subject ? null : subject)} aria-label={`Mais opções de ${subject}`} aria-haspopup="menu" aria-expanded={menu === subject} className={iconBtn(menu === subject)}><Ellipsis size={18} /></button>
          {menu === subject && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setMenu(null)} />
              <div role="menu" className={`absolute right-0 top-full mt-1 z-30 w-60 p-1.5 rounded-2xl border shadow-2xl ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-700'}`}>
                {([
                  [<Pencil size={14} key="a" />, 'Renomear', () => { setRenaming(subject); setRenameVal(subject); setRenameErr(null); }],
                  [<Palette size={14} key="c" />, 'Mudar a cor', () => setColorFor(subject)],
                  [<BookOpen size={14} key="d" />, 'Tornar matéria de estudo', () => updateState(s => toggleHoursOnly(s, subject))],
                ] as [React.ReactNode, string, () => void][]).map(([icon, label, fn]) => (
                  <button key={label} role="menuitem" onClick={() => { setMenu(null); fn(); }} className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left ${isLight ? 'hover:bg-zinc-100 text-zinc-700' : 'hover:bg-white/10 text-zinc-200'}`}>{icon}{label}</button>
                ))}
                <button role="menuitem" onClick={() => { setMenu(null); onDeleteSubject(subject); }} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-left text-rose-500 hover:bg-rose-500/10"><Trash2 size={14} />Excluir</button>
              </div>
            </>
          )}
        </div>
        {colorFor === subject && (
          <div className={`absolute left-4 right-4 top-full mt-2 z-20 flex flex-wrap items-center gap-2 p-3 rounded-2xl border shadow-xl ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-700'}`}>
            {SUBJECT_PALETTE.map(c => (
              <button key={c} onClick={() => { updateState(s => ({ ...s, subjectColors: { ...s.subjectColors, [subject]: c } })); setColorFor(null); }} aria-label={`Cor ${c}`} className="w-7 h-7 rounded-full hover:scale-110 transition-transform" style={{ background: c }} />
            ))}
            <input type="color" value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#6366f1'} aria-label="Escolher outra cor" onChange={e => updateState(s => ({ ...s, subjectColors: { ...s.subjectColors, [subject]: e.target.value } }))} className="w-8 h-8 rounded-lg bg-transparent cursor-pointer" />
            <button onClick={() => setColorFor(null)} className={`ml-auto text-xs font-semibold ${muted}`}>Fechar</button>
          </div>
        )}
      </section>
    );
  };

  const renderedStudy = study.map(renderSubject).filter(Boolean);
  const renderedHours = hoursOnly.map(renderHoursCard).filter(Boolean);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in pb-16">
      <header className={`${card} p-6 md:p-8`}>
        <h1 className={`font-display text-3xl font-black tracking-tight ${strong}`}>Matérias e edital</h1>
        <p className={`text-sm mt-1 max-w-2xl ${muted}`}>Monte o conteúdo programático de cada matéria, marque o que já viu e acompanhe quanto do edital está coberto. Tudo aqui alimenta revisões, questões e o plano do dia.</p>

        {overall.total > 0 ? (
          <div className="mt-6">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <p className={`font-display text-5xl font-black leading-none ${strong}`}>{overall.percent}<span className="text-2xl">%</span> <span className={`text-sm font-semibold ${muted}`}>do edital concluído</span></p>
              <p className={`text-xs ${muted}`}>{overall.done} de {overall.total} tópicos · {overall.mastered} dominados</p>
            </div>
            <div className={`mt-3 h-2.5 rounded-full overflow-hidden flex ${isLight ? 'bg-zinc-200' : 'bg-zinc-800'}`} role="progressbar" aria-valuenow={overall.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Edital geral">
              <div style={{ width: `${(overall.mastered / overall.total) * 100}%`, background: STATUS_BY_ID.mastered.color }} />
              <div style={{ width: `${((overall.done - overall.mastered) / overall.total) * 100}%`, background: STATUS_BY_ID.theory.color }} />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3">
              {TOPIC_STATUSES.map(s => (
                <span key={s.id} className={`text-xs inline-flex items-center gap-1.5 ${muted}`}><span className="w-2 h-2 rounded-full" style={{ background: s.color }} aria-hidden="true" />{s.label}: <b className={strong}>{overall.subjects.reduce((a, x) => a + x.counts[s.id], 0)}</b></span>
              ))}
            </div>
          </div>
        ) : (
          <p className={`mt-5 text-sm ${muted}`}>Ainda não há tópicos. Abra uma matéria e use <b className={strong}>Colar edital</b> para trazer a lista inteira de uma vez.</p>
        )}
      </header>

      <div className={`${card} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center gap-3">
          <input value={newName} onChange={e => { setNewName(e.target.value); setAddErr(null); }} onKeyDown={e => { if (e.key === 'Enter') submitSubject(); }} placeholder="Nova matéria ou atividade…" aria-label="Nome da nova matéria" className={`${field} flex-1 min-w-[12rem]`} />
          <div role="radiogroup" aria-label="Tipo" className={`flex p-1 rounded-xl ${isLight ? 'bg-zinc-100' : 'bg-zinc-900'}`}>
            {([['study', 'Estudo', 'Tem edital, questões e revisões'], ['hours', 'Só horas', 'Só registra tempo (Faculdade, Inglês, GameDev…)']] as const).map(([id, label, hint]) => (
              <button key={id} role="radio" aria-checked={newKind === id} title={hint} onClick={() => setNewKind(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${newKind === id ? (isLight ? 'bg-white shadow text-zinc-900' : 'bg-zinc-700 text-white') : muted}`}>{label}</button>
            ))}
          </div>
          <button onClick={submitSubject} disabled={!newName.trim()} className={`px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-40 ${accent}`}>Adicionar</button>
        </div>
        {addErr && <p role="alert" className="text-xs text-rose-500 mt-2">{addErr}</p>}
        <p className={`text-xs mt-3 ${muted}`}><b>Estudo</b>: tem edital, questões e revisões. <b>Só horas</b>: só registra tempo, sem questões nem edital (ótimo para Faculdade, Inglês, GameDev).</p>
      </div>

      {state.subjects.length > 0 && (
        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
          <Search size={16} className="text-zinc-500 shrink-0" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar matéria ou tópico…" aria-label="Buscar matéria ou tópico" className={`flex-1 min-w-0 bg-transparent outline-none text-sm font-medium ${isLight ? 'text-zinc-800 placeholder-zinc-400' : 'text-zinc-100 placeholder-zinc-600'}`} />
          {query && <button onClick={() => setQuery('')} aria-label="Limpar busca" className="text-zinc-500 hover:text-zinc-300"><X size={15} /></button>}
        </div>
      )}

      {study.length > 0 && (
        <div className="space-y-4">
          <h2 className={`text-xs font-bold px-1 ${muted}`}>MATÉRIAS DE ESTUDO ({study.length})</h2>
          {renderedStudy.length > 0 ? renderedStudy : <p className={`text-sm px-1 ${muted}`}>Nenhuma matéria ou tópico encontrado para "{query}".</p>}
        </div>
      )}

      {hoursOnly.length > 0 && (
        <div className="space-y-3">
          <div className="px-1">
            <h2 className={`text-xs font-bold ${muted}`}>SÓ HORAS ({hoursOnly.length})</h2>
            <p className={`text-xs mt-1 ${muted}`}>Aparecem no timer, no cronograma e nas estatísticas de tempo, mas ficam fora de edital, questões e revisões.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">{renderedHours}</div>
        </div>
      )}

      {state.subjects.length === 0 && (
        <div className={`${card} p-10 text-center`}>
          <BookOpen size={36} className={`mx-auto mb-3 ${muted}`} />
          <p className={`font-display text-xl font-bold ${strong}`}>Comece criando sua primeira matéria</p>
          <p className={`text-sm mt-1 ${muted}`}>Depois, cole o conteúdo do edital e marque o que você já estudou.</p>
        </div>
      )}

      {qModal && (
        <QuestionEntryModal
          subject={qModal.subject} topic={qModal.topic} topics={state.topics[qModal.subject] || []} isLight={isLight} accentClass={accent}
          onClose={() => setQModal(null)}
          onSave={(topic, c, e, reasons) => { updateState(s => recordQuestions(s, qModal.subject, topic, c, e, reasons)); setQModal(null); }}
        />
      )}
      {importFor && (
        <EditalImportModal
          subject={importFor} existing={state.topics[importFor] || []} isLight={isLight} accentClass={accent}
          onClose={() => setImportFor(null)}
          onImport={names => { updateState(s => addTopics(s, importFor, names)); setExpanded(x => ({ ...x, [importFor]: true })); setImportFor(null); }}
        />
      )}
      {detail && (state.topics[detail.subject] || []).includes(detail.topic) && (
        <TopicDetailModal
          key={`${detail.subject}::${detail.topic}`}
          subject={detail.subject} topic={detail.topic} meta={state.topicMetadata?.[detail.subject]?.[detail.topic] || { notes: '' }} isLight={isLight} accentClass={accent}
          onClose={() => setDetail(null)}
          onMeta={patch => updateState(s => setTopicMeta(s, detail.subject, detail.topic, patch))}
          onRename={newName => {
            const s0 = state;
            const clash = (s0.topics[detail.subject] || []).some(x => x !== detail.topic && foldText(x) === foldText(newName));
            if (clash) return null;
            const finalName = newName.trim().replace(/\s+/g, ' ');
            updateState(s => renameTopic(s, detail.subject, detail.topic, finalName));
            setDetail({ subject: detail.subject, topic: finalName });
            return finalName;
          }}
          onCreateNote={() => { const d = detail; setDetail(null); onCreateNote(d.subject, d.topic); }}
          onDelete={() => { updateState(s => deleteTopic(s, detail.subject, detail.topic)); setDetail(null); }}
        />
      )}
    </div>
  );
};

export default React.memo(ManageSubjectsView);
