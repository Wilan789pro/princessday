import { useEffect, useRef, type CSSProperties } from 'react';

/*
 * After the candles: fireworks (canvas, 8 bursts in gold, rose and sapphire,
 * with little hearts and diamonds among the sparks) and balloons rising from
 * the bottom (some heart-shaped). Reduced motion: still confetti, and the
 * balloons simply appear. Original art; decoration only (aria-hidden).
 */

export const FIREWORK_COLOURS = ['#f2c66d', '#ffe3a3', '#f4a6c0', '#ff8fb1', '#6fa8ff', '#a8dfff'] as const;

/** Fixed bursts (x, y as fractions of the stage; t in ms), so the show is the same each time. */
export const BURSTS = [
  { x: 0.28, y: 0.26, t: 0, c: 0 },
  { x: 0.72, y: 0.2, t: 420, c: 2 },
  { x: 0.5, y: 0.14, t: 900, c: 4 },
  { x: 0.18, y: 0.4, t: 1450, c: 1 },
  { x: 0.82, y: 0.36, t: 1900, c: 3 },
  { x: 0.4, y: 0.3, t: 2500, c: 5 },
  { x: 0.64, y: 0.12, t: 3000, c: 0 },
  { x: 0.5, y: 0.34, t: 3600, c: 2 },
] as const;

/** How long the fireworks show lasts (the ambient music returns once it settles). */
export const SHOW_MS = 6200;
const SPARKS_PER_BURST = 38;

type Shape = 'dot' | 'heart' | 'diamond';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  colour: string;
  shape: Shape;
  size: number;
  born: number;
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.3, x - s * 0.45, y - s, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.3, x, y + s * 0.35);
  ctx.fill();
}

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.7, y);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x - s * 0.7, y);
  ctx.closePath();
  ctx.fill();
}

/** A tiny deterministic random, so the sparks look the same on every run. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function Fireworks() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => {
      const r = el.getBoundingClientRect();
      el.width = Math.max(1, Math.round(r.width * dpr));
      el.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return r;
    };
    let box = size();
    const rnd = seeded(25);
    const sparks: Spark[] = [];
    const fired = new Set<number>();
    /** A soft bloom of light at the heart of each burst. */
    const flashes: { x: number; y: number; born: number; colour: string }[] = [];
    const t0 = performance.now();
    let raf = 0;

    const burst = (i: number, now: number) => {
      const b = BURSTS[i];
      const cx = b.x * box.width;
      const cy = b.y * box.height;
      const scale = Math.min(box.width, box.height) / 320;
      flashes.push({ x: cx, y: cy, born: now, colour: FIREWORK_COLOURS[b.c] });
      for (let k = 0; k < SPARKS_PER_BURST; k++) {
        const a = (k / SPARKS_PER_BURST) * Math.PI * 2 + rnd() * 0.2;
        const speed = (2.1 + rnd() * 1.7) * scale;
        const roll = rnd();
        const shape: Shape = roll < 0.16 ? 'heart' : roll < 0.3 ? 'diamond' : 'dot';
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 1500 + rnd() * 800,
          colour: FIREWORK_COLOURS[(b.c + (k % 2)) % FIREWORK_COLOURS.length],
          shape,
          size: (shape === 'dot' ? 2.3 : 5.6) * Math.max(0.9, scale),
          born: now,
        });
      }
    };

    let last = t0;
    const frame = (now: number) => {
      const dt = Math.min(48, now - last) / 16.7;
      last = now;
      const t = now - t0;
      BURSTS.forEach((b, i) => {
        if (!fired.has(i) && t >= b.t) {
          fired.add(i);
          burst(i, now);
        }
      });
      ctx.clearRect(0, 0, box.width, box.height);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        const k = (now - f.born) / 420;
        if (k >= 1) {
          flashes.splice(i, 1);
          continue;
        }
        const r = 10 + k * 38;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, f.colour);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = (1 - k) * 0.8;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const age = now - s.born;
        if (age > s.life) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= 0.985 ** dt;
        s.vy = s.vy * 0.985 ** dt + 0.028 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = 1 - age / s.life;
        ctx.globalAlpha = Math.max(0, k * k);
        ctx.fillStyle = s.colour;
        if (s.shape === 'heart') heart(ctx, s.x, s.y, s.size);
        else if (s.shape === 'diamond') diamond(ctx, s.x, s.y, s.size);
        else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (t < SHOW_MS || sparks.length) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, box.width, box.height);
    };
    raf = requestAnimationFrame(frame);
    const onResize = () => {
      box = size();
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <canvas ref={canvas} className="ck-fireworks" aria-hidden="true" />;
}

