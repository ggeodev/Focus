import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  NotebookPen, Search, Plus, Trash2, Pin, Clock, ChevronRight, PenLine, FileText, LayoutTemplate, BookOpen, Target,
  Lightbulb, ClipboardList, CalendarDays, Table, Quote, ImagePlus, StickyNote, X, Maximize2, Minimize2, Copy, Download, Type,
  BookmarkPlus, ZoomIn, Tag, Camera, CopyPlus,
} from 'lucide-react';
import { AppState, Note, NoteTemplate, NotebookPrefs } from '../types';
import RichEditor, { RichEditorHandle } from './RichEditor';
import { BUILTIN_TEMPLATES, BuiltinTemplate, fillTemplate } from '../services/noteTemplates';
import {
  countWords, firstImageOf, formatNoteDate, htmlToText, makeSnippet, matchNote, noteText, noteToHtml, parseQuery, sanitizeHtml, NoteMatch,
} from '../services/richText';
import { ImageError, pickImageFiles, resizeImage } from '../services/imageTools';
import { NOTEBOOK_FONTS, NOTEBOOK_SIZES, NOTEBOOK_WIDTHS, ensureFont } from '../services/appearance';
import { DEFAULT_NOTEBOOK_PREFS } from '../constants/initialState';
import Portal from './Portal';
import { ACCENT_HEX } from '../constants/accents';

export type NotebookIntent =
  | { type: 'open'; noteId: string }
  | { type: 'new'; subject?: string; topic?: string; templateId?: string; title?: string };

interface NotebookViewProps {
  state: AppState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  theme: 'dark' | 'light';
  t: any;
  intent?: NotebookIntent | null;
  onIntentHandled?: () => void;
}

const ACCENTS = ACCENT_HEX;

const TEMPLATE_ICONS: Record<BuiltinTemplate['icon'], React.ComponentType<any>> = {
  blank: FileText, cornell: LayoutTemplate, lesson: BookOpen, error: Target, feynman: Lightbulb, onepage: StickyNote,
  checklist: ClipboardList, journal: CalendarDays, compare: Table, book: Quote,
};

