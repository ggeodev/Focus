import React, { useEffect, useRef, useState } from 'react';
import { Camera, Flower2, Snowflake, Sparkles, CloudRain, Leaf, ImagePlus, Trash2, Palette, RotateCcw, Target, X } from 'lucide-react';
import { AppearanceSettings, DecorationType, UserSettings } from '../types';
import Avatar from './Avatar';
import Portal from './Portal';
import { DEFAULT_APPEARANCE } from '../constants/initialState';
import { ACCENT_HEX } from '../constants/accents';
import { FONT_PAIRS, WALLPAPER_PRESETS, ensureFont, daysUntil } from '../services/appearance';
import { CropState, cropToSquare, drawCrop, ImageError, resizeImage } from '../services/imageTools';

interface Props {
  settings: UserSettings;
  onUpdate: (s: Partial<UserSettings>) => void;
  theme: 'dark' | 'light';
  primaryColor: string;
  isMinimalist?: boolean;
}

const DECOS: { id: DecorationType; label: string; Icon: React.ComponentType<any> | null }[] = [
  { id: 'none', label: 'Nenhuma', Icon: null },
  { id: 'sakura', label: 'Sakura', Icon: Flower2 },
  { id: 'snow', label: 'Neve', Icon: Snowflake },
  { id: 'fireflies', label: 'Vagalumes', Icon: Sparkles },
  { id: 'rain', label: 'Chuva', Icon: CloudRain },
  { id: 'leaves', label: 'Folhas', Icon: Leaf },
];

/* ------------------------- recortador da foto de perfil ------------------------- */
const PREVIEW = 280;

const AvatarCropper: React.FC<{ file: File; isLight: boolean; accent: string; onCancel: () => void; onSave: (dataUrl: string) => void }> = ({ file, isLight, accent, onCancel, onSave }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<{ el: HTMLImageElement; w: number; h: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [crop, setCrop] = useState<CropState>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    // `cancelled` evita que uma tentativa antiga (URL já revogada, ex.: StrictMode em desenvolvimento)
    // marque erro ou sobrescreva a imagem da tentativa atual.
    let cancelled = false;
    setImg(null);
    setError(null);
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => { if (!cancelled) setImg({ el, w: el.naturalWidth, h: el.naturalHeight }); };
    el.onerror = () => { if (!cancelled) setError('Não consegui abrir essa imagem. Formatos como HEIC podem não ser suportados pelo navegador.'); };
    el.src = url;
    return () => { cancelled = true; URL.revokeObjectURL(url); };
  }, [file]);

  useEffect(() => {
    if (!img || !canvas.current) return;
    drawCrop(canvas.current.getContext('2d')!, img.el, img.w, img.h, crop, PREVIEW);
  }, [img, crop]);

  const move = (dx: number, dy: number) => {
    if (!img) return;
    const side = Math.min(img.w, img.h) / Math.max(1, crop.zoom);
    const maxX = (img.w - side) / 2, maxY = (img.h - side) / 2;
    setCrop(c => ({
      ...c,
      offsetX: maxX > 0 ? Math.max(-1, Math.min(1, c.offsetX - (dx * side / PREVIEW) / maxX)) : 0,
      offsetY: maxY > 0 ? Math.max(-1, Math.min(1, c.offsetY - (dy * side / PREVIEW) / maxY)) : 0,
    }));
  };

  const save = async () => {
    try { onSave(await cropToSquare(file, crop, 320)); }
    catch (e) { setError(e instanceof ImageError ? e.message : 'Não foi possível salvar a foto.'); }
  };

  return (
    <Portal>
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onMouseDown={e => { if (e.target === e.currentTarget) onCancel(); }}>
      <div role="dialog" aria-modal="true" aria-label="Ajustar foto de perfil" className={`w-full max-w-sm rounded-[2rem] p-6 border shadow-2xl ${isLight ? 'bg-white border-zinc-200' : 'bg-[#101013] border-zinc-800'}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-lg font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>Ajustar foto</h3>
          <button onClick={onCancel} aria-label="Fechar" className="p-2 rounded-xl text-zinc-500 hover:bg-white/10"><X size={18} /></button>
        </div>
        {error ? <p className="text-sm text-rose-500 py-8 text-center">{error}</p> : (
          <>
            <div
              className="mx-auto rounded-full overflow-hidden touch-none cursor-grab active:cursor-grabbing outline-none focus-visible:ring-4"
              style={{ width: PREVIEW, height: PREVIEW, boxShadow: `0 0 0 4px ${accent}55` }}
              tabIndex={0} role="img" aria-label="Arraste para posicionar. Use as setas do teclado."
              onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
              onPointerMove={e => { if (!drag.current) return; move(e.clientX - drag.current.x, e.clientY - drag.current.y); drag.current = { x: e.clientX, y: e.clientY }; }}
              onPointerUp={() => { drag.current = null; }}
              onKeyDown={e => { const s = 14; if (e.key === 'ArrowLeft') move(-s, 0); if (e.key === 'ArrowRight') move(s, 0); if (e.key === 'ArrowUp') move(0, -s); if (e.key === 'ArrowDown') move(0, s); }}
            >
              <canvas ref={canvas} width={PREVIEW} height={PREVIEW} className="block w-full h-full" />
            </div>
            <label className={`block mt-5 text-xs font-bold ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
              Zoom
              <input type="range" min={1} max={3} step={0.02} value={crop.zoom} onChange={e => setCrop(c => ({ ...c, zoom: Number(e.target.value) }))} className="w-full mt-2" style={{ accentColor: accent }} />
            </label>
          </>
        )}
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onCancel} className={`px-4 py-2.5 rounded-xl text-xs font-bold ${isLight ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-800 text-zinc-200'}`}>Cancelar</button>
          <button onClick={save} disabled={!img || !!error} className="px-5 py-2.5 rounded-xl text-xs font-bold text-white disabled:opacity-40" style={{ background: accent }}>Usar esta foto</button>
        </div>
      </div>
    </div>
    </Portal>
  );
};

