import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Flame, RotateCcw, Sparkles } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { dracarysCopy as T } from '../../content/dragons';
import type { GiftBodyProps } from '../registry';
import { dragonStore, shownLook } from './dragon';
import { Dragon } from './DragonArt';
import '../shared/shared.css';
import './dragons.css';

/** Twelve lanterns, in the order the flame reaches them (nearest first). */
export const LANTERNS: { x: number; y: number; s: number }[] = [
  { x: 196, y: 232, s: 1 },
  { x: 250, y: 260, s: 0.9 },
  { x: 160, y: 182, s: 0.85 },
  { x: 300, y: 214, s: 1 },
  { x: 226, y: 172, s: 0.8 },
  { x: 120, y: 132, s: 0.75 },
  { x: 274, y: 148, s: 0.85 },
  { x: 328, y: 128, s: 0.7 },
  { x: 186, y: 112, s: 0.7 },
  { x: 62, y: 92, s: 0.65 },
  { x: 238, y: 84, s: 0.7 },
  { x: 300, y: 66, s: 0.6 },
];
const PER_BREATH = 3;

const STARS = Array.from({ length: 40 }, (_, i) => ({ x: (i * 89 + 13) % 360, y: (i * 53 + 7) % 300, r: 0.5 + ((i * 7) % 5) * 0.25 }));
const FINALE = Array.from({ length: 14 }, (_, i) => ({ x: 30 + ((i * 131) % 300), y: 30 + ((i * 71) % 220), r: 4 + (i % 4) * 2 }));

/** #18 DRACARYS! – her dragon breathes a playful flame and lights twelve sky lanterns, which float up. */
export default function Dracarys({ reduced, onOpenGift }: GiftBodyProps) {
  const [d] = useState(() => dragonStore.load());
  const look = shownLook(d);
  const [lit, setLit] = useState(0);
  const [breath, setBreath] = useState(0);
  const [finale, setFinale] = useState(false);
  const timer = useRef(0);
  const all = lit >= LANTERNS.length;

  useEffect(() => () => clearTimeout(timer.current), []);

  const breathe = () => {
    audio.init();
    if (all) {
      setLit(0);
      setFinale(false);
      return;
    }
    const next = Math.min(LANTERNS.length, lit + PER_BREATH);
    setBreath((n) => n + 1);
    setLit(next);
    audio.swell(1.2);
    for (let i = lit; i < next; i++) setTimeout(() => audio.chime(i % 7), (reduced ? 0 : 450) + (i - lit) * 220);
    if (next >= LANTERNS.length) {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setFinale(true);
        audio.golden();
      }, reduced ? 200 : 1600);
    }
  };

  return (
    <div className="gx dc">
      <p className="gx__lead serif">{T.lead}</p>

      <div className={`gx__stage dc-stage ${reduced ? 'is-still' : ''}`}>
        <svg viewBox="0 0 360 440" preserveAspectRatio="xMidYMid slice" role="img" aria-label={T.stage(lit, LANTERNS.length)}>
          <defs>
            <linearGradient id="dc-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#060f24" />
              <stop offset="0.7" stopColor="#1b2a5c" />
              <stop offset="1" stopColor="#3b2f6b" />
            </linearGradient>
            <radialGradient id="dc-lamp" cx="0.5" cy="0.6" r="0.6">
              <stop offset="0" stopColor="#fff3c4" />
              <stop offset="0.6" stopColor="#ffbf5c" />
              <stop offset="1" stopColor="#f2843c" />
            </radialGradient>
            <radialGradient id="dc-halo">
              <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="440" fill="url(#dc-sky)" />
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e9f2fc" opacity={0.35 + (i % 3) * 0.2} />
          ))}
          <path d="M318 40 a18 18 0 1 0 16 26 a14 14 0 1 1 -16 -26 Z" fill="#fff3c4" opacity="0.9" />
          {/* far hills */}
          <path d="M0 380 Q60 340 120 362 Q190 320 250 352 Q310 330 360 350 V440 H0 Z" fill="#1a1f45" />
          <path d="M0 408 Q90 380 180 400 Q270 376 360 396 V440 H0 Z" fill="#11142f" />

          {/* lanterns */}
          {LANTERNS.map((l, i) => (
            <g key={i} transform={`translate(${l.x} ${l.y}) scale(${l.s})`}>
              <g className={`dc-lantern ${i < lit ? 'is-lit' : ''}`} style={{ ['--d' as string]: `${(i % PER_BREATH) * 0.22 + 0.45}s`, ['--i' as string]: i } as CSSProperties}>
                <circle className="dc-lantern__halo" r="30" fill="url(#dc-halo)" />
                <path d="M-11 -14 Q0 -19 11 -14 L14 10 Q0 15 -14 10 Z" className="dc-lantern__paper" />
                <path d="M-11 -14 Q0 -19 11 -14 M-5 -16 L-6 12 M5 -16 L6 12" fill="none" stroke="#5a3b1c" strokeOpacity="0.45" strokeWidth="1" />
                <rect x="-6" y="11" width="12" height="3" rx="1" fill="#5a3b1c" opacity="0.7" />
                <ellipse className="dc-lantern__flame" cx="0" cy="8" rx="2.6" ry="4" fill="#fff3c4" />
              </g>
            </g>
          ))}

          {/* her dragon, breathing the flame from its mouth */}
          <Dragon look={look} live={!reduced} x={-8} y={250} size={170}>
            {breath > 0 && (
              <g key={breath} transform="translate(104 105) rotate(-27)">
                <g className="dc-flame">
                  <path d="M0 0 C30 -4 62 -26 124 -22 C102 -10 112 0 140 4 C106 14 80 26 46 14 C28 8 14 4 0 0 Z" fill="#f2843c" />
                  <path d="M4 0 C28 -3 56 -16 102 -13 C86 -5 92 1 114 4 C88 11 66 18 38 10 C24 6 12 3 4 0 Z" fill="#ffbf5c" />
                  <path d="M8 0 C26 -2 46 -8 74 -6 C62 -1 66 2 82 3 C62 8 46 10 28 5 C20 3 13 1 8 0 Z" fill="#fff3c4" />
                </g>
              </g>
            )}
          </Dragon>

          {finale && (
            <g className="dc-finale">
              {FINALE.map((p, i) => (
                <path key={i} d={sparklePath(p.x, p.y, p.r)} fill={i % 3 ? '#fff3c4' : '#f4a6c0'} style={{ ['--i' as string]: i } as CSSProperties} />
              ))}
            </g>
          )}
        </svg>
      </div>

      <p className="gx__note" aria-live="polite">
        {finale ? '' : T.lit(lit, LANTERNS.length)}
      </p>
      {finale && <p className="dc-said serif">{T.finale}</p>}

      <div className="gx__actions">
        {all ? (
          <button type="button" className="btn btn--ghost" onClick={breathe}>
            <RotateCcw size={18} aria-hidden="true" /> {T.again}
          </button>
        ) : (
          <button type="button" className="dc-btn" onClick={breathe} aria-label={T.buttonLabel}>
            <Flame size={22} aria-hidden="true" /> {T.button}
          </button>
        )}
      </div>

      {!d.hatched && (
        <p className="gx__note">
          {T.defaultDragon}{' '}
          <button type="button" className="gx__link" onClick={() => onOpenGift('design-dragon')}>
            <Sparkles size={16} aria-hidden="true" /> {T.designOwn}
          </button>
        </p>
      )}
    </div>
  );
}