// Texto das notas em cache (evita reprocessar HTML grande a cada tecla digitada)
const textCache = new Map<string, { u: string; t: string }>();
const textOf = (n: Note): string => {
  const hit = textCache.get(n.id);
  if (hit && hit.u === n.updatedAt) return hit.t;
  const t = noteText(n);
  textCache.set(n.id, { u: n.updatedAt, t });
  return t;
};

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const cleanTag = (s: string) => s.trim().replace(/^#+/, '').toLowerCase().slice(0, 24);

const NotebookView: React.FC<NotebookViewProps> = ({ state, updateState, theme, t, intent, onIntentHandled }) => {
  const isLight = theme === 'light';
  const isMinimalist = state.settings.isMinimalistMode;
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accentHex = ACCENTS[primaryColor] || ACCENTS.indigo;
  const accentClass = isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white`;
  const prefs: NotebookPrefs = { ...DEFAULT_NOTEBOOK_PREFS, ...(state.settings.notebook || {}) };

  const notes = state.caderno || [];
  const customTemplates = state.noteTemplates || [];

  const [selectedSubject, setSelectedSubject] = useState('Todos');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'recent' | 'title' | 'created'>('recent');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [writingMode, setWritingMode] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [lightbox, setLightbox] = useState(false);
  const [status, setStatus] = useState<{ kind: 'saved' | 'saving'; at: Date } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState('');
  const [words, setWords] = useState(0);

  const editorRef = useRef<RichEditorHandle>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);

  const activeNote = useMemo(() => notes.find(n => n.id === activeId) || null, [notes, activeId]);

  // HTML inicial do editor: só muda ao trocar de nota (nunca a cada tecla, senão o cursor pularia)
  const initialHtml = useMemo(
    () => (activeNote ? noteToHtml(activeNote) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeId]
  );

  useEffect(() => { if (activeNote) setWords(countWords(textOf(activeNote))); }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  // carrega as fontes escolhidas para o caderno
  useEffect(() => { ensureFont(NOTEBOOK_FONTS[prefs.font].href); }, [prefs.font]);

  const flashToast = (msg: string) => { setToast(msg); window.setTimeout(() => setToast(null), 3200); };

  /* ---------------- escrita no estado ---------------- */
  const patchNote = useCallback((id: string, patch: Partial<Note>) => {
    updateState(prev => ({
      ...prev,
      caderno: (prev.caderno || []).map(n => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)),
    }));
  }, [updateState]);

  const onEditorChange = useCallback((html: string, forId: string) => {
    patchNote(forId, { content: html, format: 'html' });
    setStatus({ kind: 'saved', at: new Date() });
    setWords(countWords(htmlToText(html)));
  }, [patchNote]);

  const setPrefs = (patch: Partial<NotebookPrefs>) =>
    updateState(prev => ({ ...prev, settings: { ...prev.settings, notebook: { ...DEFAULT_NOTEBOOK_PREFS, ...(prev.settings.notebook || {}), ...patch } } }));

  const createNote = useCallback((opts: { template?: NoteTemplate; subject?: string; topic?: string; title?: string; cover?: string }) => {
    const id = newId();
    const now = new Date().toISOString();
    const subject = opts.subject || (selectedSubject !== 'Todos' ? selectedSubject : (state.subjects[0] || 'Geral'));
    const isImage = !!opts.cover;
    const tpl = opts.template;
    const content = isImage ? '<p><br></p>' : fillTemplate(tpl?.content || '<p><br></p>', { materia: subject, topico: opts.topic });
    const note: Note = {
      id, subject, topic: opts.topic,
      title: opts.title ?? (tpl && tpl.id !== 'blank' ? tpl.name : 'Nova anotação'),
      content, format: 'html', kind: isImage ? 'image' : undefined, cover: opts.cover,
      tags: [], template: tpl?.id, createdAt: now, updatedAt: now, isPinned: false,
    };
    updateState(prev => ({ ...prev, caderno: [note, ...(prev.caderno || [])] }));
    setActiveId(id);
    setShowGallery(false);
    setSearch('');
    return id;
  }, [selectedSubject, state.subjects, updateState]);

  const createImageNote = useCallback(async (file: File) => {
    try {
      const { dataUrl } = await resizeImage(file, { maxSide: 2200, quality: 0.88 });
      createNote({ cover: dataUrl, title: file.name.replace(/\.[^.]+$/, '') || 'Imagem' });
    } catch (e) {
      flashToast(e instanceof ImageError ? e.message : 'Não foi possível abrir a imagem.');
    }
  }, [createNote]);

  // Pedidos vindos de fora (atalho de nota rápida, "criar nota" no mapa de fraquezas, busca global)
  useEffect(() => {
    if (!intent) return;
    if (intent.type === 'open') {
      if (notes.some(n => n.id === intent.noteId)) setActiveId(intent.noteId);
    } else {
      const tpl = [...BUILTIN_TEMPLATES, ...customTemplates].find(x => x.id === (intent.templateId || 'blank'));
      createNote({ template: tpl, subject: intent.subject, topic: intent.topic, title: intent.title });
    }
    onIntentHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent]);

  const deleteNote = (id: string) => {
    if (!confirm('Excluir esta anotação permanentemente?')) return;
    updateState(prev => ({ ...prev, caderno: (prev.caderno || []).filter(n => n.id !== id) }));
    textCache.delete(id);
    if (activeId === id) setActiveId(null);
  };

  const duplicateNote = (n: Note) => {
    editorRef.current?.flush();
    const id = newId();
    const now = new Date().toISOString();
    const base = activeId === n.id ? (notes.find(x => x.id === n.id) || n) : n;
    updateState(prev => ({ ...prev, caderno: [{ ...base, id, title: `${base.title || 'Sem título'} (cópia)`, createdAt: now, updatedAt: now, isPinned: false }, ...(prev.caderno || [])] }));
    setActiveId(id);
  };

  const togglePin = (id: string) =>
    updateState(prev => ({ ...prev, caderno: (prev.caderno || []).map(n => (n.id === id ? { ...n, isPinned: !n.isPinned } : n)) }));

  const addTag = (id: string, raw: string) => {
    const tag = cleanTag(raw);
    if (!tag) return;
    const cur = notes.find(n => n.id === id)?.tags || [];
    if (cur.includes(tag) || cur.length >= 10) return;
    patchNote(id, { tags: [...cur, tag] });
  };
  const removeTag = (id: string, tag: string) =>
    patchNote(id, { tags: (notes.find(n => n.id === id)?.tags || []).filter(x => x !== tag) });

  const saveAsTemplate = () => {
    const name = templateName.trim();
    if (!name || !activeNote) return;
    const html = editorRef.current?.getHtml() || sanitizeHtml(activeNote.content);
    updateState(prev => ({ ...prev, noteTemplates: [...(prev.noteTemplates || []), { id: `custom-${newId()}`, name, description: 'Modelo criado por você', content: html }] }));
    setShowSaveTemplate(false); setTemplateName('');
    flashToast(`Modelo "${name}" salvo.`);
  };

  const deleteTemplate = (id: string) => {
    if (!confirm('Excluir este modelo? As notas já criadas com ele não mudam.')) return;
    updateState(prev => ({ ...prev, noteTemplates: (prev.noteTemplates || []).filter(x => x.id !== id) }));
  };

  const exportHtml = () => {
    if (!activeNote) return;
    editorRef.current?.flush();
    const cur = notes.find(n => n.id === activeNote.id) || activeNote;
    const title = (cur.title || 'Anotação').replace(/</g, '&lt;');
    const doc = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:system-ui,sans-serif;max-width:48rem;margin:2.5rem auto;padding:0 1.2rem;line-height:1.7;color:#18181b}img{max-width:100%;border-radius:8px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #a1a1aa;padding:.5rem;vertical-align:top}mark{background:#fde68a}blockquote{border-left:4px solid #6366f1;margin:1rem 0;padding:.2rem 1rem;background:#f4f4f5}ul.todo{list-style:none;padding-left:0}ul.todo li::before{content:"☐ "}ul.todo li[data-done="true"]::before{content:"☑ "}ul.todo li[data-done="true"]{text-decoration:line-through;opacity:.6}</style></head><body><h1>${title}</h1>${cur.cover ? `<p><img src="${cur.cover}" alt=""></p>` : ''}${noteToHtml(cur)}</body></html>`;
    const url = URL.createObjectURL(new Blob([doc], { type: 'text/html' }));
    const a = document.createElement('a');
    a.href = url; a.download = `${(cur.title || 'anotacao').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50) || 'anotacao'}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copyText = async () => {
    if (!activeNote) return;
    editorRef.current?.flush();
    try {
      await navigator.clipboard.writeText(htmlToText(editorRef.current?.getHtml() || activeNote.content));
      flashToast('Texto copiado.');
    } catch { flashToast('Não foi possível copiar.'); }
  };

  const replaceCover = async (file: File | undefined) => {
    if (!file || !activeNote) return;
    try {
      const { dataUrl } = await resizeImage(file, { maxSide: 2200, quality: 0.88 });
      patchNote(activeNote.id, { cover: dataUrl, kind: 'image' });
    } catch (e) { flashToast(e instanceof ImageError ? e.message : 'Não foi possível abrir a imagem.'); }
  };

  /* ---------------- filtros e busca ---------------- */
  const parsed = useMemo(() => parseQuery(search), [search]);
  const searching = parsed.terms.length > 0 || parsed.tags.length > 0;

  const allTags = useMemo(() => {
    const count = new Map<string, number>();
    notes.forEach(n => (n.tags || []).forEach(tg => count.set(tg, (count.get(tg) || 0) + 1)));
    return Array.from(count.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
  }, [notes]);

  const results = useMemo(() => {
    const rows: { n: Note; m: NoteMatch }[] = [];
    for (const n of notes) {
      if (selectedSubject !== 'Todos' && n.subject !== selectedSubject) continue;
      if (tagFilter && !(n.tags || []).includes(tagFilter)) continue;
      const m = matchNote(n, parsed, searching ? textOf(n) : '');
      if (m) rows.push({ n, m });
    }
    return rows.sort((a, b) => {
      if (!!a.n.isPinned !== !!b.n.isPinned) return a.n.isPinned ? -1 : 1;
      if (searching && a.m.score !== b.m.score) return b.m.score - a.m.score;
      if (sort === 'title') return (a.n.title || '').localeCompare(b.n.title || '', 'pt-BR');
      const key = sort === 'created' ? 'createdAt' : 'updatedAt';
      return new Date(b.n[key]).getTime() - new Date(a.n[key]).getTime();
    });
  }, [notes, selectedSubject, tagFilter, parsed, searching, sort]);

  // atalhos: "/" busca, Esc sai dos modos
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); setWritingMode(false); searchRef.current?.focus(); }
      if (e.key === 'Escape') {
        if (showGallery) setShowGallery(false);
        else if (showSaveTemplate) setShowSaveTemplate(false);
        else if (lightbox) setLightbox(false);
        else if (showPrefs) setShowPrefs(false);
        else if (writingMode) setWritingMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showGallery, showSaveTemplate, lightbox, showPrefs, writingMode]);

  /* ---------------- estilos ---------------- */
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const chip = (on: boolean) => `px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border ${
    on ? (isMinimalist ? (isLight ? 'bg-black text-white border-black' : 'bg-white text-black border-white') : `bg-${primaryColor}-600 text-white border-${primaryColor}-600`)
       : (isLight ? 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50' : 'bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:bg-zinc-800')}`;
  const field = `bg-transparent outline-none ${isLight ? 'text-zinc-800 placeholder-zinc-400' : 'text-zinc-100 placeholder-zinc-600'}`;
  const iconBtn = `p-2 rounded-xl transition-colors ${isLight ? 'text-zinc-500 hover:bg-zinc-100' : 'text-zinc-400 hover:bg-white/10'}`;

  const fontCss = NOTEBOOK_FONTS[prefs.font].css;
  const sizePx = prefs.font === 'hand' ? NOTEBOOK_SIZES[prefs.fontSize].hand : NOTEBOOK_SIZES[prefs.fontSize].px;

  const subjectColor = (s: string) => state.subjectColors[s] || '#71717a';

  const subjectTopics = activeNote ? (state.topics[activeNote.subject] || []) : [];

  /* ---------------- partes da interface ---------------- */
  const renderCard = ({ n }: { n: Note }) => {
    const text = textOf(n);
    const snip = searching ? makeSnippet(text, parsed.terms) : null;
    const thumb = firstImageOf(n);
    const active = activeId === n.id;
    return (
      <li key={n.id}>
        <div
          role="button" tabIndex={0}
          onClick={() => { editorRef.current?.flush(); setActiveId(n.id); }}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); editorRef.current?.flush(); setActiveId(n.id); } }}
          aria-current={active}
          className={`group w-full text-left p-4 rounded-2xl border cursor-pointer transition-all flex gap-3 ${
            active
              ? (isMinimalist ? (isLight ? 'bg-zinc-100 border-zinc-300' : 'bg-zinc-800 border-zinc-600') : (isLight ? `bg-${primaryColor}-50 border-${primaryColor}-200 shadow-md` : 'bg-zinc-800/90 border-zinc-600 shadow-md'))
              : (isLight ? 'bg-white border-zinc-100 hover:border-zinc-300' : 'bg-zinc-900/40 border-zinc-800 hover:bg-zinc-800/60')
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: isMinimalist ? '#71717a' : subjectColor(n.subject) }} />
              <span className={`text-[11px] font-semibold truncate ${muted}`}>{n.subject}{n.topic ? ` · ${n.topic}` : ''}</span>
              {n.isPinned && <Pin size={12} className="ml-auto shrink-0 text-amber-500 fill-amber-500 rotate-45" aria-label="Fixada" />}
            </div>
            <h3 className={`font-bold text-sm line-clamp-1 ${strong}`}>{n.title || 'Sem título'}</h3>
            <p className={`text-xs mt-1 line-clamp-2 ${muted}`}>
              {snip ? (<>{snip.before}<mark className="bg-yellow-300/60 text-inherit rounded px-0.5">{snip.hit}</mark>{snip.after}</>)
                    : (text.replace(/\s+/g, ' ').slice(0, 130) || (n.kind === 'image' ? 'Anotação em imagem' : 'Sem conteúdo ainda…'))}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              {(n.tags || []).slice(0, 3).map(tg => (
                <span key={tg} className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${isLight ? 'bg-zinc-100 text-zinc-500' : 'bg-zinc-800 text-zinc-400'}`}>#{tg}</span>
              ))}
              <span className={`ml-auto text-[10px] font-mono ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}>{formatNoteDate(n.updatedAt)}</span>
            </div>
          </div>
          {thumb && <img src={thumb} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0 self-center" />}
        </div>
      </li>
    );
  };

  const listPanel = (
    <section
      aria-label="Lista de anotações"
      className={`w-full lg:w-[22rem] lg:shrink-0 flex flex-col gap-3 min-h-0 ${activeId ? 'hidden lg:flex' : 'flex'} ${writingMode ? 'lg:hidden' : ''}`}
      onDragOver={e => { if (Array.from<DataTransferItem>(e.dataTransfer.items || []).some(i => i.kind === 'file')) e.preventDefault(); }}
      onDrop={e => { const f = pickImageFiles(e.dataTransfer.files)[0]; if (f) { e.preventDefault(); createImageNote(f); } }}
    >
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-3 rounded-2xl shadow-lg ${accentClass}`}><NotebookPen size={22} /></div>
          <div className="min-w-0">
            <h1 className={`text-2xl font-black leading-none ${strong}`}>Caderno</h1>
            <p className={`text-xs mt-1 ${muted}`}>{results.length === notes.length ? `${notes.length} ${notes.length === 1 ? 'anotação' : 'anotações'}` : `${results.length} de ${notes.length}`}</p>
          </div>
        </div>
        <button onClick={() => setShowGallery(true)} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg active:scale-95 transition-all ${accentClass}`}>
          <Plus size={16} /> Nova
        </button>
      </header>

      <div className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'}`}>
        <Search size={16} className="text-zinc-500 shrink-0" />
        <input
          ref={searchRef} value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Buscar em tudo… (use / para focar)" aria-label="Buscar anotações"
          className={`flex-1 min-w-0 text-sm font-medium ${field}`}
        />
        {search && <button onClick={() => setSearch('')} aria-label="Limpar busca" className="text-zinc-500 hover:text-zinc-300"><X size={15} /></button>}
      </div>
      {searching && <p className={`text-[11px] -mt-1 px-1 ${muted}`}>Ignora acentos e maiúsculas. Todas as palavras precisam aparecer; use #etiqueta para filtrar.</p>}

      <div className="overflow-x-auto custom-scrollbar pb-1">
        <div className="flex gap-2">
          <button onClick={() => setSelectedSubject('Todos')} className={chip(selectedSubject === 'Todos')}>Todas</button>
          {state.subjects.map(s => (
            <button key={s} onClick={() => setSelectedSubject(s)} className={chip(selectedSubject === s)}>{s}</button>
          ))}
        </div>
      </div>
      {allTags.length > 0 && (
        <div className="overflow-x-auto custom-scrollbar pb-1">
          <div className="flex gap-2 items-center">
            <Tag size={13} className={muted} aria-hidden="true" />
            {allTags.map(([tg, c]) => (
              <button key={tg} onClick={() => setTagFilter(tagFilter === tg ? null : tg)} className={chip(tagFilter === tg)} aria-pressed={tagFilter === tg}>#{tg} <span className="opacity-60">{c}</span></button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs">
        <label className={`flex items-center gap-2 ${muted}`}>
          Ordenar
          <select value={sort} onChange={e => setSort(e.target.value as any)} className={`rounded-lg px-2 py-1 border text-xs font-semibold ${isLight ? 'bg-white border-zinc-200 text-zinc-700' : 'bg-zinc-900 border-zinc-800 text-zinc-300'}`}>
            <option value="recent">Editadas recentemente</option>
            <option value="created">Criadas recentemente</option>
            <option value="title">Título (A-Z)</option>
          </select>
        </label>
      </div>

      <ul className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5 pr-1 min-h-0">
        {results.length > 0 ? results.map(renderCard) : (
          <li className="text-center py-12">
            <NotebookPen size={44} className="mx-auto mb-3 text-zinc-500 opacity-50" />
            <p className={`text-sm font-semibold ${muted}`}>{notes.length === 0 ? 'Seu caderno está vazio.' : 'Nada encontrado.'}</p>
            {notes.length === 0
              ? <button onClick={() => setShowGallery(true)} className={`mt-4 px-5 py-2.5 rounded-xl text-xs font-bold ${accentClass}`}>Escolher um modelo</button>
              : <button onClick={() => { setSearch(''); setTagFilter(null); setSelectedSubject('Todos'); }} className={`mt-3 text-xs font-semibold underline ${muted}`}>Limpar filtros</button>}
          </li>
        )}
      </ul>
    </section>
  );

  const sheetBg = isLight ? 'bg-white border-zinc-200' : 'bg-[#0c0c0e]/95 border-zinc-800';

  const prefsPopover = showPrefs && (
    <div className={`absolute right-4 top-16 z-30 w-72 p-4 rounded-2xl border shadow-2xl ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-700'}`} role="dialog" aria-label="Aparência do texto">
      <p className={`text-xs font-bold mb-2 ${muted}`}>Tamanho do texto</p>
      <div className="flex gap-1.5 mb-4">
        {(Object.keys(NOTEBOOK_SIZES) as NotebookPrefs['fontSize'][]).map(k => (
          <button key={k} onClick={() => setPrefs({ fontSize: k })} aria-pressed={prefs.fontSize === k} className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${prefs.fontSize === k ? accentClass : (isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-800 text-zinc-300')}`}>{NOTEBOOK_SIZES[k].name}</button>
        ))}
      </div>
      <p className={`text-xs font-bold mb-2 ${muted}`}>Fonte</p>
      <div className="grid grid-cols-2 gap-1.5 mb-4">
        {(Object.keys(NOTEBOOK_FONTS) as NotebookPrefs['font'][]).map(k => (
          <button key={k} onClick={() => setPrefs({ font: k })} aria-pressed={prefs.font === k} style={{ fontFamily: NOTEBOOK_FONTS[k].css }} className={`py-2 rounded-lg text-sm ${prefs.font === k ? accentClass : (isLight ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-800 text-zinc-200')}`}>{NOTEBOOK_FONTS[k].name}</button>
        ))}
      </div>
      <p className={`text-xs font-bold mb-2 ${muted}`}>Largura da página</p>
      <div className="flex gap-1.5">
        {(Object.keys(NOTEBOOK_WIDTHS) as NotebookPrefs['width'][]).map(k => (
          <button key={k} onClick={() => setPrefs({ width: k })} aria-pressed={prefs.width === k} className={`flex-1 py-1.5 rounded-lg text-xs font-bold ${prefs.width === k ? accentClass : (isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-800 text-zinc-300')}`}>{NOTEBOOK_WIDTHS[k].name}</button>
        ))}
      </div>
    </div>
  );

  const editorPanel = (
    <section
      aria-label="Editor da anotação"
      className={`relative flex-1 min-w-0 flex flex-col min-h-0 rounded-[2rem] border overflow-hidden shadow-2xl ${sheetBg} ${activeId ? 'flex' : 'hidden lg:flex'}`}
    >
      {activeNote ? (
        <>
          <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 sm:px-6 py-3 border-b ${isLight ? 'border-zinc-100' : 'border-white/10'}`}>
            <button onClick={() => { editorRef.current?.flush(); setActiveId(null); }} className={`lg:hidden ${iconBtn}`} aria-label="Voltar para a lista"><ChevronRight className="rotate-180" size={20} /></button>
            <select
              value={activeNote.subject} aria-label="Matéria"
              onChange={e => patchNote(activeNote.id, { subject: e.target.value, topic: undefined })}
              className={`text-xs font-bold rounded-lg px-2 py-1.5 border ${isLight ? 'bg-white border-zinc-200 text-zinc-700' : 'bg-zinc-900 border-zinc-800 text-zinc-200'}`}
              style={isMinimalist ? undefined : { borderColor: subjectColor(activeNote.subject) + '88' }}
            >
              {Array.from(new Set([activeNote.subject, ...state.subjects])).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            {subjectTopics.length > 0 && (
              <select
                value={activeNote.topic || ''} aria-label="Tópico"
                onChange={e => patchNote(activeNote.id, { topic: e.target.value || undefined })}
                className={`text-xs font-semibold rounded-lg px-2 py-1.5 border max-w-[11rem] ${isLight ? 'bg-white border-zinc-200 text-zinc-600' : 'bg-zinc-900 border-zinc-800 text-zinc-300'}`}
              >
                <option value="">Sem tópico</option>
                {subjectTopics.map(tp => <option key={tp} value={tp}>{tp}</option>)}
              </select>
            )}
            <span className={`text-[11px] inline-flex items-center gap-1 ${muted}`} role="status">
              <Clock size={11} />
              {status?.kind === 'saving' ? 'Salvando…' : status ? `Salvo às ${status.at.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Salvo automaticamente'}
            </span>
            <div className="ml-auto flex items-center gap-0.5">
              <button onClick={() => togglePin(activeNote.id)} className={`${iconBtn} ${activeNote.isPinned ? 'text-amber-500' : ''}`} aria-label={activeNote.isPinned ? 'Desafixar' : 'Fixar no topo'} aria-pressed={!!activeNote.isPinned} title="Fixar no topo"><Pin size={17} className={activeNote.isPinned ? 'fill-amber-500' : ''} /></button>
              <button onClick={() => setShowPrefs(v => !v)} className={iconBtn} aria-label="Aparência do texto" aria-expanded={showPrefs} title="Fonte, tamanho e largura"><Type size={17} /></button>
              <button onClick={() => { editorRef.current?.flush(); setShowSaveTemplate(true); }} className={iconBtn} aria-label="Salvar como modelo" title="Salvar como modelo"><BookmarkPlus size={17} /></button>
              <button onClick={() => duplicateNote(activeNote)} className={iconBtn} aria-label="Duplicar" title="Duplicar"><CopyPlus size={17} /></button>
              <button onClick={copyText} className={iconBtn} aria-label="Copiar texto" title="Copiar texto"><Copy size={17} /></button>
              <button onClick={exportHtml} className={iconBtn} aria-label="Baixar como página (.html)" title="Baixar como .html"><Download size={17} /></button>
              <button onClick={() => setWritingMode(v => !v)} className={iconBtn} aria-label={writingMode ? 'Sair do modo escrita' : 'Modo escrita (tela cheia)'} aria-pressed={writingMode} title={writingMode ? 'Sair do modo escrita (Esc)' : 'Modo escrita'}>{writingMode ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button>
              <button onClick={() => deleteNote(activeNote.id)} className={`${iconBtn} hover:text-rose-500`} aria-label="Excluir anotação" title="Excluir"><Trash2 size={17} /></button>
            </div>
          </div>
          {prefsPopover}

          <div className="px-6 sm:px-10 pt-6 pb-2 mx-auto w-full" style={{ maxWidth: NOTEBOOK_WIDTHS[prefs.width].css }}>
            <input
              value={activeNote.title}
              onChange={e => patchNote(activeNote.id, { title: e.target.value })}
              placeholder="Título da anotação" aria-label="Título"
              className={`w-full text-3xl md:text-4xl font-black font-display tracking-tight ${field}`}
            />
            <div className="flex flex-wrap items-center gap-1.5 mt-3">
              {(activeNote.tags || []).map(tg => (
                <span key={tg} className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg ${isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-800 text-zinc-300'}`}>
                  #{tg}
                  <button onClick={() => removeTag(activeNote.id, tg)} aria-label={`Remover etiqueta ${tg}`} className="opacity-60 hover:opacity-100"><X size={12} /></button>
                </span>
              ))}
              <input
                value={tagDraft} onChange={e => setTagDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(activeNote.id, tagDraft); setTagDraft(''); } if (e.key === 'Backspace' && !tagDraft && activeNote.tags?.length) removeTag(activeNote.id, activeNote.tags[activeNote.tags.length - 1]); }}
                onBlur={() => { if (tagDraft) { addTag(activeNote.id, tagDraft); setTagDraft(''); } }}
                placeholder="+ etiqueta" aria-label="Adicionar etiqueta"
                className={`text-xs font-semibold w-24 ${field}`}
              />
            </div>
          </div>

          {activeNote.kind === 'image' && activeNote.cover && (
            <div className="px-6 sm:px-10 pb-3 mx-auto w-full" style={{ maxWidth: NOTEBOOK_WIDTHS[prefs.width].css }}>
              <div className={`relative rounded-2xl overflow-hidden border ${isLight ? 'border-zinc-200 bg-zinc-50' : 'border-white/10 bg-black/30'}`}>
                <img src={activeNote.cover} alt={activeNote.title || 'Imagem da anotação'} className="w-full max-h-[40vh] object-contain cursor-zoom-in" onClick={() => setLightbox(true)} />
                <div className="absolute top-3 right-3 flex gap-1.5">
                  <button onClick={() => setLightbox(true)} aria-label="Ampliar imagem" className="p-2 rounded-xl bg-black/60 text-white hover:bg-black/80"><ZoomIn size={16} /></button>
                  <button onClick={() => replaceInput.current?.click()} aria-label="Trocar imagem" className="p-2 rounded-xl bg-black/60 text-white hover:bg-black/80"><Camera size={16} /></button>
                </div>
                <input ref={replaceInput} type="file" accept="image/*" className="hidden" aria-label="Escolher nova imagem" onChange={e => { replaceCover(e.target.files?.[0]); e.target.value = ''; }} />
              </div>
              <p className={`text-xs mt-2 ${muted}`}>A imagem é a anotação. Use o espaço abaixo para transcrever, comentar ou listar dúvidas.</p>
            </div>
          )}

          <RichEditor
            ref={editorRef}
            noteId={activeNote.id}
            initialHtml={initialHtml}
            placeholder={activeNote.kind === 'image' ? 'Comentários, transcrição ou dúvidas sobre a imagem…' : 'Comece a escrever… (# título, - lista, [] tarefa, > citação)'}
            onChange={onEditorChange}
            onDirty={() => setStatus({ kind: 'saving', at: new Date() })}
            onError={flashToast}
            fontFamily={fontCss}
            fontSizePx={sizePx}
            maxWidth={NOTEBOOK_WIDTHS[prefs.width].css}
            theme={theme}
            accent={accentHex}
          />

          <footer className={`px-6 py-2 text-[11px] flex items-center justify-between border-t ${isLight ? 'border-zinc-100 text-zinc-400' : 'border-white/10 text-zinc-500'}`}>
            <span>{words} {words === 1 ? 'palavra' : 'palavras'}</span>
            <span>Criada em {new Date(activeNote.createdAt).toLocaleDateString('pt-BR')}</span>
          </footer>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-10">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-5 ${isLight ? 'bg-zinc-100' : 'bg-zinc-900'}`}><PenLine size={34} className="text-zinc-400" /></div>
          <h2 className={`text-xl font-bold mb-2 ${strong}`}>Escolha uma anotação ou comece uma nova</h2>
          <p className={`text-sm max-w-sm ${muted}`}>Há modelos prontos (Cornell, resumo de aula, caderno de erros, Feynman…) e você também pode criar os seus.</p>
          <button onClick={() => setShowGallery(true)} className={`mt-6 px-7 py-3 rounded-xl font-bold text-xs shadow-lg ${accentClass}`}>Nova anotação</button>
        </div>
      )}
    </section>
  );

  const modalShell = (title: string, onClose: () => void, children: React.ReactNode, wide = false) => (
    <Portal>
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-4xl' : 'max-w-md'} max-h-[88vh] overflow-y-auto custom-scrollbar rounded-[2rem] border p-6 sm:p-8 shadow-2xl ${isLight ? 'bg-white border-zinc-200' : 'bg-[#101013] border-zinc-800'}`}>
        <div className="flex items-center justify-between mb-5">
          <h2 className={`text-xl font-black font-display ${strong}`}>{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className={iconBtn}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
    </Portal>
  );

  const gallery = showGallery && modalShell('Nova anotação', () => setShowGallery(false), (
    <div>
      <p className={`text-sm mb-5 ${muted}`}>Comece de um modelo ou de uma página em branco. Tudo pode ser editado depois.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {BUILTIN_TEMPLATES.map(tpl => {
          const Icon = TEMPLATE_ICONS[tpl.icon] || FileText;
          return (
            <button key={tpl.id} onClick={() => createNote({ template: tpl })} className={`text-left p-4 rounded-2xl border transition-all hover:-translate-y-0.5 hover:shadow-lg ${isLight ? 'bg-zinc-50 border-zinc-200 hover:border-zinc-300' : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-600'}`}>
              <Icon size={20} className={muted} aria-hidden="true" />
              <p className={`font-bold text-sm mt-3 ${strong}`}>{tpl.name}</p>
              <p className={`text-xs mt-1 leading-relaxed ${muted}`}>{tpl.description}</p>
            </button>
          );
        })}
        <button onClick={() => coverInput.current?.click()} className={`text-left p-4 rounded-2xl border border-dashed transition-all hover:-translate-y-0.5 ${isLight ? 'border-zinc-300 hover:bg-zinc-50' : 'border-zinc-700 hover:bg-zinc-900/60'}`}>
          <ImagePlus size={20} className={muted} aria-hidden="true" />
          <p className={`font-bold text-sm mt-3 ${strong}`}>Imagem como anotação</p>
          <p className={`text-xs mt-1 leading-relaxed ${muted}`}>Foto do caderno de papel ou print de tela vira a própria nota.</p>
        </button>
      </div>
      <input ref={coverInput} type="file" accept="image/*" className="hidden" aria-label="Escolher imagem para a anotação" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) createImageNote(f); }} />
      {customTemplates.length > 0 && (
        <>
          <h3 className={`text-sm font-bold mt-7 mb-3 ${strong}`}>Seus modelos</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {customTemplates.map(tpl => (
              <div key={tpl.id} className={`relative p-4 rounded-2xl border ${isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/60 border-zinc-800'}`}>
                <button onClick={() => createNote({ template: tpl })} className="text-left w-full">
                  <BookmarkPlus size={20} className={muted} aria-hidden="true" />
                  <p className={`font-bold text-sm mt-3 pr-6 ${strong}`}>{tpl.name}</p>
                  <p className={`text-xs mt-1 ${muted}`}>{tpl.description || 'Modelo seu'}</p>
                </button>
                <button onClick={() => deleteTemplate(tpl.id)} aria-label={`Excluir modelo ${tpl.name}`} className="absolute top-3 right-3 p-1.5 rounded-lg text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  ), true);

  const saveTemplateModal = showSaveTemplate && modalShell('Salvar como modelo', () => setShowSaveTemplate(false), (
    <div>
      <p className={`text-sm mb-4 ${muted}`}>A estrutura atual desta nota vira um modelo reutilizável.</p>
      <input
        autoFocus value={templateName} onChange={e => setTemplateName(e.target.value)} maxLength={40}
        onKeyDown={e => { if (e.key === 'Enter') saveAsTemplate(); }}
        placeholder="Nome do modelo (ex.: Resumo de Direito)" aria-label="Nome do modelo"
        className={`w-full px-4 py-3 rounded-xl border text-sm font-semibold ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'} outline-none`}
      />
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={() => setShowSaveTemplate(false)} className={`px-4 py-2.5 rounded-xl text-xs font-bold ${isLight ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-800 text-zinc-200'}`}>Cancelar</button>
        <button onClick={saveAsTemplate} disabled={!templateName.trim()} className={`px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-40 ${accentClass}`}>Salvar modelo</button>
      </div>
    </div>
  ));

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] gap-5 animate-fade-in pb-2" style={writingMode ? { height: 'calc(100vh - 90px)' } : undefined}>
      {listPanel}
      {editorPanel}
      {gallery}
      {saveTemplateModal}
      {lightbox && activeNote?.cover && (
        <Portal><div className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-4 cursor-zoom-out animate-fade-in" onClick={() => setLightbox(false)} role="dialog" aria-modal="true" aria-label="Imagem ampliada">
          <img src={activeNote.cover} alt={activeNote.title || 'Imagem'} className="max-w-full max-h-full object-contain rounded-xl" />
          <button onClick={() => setLightbox(false)} aria-label="Fechar" className="absolute top-5 right-5 p-3 rounded-full bg-white/10 text-white hover:bg-white/20"><X size={20} /></button>
        </div></Portal>
      )}
      {toast && <Portal><div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 rounded-2xl bg-zinc-900 text-white text-sm font-semibold shadow-2xl border border-white/10">{toast}</div></Portal>}
    </div>
  );
};

export default React.memo(NotebookView);
