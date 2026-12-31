import { Note } from '../types';

/* ------------------------------------------------------------------ */
/* Texto <-> HTML                                                      */
/* ------------------------------------------------------------------ */

export const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Texto simples (notas antigas) -> HTML de parágrafos. */
export const plainToHtml = (text: string): string => {
  if (!text) return '<p><br></p>';
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(line => (line.trim() === '' ? '<p><br></p>' : `<p>${escapeHtml(line)}</p>`))
    .join('');
};

const decodeEntities = (s: string): string =>
  s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** HTML -> texto puro (para busca, trechos e contagem de palavras). Não depende do DOM. */
export const htmlToText = (html: string): string => {
  if (!html) return '';
  return decodeEntities(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<img[^>]*>/gi, ' ')
      .replace(/<\/(p|div|li|h[1-6]|tr|blockquote|pre)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(td|th)>/gi, '  ')
      .replace(/<[^>]*>/g, '')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

export const noteText = (n: Pick<Note, 'content' | 'format'>): string =>
  n.format === 'html' ? htmlToText(n.content) : (n.content || '');

export const countWords = (text: string): number => (text.trim() ? text.trim().split(/\s+/).length : 0);

/* ------------------------------------------------------------------ */
/* Sanitizador (lista de permissões)                                   */
/* ------------------------------------------------------------------ */

const ALLOWED_TAGS = new Set([
  'p', 'br', 'div', 'span', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'mark', 'sub', 'sup', 'small',
  'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'hr', 'pre', 'code',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img', 'a',
]);
// Removidos junto com o conteúdo (nunca "desembrulhados")
const DROP_TAGS = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'svg', 'math', 'form', 'input', 'button',
  'textarea', 'select', 'option', 'audio', 'video', 'source', 'canvas', 'base', 'title', 'head', 'noscript', 'template',
]);
const ALLOWED_CLASSES = new Set(['todo', 'cornell', 'compare']);
const IMG_SRC = /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i;
const SAFE_HREF = /^(https?:|mailto:)/i;
const IMG_WIDTHS = new Set(['25', '33', '50', '66', '75', '100']);

const styleToTags = (style: string): ('strong' | 'em' | 'u')[] => {
  const tags: ('strong' | 'em' | 'u')[] = [];
  const s = style.toLowerCase();
  if (/font-weight\s*:\s*(bold|[6-9]00)/.test(s)) tags.push('strong');
  if (/font-style\s*:\s*italic/.test(s)) tags.push('em');
  if (/text-decoration[^;]*underline/.test(s)) tags.push('u');
  return tags;
};

const serialize = (node: Node): string => {
  if (node.nodeType === 3) return escapeHtml(node.textContent || '');
  if (node.nodeType !== 1) return '';

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (DROP_TAGS.has(tag)) return '';

  const inner = Array.from(el.childNodes).map(serialize).join('');
  if (!ALLOWED_TAGS.has(tag)) return inner; // desembrulha (font, section, article...)

  if (tag === 'br' || tag === 'hr') return `<${tag}>`;

  if (tag === 'img') {
    const src = el.getAttribute('src') || '';
    if (!IMG_SRC.test(src)) return '';
    const w = el.getAttribute('data-w') || '';
    const alt = el.getAttribute('alt') || '';
    return `<img src="${src}"${alt ? ` alt="${escapeHtml(alt)}"` : ''}${IMG_WIDTHS.has(w) ? ` data-w="${w}"` : ''}>`;
  }

  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    return SAFE_HREF.test(href) ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : inner;
  }

  // span só existe para carregar estilos de colagem (Word/Docs/web) -> vira tags semânticas
  if (tag === 'span') {
    return styleToTags(el.getAttribute('style') || '').reduce((acc, t) => `<${t}>${acc}</${t}>`, inner);
  }

  let attrs = '';
  const cls = (el.getAttribute('class') || '').split(/\s+/).filter(c => ALLOWED_CLASSES.has(c));
  if (cls.length) attrs += ` class="${cls.join(' ')}"`;
  if (tag === 'li') {
    const d = el.getAttribute('data-done');
    if (d === 'true' || d === 'false') attrs += ` data-done="${d}"`;
  }
  if (tag === 'td' || tag === 'th') {
    const cs = parseInt(el.getAttribute('colspan') || '', 10);
    const rs = parseInt(el.getAttribute('rowspan') || '', 10);
    if (cs > 1 && cs <= 12) attrs += ` colspan="${cs}"`;
    if (rs > 1 && rs <= 12) attrs += ` rowspan="${rs}"`;
  }
  return `<${tag}${attrs}>${inner}</${tag}>`;
};

