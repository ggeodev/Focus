import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Minus, Plus, NotebookPen, Trash2 } from 'lucide-react';
import { ErrorReasonCounts, TopicMetadata, TopicStatus } from '../types';
import { ERROR_REASONS } from '../constants/errorReasons';
import { TOPIC_STATUSES } from '../services/edital';
import Portal from './Portal';
import { parseEditalText } from '../services/edital';

interface ShellProps { title: string; subtitle?: string; onClose: () => void; isLight: boolean; wide?: boolean; children: React.ReactNode }

export const ModalShell: React.FC<ShellProps> = ({ title, subtitle, onClose, isLight, wide, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <Portal>
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title}
        className={`w-full ${wide ? 'max-w-xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto custom-scrollbar rounded-[2rem] border p-6 sm:p-7 shadow-2xl ${isLight ? 'bg-white border-zinc-200 text-zinc-900' : 'bg-[#101013] border-zinc-800 text-zinc-100'}`}>
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="min-w-0">
            <h2 className="text-xl font-black font-display">{title}</h2>
            {subtitle && <p className={`text-xs mt-1 truncate ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Fechar" className={`p-2 rounded-xl shrink-0 ${isLight ? 'text-zinc-500 hover:bg-zinc-100' : 'text-zinc-400 hover:bg-white/10'}`}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
    </Portal>
  );
};

const useTone = (isLight: boolean) => ({
  muted: isLight ? 'text-zinc-500' : 'text-zinc-400',
  field: `w-full px-4 py-2.5 rounded-xl border text-sm font-semibold outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900 focus:border-zinc-400' : 'bg-zinc-900 border-zinc-800 text-white focus:border-zinc-600'}`,
  ghost: isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700',
});

/* ------------------------------ registrar questões ------------------------------ */
interface QuestionEntryProps {
  subject: string;
  topic?: string;
  topics: string[];
  isLight: boolean;
  accentClass: string;
  onSave: (topic: string | undefined, correct: number, incorrect: number, reasons: ErrorReasonCounts) => void;
  onClose: () => void;
}

const toInt = (v: string) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, 9999) : 0; };

