/**
 * Card de compartilhamento desenhado direto em canvas.
 * O que aparece na prévia é exatamente o PNG exportado (sem captura de DOM, sem depender de fontes da web).
 */

export type ShareFormat = 'story' | 'square' | 'wide';
export type ShareStyle = 'noite' | 'aurora' | 'sakura' | 'claro';

export interface ShareSubject { subject: string; seconds: number; color: string }
export interface ShareAchievement { title: string; description: string; tier: 'easy' | 'medium' | 'hard' | 'legendary' | 'divine' }

export type ShareBackground = 'style' | 'wallpaper' | 'theme';
export interface ShareWallpaper { image?: string; preset?: string; blur: number }

export interface ShareData {
  wallpaper?: ShareWallpaper | null;
  lightTheme: boolean;
  name: string;
  avatar?: string;                 // data URL
  goal?: string;
  goalDaysLeft?: number | null;
  periodLabel: string;             // "Esta semana"
  rangeLabel: string;              // "30 nov – 6 dez"
  totalSeconds: number;
  sessions: number;
  streak: number;
  subjects: ShareSubject[];        // já ordenadas, qualquer quantidade
  accuracy?: { percent: number; total: number } | null;
  edital?: { percent: number } | null;
  achievement?: ShareAchievement | null;
  accent: string;                  // cor de destaque (#rrggbb)
}

export interface ShareOptions {
  format: ShareFormat;
  style: ShareStyle;
  background: ShareBackground;
  showAvatar: boolean;
  showSubjects: boolean;
  showAchievement: boolean;
  showExtra: boolean;              // acertos / edital
}

export const SHARE_SIZES: Record<ShareFormat, { w: number; h: number; label: string }> = {
  story: { w: 1080, h: 1920, label: 'Stories (9:16)' },
  square: { w: 1080, h: 1080, label: 'Quadrado (1:1)' },
  wide: { w: 1920, h: 1080, label: 'Horizontal (16:9)' },
};

interface Palette {
  bg: [string, string]; glows: { x: number; y: number; r: number; c: string }[];
  text: string; sub: string; card: string; line: string; track: string; petals?: boolean; dark: boolean;
}

const PALETTES: Record<ShareStyle, Palette> = {
  noite: {
    dark: true, bg: ['#09090c', '#16162a'], text: '#ffffff', sub: 'rgba(255,255,255,.62)', card: 'rgba(255,255,255,.07)', line: 'rgba(255,255,255,.12)', track: 'rgba(255,255,255,.10)',
    glows: [{ x: .15, y: .08, r: .7, c: 'rgba(99,102,241,.40)' }, { x: .95, y: .95, r: .65, c: 'rgba(168,85,247,.28)' }],
  },
  aurora: {
    dark: true, bg: ['#071018', '#0b1d2c'], text: '#ffffff', sub: 'rgba(255,255,255,.68)', card: 'rgba(255,255,255,.08)', line: 'rgba(255,255,255,.14)', track: 'rgba(255,255,255,.12)',
    glows: [{ x: .1, y: .1, r: .75, c: 'rgba(20,184,166,.42)' }, { x: .9, y: .3, r: .7, c: 'rgba(99,102,241,.40)' }, { x: .5, y: 1, r: .8, c: 'rgba(236,72,153,.34)' }],
  },
  sakura: {
    dark: true, petals: true, bg: ['#2d0f26', '#5a1f48'], text: '#fff7fb', sub: 'rgba(255,235,245,.72)', card: 'rgba(255,255,255,.10)', line: 'rgba(255,200,225,.22)', track: 'rgba(255,255,255,.14)',
    glows: [{ x: .85, y: .05, r: .75, c: 'rgba(251,191,222,.38)' }, { x: .05, y: .95, r: .7, c: 'rgba(244,114,182,.34)' }],
  },
  claro: {
    dark: false, bg: ['#f8fafc', '#e8ecff'], text: '#18181b', sub: 'rgba(24,24,27,.62)', card: 'rgba(255,255,255,.78)', line: 'rgba(24,24,27,.10)', track: 'rgba(24,24,27,.09)',
    glows: [{ x: .1, y: .05, r: .7, c: 'rgba(99,102,241,.22)' }, { x: .95, y: .9, r: .7, c: 'rgba(236,72,153,.16)' }],
  },
};

