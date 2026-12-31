import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import {
  Bold, Italic, Underline, Strikethrough, Highlighter, Heading1, Heading2, List, ListOrdered, ListChecks,
  Quote, Minus, ImagePlus, Table, Eraser, Undo2, Redo2, Trash2,
} from 'lucide-react';
import { sanitizeHtml } from '../services/richText';
import { pickImageFiles, resizeImage, ImageError } from '../services/imageTools';

export interface RichEditorHandle {
  getHtml: () => string;
  flush: () => void;
  focus: () => void;
  insertImageFiles: (files: File[]) => Promise<void>;
}

interface Props {
  noteId: string;
  initialHtml: string;
  placeholder?: string;
  /** `forNoteId` é a nota a que esse HTML pertence (importante ao trocar de nota com salvamento pendente). */
  onChange: (html: string, forNoteId: string) => void;
  onSaveShortcut?: () => void;
  /** Disparado na primeira alteração depois de um salvamento (para mostrar "Salvando…"). */
  onDirty?: () => void;
  onError?: (message: string) => void;
  fontFamily: string;
  fontSizePx: number;
  maxWidth: string;
  theme: 'dark' | 'light';
  accent: string;
  extraTools?: React.ReactNode;
}

type Active = { bold: boolean; italic: boolean; underline: boolean; strike: boolean; block: string; ul: boolean; ol: boolean; todo: boolean; mark: boolean };
const NO_ACTIVE: Active = { bold: false, italic: false, underline: false, strike: false, block: 'p', ul: false, ol: false, todo: false, mark: false };

const DEBOUNCE_MS = 450;