export const QuestionEntryModal: React.FC<QuestionEntryProps> = ({ subject, topic, topics, isLight, accentClass, onSave, onClose }) => {
  const { muted, field, ghost } = useTone(isLight);
  const [sel, setSel] = useState<string>(topic || '');
  const [correct, setCorrect] = useState('');
  const [incorrect, setIncorrect] = useState('');
  const [reasons, setReasons] = useState<Record<string, number>>({});

  const c = toInt(correct), e = toInt(incorrect);
  const classified = Object.values(reasons).reduce((a, b) => a + b, 0);

  // se o número de erros diminuir, os motivos se ajustam para nunca passar do total
  useEffect(() => {
    setReasons(prev => {
      let total = Object.values(prev).reduce((a, b) => a + b, 0);
      if (total <= e) return prev;
      const next = { ...prev };
      for (const k of Object.keys(next)) { while (next[k] > 0 && total > e) { next[k]--; total--; } if (next[k] === 0) delete next[k]; }
      return next;
    });
  }, [e]);

  const bump = (id: string, d: number) => setReasons(prev => {
    const cur = prev[id] || 0;
    const total = Object.values(prev).reduce((a, b) => a + b, 0);
    if (d > 0 && total >= e) return prev;
    const nv = Math.max(0, cur + d);
    const next = { ...prev, [id]: nv };
    if (nv === 0) delete next[id];
    return next;
  });

  const submit = () => {
    if (c + e === 0) return;
    onSave(sel || undefined, c, e, reasons as ErrorReasonCounts);
  };

  return (
    <ModalShell title="Registrar questões" subtitle={subject} onClose={onClose} isLight={isLight} wide>
      <div className="space-y-5" onKeyDown={ev => { if (ev.key === 'Enter' && (ev.target as HTMLElement).tagName === 'INPUT') submit(); }}>
        {topics.length > 0 && (
          <label className={`block text-xs font-bold ${muted}`}>
            Tópico
            <select value={sel} onChange={ev => setSel(ev.target.value)} className={`${field} mt-1.5`}>
              <option value="">Sem tópico específico</option>
              {topics.map(tp => <option key={tp} value={tp}>{tp}</option>)}
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-4">
          <label className={`block text-xs font-bold ${muted}`}>
            Acertos
            <input type="number" inputMode="numeric" min={0} value={correct} onChange={ev => setCorrect(ev.target.value)} placeholder="0" className={`${field} mt-1.5 text-lg`} />
          </label>
          <label className={`block text-xs font-bold ${muted}`}>
            Erros
            <input type="number" inputMode="numeric" min={0} value={incorrect} onChange={ev => setIncorrect(ev.target.value)} placeholder="0" className={`${field} mt-1.5 text-lg`} />
          </label>
        </div>

        {e > 0 && (
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <p className={`text-xs font-bold ${muted}`}>Por que você errou? <span className="font-medium">(opcional)</span></p>
              <p className={`text-[11px] ${muted}`} role="status">{classified} de {e} {e === 1 ? 'erro classificado' : 'erros classificados'}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ERROR_REASONS.map(r => {
                const n = reasons[r.id] || 0;
                return (
                  <div key={r.id} className={`flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-xl border ${n > 0 ? '' : (isLight ? 'border-zinc-200' : 'border-zinc-800')}`} style={n > 0 ? { borderColor: r.color, background: r.color + '18' } : undefined}>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: r.color }} aria-hidden="true" />
                    <span className="text-xs font-semibold flex-1 min-w-0 truncate" title={r.label}>{r.label}</span>
                    <button type="button" aria-label={`Menos um erro: ${r.label}`} disabled={n === 0} onClick={() => bump(r.id, -1)} className={`p-1.5 rounded-lg disabled:opacity-30 ${ghost}`}><Minus size={12} /></button>
                    <span className="w-5 text-center text-sm font-black tabular-nums" aria-label={`${n} ${n === 1 ? 'erro' : 'erros'} por: ${r.label}`}>{n}</span>
                    <button type="button" aria-label={`Mais um erro: ${r.label}`} disabled={classified >= e} onClick={() => bump(r.id, 1)} className={`p-1.5 rounded-lg disabled:opacity-30 ${ghost}`}><Plus size={12} /></button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className={`px-4 py-2.5 rounded-xl text-xs font-bold ${ghost}`}>Cancelar</button>
          <button onClick={submit} disabled={c + e === 0} className={`px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-40 ${accentClass}`}>Salvar {c + e > 0 ? `(${c + e})` : ''}</button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ------------------------------ colar edital ------------------------------ */
interface EditalImportProps { subject: string; existing: string[]; isLight: boolean; accentClass: string; onImport: (names: string[]) => void; onClose: () => void }

export const EditalImportModal: React.FC<EditalImportProps> = ({ subject, existing, isLight, accentClass, onImport, onClose }) => {
  const { muted, field, ghost } = useTone(isLight);
  const [text, setText] = useState('');
  const parsed = useMemo(() => parseEditalText(text, existing), [text, existing]);
  const lines = text.split('\n').filter(l => l.trim()).length;
  return (
    <ModalShell title="Colar conteúdo do edital" subtitle={subject} onClose={onClose} isLight={isLight} wide>
      <p className={`text-sm mb-3 ${muted}`}>Cole a lista de tópicos, um por linha. Numeração e marcadores ("1.", "a)", "-", "•") são removidos e repetidos são ignorados.</p>
      <textarea
        value={text} onChange={e => setText(e.target.value)} rows={9} aria-label="Lista de tópicos do edital"
        placeholder={'1. Compreensão e interpretação de textos\n2. Ortografia oficial\n3. Acentuação gráfica\n   ...'}
        className={`${field} font-mono !text-xs leading-relaxed resize-y`}
      />
      <div className="mt-3 min-h-[3.5rem]" role="status">
        {parsed.length > 0 ? (
          <>
            <p className="text-sm font-bold">{parsed.length} {parsed.length === 1 ? 'tópico novo' : 'tópicos novos'}{lines > parsed.length ? <span className={`font-medium ${muted}`}> ({lines - parsed.length} ignorados por repetição ou vazios)</span> : null}</p>
            <ul className={`text-xs mt-1 space-y-0.5 ${muted}`}>
              {parsed.slice(0, 4).map((p, i) => <li key={i} className="truncate">• {p}</li>)}
              {parsed.length > 4 && <li>… e mais {parsed.length - 4}</li>}
            </ul>
          </>
        ) : text.trim() ? <p className={`text-sm ${muted}`}>Nenhum tópico novo encontrado.</p> : null}
      </div>
      <div className="flex justify-end gap-2 mt-4">
        <button onClick={onClose} className={`px-4 py-2.5 rounded-xl text-xs font-bold ${ghost}`}>Cancelar</button>
        <button onClick={() => onImport(parsed)} disabled={parsed.length === 0} className={`px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-40 ${accentClass}`}>Adicionar {parsed.length > 0 ? parsed.length : ''}</button>
      </div>
    </ModalShell>
  );
};

/* ------------------------------ detalhes do tópico ------------------------------ */
interface TopicDetailProps {
  subject: string; topic: string; meta: TopicMetadata; isLight: boolean; accentClass: string;
  onRename: (newName: string) => string | null;      // devolve o nome efetivo (ou null se recusado)
  onMeta: (patch: Partial<TopicMetadata>) => void;
  onCreateNote: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export const TopicDetailModal: React.FC<TopicDetailProps> = ({ subject, topic, meta, isLight, accentClass, onRename, onMeta, onCreateNote, onDelete, onClose }) => {
  const { muted, field, ghost } = useTone(isLight);
  const [name, setName] = useState(topic);
  const [notes, setNotes] = useState(meta.notes || '');
  const [err, setErr] = useState<string | null>(null);
  const status: TopicStatus = meta.status || 'todo';
  const weight = meta.weight || 2;

  const commitName = () => {
    const v = name.trim();
    if (!v || v === topic) { setName(topic); setErr(null); return; }
    const res = onRename(v);
    if (res === null) { setErr('Já existe um tópico com esse nome.'); setName(topic); } else setErr(null);
  };

  return (
    <ModalShell title="Detalhes do tópico" subtitle={subject} onClose={() => { if (notes !== (meta.notes || '')) onMeta({ notes }); onClose(); }} isLight={isLight} wide>
      <div className="space-y-5">
        <label className={`block text-xs font-bold ${muted}`}>
          Nome
          <input value={name} onChange={e => setName(e.target.value)} onBlur={commitName} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} className={`${field} mt-1.5`} />
          {err && <span role="alert" className="block text-rose-500 mt-1 font-medium">{err}</span>}
        </label>

        <div>
          <p className={`text-xs font-bold mb-2 ${muted}`}>Situação no edital</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Situação no edital">
            {TOPIC_STATUSES.map(s => (
              <button key={s.id} role="radio" aria-checked={status === s.id} onClick={() => onMeta({ status: s.id })}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all ${status === s.id ? 'text-white border-transparent shadow-md' : (isLight ? 'border-zinc-200 text-zinc-600 hover:bg-zinc-50' : 'border-zinc-800 text-zinc-300 hover:bg-zinc-800')}`}
                style={status === s.id ? { background: s.color } : undefined}>{s.label}</button>
            ))}
          </div>
        </div>

        <div>
          <p className={`text-xs font-bold mb-2 ${muted}`}>Peso no edital</p>
          <div className="flex gap-2" role="radiogroup" aria-label="Peso no edital">
            {([[1, 'Baixo'], [2, 'Médio'], [3, 'Alto']] as const).map(([w, label]) => (
              <button key={w} role="radio" aria-checked={weight === w} onClick={() => onMeta({ weight: w })}
                className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold border ${weight === w ? accentClass + ' border-transparent' : (isLight ? 'border-zinc-200 text-zinc-600' : 'border-zinc-800 text-zinc-300')}`}>{label}</button>
            ))}
          </div>
        </div>

        <label className={`block text-xs font-bold ${muted}`}>
          Observações rápidas
          <textarea value={notes} onChange={e => setNotes(e.target.value)} onBlur={() => { if (notes !== (meta.notes || '')) onMeta({ notes }); }} rows={4}
            placeholder="Macetes, jurisprudência, pontos de atenção…" className={`${field} mt-1.5 font-medium resize-y`} />
        </label>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button onClick={onCreateNote} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold ${ghost}`}><NotebookPen size={14} /> Criar anotação deste tópico</button>
          <button onClick={() => { if (confirm(`Excluir o tópico "${topic}"? A revisão ligada a ele também é removida; o histórico de questões é mantido.`)) onDelete(); }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 ml-auto"><Trash2 size={14} /> Excluir tópico</button>
        </div>
      </div>
    </ModalShell>
  );
};