/** Still confetti for reduced motion: hearts, diamonds and dots, scattered once. */
export function Confetti() {
  const bits = Array.from({ length: 34 }, (_, i) => ({ x: (i * 37 + 11) % 100, y: (i * 23 + 5) % 70, r: (i * 47) % 360, k: i % 3, c: FIREWORK_COLOURS[i % FIREWORK_COLOURS.length] }));
  return (
    <svg className="ck-confetti" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {bits.map((b, i) =>
        b.k === 0 ? (
          <path key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.r})`} d="M0 0.9 C-2.4 -0.6 -1.1 -2.4 0 -1.1 C1.1 -2.4 2.4 -0.6 0 0.9 Z" fill={b.c} />
        ) : b.k === 1 ? (
          <path key={i} transform={`translate(${b.x} ${b.y})`} d="M0 -1.8 L1.2 0 L0 1.8 L-1.2 0 Z" fill={b.c} />
        ) : (
          <rect key={i} x={b.x} y={b.y} width="1.6" height="0.8" transform={`rotate(${b.r} ${b.x} ${b.y})`} fill={b.c} />
        ),
      )}
    </svg>
  );
}

export const BALLOONS = [
  { x: 6, c: '#f4a6c0', heart: true, d: 0, s: 1 },
  { x: 18, c: '#f2c66d', heart: false, d: 0.5, s: 0.9 },
  { x: 30, c: '#6fa8ff', heart: false, d: 0.2, s: 1.05 },
  { x: 44, c: '#ff8fb1', heart: true, d: 0.8, s: 0.95 },
  { x: 58, c: '#ffe3a3', heart: false, d: 0.35, s: 1 },
  { x: 70, c: '#a8dfff', heart: true, d: 0.65, s: 0.9 },
  { x: 82, c: '#f4a6c0', heart: false, d: 0.1, s: 1.05 },
  { x: 92, c: '#f2c66d', heart: true, d: 0.9, s: 0.85 },
] as const;

function Balloon({ colour, heartShape }: { colour: string; heartShape: boolean }) {
  return (
    <svg viewBox="0 0 40 96" aria-hidden="true" focusable="false">
      <path d="M20 46 Q16 60 22 72 Q28 84 20 96" fill="none" stroke="#e9f2fc" strokeOpacity="0.6" strokeWidth="0.9" />
      {heartShape ? (
        <path d="M20 44 C4 32 0 20 6 11 C11 4 18 6 20 12 C22 6 29 4 34 11 C40 20 36 32 20 44 Z" fill={colour} />
      ) : (
        <ellipse cx="20" cy="22" rx="16" ry="20" fill={colour} />
      )}
      <path d="M17 44 L20 48 L23 44 Z" fill={colour} />
      <ellipse cx={heartShape ? 12 : 13} cy={heartShape ? 15 : 13} rx="3.2" ry="5.5" transform={`rotate(-25 ${heartShape ? 12 : 13} ${heartShape ? 15 : 13})`} fill="#fff" opacity="0.45" />
    </svg>
  );
}

export function Balloons({ reduced }: { reduced: boolean }) {
  return (
    <div className={`ck-balloons ${reduced ? 'is-still' : ''}`} aria-hidden="true">
      {BALLOONS.map((b, i) => (
        <span key={i} className="ck-balloon" style={{ left: `${b.x}%`, ['--end' as string]: `${48 + ((i * 13) % 34)}%`, ['--d' as string]: `${b.d}s`, ['--s' as string]: b.s, ['--i' as string]: i } as CSSProperties}>
          <span className="ck-balloon__sway">
            <Balloon colour={b.c} heartShape={b.heart} />
          </span>
        </span>
      ))}
    </div>
  );
}