const RichEditor = forwardRef<RichEditorHandle, Props>(({
  noteId, initialHtml, placeholder, onChange, onSaveShortcut, onDirty, onError, fontFamily, fontSizePx, maxWidth, theme, accent, extraTools,
}, handleRef) => {
  const isLight = theme === 'light';
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const dirty = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState<Active>(NO_ACTIVE);
  const [selImg, setSelImg] = useState<HTMLImageElement | null>(null);
  const [busy, setBusy] = useState(false);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const loadedId = useRef(noteId); // nota cujo conteúdo está, de fato, no DOM agora

  /* ---------- conteúdo ---------- */
  const refreshEmpty = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const empty = (el.textContent || '').trim() === '' && !el.querySelector('img, table, hr, li');
    el.setAttribute('data-empty', empty ? 'true' : 'false');
  }, []);

  const getHtml = useCallback(() => sanitizeHtml(root.current?.innerHTML || ''), []);

  const flush = useCallback(() => {
    if (timer.current !== null) { window.clearTimeout(timer.current); timer.current = null; }
    if (dirty.current) { dirty.current = false; onChangeRef.current(getHtml(), loadedId.current); }
  }, [getHtml]);

  const onDirtyRef = useRef(onDirty);
  onDirtyRef.current = onDirty;
  const markDirty = useCallback(() => {
    if (!dirty.current) onDirtyRef.current?.();
    dirty.current = true;
    refreshEmpty();
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, DEBOUNCE_MS);
  }, [flush, refreshEmpty]);

  // Troca de nota: grava a anterior (se pendente) e carrega a nova
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    loadedId.current = noteId; // o cleanup anterior já gravou a nota antiga com o id antigo
    el.innerHTML = sanitizeHtml(initialHtml) || '<p><br></p>';
    dirty.current = false;
    setSelImg(null);
    refreshEmpty();
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
      document.execCommand('styleWithCSS', false, 'false');
    } catch { /* navegadores sem suporte seguem o padrão */ }
    return () => { flush(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteId]);

  /* ---------- estado dos botões (negrito ativo etc.) ---------- */
  useEffect(() => {
    const update = () => {
      const el = root.current;
      const sel = window.getSelection();
      if (!el || !sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return;
      const node = sel.anchorNode as Node;
      const elem = (node.nodeType === 1 ? node : node.parentElement) as Element | null;
      const blockEl = elem?.closest('h1,h2,h3,blockquote,p,div,li');
      const q = (c: string) => { try { return document.queryCommandState(c); } catch { return false; } };
      const next: Active = {
        bold: q('bold'), italic: q('italic'), underline: q('underline'), strike: q('strikeThrough'),
        block: blockEl && blockEl !== el ? blockEl.tagName.toLowerCase() : 'p',
        ul: !!elem?.closest('ul:not(.todo)'), ol: !!elem?.closest('ol'), todo: !!elem?.closest('ul.todo'),
        mark: !!elem?.closest('mark'),
      };
      setActive(prev => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    document.addEventListener('selectionchange', update);
    return () => document.removeEventListener('selectionchange', update);
  }, []);

  useEffect(() => () => { flush(); }, [flush]);

  /* ---------- comandos ---------- */
  // Alguns comandos do navegador deixam listas/tabelas/títulos dentro de <p> (HTML inválido), o que
  // atrapalha o Enter e as edições seguintes. Tira o bloco de dentro do <p> mantendo o cursor.
  const normalizeStructure = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const sel = window.getSelection();
    const saved = sel && sel.rangeCount ? { an: sel.anchorNode, ao: sel.anchorOffset, fn: sel.focusNode, fo: sel.focusOffset } : null;
    let changed = false;
    el.querySelectorAll('p > ul, p > ol, p > table, p > h1, p > h2, p > h3, p > blockquote').forEach(child => {
      const par = child.parentElement;
      if (!par || par === el) return;
      const onlyChild = Array.from(par.childNodes).every(n => n === child || (n.nodeType === 3 && !(n.textContent || '').trim()) || n.nodeName === 'BR');
      if (onlyChild) { par.replaceWith(child); changed = true; }
    });
    if (changed && sel && saved && saved.an && saved.fn && el.contains(saved.an) && el.contains(saved.fn)) {
      try { sel.setBaseAndExtent(saved.an, saved.ao, saved.fn, saved.fo); } catch { /* seleção inválida: segue sem restaurar */ }
    }
  }, []);

  const exec = useCallback((cmd: string, value?: string) => {
    root.current?.focus();
    document.execCommand(cmd, false, value);
    normalizeStructure();
    markDirty();
  }, [markDirty, normalizeStructure]);

  const currentEl = (): Element | null => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const n = sel.anchorNode;
    return n ? ((n.nodeType === 1 ? n : n.parentElement) as Element | null) : null;
  };

  const toggleBlock = (tag: 'h1' | 'h2' | 'blockquote') => {
    exec('formatBlock', active.block === tag ? 'p' : tag);
  };

  const toggleHighlight = () => {
    const el = root.current;
    const sel = window.getSelection();
    if (!el || !sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return;
    el.focus();
    const markEl = currentEl()?.closest('mark');
    if (markEl) {
      const range = document.createRange();
      range.selectNode(markEl);
      sel.removeAllRanges(); sel.addRange(range);
      document.execCommand('insertHTML', false, markEl.innerHTML);
    } else if (!sel.isCollapsed) {
      const box = document.createElement('div');
      box.appendChild(sel.getRangeAt(0).cloneContents());
      document.execCommand('insertHTML', false, `<mark>${box.innerHTML}</mark>`);
    } else {
      return;
    }
    markDirty();
  };

  const toggleTodo = () => {
    root.current?.focus();
    let ul = currentEl()?.closest('ul');
    if (!ul) {
      document.execCommand('insertUnorderedList');
      normalizeStructure();
      ul = currentEl()?.closest('ul') || null;
      // O navegador funde a lista nova com uma lista vizinha. Para não transformar a lista antiga
      // em checklist, o item atual (e os seguintes) vão para uma lista própria.
      const li = currentEl()?.closest('li') || null;
      if (ul && li && li.parentElement === ul && ul.firstElementChild !== li) {
        const sel = window.getSelection();
        const saved = sel && sel.rangeCount ? { n: sel.anchorNode, o: sel.anchorOffset } : null;
        const fresh = document.createElement('ul');
        let cur: Element | null = li;
        while (cur) { const next: Element | null = cur.nextElementSibling; fresh.appendChild(cur); cur = next; }
        ul.after(fresh);
        ul = fresh;
        if (sel && saved?.n) { try { sel.collapse(saved.n, saved.o); } catch { /* ignora */ } }
      }
    }
    if (!ul) return;
    if (ul.classList.contains('todo')) {
      ul.classList.remove('todo');
      ul.querySelectorAll(':scope > li').forEach(li => li.removeAttribute('data-done'));
    } else {
      ul.classList.add('todo');
      ul.querySelectorAll(':scope > li').forEach(li => { if (!li.hasAttribute('data-done')) li.setAttribute('data-done', 'false'); });
    }
    markDirty();
    setActive(a => ({ ...a, todo: ul!.classList.contains('todo') }));
  };

  const insertTable = () => {
    const cell = '<td><p><br></p></td>';
    const row = `<tr>${cell}${cell}${cell}</tr>`;
    exec('insertHTML', `<table><tbody><tr><th>Título</th><th>Título</th><th>Título</th></tr>${row}${row}</tbody></table><p><br></p>`);
  };

  const insertImageFiles = useCallback(async (files: File[]) => {
    const imgs = pickImageFiles(files);
    if (imgs.length === 0) return;
    setBusy(true);
    try {
      for (const f of imgs) {
        const { dataUrl } = await resizeImage(f, { maxSide: 1600, quality: 0.85 });
        root.current?.focus();
        document.execCommand('insertHTML', false, `<img src="${dataUrl}" data-w="66"><p><br></p>`);
      }
      markDirty();
    } catch (e) {
      onError?.(e instanceof ImageError ? e.message : 'Não foi possível inserir a imagem.');
    } finally {
      setBusy(false);
    }
  }, [markDirty, onError]);

  useImperativeHandle(handleRef, () => ({
    getHtml, flush, focus: () => root.current?.focus(), insertImageFiles,
  }), [getHtml, flush, insertImageFiles]);

  /* ---------- eventos do editor ---------- */
  const onPaste = (e: React.ClipboardEvent) => {
    const files = pickImageFiles(e.clipboardData.files);
    if (files.length) { e.preventDefault(); insertImageFiles(files); return; }
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    e.preventDefault();
    if (html) {
      document.execCommand('insertHTML', false, sanitizeHtml(html));
    } else if (text) {
      const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      document.execCommand('insertHTML', false, esc.replace(/\r?\n/g, '<br>'));
    }
    markDirty();
  };

  const onDrop = (e: React.DragEvent) => {
    const files = pickImageFiles(e.dataTransfer.files);
    if (!files.length) return;
    e.preventDefault();
    insertImageFiles(files);
  };

  const onClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'IMG') {
      root.current?.querySelectorAll('img.is-selected').forEach(i => i.classList.remove('is-selected'));
      t.classList.add('is-selected');
      setSelImg(t as HTMLImageElement);
      return;
    }
    if (selImg) { selImg.classList.remove('is-selected'); setSelImg(null); }
    const li = t.closest('ul.todo > li') as HTMLElement | null;
    if (li) {
      const size = parseFloat(getComputedStyle(li).fontSize) || 16;
      if (e.clientX - li.getBoundingClientRect().left < size * 1.9) {
        li.setAttribute('data-done', li.getAttribute('data-done') === 'true' ? 'false' : 'true');
        markDirty();
      }
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); flush(); onSaveShortcut?.(); return; }
    if (mod && e.shiftKey && e.key.toLowerCase() === 'h') { e.preventDefault(); toggleHighlight(); return; }

    if (e.key === 'Tab') {
      const el = currentEl();
      const li = el?.closest('li');
      const cell = el?.closest('td,th');
      if (li) { e.preventDefault(); exec(e.shiftKey ? 'outdent' : 'indent'); return; }
      if (cell) {
        e.preventDefault();
        const cells = Array.from(cell.closest('table')!.querySelectorAll('td,th'));
        const next = cells[cells.indexOf(cell) + (e.shiftKey ? -1 : 1)];
        if (next) {
          const r = document.createRange(); r.selectNodeContents(next); r.collapse(true);
          const s = window.getSelection()!; s.removeAllRanges(); s.addRange(r);
        }
        return;
      }
    }

    // Atalhos estilo Markdown no começo da linha: "# ", "## ", "- ", "1. ", "[] ", "> "
    if (e.key === ' ' && !mod) {
      const sel = window.getSelection();
      if (!sel || !sel.isCollapsed || !sel.anchorNode) return;
      const block = (sel.anchorNode.nodeType === 1 ? sel.anchorNode as Element : sel.anchorNode.parentElement)?.closest('p,div,li');
      if (!block || block === root.current || block.closest('li')) return;
      const typed = (block.textContent || '').replace(/\u00a0/g, ' ');
      const map: Record<string, () => void> = {
        '#': () => exec('formatBlock', 'h1'),
        '##': () => exec('formatBlock', 'h2'),
        '###': () => exec('formatBlock', 'h3'),
        '>': () => exec('formatBlock', 'blockquote'),
        '-': () => exec('insertUnorderedList'),
        '*': () => exec('insertUnorderedList'),
        '1.': () => exec('insertOrderedList'),
        '[]': () => toggleTodo(),
      };
      if (map[typed]) {
        e.preventDefault();
        block.innerHTML = '<br>';
        const r = document.createRange(); r.selectNodeContents(block); r.collapse(true);
        sel.removeAllRanges(); sel.addRange(r);
        map[typed]();
      }
    }
  };

  const onInput = (e: React.FormEvent) => {
    const native = e.nativeEvent as InputEvent;
    if (native.inputType === 'insertParagraph') {
      // novo item de checklist nasce desmarcado
      const li = currentEl()?.closest('ul.todo > li');
      if (li && li.getAttribute('data-done') === 'true') li.setAttribute('data-done', 'false');
    }
    markDirty();
  };

  /* ---------- barra de ferramentas ---------- */
  const btnBase = `p-2 rounded-lg transition-colors disabled:opacity-40 ${isLight ? 'text-zinc-600 hover:bg-zinc-100' : 'text-zinc-300 hover:bg-white/10'}`;
  const btnOn = isLight ? 'bg-zinc-200 text-zinc-900' : 'bg-white/15 text-white';
  const Sep = () => <span className={`w-px h-5 mx-1 ${isLight ? 'bg-zinc-200' : 'bg-white/10'}`} aria-hidden="true" />;

  const tool = (label: string, icon: React.ReactNode, onClick: () => void, on = false, shortcut?: string) => (
    <button
      type="button"
      key={label}
      onMouseDown={e => e.preventDefault()}   // não tira o foco/seleção do texto
      onClick={onClick}
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={on}
      className={`${btnBase} ${on ? btnOn : ''}`}
    >{icon}</button>
  );

  const setImgWidth = (w: string) => {
    if (!selImg) return;
    selImg.setAttribute('data-w', w);
    markDirty();
  };
  const removeImg = () => {
    if (!selImg) return;
    selImg.remove(); setSelImg(null); markDirty();
  };

  return (
    <div className="flex flex-col min-h-0 flex-1">
      <div
        role="toolbar"
        aria-label="Formatação do texto"
        className={`flex flex-nowrap sm:flex-wrap items-center gap-0.5 px-3 py-2 border-b sticky top-0 z-10 backdrop-blur overflow-x-auto sm:overflow-visible [&>*]:shrink-0 ${isLight ? 'bg-white/90 border-zinc-100' : 'bg-[#0c0c0e]/90 border-white/10'}`}
      >
        {tool('Desfazer', <Undo2 size={16} />, () => exec('undo'), false, 'Ctrl+Z')}
        {tool('Refazer', <Redo2 size={16} />, () => exec('redo'), false, 'Ctrl+Y')}
        <Sep />
        {tool('Título grande', <Heading1 size={16} />, () => toggleBlock('h1'), active.block === 'h1')}
        {tool('Subtítulo', <Heading2 size={16} />, () => toggleBlock('h2'), active.block === 'h2')}
        <Sep />
        {tool('Negrito', <Bold size={16} />, () => exec('bold'), active.bold, 'Ctrl+B')}
        {tool('Itálico', <Italic size={16} />, () => exec('italic'), active.italic, 'Ctrl+I')}
        {tool('Sublinhado', <Underline size={16} />, () => exec('underline'), active.underline, 'Ctrl+U')}
        {tool('Tachado', <Strikethrough size={16} />, () => exec('strikeThrough'), active.strike)}
        {tool('Marca-texto', <Highlighter size={16} />, toggleHighlight, active.mark, 'Ctrl+Shift+H')}
        <Sep />
        {tool('Lista com marcadores', <List size={16} />, () => exec('insertUnorderedList'), active.ul)}
        {tool('Lista numerada', <ListOrdered size={16} />, () => exec('insertOrderedList'), active.ol)}
        {tool('Lista de tarefas', <ListChecks size={16} />, toggleTodo, active.todo)}
        {tool('Citação', <Quote size={16} />, () => toggleBlock('blockquote'), active.block === 'blockquote')}
        <Sep />
        {tool('Tabela', <Table size={16} />, insertTable)}
        {tool('Linha divisória', <Minus size={16} />, () => exec('insertHorizontalRule'))}
        {tool(busy ? 'Inserindo imagem…' : 'Inserir imagem', <ImagePlus size={16} />, () => fileInput.current?.click())}
        {tool('Limpar formatação', <Eraser size={16} />, () => exec('removeFormat'))}
        {extraTools && <><Sep />{extraTools}</>}
        <input
          ref={fileInput} type="file" accept="image/*" multiple className="hidden" aria-label="Escolher imagens para inserir"
          onChange={e => { insertImageFiles(Array.from(e.target.files || [])); e.target.value = ''; }}
        />
      </div>

      {selImg && (
        <div className={`flex items-center gap-2 px-4 py-2 text-xs border-b ${isLight ? 'bg-zinc-50 border-zinc-100 text-zinc-600' : 'bg-white/5 border-white/10 text-zinc-300'}`}>
          <span className="font-semibold">Imagem</span>
          {['25', '50', '75', '100'].map(w => (
            <button
              key={w} type="button" onMouseDown={e => e.preventDefault()} onClick={() => setImgWidth(w)}
              className={`px-2.5 py-1 rounded-md font-semibold ${selImg.getAttribute('data-w') === w ? btnOn : (isLight ? 'hover:bg-zinc-200' : 'hover:bg-white/10')}`}
            >{w}%</button>
          ))}
          <button type="button" onMouseDown={e => e.preventDefault()} onClick={removeImg} className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold text-rose-500 hover:bg-rose-500/10">
            <Trash2 size={13} /> Remover
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto custom-scrollbar" onClick={() => root.current?.focus()}>
        <div
          ref={root}
          className="note-body mx-auto px-6 sm:px-10 py-8"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Texto da anotação"
          spellCheck
          data-empty="true"
          style={{
            fontFamily, fontSize: `${fontSizePx}px`, maxWidth, ['--ph' as any]: `'${placeholder || 'Comece a escrever…'}'`, ['--note-accent' as any]: accent,
          }}
          onInput={onInput}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onDrop={onDrop}
          onClick={e => { e.stopPropagation(); onClick(e); }}
          onBlur={flush}
        />
      </div>
    </div>
  );
});

RichEditor.displayName = 'RichEditor';
export default RichEditor;
