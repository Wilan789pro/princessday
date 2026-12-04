import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { audio } from '../../audio/AudioEngine';
import { cakeCopy as T } from '../../content/kingdom';
import type { GiftBodyProps } from '../registry';
import { sparklePath } from '../../avatar/parts';
import { cakeStore } from './stores';
import '../shared/shared.css';
import './kingdom.css';

type State = 'unlit' | 'lit' | 'out';

/** 25 candles: 5 on the top tier, 8 on the middle ledge, 12 on the bottom ledge (front rims). */
export const CANDLES: { x: number; y: number }[] = [
  ...Array.from({ length: 5 }, (_, i) => ({ x: 122 + i * 19, y: 124 })),
  ...Array.from({ length: 8 }, (_, i) => ({ x: 86 + i * 21, y: 176 })),
  ...Array.from({ length: 12 }, (_, i) => ({ x: 50 + i * 20, y: 238 })),
];

const HOLD_MS = 1000;

/** #1 THE ROYAL BIRTHDAY CAKE – light 25 candles, make a wish, hold to blow. No microphone. */
export default function RoyalCake({ reduced }: GiftBodyProps) {
  const [state, setState] = useState<State>('unlit');
  const [wish, setWish] = useState(() => cakeStore.load().wish);
  const [progress, setProgress] = useState(0);
  const [puff, setPuff] = useState(0);
  const holdStart = useRef<number | null>(null);
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const saveWish = (w: string) => {
    setWish(w);
    cakeStore.save({ wish: w });
  };

  const light = () => {
    audio.init();
    setState('lit');
    if (!reduced) [0, 1, 2, 3, 4].forEach((n) => setTimeout(() => audio.chime(n), n * 260));
    else audio.chime(2);
  };

  const blow = () => {
    cancelAnimationFrame(raf.current);
    holdStart.current = null;
    setProgress(0);
    setState('out');
    setPuff((n) => n + 1);
    audio.init();
    audio.chime(6);
  };

  const tick = () => {
    if (holdStart.current === null) return;
    const p = Math.min(1, (performance.now() - holdStart.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) blow();
    else raf.current = requestAnimationFrame(tick);
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (state !== 'lit') return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    holdStart.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };

  const up = () => {
    cancelAnimationFrame(raf.current);
    holdStart.current = null;
    setProgress(0);
  };

  // Keyboard: Enter / Space blow at once (holding a key is not a fair ask).
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && state === 'lit') {
      e.preventDefault();
      blow();
    }
  };

  return (
    <div className="gx ck-wrap">
      <p className="gx__lead serif">{T.lead}</p>
      <div className={`gx__stage ck ck--${state}`} role="img" aria-label={T.stageLabel(state)}>
        <CakeArt state={state} puff={puff} reduced={reduced} />
      </div>

      {state === 'unlit' && (
        <div className="gx__actions">
          <button type="button" className="btn btn--gold" onClick={light}>
            {T.light}
          </button>
        </div>
      )}

      {state === 'lit' && (
        <>
          <div className="gx__field">
            <label htmlFor="ck-wish">{T.wishLabel}</label>
            <input id="ck-wish" className="gx__input" maxLength={120} value={wish} placeholder={T.wishPlaceholder} onChange={(e) => saveWish(e.target.value)} autoComplete="off" />
          </div>
          <div className="gx__actions">
            <button
              type="button"
              className="btn btn--gold ck-hold"
              style={{ ['--p' as string]: progress } as CSSProperties}
              onPointerDown={down}
              onPointerUp={up}
              onPointerLeave={up}
              onPointerCancel={up}
              onKeyDown={key}
              onContextMenu={(e) => e.preventDefault()}
              aria-describedby="ck-hold-hint"
            >
              <span className="ck-hold__fill" aria-hidden="true" />
              <span className="ck-hold__label">{progress > 0 ? T.holding : T.hold}</span>
            </button>
          </div>
          <p className="gx__note" id="ck-hold-hint">
            {T.holdHint}
          </p>
        </>
      )}

      {state === 'out' && (
        <>
          <p className="ck__blown serif" aria-live="polite">
            {T.blown}
          </p>
          <div className="gx__actions">
            <button type="button" className="btn btn--ghost" onClick={light}>
              {T.relight}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  return { x: 160 + Math.cos(a) * (110 + (i % 3) * 18), y: 170 + Math.sin(a) * (80 + (i % 2) * 20), r: 4 + (i % 3) * 2, d: (i % 5) * 0.07 };
});

function CakeArt({ state, puff, reduced }: { state: State; puff: number; reduced: boolean }) {
  return (
    <svg viewBox="0 58 320 272" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ck-cream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6ec" />
          <stop offset="1" stopColor="#f1dccb" />
        </linearGradient>
        <linearGradient id="ck-rose" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8c9d8" />
          <stop offset="1" stopColor="#e7a3bb" />
        </linearGradient>
        <radialGradient id="ck-halo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd89a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd89a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* warm glow when lit */}
      <ellipse className="ck__halo" cx="160" cy="170" rx="160" ry="140" fill="url(#ck-halo)" />

      {/* cake stand */}
      <ellipse cx="160" cy="304" rx="140" ry="14" fill="#c9a24e" />
      <ellipse cx="160" cy="300" rx="136" ry="12" fill="#f2c66d" />
      <path d="M140 312 L132 326 L188 326 L180 312 Z" fill="#b8892f" />

      {/* bottom tier */}
      <path d="M40 236 L40 292 Q160 312 280 292 L280 236 Z" fill="url(#ck-rose)" />
      <ellipse cx="160" cy="236" rx="120" ry="14" fill="#fbd9e4" />
      <path d="M40 262 Q60 276 80 262 Q100 276 120 262 Q140 276 160 262 Q180 276 200 262 Q220 276 240 262 Q260 276 280 262" fill="none" stroke="#fff6ec" strokeWidth="5" strokeLinecap="round" />
      <path d="M40 290 Q160 310 280 290" fill="none" stroke="#f2c66d" strokeWidth="4" />
      {[60, 100, 140, 180, 220, 260].map((x) => (
        <circle key={x} cx={x} cy="281" r="3.4" fill="#f2c66d" />
      ))}

      {/* middle tier */}
      <path d="M76 176 L76 228 Q160 244 244 228 L244 176 Z" fill="url(#ck-cream)" />
      <ellipse cx="160" cy="176" rx="84" ry="11" fill="#fffaf3" />
      <path d="M76 200 Q90 210 104 200 Q118 210 132 200 Q146 210 160 200 Q174 210 188 200 Q202 210 216 200 Q230 210 244 200" fill="none" stroke="#f4a6c0" strokeWidth="4" strokeLinecap="round" />
      <path d="M76 228 Q160 244 244 228" fill="none" stroke="#f2c66d" strokeWidth="3.5" />

      {/* top tier + little crown */}
      <path d="M112 126 L112 168 Q160 180 208 168 L208 126 Z" fill="url(#ck-rose)" />
      <ellipse cx="160" cy="126" rx="48" ry="8" fill="#fbd9e4" />
      <path d="M112 150 Q124 158 136 150 Q148 158 160 150 Q172 158 184 150 Q196 158 208 150" fill="none" stroke="#fff6ec" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M112 168 Q160 180 208 168" fill="none" stroke="#f2c66d" strokeWidth="3" />

      {/* candles */}
      {CANDLES.map((c, i) => (
        <g key={i} style={{ ['--i' as string]: i }}>
          <rect x={c.x - 2.6} y={c.y - 22} width="5.2" height="22" rx="1.6" fill={i % 3 === 0 ? '#a8dfff' : i % 3 === 1 ? '#fff6ec' : '#f4a6c0'} />
          <path d={`M${c.x - 2.6} ${c.y - 16} L${c.x + 2.6} ${c.y - 19} M${c.x - 2.6} ${c.y - 8} L${c.x + 2.6} ${c.y - 11}`} stroke="#f2c66d" strokeWidth="1.2" />
          <path d={`M${c.x} ${c.y - 22} L${c.x} ${c.y - 25}`} stroke="#3b2a1e" strokeWidth="1" />
          <g className="ck-flame">
            <g className={reduced ? undefined : 'ck-flicker'}>
            <path d={`M${c.x} ${c.y - 37} Q${c.x + 5.5} ${c.y - 29} ${c.x} ${c.y - 24} Q${c.x - 5.5} ${c.y - 29} ${c.x} ${c.y - 37} Z`} fill="#ffb347" />
            <path d={`M${c.x} ${c.y - 33} Q${c.x + 2.6} ${c.y - 28} ${c.x} ${c.y - 25.5} Q${c.x - 2.6} ${c.y - 28} ${c.x} ${c.y - 33} Z`} fill="#fff4c2" />
            </g>
          </g>
          {state === 'out' && !reduced && <path key={`s${puff}`} className="ck-smoke" d={`M${c.x} ${c.y - 26} q-3 -6 0 -12 q3 -6 0 -12`} fill="none" stroke="#e9f2fc" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />}
        </g>
      ))}

      {/* a puff of sparkles when she blows */}
      {state === 'out' &&
        SPARKS.map((s, i) => (
          <path key={`${puff}-${i}`} className={reduced ? undefined : 'ck-spark'} d={sparklePath(s.x, s.y, s.r)} fill="#f2c66d" style={{ animationDelay: `${s.d}s` }} opacity={reduced ? 0.9 : undefined} />
        ))}
    </svg>
  );
}