export const SHARE_STYLE_LABEL: Record<ShareStyle, string> = { noite: 'Noite', aurora: 'Aurora', sakura: 'Sakura', claro: 'Claro' };
export const SHARE_STYLE_SWATCH: Record<ShareStyle, string> = {
  noite: 'linear-gradient(135deg,#09090c,#3b3b8f)', aurora: 'linear-gradient(135deg,#0b1d2c,#14b8a6 60%,#ec4899)',
  sakura: 'linear-gradient(135deg,#2d0f26,#f472b6)', claro: 'linear-gradient(135deg,#f8fafc,#c7d2fe)',
};

const DISPLAY = "'Outfit','Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
const BODY = "'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";

/* ------------------------------ utilidades ------------------------------ */
export const formatBigTime = (sec: number): string => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};
export const formatSubjectTime = (sec: number): string => {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
};

const rr = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
};

const fit = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string => {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s.trimEnd() + '…';
};

const wrap = (ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] => {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxW || !cur) cur = test;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = fit(ctx, kept[maxLines - 1] + '…', maxW);
    return kept;
  }
  return lines;
};

const mulberry = (seed: number) => () => { let t = (seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const petal = (ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, color: string, alpha: number) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * .95, -s * .6, s * .85, s * .85, s * .12, s);
  ctx.lineTo(0, s * .74); ctx.lineTo(-s * .12, s);
  ctx.bezierCurveTo(-s * .85, s * .85, -s * .95, -s * .6, 0, -s);
  ctx.closePath(); ctx.fill(); ctx.restore();
};

const flame = (ctx: CanvasRenderingContext2D, cx: number, cy: number, h: number) => {
  ctx.save(); ctx.translate(cx, cy);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#fbbf24'); g.addColorStop(1, '#f97316');
  ctx.fillStyle = g; ctx.beginPath();
  ctx.moveTo(0, -h * .5);
  ctx.bezierCurveTo(h * .1, -h * .25, h * .42, -h * .1, h * .36, h * .18);
  ctx.bezierCurveTo(h * .32, h * .42, h * .12, h * .5, 0, h * .5);
  ctx.bezierCurveTo(-h * .12, h * .5, -h * .34, h * .42, -h * .36, h * .18);
  ctx.bezierCurveTo(-h * .38, -h * .02, -h * .2, -h * .1, -h * .14, -h * .3);
  ctx.bezierCurveTo(-h * .06, -h * .2, 0, -h * .35, 0, -h * .5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,248,200,.85)'; ctx.beginPath();
  ctx.moveTo(0, h * .05); ctx.bezierCurveTo(h * .14, h * .18, h * .14, h * .36, 0, h * .42); ctx.bezierCurveTo(-h * .14, h * .36, -h * .14, h * .18, 0, h * .05); ctx.fill();
  ctx.restore();
};

const star = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string) => {
  ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = fill; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2; const rad = i % 2 === 0 ? r : r * 0.45; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill(); ctx.restore();
};

const TIER_COLORS: Record<ShareAchievement['tier'], [string, string]> = {
  easy: ['#34d399', '#059669'], medium: ['#818cf8', '#4f46e5'], hard: ['#facc15', '#ca8a04'], legendary: ['#f87171', '#b91c1c'], divine: ['#fde68a', '#a855f7'],
};

const loadImage = (src: string): Promise<HTMLImageElement | null> => new Promise(resolve => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});

/* ---------------- papel de parede e tema do app no canvas ---------------- */
type Glow = [x: number, y: number, rx: number, ry: number, color: string, stop: number];
interface WallSpec { base: string[]; angle?: number; glows?: Glow[]; grid?: 'dots' | 'lines'; stars?: boolean }