/* ------------------------------- cartão principal ------------------------------- */
const ACCENTS = ACCENT_HEX;

const PersonalizationCard: React.FC<Props> = ({ settings, onUpdate, theme, primaryColor, isMinimalist }) => {
  const isLight = theme === 'light';
  const appearance: AppearanceSettings = settings.appearance || DEFAULT_APPEARANCE;
  const accent = ACCENTS[isMinimalist ? 'zinc' : primaryColor] || ACCENTS.indigo;
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const wallInput = useRef<HTMLInputElement>(null);
  const reduceMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => { FONT_PAIRS.forEach(p => ensureFont(p.href)); }, []);

  const setApp = (patch: Partial<AppearanceSettings>) => onUpdate({ appearance: { ...appearance, ...patch } });
  const setWall = (patch: Partial<AppearanceSettings['wallpaper']>) => setApp({ wallpaper: { ...appearance.wallpaper, ...patch } });
  const setDeco = (patch: Partial<AppearanceSettings['decoration']>) => setApp({ decoration: { ...appearance.decoration, ...patch } });

  const goal = settings.goal;
  const left = daysUntil(goal?.date);

  const onWallFile = async (file?: File) => {
    if (!file) return;
    try {
      const { dataUrl } = await resizeImage(file, { maxSide: 1920, quality: 0.8 });
      setWall({ type: 'image', image: dataUrl });
      setMsg(null);
    } catch (e) { setMsg(e instanceof ImageError ? e.message : 'Não foi possível usar essa imagem.'); }
  };

  const card = `p-6 md:p-8 rounded-[2rem] shadow-lg md:col-span-2 transition-all duration-500 ${isLight ? 'bg-white border border-zinc-100 shadow-zinc-200/40' : 'glass-panel'}`;
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const sub = `text-sm font-bold mb-3 ${strong}`;
  const input = `w-full px-4 py-2.5 rounded-xl border text-sm font-semibold outline-none ${isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-900' : 'bg-zinc-900/60 border-zinc-800 text-white'}`;
  const pill = (on: boolean) => `flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${on ? 'text-white border-transparent shadow-md' : (isLight ? 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50' : 'bg-zinc-900/60 border-zinc-800 text-zinc-300 hover:bg-zinc-800')}`;
  const disabledNote = isMinimalist;
  const dim = disabledNote ? 'opacity-45 pointer-events-none select-none' : '';

  const range = (label: string, value: number, min: number, max: number, onChange: (v: number) => void, unit = '') => (
    <label className={`block text-xs font-bold ${muted}`}>
      <span className="flex justify-between mb-1.5"><span>{label}</span><span className="font-mono">{Math.round(value)}{unit}</span></span>
      <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full" style={{ accentColor: accent }} />
    </label>
  );

  return (
    <div className={card}>
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${isLight ? 'bg-pink-50 text-pink-500' : 'bg-pink-500/10 text-pink-400'}`}><Palette size={18} /></div>
          <h2 className={`text-lg font-bold ${isLight ? 'text-zinc-800' : 'text-white'}`}>Personalização</h2>
        </div>
        <button
          onClick={() => onUpdate({ appearance: { ...DEFAULT_APPEARANCE, wallpaper: { ...DEFAULT_APPEARANCE.wallpaper }, decoration: { ...DEFAULT_APPEARANCE.decoration } } })}
          className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl ${isLight ? 'text-zinc-600 hover:bg-zinc-100' : 'text-zinc-400 hover:bg-white/10'}`}
        ><RotateCcw size={13} /> Restaurar visual padrão</button>
      </div>

      {disabledNote && <p className={`text-xs mb-5 px-4 py-3 rounded-xl ${isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-white/5 text-zinc-300'}`}>O Modo Minimalista mantém o visual limpo: papel de parede, decorações, transparência e fontes ficam desativados. A foto e o objetivo continuam valendo.</p>}
      {msg && <p role="alert" className="text-xs mb-4 text-rose-500">{msg}</p>}

      {/* Perfil e objetivo */}
      <div className="grid md:grid-cols-2 gap-8 mb-8">
        <div>
          <h3 className={sub}>Foto de perfil</h3>
          <div className="flex items-center gap-5">
            <Avatar src={settings.avatar} name={settings.username} size={88} ring />
            <div className="flex flex-col gap-2">
              <button onClick={() => avatarInput.current?.click()} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-md" style={{ background: accent }}><Camera size={14} /> {settings.avatar ? 'Trocar foto' : 'Escolher foto'}</button>
              {settings.avatar && <button onClick={() => onUpdate({ avatar: undefined })} className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold ${isLight ? 'text-zinc-600 hover:bg-zinc-100' : 'text-zinc-400 hover:bg-white/10'}`}><Trash2 size={13} /> Remover</button>}
              <input ref={avatarInput} type="file" accept="image/*" className="hidden" aria-label="Escolher foto de perfil" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setCropFile(f); }} />
            </div>
          </div>
        </div>
        <div>
          <h3 className={sub}><Target size={14} className="inline -mt-0.5 mr-1.5" />Meu objetivo</h3>
          <input
            value={goal?.text || ''} maxLength={80} aria-label="Meu objetivo"
            onChange={e => onUpdate({ goal: { text: e.target.value, date: goal?.date } })}
            placeholder="Ex.: Passar no concurso do TRT" className={input}
          />
          <label className={`block text-xs font-bold mt-3 ${muted}`}>
            Data da prova (opcional)
            <input type="date" value={goal?.date || ''} aria-label="Data da prova"
              onChange={e => onUpdate({ goal: { text: goal?.text || '', date: e.target.value || undefined } })} className={`${input} mt-1.5`} />
          </label>
          {left !== null && goal?.text && <p className={`text-xs mt-3 font-semibold ${muted}`}>{left > 0 ? `Faltam ${left} ${left === 1 ? 'dia' : 'dias'}.` : left === 0 ? 'É hoje! Boa prova.' : `Já se passaram ${-left} dias.`}</p>}
        </div>
      </div>

      {/* Papel de parede */}
      <div className={`mb-8 ${dim}`}>
        <h3 className={sub}>Papel de parede</h3>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          <button onClick={() => setWall({ type: 'none' })} aria-pressed={appearance.wallpaper.type === 'none'} className={`h-20 rounded-2xl border-2 text-xs font-bold ${appearance.wallpaper.type === 'none' ? '' : 'border-transparent'} ${isLight ? 'bg-zinc-100 text-zinc-600' : 'bg-zinc-900 text-zinc-300'}`} style={appearance.wallpaper.type === 'none' ? { borderColor: accent } : undefined}>Nenhum</button>
          {WALLPAPER_PRESETS.map(w => {
            const on = appearance.wallpaper.type === 'preset' && appearance.wallpaper.preset === w.id;
            return (
              <button key={w.id} onClick={() => setWall({ type: 'preset', preset: w.id })} aria-pressed={on} aria-label={`Papel de parede ${w.name}`}
                className="h-20 rounded-2xl border-2 relative overflow-hidden text-left transition-transform hover:scale-[1.03]" style={{ background: w.css, borderColor: on ? accent : 'transparent' }}>
                <span className="absolute bottom-0 inset-x-0 px-2 py-1 text-[10px] font-bold text-white bg-black/45 truncate">{w.name}</span>
              </button>
            );
          })}
          <button onClick={() => wallInput.current?.click()} aria-pressed={appearance.wallpaper.type === 'image'} className={`h-20 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1 text-xs font-bold overflow-hidden relative ${isLight ? 'text-zinc-600 border-zinc-300' : 'text-zinc-300 border-zinc-700'}`}
            style={appearance.wallpaper.type === 'image' && appearance.wallpaper.image ? { background: `url(${appearance.wallpaper.image}) center/cover`, borderColor: accent, borderStyle: 'solid', color: '#fff' } : undefined}>
            <ImagePlus size={18} /> <span className="drop-shadow">Minha imagem</span>
          </button>
          <input ref={wallInput} type="file" accept="image/*" className="hidden" aria-label="Escolher imagem de fundo" onChange={e => { onWallFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        {appearance.wallpaper.type !== 'none' && (
          <div className="grid sm:grid-cols-2 gap-5 mt-5">
            {range('Suavizar fundo (melhora a leitura)', appearance.wallpaper.dim, 0, 85, v => setWall({ dim: v }), '%')}
            {range('Desfoque', appearance.wallpaper.blur, 0, 20, v => setWall({ blur: v }), 'px')}
          </div>
        )}
        <p className={`text-xs mt-3 ${muted}`}>Dica: no tema escuro, fundos claros pedem mais "suavização"; no tema claro, o véu é branco.</p>
      </div>

      {/* Decoração */}
      <div className={`mb-8 ${dim}`}>
        <h3 className={sub}>Decoração animada</h3>
        <div className="flex flex-wrap gap-2.5">
          {DECOS.map(d => (
            <button key={d.id} onClick={() => setDeco({ type: d.id })} aria-pressed={appearance.decoration.type === d.id} className={pill(appearance.decoration.type === d.id)} style={appearance.decoration.type === d.id ? { background: accent } : undefined}>
              {d.Icon && <d.Icon size={14} />}{d.label}
            </button>
          ))}
        </div>
        {appearance.decoration.type !== 'none' && <div className="max-w-sm mt-5">{range('Quantidade', appearance.decoration.density, 1, 100, v => setDeco({ density: v }))}</div>}
        {reduceMotion && appearance.decoration.type !== 'none' && <p className={`text-xs mt-3 ${muted}`}>Seu sistema pede menos movimento, então a decoração aparece parada.</p>}
      </div>

      {/* Painéis e fonte */}
      <div className={`grid md:grid-cols-2 gap-8 ${dim}`}>
        <div>
          <h3 className={sub}>Transparência dos painéis</h3>
          {range('Opacidade', appearance.panelOpacity, 35, 100, v => setApp({ panelOpacity: v }), '%')}
          <p className={`text-xs mt-2 ${muted}`}>Menos opacidade deixa o papel de parede aparecer através dos cartões.</p>
        </div>
        <div>
          <h3 className={sub}>Fonte dos títulos</h3>
          <div className="flex flex-col gap-2">
            {FONT_PAIRS.map(p => (
              <button key={p.id} onClick={() => setApp({ fontPair: p.id })} aria-pressed={appearance.fontPair === p.id} className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-left ${appearance.fontPair === p.id ? 'text-white border-transparent' : (isLight ? 'bg-white border-zinc-200 text-zinc-700' : 'bg-zinc-900/60 border-zinc-800 text-zinc-200')}`} style={appearance.fontPair === p.id ? { background: accent } : undefined}>
                <span className="text-lg font-bold" style={{ fontFamily: p.display }}>{p.name}</span>
                <span className="text-[11px] opacity-70">{p.sample}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {cropFile && <AvatarCropper file={cropFile} isLight={isLight} accent={accent} onCancel={() => setCropFile(null)} onSave={url => { onUpdate({ avatar: url }); setCropFile(null); }} />}
    </div>
  );
};

export default PersonalizationCard;
