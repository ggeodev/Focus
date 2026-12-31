import React, { useEffect, useRef } from 'react';
import { DecorationType } from '../types';

interface Props { type: DecorationType; density: number; theme: 'dark' | 'light' }

interface Particle {
  x: number; y: number; vx: number; vy: number; size: number; rot: number; vr: number;
  phase: number; flip: number; color: string; alpha: number; len: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const PALETTE = {
  sakura: { dark: ['#ffd9e4', '#ffc2d4', '#ffadc7', '#ffe3ec'], light: ['#f7a3bf', '#f58db0', '#f9b8cc', '#ee7ea5'] },
  leaves: { dark: ['#e8590c', '#f08c00', '#d9480f', '#c2410c', '#e67700'], light: ['#c2410c', '#d9480f', '#b45309', '#9a3412', '#d97706'] },
};

const make = (type: DecorationType, w: number, h: number, theme: 'dark' | 'light', initial: boolean): Particle => {
  const p: Particle = {
    x: rand(0, w), y: initial ? rand(0, h) : rand(-60, -10), vx: 0, vy: 0, size: 4, rot: rand(0, Math.PI * 2), vr: 0,
    phase: rand(0, Math.PI * 2), flip: rand(0, Math.PI * 2), color: '#fff', alpha: 1, len: 0,
  };
  switch (type) {
    case 'sakura':
      p.size = rand(4, 8.5); p.vy = rand(0.55, 1.2); p.vx = rand(-0.25, 0.35); p.vr = rand(-0.025, 0.025);
      p.color = pick(PALETTE.sakura[theme]); p.alpha = rand(0.5, 0.8); break;
    case 'leaves':
      p.size = rand(5, 9.5); p.vy = rand(0.7, 1.4); p.vx = rand(-0.3, 0.4); p.vr = rand(-0.03, 0.03);
      p.color = pick(PALETTE.leaves[theme]); p.alpha = rand(0.5, 0.78); break;
    case 'snow':
      p.size = rand(1.4, 3.8); p.vy = rand(0.35, 1.0); p.vx = rand(-0.15, 0.15); p.alpha = rand(0.45, 0.9); break;
    case 'fireflies':
      p.size = rand(1.6, 3); p.vx = rand(-0.25, 0.25); p.vy = rand(-0.25, 0.25); p.y = rand(0, h); p.alpha = rand(0.3, 1); break;
    case 'rain':
      p.size = rand(0.6, 1.2); p.vy = rand(11, 18); p.vx = -2.2; p.len = rand(10, 22); p.alpha = rand(0.18, 0.4); break;
    default: break;
  }
  return p;
};

const drawPetal = (ctx: CanvasRenderingContext2D, p: Particle) => {
  const s = p.size;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(1, 0.32 + Math.abs(Math.cos(p.flip)) * 0.68); // "vira" no ar
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.95, -s * 0.6, s * 0.85, s * 0.85, s * 0.12, s);
  ctx.lineTo(0, s * 0.74);
  ctx.lineTo(-s * 0.12, s);
  ctx.bezierCurveTo(-s * 0.85, s * 0.85, -s * 0.95, -s * 0.6, 0, -s);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = p.alpha * 0.35;          // vinco central, dá volume à pétala
  ctx.strokeStyle = 'rgba(190,60,110,.8)';
  ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(0, -s * 0.9); ctx.lineTo(0, s * 0.3); ctx.stroke();
  ctx.restore();
};

const drawLeaf = (ctx: CanvasRenderingContext2D, p: Particle) => {
  const s = p.size;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(0.45 + Math.abs(Math.cos(p.flip)) * 0.55, 1);
  ctx.globalAlpha = p.alpha;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.95, 0, 0, s);
  ctx.quadraticCurveTo(-s * 0.95, 0, 0, -s);
  ctx.fill();
  ctx.globalAlpha = p.alpha * 0.45;
  ctx.strokeStyle = 'rgba(60,20,0,.7)';
  ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s * 1.15); ctx.stroke();
  ctx.restore();
};

const render = (ctx: CanvasRenderingContext2D, type: DecorationType, list: Particle[], theme: 'dark' | 'light') => {
  for (const p of list) {
    if (type === 'sakura') drawPetal(ctx, p);
    else if (type === 'leaves') drawLeaf(ctx, p);
    else if (type === 'snow') {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = theme === 'dark' ? '#ffffff' : '#94a3b8';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'fireflies') {
      const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase))) * p.alpha;
      const r = p.size * 7;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      const rgb = theme === 'dark' ? '255,240,140' : '245,158,11';
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.25, `rgba(${rgb},${a * 0.35})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'rain') {
      ctx.globalAlpha = p.alpha;
      ctx.strokeStyle = theme === 'dark' ? '#aec2e0' : '#475569';
      ctx.lineWidth = p.size;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 1.4, p.y + p.len); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
};

/** Decoração ambiente opcional (pétalas, neve, vagalumes, chuva, folhas). Não captura cliques e pausa quando a aba some. */
const AmbientDecor: React.FC<Props> = ({ type, density, theme }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || type === 'none') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0, h = 0, raf = 0, last = performance.now(), t = 0;
    let list: Particle[] = [];

    const build = () => {
      const area = Math.min(1.8, (w * h) / (1280 * 720));
      const base = type === 'rain' ? 40 + density * 1.6 : 6 + density * 0.55;
      const count = Math.max(4, Math.round(base * Math.max(0.5, area)));
      list = Array.from({ length: count }, () => make(type, w, h, theme, true));
    };

    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduce) { ctx.clearRect(0, 0, w, h); render(ctx, type, list, theme); }
    };
    resize();
    window.addEventListener('resize', resize);
    if (reduce) return () => window.removeEventListener('resize', resize); // sem animação: um único quadro estático

    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(3, (now - last) / 16.67);
      last = now; t += dt;
      const wind = Math.sin(t / 240) * 0.22;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.phase += 0.02 * dt;
        if (type === 'fireflies') {
          p.vx += rand(-0.02, 0.02) * dt; p.vy += rand(-0.02, 0.02) * dt;
          p.vx = Math.max(-0.45, Math.min(0.45, p.vx)); p.vy = Math.max(-0.45, Math.min(0.45, p.vy));
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
          if (p.y < -20) p.y = h + 20; else if (p.y > h + 20) p.y = -20;
          p.phase += 0.015 * dt;
          continue;
        }
        p.x += (p.vx + (type === 'sakura' || type === 'leaves' ? Math.sin(p.phase) * 0.55 : type === 'snow' ? Math.sin(p.phase) * 0.25 : 0) + wind) * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.flip += 0.035 * dt;
        if (p.y > h + 20 || p.x < -40 || p.x > w + 40) {
          const n = make(type, w, h, theme, false);
          if (p.x < -40) n.x = w + rand(0, 30); else if (p.x > w + 40) n.x = -rand(0, 30);
          list[i] = n;
        }
      }
      render(ctx, type, list, theme);
    };
    raf = requestAnimationFrame(step);

    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [type, density, theme]);

  if (type === 'none') return null;
  return <canvas ref={ref} className="ambient-decor" aria-hidden="true" data-decor={type} />;
};

export default React.memo(AmbientDecor);