const WALLS: Record<string, WallSpec> = {
  aurora: { base: ['#0b1020'], glows: [[.15, .1, .6, .5, '#6366f1', .6], [.85, .2, .5, .45, '#14b8a6', .62], [.6, .95, .55, .55, '#ec4899', .6]] },
  crepusculo: { base: ['#1e1b4b', '#4c1d95', '#be185d', '#f97316'] },
  sakura: { base: ['#831843', '#4a1d3a'], angle: 160, glows: [[.8, 0, .7, .55, '#fbcfe8', .6], [.05, 1, .6, .6, '#f9a8d4', .62]] },
  matcha: { base: ['#052e24'], glows: [[.2, .15, .6, .55, '#84cc16', .6], [.9, .85, .55, .5, '#0d9488', .6]] },
  oceano: { base: ['#0c4a6e', '#0e7490', '#134e4a'] },
  cafe: { base: ['#292524', '#44281a'], angle: 150, glows: [[.25, .2, .7, .6, '#b45309', .62]] },
  'papel-pontilhado': { base: ['#f5f0e6'], grid: 'dots' },
  'papel-quadriculado': { base: ['#f8fafc'], grid: 'lines' },
  noite: { base: ['#020617', '#1e1b4b'], stars: true },
};

const drawWall = (c: CanvasRenderingContext2D, s: WallSpec, W: number, H: number) => {
  const a = ((s.angle ?? 180) * Math.PI) / 180;
  const dx = Math.sin(a), dy = -Math.cos(a), len = (Math.abs(W * dx) + Math.abs(H * dy)) / 2;
  const g = c.createLinearGradient(W / 2 - dx * len, H / 2 - dy * len, W / 2 + dx * len, H / 2 + dy * len);
  const stops = s.base.length > 1 ? s.base : [s.base[0], s.base[0]];
  stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const [x, y, rx, ry, col, stop] of s.glows || []) {
    c.save(); c.translate(x * W, y * H); c.scale(rx * W, ry * H);
    const rg = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    rg.addColorStop(0, col); rg.addColorStop(stop, col + '00');
    c.fillStyle = rg; c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill(); c.restore();
  }
  if (s.grid === 'dots') {
    c.fillStyle = 'rgba(120,113,108,.55)';
    for (let x = 24; x < W; x += 48) for (let y = 24; y < H; y += 48) { c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill(); }
  } else if (s.grid === 'lines') {
    c.fillStyle = 'rgba(100,116,139,.22)';
    for (let x = 0; x < W; x += 56) c.fillRect(x, 0, 2, H);
    for (let y = 0; y < H; y += 56) c.fillRect(0, y, W, 2);
  } else if (s.stars) {
    const rnd = mulberry(11); c.fillStyle = '#fff';
    for (let i = 0; i < 140; i++) { c.beginPath(); c.arc(rnd() * W, rnd() * H, 1 + rnd() * 2, 0, Math.PI * 2); c.fill(); }
  }
};

/** Brilho médio (0–255) do que já foi desenhado, para escolher texto claro ou escuro. */
const brightness = (src: HTMLCanvasElement): number => {
  const s = document.createElement('canvas'); s.width = s.height = 16;
  const x = s.getContext('2d');
  if (!x) return 0;
  x.drawImage(src, 0, 0, 16, 16);
  const d = x.getImageData(0, 0, 16, 16).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
  return sum / 256;
};

/** Desenha o wallpaper e devolve uma paleta legível sobre ele. */
const drawWallpaper = async (canvas: HTMLCanvasElement, c: CanvasRenderingContext2D, w: ShareWallpaper, W: number, H: number): Promise<Palette | null> => {
  const img = w.image ? await loadImage(w.image) : null;
  if (img) {
    const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    c.save();
    const pad = w.blur * 3;
    if (w.blur > 0 && 'filter' in c) c.filter = `blur(${w.blur * 1.5}px)`;
    c.drawImage(img, (W - iw) / 2 - pad, (H - ih) / 2 - pad, iw + pad * 2, ih + pad * 2);
    c.restore();
  } else if (w.preset && WALLS[w.preset]) drawWall(c, WALLS[w.preset], W, H);
  else return null;

  const light = brightness(canvas) > 150;
  // véu leve: a imagem continua nítida; os blocos abaixo garantem a leitura
  c.fillStyle = light ? 'rgba(255,255,255,.30)' : 'rgba(0,0,0,.32)'; c.fillRect(0, 0, W, H);
  return light
    ? { ...PALETTES.claro, sub: 'rgba(24,24,27,.85)', card: 'rgba(255,255,255,.84)' }
    : { ...PALETTES.noite, sub: 'rgba(255,255,255,.86)', card: 'rgba(10,10,14,.66)' };
};

