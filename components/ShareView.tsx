import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2, Copy, Check } from 'lucide-react';
import { AppState } from '../types';
import { calculateStreak, logDay, toLocalISO } from '../utils';
import { ACHIEVEMENTS } from '../constants/achievements';
import { accentHex } from '../constants/accents';
import { daysUntil } from '../services/appearance';
import { overallEdital, studySubjects } from '../services/edital';
import {
  ShareBackground, ShareData, ShareFormat, ShareOptions, ShareStyle, SHARE_SIZES, SHARE_STYLE_LABEL, SHARE_STYLE_SWATCH, canvasToBlob, renderShareCard,
} from '../services/shareCard';

interface ShareViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  t: any;
}

type SharePeriod = 'day' | 'week' | 'month' | 'year' | 'all';
const PERIODS: { id: SharePeriod; label: string }[] = [
  { id: 'day', label: 'Hoje' }, { id: 'week', label: 'Semana' }, { id: 'month', label: 'Mês' }, { id: 'year', label: 'Ano' }, { id: 'all', label: 'Total' },
];
const PERIOD_TITLE: Record<SharePeriod, string> = { day: 'Hoje', week: 'Esta semana', month: 'Este mês', year: 'Este ano', all: 'Todo o período' };
const FORMATS: ShareFormat[] = ['story', 'square', 'wide'];
const STYLES: ShareStyle[] = ['noite', 'aurora', 'sakura', 'claro'];

const shortDate = (d: Date) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '').replace(' de ', ' ');