/**
 * Limpa HTML vindo de colagem, de backups importados ou do próprio editor.
 * Só deixa passar tags, atributos e classes conhecidos; imagens apenas como data URL de imagem.
 * Sem DOM disponível (testes em Node) cai para texto escapado, que é seguro.
 */
export const sanitizeHtml = (html: string): string => {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return plainToHtml(htmlToText(html));
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  return Array.from(doc.body.childNodes).map(serialize).join('');
};

export const noteToHtml = (n: Pick<Note, 'content' | 'format'>): string =>
  n.format === 'html' ? sanitizeHtml(n.content) : plainToHtml(n.content || '');

export const firstImageOf = (n: Pick<Note, 'content' | 'format' | 'cover'>): string | null => {
  if (n.cover) return n.cover;
  if (n.format !== 'html') return null;
  const m = n.content.match(/<img[^>]+src="(data:image\/[^"]+)"/i);
  return m ? m[1] : null;
};

/* ------------------------------------------------------------------ */
/* Busca (sem diferenciar maiúsculas nem acentos)                      */
/* ------------------------------------------------------------------ */

/** Normaliza caractere a caractere, mantendo os índices alinhados com o texto original. */
export const foldText = (s: string): string => {
  let out = '';
  for (const ch of s) {
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    out += (base.length ? base[0] : ch).toLowerCase();
    // caracteres que expandem (ex.: emoji com surrogate pair) mantêm o mesmo comprimento do original
    if (ch.length > 1) out += ' '.repeat(ch.length - 1);
  }
  return out;
};

export interface ParsedQuery {
  terms: string[];   // todas precisam aparecer (E)
  tags: string[];    // #tag
  raw: string;
}

export const parseQuery = (raw: string): ParsedQuery => {
  const terms: string[] = [];
  const tags: string[] = [];
  const re = /"([^"]+)"|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const token = (m[1] ?? m[2]).trim();
    if (!token) continue;
    if (m[2] && token.startsWith('#') && token.length > 1) tags.push(foldText(token.slice(1)));
    else terms.push(foldText(token));
  }
  return { terms, tags, raw };
};

export interface NoteMatch { score: number; titleHit: boolean; bodyHit: boolean }

export const matchNote = (
  note: Pick<Note, 'title' | 'subject' | 'tags' | 'content' | 'format'>,
  q: ParsedQuery,
  textOverride?: string
): NoteMatch | null => {
  if (q.terms.length === 0 && q.tags.length === 0) return { score: 0, titleHit: false, bodyHit: false };

  const noteTags = (note.tags || []).map(foldText);
  for (const t of q.tags) if (!noteTags.some(nt => nt === t || nt.startsWith(t))) return null;

  const title = foldText(note.title || '');
  const subject = foldText(note.subject || '');
  const body = foldText(textOverride ?? noteText(note));
  const tagsJoined = noteTags.join(' ');

  let score = 0, titleHit = false, bodyHit = false;
  for (const term of q.terms) {
    const inTitle = title.includes(term);
    const inBody = body.includes(term);
    const inMeta = subject.includes(term) || tagsJoined.includes(term);
    if (!inTitle && !inBody && !inMeta) return null;
    if (inTitle) { score += 10; titleHit = true; }
    if (inMeta) score += 4;
    if (inBody) { score += 1; bodyHit = true; }
  }
  return { score, titleHit, bodyHit };
};

export interface Snippet { before: string; hit: string; after: string }

/** Trecho do texto em volta da primeira ocorrência de algum termo (para a lista de resultados). */
export const makeSnippet = (text: string, terms: string[], radius = 55): Snippet | null => {
  if (!text || terms.length === 0) return null;
  const folded = foldText(text);
  let best = -1, len = 0;
  for (const t of terms) {
    const i = folded.indexOf(t);
    if (i !== -1 && (best === -1 || i < best)) { best = i; len = t.length; }
  }
  if (best === -1) return null;
  const flat = (s: string) => s.replace(/\s+/g, ' ');
  const start = Math.max(0, best - radius);
  const end = Math.min(text.length, best + len + radius);
  return {
    before: (start > 0 ? '…' : '') + flat(text.slice(start, best)),
    hit: flat(text.slice(best, best + len)),
    after: flat(text.slice(best + len, end)) + (end < text.length ? '…' : ''),
  };
};

export const formatNoteDate = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
};
