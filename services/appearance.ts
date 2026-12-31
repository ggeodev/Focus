import { AppearanceSettings, NotebookPrefs } from '../types';

export interface WallpaperPreset { id: string; name: string; css: string }

/** Papéis de parede gerados em CSS (sem arquivos de imagem, leves e nítidos em qualquer tela). */
export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  { id: 'aurora', name: 'Aurora',
    css: 'radial-gradient(60% 50% at 15% 10%, #6366f1 0%, transparent 60%), radial-gradient(50% 45% at 85% 20%, #14b8a6 0%, transparent 62%), radial-gradient(55% 55% at 60% 95%, #ec4899 0%, transparent 60%), #0b1020' },
  { id: 'crepusculo', name: 'Crepúsculo',
    css: 'linear-gradient(180deg, #1e1b4b 0%, #4c1d95 38%, #be185d 72%, #f97316 100%)' },
  { id: 'sakura', name: 'Sakura',
    css: 'radial-gradient(70% 55% at 80% 0%, #fbcfe8 0%, transparent 60%), radial-gradient(60% 60% at 5% 100%, #f9a8d4 0%, transparent 62%), linear-gradient(160deg, #831843 0%, #4a1d3a 100%)' },
  { id: 'matcha', name: 'Matcha',
    css: 'radial-gradient(60% 55% at 20% 15%, #84cc16 0%, transparent 60%), radial-gradient(55% 50% at 90% 85%, #0d9488 0%, transparent 60%), #052e24' },
  { id: 'oceano', name: 'Oceano',
    css: 'linear-gradient(180deg, #0c4a6e 0%, #0e7490 45%, #134e4a 100%)' },
  { id: 'cafe', name: 'Café',
    css: 'radial-gradient(70% 60% at 25% 20%, #b45309 0%, transparent 62%), linear-gradient(150deg, #292524 0%, #44281a 100%)' },
  { id: 'papel-pontilhado', name: 'Papel pontilhado',
    css: 'radial-gradient(circle, rgba(120,113,108,.55) 1.2px, transparent 1.4px) 0 0 / 24px 24px, #f5f0e6' },
  { id: 'papel-quadriculado', name: 'Papel quadriculado',
    css: 'linear-gradient(rgba(100,116,139,.22) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, rgba(100,116,139,.22) 1px, transparent 1px) 0 0 / 28px 28px, #f8fafc' },
  { id: 'noite', name: 'Noite estrelada',
    css: 'radial-gradient(1.5px 1.5px at 20% 30%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 70% 20%, #fff 50%, transparent 51%), radial-gradient(1.5px 1.5px at 40% 75%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 85% 65%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 10% 85%, #fff 50%, transparent 51%), linear-gradient(180deg, #020617 0%, #1e1b4b 100%)' },
];

export interface FontPair { id: 'modern' | 'editorial' | 'soft'; name: string; sample: string; display: string; sans: string; href?: string }

export const FONT_PAIRS: FontPair[] = [
  { id: 'modern', name: 'Moderna', sample: 'Outfit + Inter', display: "'Outfit', sans-serif", sans: "'Inter', sans-serif" },
  { id: 'editorial', name: 'Editorial', sample: 'Fraunces + Inter', display: "'Fraunces', Georgia, serif", sans: "'Inter', sans-serif",
    href: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700;9..144,800&display=swap' },
  { id: 'soft', name: 'Suave', sample: 'Nunito', display: "'Nunito', sans-serif", sans: "'Nunito', 'Inter', sans-serif",
    href: 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&display=swap' },
];

export const NOTEBOOK_FONTS: Record<NotebookPrefs['font'], { name: string; css: string; href?: string }> = {
  sans:  { name: 'Padrão', css: 'var(--font-sans)' },
  serif: { name: 'Com serifa', css: "'Source Serif 4', Georgia, 'Times New Roman', serif",
           href: 'https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,wght@0,400;0,600;0,700;1,400&display=swap' },
  mono:  { name: 'Monoespaçada', css: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
           href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&display=swap' },
  hand:  { name: 'Manuscrita', css: "'Caveat', 'Segoe Script', cursive",
           href: 'https://fonts.googleapis.com/css2?family=Caveat:wght@400;600;700&display=swap' },
};

export const NOTEBOOK_SIZES: Record<NotebookPrefs['fontSize'], { name: string; px: number; hand: number }> = {
  sm: { name: 'P', px: 15, hand: 19 },
  md: { name: 'M', px: 17, hand: 22 },
  lg: { name: 'G', px: 19, hand: 25 },
  xl: { name: 'GG', px: 22, hand: 29 },
};

export const NOTEBOOK_WIDTHS: Record<NotebookPrefs['width'], { name: string; css: string }> = {
  narrow: { name: 'Estreita', css: '40rem' },
  wide: { name: 'Larga', css: '58rem' },
  full: { name: 'Total', css: '100%' },
};

const loadedFonts = new Set<string>();
/** Carrega uma família do Google Fonts sob demanda (uma única vez). */
export const ensureFont = (href?: string) => {
  if (!href || typeof document === 'undefined' || loadedFonts.has(href)) return;
  loadedFonts.add(href);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
};

/** Aplica no <html> as variáveis CSS que dependem da personalização. */
export const applyAppearance = (a: AppearanceSettings | undefined, minimalist: boolean) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const pair = FONT_PAIRS.find(p => p.id === a?.fontPair) || FONT_PAIRS[0];
  ensureFont(pair.href);

  if (minimalist || !a) {
    // Modo minimalista: visual puro, sem alterações de painel/fonte
    root.style.removeProperty('--panel-alpha');
    root.style.removeProperty('--panel-alpha-light');
    root.style.setProperty('--font-display', FONT_PAIRS[0].display);
    root.style.setProperty('--font-sans', FONT_PAIRS[0].sans);
    return;
  }

  const alpha = Math.min(1, Math.max(0.35, a.panelOpacity / 100));
  root.style.setProperty('--panel-alpha', String(alpha));
  root.style.setProperty('--panel-alpha-light', String(Math.min(1, alpha + 0.1)));
  root.style.setProperty('--font-display', pair.display);
  root.style.setProperty('--font-sans', pair.sans);
};

/** Dias inteiros até uma data local YYYY-MM-DD (negativo se já passou; null se inválida). */
export const daysUntil = (iso: string | undefined, from: Date = new Date()): number | null => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const today = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
  return Math.round((target - today) / 86400000);
};