const ShareView: React.FC<ShareViewProps> = ({ state, theme, t }) => {
  const isLight = theme === 'light';
  const isMinimalist = !!state.settings.isMinimalistMode;
  const primaryColor = isMinimalist ? 'zinc' : (state.settings.primaryColor || 'indigo');
  const accent = accentHex(primaryColor);

  const [period, setPeriod] = useState<SharePeriod>('week');
  const [format, setFormat] = useState<ShareFormat>('story');
  const [style, setStyle] = useState<ShareStyle>('noite');
  const [background, setBackground] = useState<ShareBackground>('style');
  const wp = state.settings.appearance?.wallpaper;
  const hasWallpaper = !isMinimalist && !!wp && ((wp.type === 'image' && !!wp.image) || (wp.type === 'preset' && !!wp.preset));
  const bg: ShareBackground = background === 'wallpaper' && !hasWallpaper ? 'style' : background;
  const [showAvatar, setShowAvatar] = useState(true);
  const [showSubjects, setShowSubjects] = useState(true);
  const [showExtra, setShowExtra] = useState(true);
  const [showAchievement, setShowAchievement] = useState(true);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [rendering, setRendering] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderToken = useRef(0);
  const blobCache = useRef<{ key: string; blob: Blob } | null>(null);   // PNG já pronto da versão atual da prévia

  const data = useMemo<ShareData>(() => {
    const now = new Date();
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    if (period === 'week') start.setDate(start.getDate() - start.getDay());
    else if (period === 'month') start.setDate(1);
    else if (period === 'year') start.setMonth(0, 1);
    const startISO = toLocalISO(start);
    const inPeriod = (iso: string) => period === 'all' || logDay(iso) >= startISO;

    const logs = state.logs.filter(l => inPeriod(l.date));
    const byS = new Map<string, number>();
    logs.forEach(l => byS.set(l.subject, (byS.get(l.subject) || 0) + l.duration));
    const subjects = Array.from(byS.entries()).sort((a, b) => b[1] - a[1]).map(([subject, seconds]) => ({ subject, seconds, color: state.subjectColors[subject] || accent }));

    const qSubjects = new Set(studySubjects(state));
    let c = 0, e = 0;
    (state.questionLogs || []).forEach(l => { if (inPeriod(l.date) && qSubjects.has(l.subject)) { c += l.correct; e += l.incorrect; } });
    const edital = overallEdital(state);

    const baseAch = state.selectedAchievementId ? ACHIEVEMENTS.find(a => a.id === state.selectedAchievementId) : undefined;
    const tr = baseAch ? t?.achievements_data?.[baseAch.id] : undefined;

    let rangeLabel: string;
    if (period === 'day') rangeLabel = shortDate(now);
    else if (period === 'week') { const end = new Date(start); end.setDate(end.getDate() + 6); rangeLabel = `${shortDate(start)} – ${shortDate(end)}`; }
    else if (period === 'month') rangeLabel = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    else if (period === 'year') rangeLabel = String(now.getFullYear());
    else { const first = state.logs.length ? new Date(Math.min(...state.logs.map(l => new Date(l.date).getTime()))) : null; rangeLabel = first ? `desde ${first.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '')}` : 'histórico completo'; }

    return {
      name: state.settings.username || 'Estudante',
      avatar: state.settings.avatar,
      goal: state.settings.goal?.text || undefined,
      goalDaysLeft: daysUntil(state.settings.goal?.date),
      periodLabel: PERIOD_TITLE[period], rangeLabel,
      totalSeconds: logs.reduce((a, l) => a + l.duration, 0),
      sessions: logs.length,
      streak: calculateStreak(state.logs),
      subjects,
      accuracy: c + e > 0 ? { percent: Math.round((c / (c + e)) * 100), total: c + e } : null,
      edital: edital.total > 0 ? { percent: edital.percent } : null,
      achievement: baseAch ? { title: tr?.title || baseAch.title, description: tr?.desc || baseAch.description, tier: baseAch.difficulty as any } : null,
      accent,
      lightTheme: isLight,
      wallpaper: hasWallpaper && wp ? { image: wp.type === 'image' ? wp.image : undefined, preset: wp.type === 'preset' ? wp.preset : undefined, blur: wp.blur } : null,
    };
  }, [state.logs, state.questionLogs, state.subjectColors, state.settings.username, state.settings.avatar, state.settings.goal, state.hiddenSubjects, state.topics, state.topicMetadata, state.selectedAchievementId, period, accent, t, isLight, hasWallpaper, wp]); // eslint-disable-line react-hooks/exhaustive-deps

  const opts: ShareOptions = { format, style, background: bg, showAvatar, showSubjects, showAchievement, showExtra };
  const optsKey = JSON.stringify(opts);

  // redesenha quando algo muda; descarta resultados atrasados (renderToken)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const token = ++renderToken.current;
    blobCache.current = null;
    setRendering(true);
    const id = window.setTimeout(() => {
      renderShareCard(canvas, data, opts)
        .then(async () => {
          if (token !== renderToken.current) return;
          setRendering(false); canvas.setAttribute('data-ready', String(token));
          // gera o PNG já agora: compartilhar/copiar precisam responder dentro do clique do usuário
          try { const blob = await canvasToBlob(canvas); if (token === renderToken.current) blobCache.current = { key: `${token}`, blob }; } catch { /* gerado sob demanda */ }
        })
        .catch(err => { if (token === renderToken.current) { setRendering(false); setStatus({ kind: 'error', text: err instanceof Error ? err.message : 'Não foi possível desenhar o card.' }); } });
    }, 60);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, optsKey]);

  const flash = (kind: 'ok' | 'error', text: string) => { setStatus({ kind, text }); window.setTimeout(() => setStatus(s => (s && s.text === text ? null : s)), 4000); };

  // Usa o PNG em cache (igual à prévia); se ainda não existir, desenha de novo e gera na hora.
  const getBlob = async (): Promise<Blob> => {
    if (blobCache.current) return blobCache.current.blob;
    const canvas = canvasRef.current;
    if (!canvas) throw new Error('O card ainda não está pronto.');
    await renderShareCard(canvas, data, opts);
    return canvasToBlob(canvas);
  };
  const fileName = `focus-${toLocalISO(new Date())}-${format}.png`;

  const download = async () => {
    try {
      const blob = await getBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      flash('ok', 'Imagem baixada.');
    } catch (e) { flash('error', e instanceof Error ? e.message : 'Não foi possível baixar a imagem.'); }
  };

  const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && typeof File !== 'undefined'
    && (() => { try { return navigator.canShare({ files: [new File([], 'a.png', { type: 'image/png' })] }); } catch { return false; } })();
  const canCopy = typeof navigator !== 'undefined' && !!navigator.clipboard && typeof (window as any).ClipboardItem !== 'undefined';

  const share = async () => {
    try {
      const blob = await getBlob();
      await navigator.share({ files: [new File([blob], fileName, { type: 'image/png' })], title: 'Meu foco no Focus' });
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;   // pessoa fechou o menu de compartilhar
      flash('error', 'Não foi possível compartilhar. Tente baixar a imagem.');
    }
  };

  const copy = async () => {
    try {
      // O ClipboardItem recebe uma promessa e é montado direto no clique (exigência do Safari/Firefox).
      await navigator.clipboard.write([new (window as any).ClipboardItem({ 'image/png': getBlob() })]);
      flash('ok', 'Imagem copiada.');
    } catch { flash('error', 'Não foi possível copiar. Tente baixar a imagem.'); }
  };

  /* ---------- estilos ---------- */
  const panel = isMinimalist
    ? `border p-6 ${isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900 border-zinc-800'}`
    : `rounded-[2rem] border p-6 ${isLight ? 'bg-white border-zinc-100 shadow-lg shadow-zinc-200/40' : 'glass-panel'}`;
  const muted = isLight ? 'text-zinc-500' : 'text-zinc-400';
  const strong = isLight ? 'text-zinc-900' : 'text-white';
  const accentCls = isMinimalist ? (isLight ? 'bg-black text-white' : 'bg-white text-black') : `bg-${primaryColor}-600 text-white hover:bg-${primaryColor}-500`;
  const ghost = isLight ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200' : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700';
  const seg = (on: boolean) => `px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${on ? (isLight ? 'bg-white shadow text-zinc-900' : 'bg-zinc-700 text-white') : muted}`;
  const group = `flex flex-wrap p-1 rounded-xl gap-1 ${isLight ? 'bg-zinc-100' : 'bg-zinc-900'}`;

  const toggle = (label: string, on: boolean, set: (v: boolean) => void, disabled = false, hint?: string) => (
    <label className={`flex items-center justify-between gap-3 py-2 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <span className="min-w-0">
        <span className={`text-sm font-semibold ${strong}`}>{label}</span>
        {hint && <span className={`block text-xs ${muted}`}>{hint}</span>}
      </span>
      <button type="button" role="switch" aria-checked={on && !disabled} aria-label={label} disabled={disabled} onClick={() => set(!on)}
        className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${on && !disabled ? `bg-${primaryColor}-600` : (isLight ? 'bg-zinc-300' : 'bg-zinc-700')}`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${on && !disabled ? 'translate-x-5' : ''}`} />
      </button>
    </label>
  );

  const size = SHARE_SIZES[format];
  const previewMax = format === 'story' ? 340 : format === 'square' ? 460 : 560;

  return (
    <div className="max-w-5xl mx-auto animate-fade-in pb-16">
      <header className="mb-6">
        <h1 className={`font-display text-3xl font-black ${strong}`}>Compartilhar</h1>
        <p className={`text-sm mt-1 ${muted}`}>Monte um cartão com o seu progresso e envie para quem te apoia (ou só guarde para você).</p>
      </header>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-5">
          <section className={panel}>
            <p className={`text-xs font-bold mb-2 ${muted}`}>PERÍODO</p>
            <div className={group} role="radiogroup" aria-label="Período">
              {PERIODS.map(p => <button key={p.id} role="radio" aria-checked={period === p.id} onClick={() => setPeriod(p.id)} className={seg(period === p.id)}>{p.label}</button>)}
            </div>
            <p className={`text-xs font-bold mt-5 mb-2 ${muted}`}>FORMATO</p>
            <div className={group} role="radiogroup" aria-label="Formato">
              {FORMATS.map(f => <button key={f} role="radio" aria-checked={format === f} onClick={() => setFormat(f)} className={seg(format === f)}>{SHARE_SIZES[f].label}</button>)}
            </div>
            <p className={`text-xs font-bold mt-5 mb-2 ${muted}`}>ESTILO</p>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Estilo do cartão">
              {STYLES.map(s => (
                <button key={s} role="radio" aria-checked={bg === 'style' && style === s} aria-label={`Estilo ${SHARE_STYLE_LABEL[s]}`} onClick={() => { setStyle(s); setBackground('style'); }}
                  className={`rounded-xl overflow-hidden border-2 transition-all text-left ${bg === 'style' && style === s ? '' : 'border-transparent'}`} style={bg === 'style' && style === s ? { borderColor: accent } : undefined}>
                  <span className="block h-12" style={{ background: SHARE_STYLE_SWATCH[s] }} />
                  <span className={`block text-[11px] font-bold px-2 py-1.5 ${isLight ? 'bg-zinc-100 text-zinc-700' : 'bg-zinc-900 text-zinc-300'}`}>{SHARE_STYLE_LABEL[s]}</span>
                </button>
              ))}
            </div>
          </section>

          <section className={panel}>
            <p className={`text-xs font-bold mb-1 ${muted}`}>O QUE MOSTRAR</p>
            <p className={`text-sm font-semibold mt-2 mb-1.5 ${strong}`}>Fundo</p>
            <div className={group} role="radiogroup" aria-label="Fundo do cartão">
              {([['style', 'Estilo do cartão'], ['wallpaper', 'Meu wallpaper'], ['theme', 'Tema vigente']] as const).map(([id, label]) => (
                <button key={id} type="button" role="radio" aria-checked={bg === id} disabled={id === 'wallpaper' && !hasWallpaper}
                  onClick={() => setBackground(id)} className={`${seg(bg === id)} disabled:opacity-40`}>{label}</button>
              ))}
            </div>
            {!hasWallpaper && <p className={`text-xs mt-1 mb-1 ${muted}`}>Escolha um wallpaper em Configurações &gt; Personalização para usar aqui.</p>}
            {toggle('Foto de perfil', showAvatar, setShowAvatar, false, state.settings.avatar ? undefined : 'Adicione uma foto em Configurações > Personalização')}
            {toggle('Matérias estudadas', showSubjects, setShowSubjects)}
            {toggle('Acertos ou edital', showExtra, setShowExtra, !data.accuracy && !data.edital, !data.accuracy && !data.edital ? 'Registre questões ou monte o edital para aparecer' : undefined)}
            {toggle('Conquista em destaque', showAchievement, setShowAchievement, !data.achievement, !data.achievement ? 'Fixe uma conquista na aba Conquistas' : undefined)}
          </section>
        </div>

        <section className={`${panel} flex flex-col items-center`}>
          <div className="relative w-full flex justify-center">
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={`Prévia do cartão: ${data.name}, ${data.periodLabel}, ${Math.floor(data.totalSeconds / 3600)} horas de foco`}
              data-testid="share-canvas"
              className="rounded-2xl shadow-2xl w-full h-auto"
              style={{ aspectRatio: `${size.w} / ${size.h}`, maxWidth: previewMax, background: isLight ? '#e4e4e7' : '#18181b' }}
            />
            {rendering && <span className="sr-only" role="status">Atualizando prévia…</span>}
          </div>

          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {canShareFiles && <button onClick={share} className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md active:scale-95 transition-all ${accentCls}`}><Share2 size={16} /> Compartilhar</button>}
            <button onClick={download} className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold active:scale-95 transition-all ${canShareFiles ? ghost : accentCls}`}><Download size={16} /> Baixar PNG</button>
            {canCopy && <button onClick={copy} className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold active:scale-95 transition-all ${ghost}`}><Copy size={16} /> Copiar</button>}
          </div>
          <p className={`text-xs mt-3 ${muted}`}>{size.w} × {size.h} px</p>
          <div className="min-h-[1.5rem] mt-2" aria-live="polite">
            {status && <p className={`text-sm font-semibold inline-flex items-center gap-1.5 ${status.kind === 'ok' ? 'text-emerald-500' : 'text-rose-500'}`}>{status.kind === 'ok' && <Check size={14} />}{status.text}</p>}
          </div>
        </section>
      </div>
    </div>
  );
};

export default React.memo(ShareView);