const themePalette = (light: boolean, accent: string): Palette => {
  const base = light ? PALETTES.claro : PALETTES.noite;
  return { ...base, bg: light ? ['#ffffff', '#f1f5f9'] : ['#09090b', '#18181b'],
    glows: [{ x: .12, y: .06, r: .7, c: accent + (light ? '33' : '59') }, { x: .95, y: .95, r: .65, c: accent + (light ? '24' : '3d') }] };
};

/* ------------------------------ desenho ------------------------------ */
interface Ctx { c: CanvasRenderingContext2D; p: Palette; d: ShareData; o: ShareOptions; avatar: HTMLImageElement | null }

const drawBackground = ({ c, p }: Ctx, W: number, H: number) => {
  const g = c.createLinearGradient(0, 0, W * .4, H); g.addColorStop(0, p.bg[0]); g.addColorStop(1, p.bg[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const gl of p.glows) {
    const r = gl.r * Math.max(W, H);
    const rg = c.createRadialGradient(gl.x * W, gl.y * H, 0, gl.x * W, gl.y * H, r);
    rg.addColorStop(0, gl.c); rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
  }
  if (p.petals) {
    const rnd = mulberry(7);
    for (let i = 0; i < Math.round((W * H) / 52000); i++) {
      petal(c, rnd() * W, rnd() * H, 12 + rnd() * 22, rnd() * 6.28, ['#ffd9e4', '#ffc2d4', '#ffadc7', '#ffe3ec'][Math.floor(rnd() * 4)], 0.25 + rnd() * 0.4);
    }
  }
};

const drawAvatar = ({ c, p, d, avatar, o }: Ctx, cx: number, cy: number, size: number) => {
  const r = size / 2;
  c.save();
  c.beginPath(); c.arc(cx, cy, r + 8, 0, Math.PI * 2); c.fillStyle = d.accent; c.globalAlpha = 0.9; c.fill(); c.globalAlpha = 1;
  c.beginPath(); c.arc(cx, cy, r + 3, 0, Math.PI * 2); c.fillStyle = p.dark ? '#0b0b10' : '#ffffff'; c.fill();
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  if (o.showAvatar && avatar) {
    const s = Math.min(avatar.naturalWidth, avatar.naturalHeight);
    c.drawImage(avatar, (avatar.naturalWidth - s) / 2, (avatar.naturalHeight - s) / 2, s, s, cx - r, cy - r, size, size);
  } else {
    const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#6366f1'); g.addColorStop(1, '#ec4899');
    c.fillStyle = g; c.fillRect(cx - r, cy - r, size, size);
    c.fillStyle = '#fff'; c.font = `800 ${Math.round(size * 0.46)}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText((d.name.trim().charAt(0) || '?').toUpperCase(), cx, cy + size * 0.03);
  }
  c.restore();
};

const pill = (k: Ctx, text: string, x: number, y: number, size: number, align: 'center' | 'left') => {
  const { c, p } = k;
  c.font = `700 ${size}px ${BODY}`; c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * 1.6, h = size * 2;
  const left = align === 'center' ? x - w / 2 : x;
  rr(c, left, y - h / 2, w, h, h / 2); c.fillStyle = p.card; c.fill(); c.strokeStyle = p.line; c.lineWidth = 2; c.stroke();
  c.fillStyle = p.sub; c.textAlign = 'left'; c.fillText(text, left + size * 0.8, y + 1);
  return w;
};

const drawIdentity = (k: Ctx, cx: number, top: number, size: { avatar: number; name: number }, align: 'center' | 'left', maxW: number) => {
  const { c, p, d } = k;
  const hasAvatar = true; // sempre mostra o círculo (foto ou inicial)
  let y = top;
  if (hasAvatar) {
    const ax = align === 'center' ? cx : cx + size.avatar / 2;
    drawAvatar(k, ax, y + size.avatar / 2, size.avatar);
    if (align === 'center') y += size.avatar + 52;
    else { cx += size.avatar + 44; }
  }
  const tx = align === 'center' ? cx : cx;
  c.textAlign = align === 'center' ? 'center' : 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = p.text; c.font = `800 ${size.name}px ${DISPLAY}`;
  const nameY = align === 'center' ? y + size.name * 0.8 : top + size.avatar / 2 - (d.goal ? 6 : -size.name * 0.3);
  c.fillText(fit(c, d.name || 'Estudante', maxW), tx, nameY);
  let after = nameY;
  if (d.goal) {
    c.font = `600 ${Math.round(size.name * 0.46)}px ${BODY}`; c.fillStyle = p.sub;
    const days = d.goalDaysLeft;
    const suffix = days == null ? '' : days > 0 ? `  ·  faltam ${days} ${days === 1 ? 'dia' : 'dias'}` : days === 0 ? '  ·  é hoje' : '';
    after = nameY + size.name * 0.78;
    c.fillText(fit(c, d.goal + suffix, maxW), tx, after);
  }
  return Math.max(after, align === 'left' ? top + size.avatar : after) + 8;
};

const drawBigTime = (k: Ctx, x: number, y: number, size: number, align: 'center' | 'left') => {
  const { c, p, d } = k;
  c.textAlign = align; c.textBaseline = 'alphabetic';
  c.font = `800 ${size}px ${DISPLAY}`;
  const g = c.createLinearGradient(x - size * 2, y - size, x + size * 2, y);
  g.addColorStop(0, p.text); g.addColorStop(1, d.accent);
  c.fillStyle = p.dark ? g : p.text;
  c.fillText(formatBigTime(d.totalSeconds), x, y);
  c.font = `600 ${Math.round(size * 0.2)}px ${BODY}`; c.fillStyle = p.sub;
  c.fillText('de foco', x, y + size * 0.26);
};

interface Tile { label: string; value: string; icon?: 'flame' }

const drawTiles = (k: Ctx, tiles: Tile[], x: number, y: number, totalW: number, h: number, gap: number) => {
  const { c, p } = k;
  const w = (totalW - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach((t, i) => {
    const tx = x + i * (w + gap);
    rr(c, tx, y, w, h, 34); c.fillStyle = p.card; c.fill(); c.strokeStyle = p.line; c.lineWidth = 2; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = p.text; c.font = `800 ${Math.round(h * 0.36)}px ${DISPLAY}`;
    const cx = tx + w / 2;
    if (t.icon === 'flame') { flame(c, cx - c.measureText(t.value).width / 2 - h * 0.17, y + h * 0.43, h * 0.3); }
    c.fillText(t.value, t.icon === 'flame' ? cx + h * 0.12 : cx, y + h * 0.55);
    c.fillStyle = p.sub;
    let fs = Math.round(h * 0.15);
    c.font = `600 ${fs}px ${BODY}`;
    while (c.measureText(t.label).width > w - 28 && fs > 14) { fs -= 1; c.font = `600 ${fs}px ${BODY}`; }   // rótulo longo encolhe em vez de vazar
    c.fillText(t.label, cx, y + h * 0.82);
  });
};

const drawSubjects = (k: Ctx, x: number, y: number, w: number, rows: number, rowH: number, title: string) => {
  const { c, p, d, o } = k;
  const list = d.subjects.slice(0, rows);
  if (o.background === 'wallpaper' && d.wallpaper) {
    rr(c, x - 24, y - rowH * 0.45, w + 48, rowH * (Math.max(1, list.length) + 0.9), 32); c.fillStyle = p.card; c.fill();
  }
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = p.sub; c.font = `700 ${Math.round(rowH * 0.32)}px ${BODY}`;
  c.fillText(title.toUpperCase(), x, y);
  if (list.length === 0) {
    c.fillStyle = p.sub; c.font = `500 ${Math.round(rowH * 0.36)}px ${BODY}`;
    c.fillText('Nenhum estudo registrado neste período.', x, y + rowH * 0.9);
    return y + rowH;
  }
  const max = Math.max(...list.map(s => s.seconds), 1);
  let cy = y + rowH * 0.45;
  for (const s of list) {
    c.font = `700 ${Math.round(rowH * 0.34)}px ${BODY}`; c.fillStyle = p.text; c.textAlign = 'left';
    const timeLabel = formatSubjectTime(s.seconds);
    const timeW = c.measureText(timeLabel).width;
    c.fillText(fit(c, s.subject, w - timeW - 30), x, cy + rowH * 0.34);
    c.textAlign = 'right'; c.fillStyle = p.sub; c.fillText(timeLabel, x + w, cy + rowH * 0.34);
    const by = cy + rowH * 0.5, bh = Math.max(12, rowH * 0.15);
    rr(c, x, by, w, bh, bh / 2); c.fillStyle = p.track; c.fill();
    rr(c, x, by, Math.max(bh, (s.seconds / max) * w), bh, bh / 2); c.fillStyle = s.color; c.fill();
    cy += rowH;
  }
  return cy;
};

const drawAchievement = (k: Ctx, x: number, y: number, w: number, h: number) => {
  const a = k.d.achievement!;
  const { c, p } = k;
  const [c1, c2] = TIER_COLORS[a.tier];
  rr(c, x, y, w, h, 40); c.fillStyle = p.card; c.fill(); c.strokeStyle = c1 + '88'; c.lineWidth = 3; c.stroke();
  const r = h * 0.28, cx = x + h * 0.5, cy = y + h / 2;
  const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, c1); g.addColorStop(1, c2);
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  star(c, cx, cy + 2, r * 0.62, '#ffffff');
  const tx = x + h * 0.95, tw = w - h * 1.1;
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = c1; c.font = `700 ${Math.round(h * 0.13)}px ${BODY}`;
  c.fillText('CONQUISTA EM DESTAQUE', tx, y + h * 0.3);
  c.fillStyle = p.text; c.font = `800 ${Math.round(h * 0.2)}px ${DISPLAY}`;
  c.fillText(fit(c, a.title, tw), tx, y + h * 0.54);
  c.fillStyle = p.sub; c.font = `500 ${Math.round(h * 0.135)}px ${BODY}`;
  wrap(c, a.description, tw, 2).forEach((ln, i) => c.fillText(ln, tx, y + h * 0.74 + i * h * 0.17));
};

const drawFooter = (k: Ctx, x: number, y: number, w: number, size: number, align: 'center' | 'left') => {
  const { c, p, d } = k;
  c.textBaseline = 'alphabetic';
  c.font = `800 ${size}px ${DISPLAY}`; c.fillStyle = p.text;
  const brand = 'Focus';
  const bw = c.measureText(brand).width;
  const badge = size * 1.25;
  const totalW = badge + 16 + bw;
  const sx = align === 'center' ? x + w / 2 - totalW / 2 : x;
  rr(c, sx, y - badge * 0.82, badge, badge, badge * 0.3); c.fillStyle = d.accent; c.fill();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('F.', sx + badge / 2, y - badge * 0.1);
  c.fillStyle = p.text; c.textAlign = 'left'; c.fillText(brand, sx + badge + 16, y);
};

const extraTile = (d: ShareData, o: ShareOptions): Tile | null => {
  if (!o.showExtra) return null;
  if (d.accuracy && d.accuracy.total > 0) return { label: `acerto (${d.accuracy.total}q)`, value: `${d.accuracy.percent}%` };
  if (d.edital) return { label: 'do edital concluído', value: `${d.edital.percent}%` };
  return null;
};

export const renderShareCard = async (canvas: HTMLCanvasElement, data: ShareData, opts: ShareOptions): Promise<void> => {
  const { w: W, h: H } = SHARE_SIZES[opts.format];
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas indisponível neste navegador.');

  // fontes (se não carregarem, as alternativas do sistema entram) e foto
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`800 64px Outfit`), document.fonts.load(`600 32px Inter`)]),
      new Promise(r => setTimeout(r, 1200)),
    ]);
  } catch { /* segue com as fontes do sistema */ }
  const avatar = opts.showAvatar && data.avatar ? await loadImage(data.avatar) : null;

  c.clearRect(0, 0, W, H);
  const wall = opts.background === 'wallpaper' && data.wallpaper ? await drawWallpaper(canvas, c, data.wallpaper, W, H) : null;
  const palette = wall || (opts.background === 'theme' ? themePalette(data.lightTheme, data.accent) : PALETTES[opts.style]);
  const k: Ctx = { c, p: palette, d: data, o: opts, avatar };
  if (!wall) drawBackground(k, W, H);

  const tiles: Tile[] = [
    { label: data.sessions === 1 ? 'sessão' : 'sessões', value: String(data.sessions) },
    { label: data.streak === 1 ? 'dia seguido' : 'dias seguidos', value: String(data.streak), icon: 'flame' },
  ];
  const extra = extraTile(data, opts);
  if (extra) tiles.push(extra);
  const hasAch = opts.showAchievement && !!data.achievement;

  const M = 90;
  /** Quantas linhas de matéria cabem entre `from` e o rodapé, deixando espaço para a conquista. */
  const rowsThatFit = (from: number, footerTop: number, rowH: number, reserve: number, max: number) =>
    Math.max(1, Math.min(max, Math.floor((footerTop - reserve - from - rowH * 0.45 - 8) / rowH)));

  if (opts.format === 'story') {
    const rowH = 92, achH = 210;
    const after = drawIdentity(k, W / 2, 110, { avatar: 200, name: 66 }, 'center', W - M * 2);
    pill(k, `${data.periodLabel}  ·  ${data.rangeLabel}`, W / 2, after + 50, 30, 'center');
    drawBigTime(k, W / 2, after + 300, 200, 'center');
    const ty = after + 400;
    drawTiles(k, tiles, M, ty, W - M * 2, 170, 28);
    let y = ty + 170 + 64;
    if (opts.showSubjects) {
      const rows = rowsThatFit(y, H - 150, rowH, hasAch ? achH + 28 : 0, 5);
      y = drawSubjects(k, M, y, W - M * 2, rows, rowH, 'Onde o tempo foi') + 24;
    }
    if (hasAch) drawAchievement(k, M, y, W - M * 2, achH);
    drawFooter(k, 0, H - 70, W, 44, 'center');
  } else if (opts.format === 'square') {
    const rowH = 72, achH = 140;
    const after = drawIdentity(k, M, 60, { avatar: 130, name: 50 }, 'left', W - M * 2 - 330);
    pill(k, `${data.periodLabel}  ·  ${data.rangeLabel}`, M, Math.max(after, 190) + 38, 24, 'left');
    drawBigTime(k, W / 2, 450, 170, 'center');
    drawTiles(k, tiles, M, 510, W - M * 2, 130, 22);
    let y = 690;
    if (opts.showSubjects) {
      const rows = rowsThatFit(y, H - 28, rowH, hasAch ? achH + 16 : 0, 3);
      y = drawSubjects(k, M, y, W - M * 2, rows, rowH, 'Onde o tempo foi') + 12;
    }
    if (hasAch) drawAchievement(k, M, y, W - M * 2, achH);
    drawFooter(k, hasAch ? W - M - 170 : M, hasAch ? 100 : H - 36, 170, hasAch ? 30 : 30, 'left');
  } else {
    const leftW = 800, rowH = 96, achH = 250;
    const after = drawIdentity(k, M, 90, { avatar: 170, name: 56 }, 'left', leftW - 230);
    pill(k, `${data.periodLabel}  ·  ${data.rangeLabel}`, M, Math.max(after, 270) + 44, 28, 'left');
    drawBigTime(k, M, 600, 190, 'left');
    drawTiles(k, tiles, M, 700, leftW, 170, 22);
    const rx = 1010, rw = W - rx - M;
    let y = 120;
    if (opts.showSubjects) {
      const rows = rowsThatFit(y, H - 60, rowH, hasAch ? achH + 24 : 0, 6);
      y = drawSubjects(k, rx, y, rw, rows, rowH, 'Onde o tempo foi') + 24;
    }
    if (hasAch) drawAchievement(k, rx, y, rw, achH);
    drawFooter(k, M, H - 70, leftW, 36, 'left');
  }
};

export const canvasToBlob = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Não foi possível gerar a imagem.'))), 'image/png'));
