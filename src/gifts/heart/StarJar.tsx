import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { jarCopy as T } from '../../content/heart';
import { REASONS_COUNT, personal } from '../../content/personal';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { jarStore } from './stores';
import '../shared/shared.css';
import './heart.css';

/** Her moment: five reasons read. */
export const JAR_MOMENT = 5;

/** A five-pointed star path centred on (x, y). */
export function starPath(x: number, y: number, r: number, inner = 0.46): string {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    return `${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`;
  });
  return `M${pts.join(' L')} Z`;
}

/** The 25 points of the little constellation: a heart, traced from its top dip. viewBox 0 0 200 170. */
export const HEART_POINTS: readonly [number, number][] = Array.from({ length: REASONS_COUNT }, (_, i) => {
  const t = (i / REASONS_COUNT) * Math.PI * 2;
  const x = 16 * Math.sin(t) ** 3;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [Math.round((100 + x * 5.2) * 10) / 10, Math.round((70 - y * 5.2) * 10) / 10];
});

/** Folded paper stars in the jar: fixed places and pastel papers. viewBox 0 0 200 230. */
const PAPERS = ['#f4c6d2', '#f7dc9a', '#bcd4f2', '#cfe6c4', '#e3cdf2', '#f8d2b4'];
export const JAR_STARS = Array.from({ length: REASONS_COUNT }, (_, i) => {
  const row = Math.floor(i / 5);
  const col = i % 5;
  const jit = ((i * 37) % 11) - 5;
  return { x: 52 + col * 24 + (row % 2 ? 12 : 0) + jit * 0.6, y: 200 - row * 22 + ((i * 13) % 7) - 3, r: 10 + ((i * 7) % 3), rot: ((i * 47) % 70) - 35, fill: PAPERS[i % PAPERS.length] };
});

/** #4 THE STAR JAR (Star II) – 25 folded paper stars, each a reason (her words: content/personal.ts). */
export default function StarJar({ reduced, onMoment }: GiftBodyProps) {
  const [opened, setOpened] = useState(() => jarStore.load().opened);
  const [reading, setReading] = useState<number | null>(() => (opened ? opened - 1 : null));
  const [fresh, setFresh] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Read five before (and the journey was reset since)? The moment still counts.
  useEffect(() => {
    if (opened >= JAR_MOMENT) onMoment?.();
  }, [opened, onMoment]);

  useEffect(() => {
    if (moved.current) card.current?.querySelector<HTMLElement>('.paper')?.focus({ preventScroll: false });
  }, [reading]);

  const take = () => {
    if (opened >= REASONS_COUNT) return;
    audio.init();
    const n = opened + 1;
    audio.chime(n % 5 === 0 ? 5 : 2);
    jarStore.save({ opened: n });
    moved.current = true;
    setOpened(n);
    setReading(n - 1);
    setFresh(true);
  };

  const go = (d: number) => {
    if (reading === null) return;
    const i = Math.max(0, Math.min(opened - 1, reading + d));
    moved.current = true;
    setFresh(false);
    setReading(i);
  };

  const left = REASONS_COUNT - opened;
  const all = opened >= REASONS_COUNT;

  return (
    <div className="gx sj">
      <p className="gx__lead serif">{T.lead}</p>

      <svg className="sj-sky" viewBox="0 0 200 170" role="img" aria-label={T.skyLabel(opened)}>
        <polyline
          className="sj-sky__line"
          points={HEART_POINTS.slice(0, opened)
            .concat(all ? [HEART_POINTS[0]] : [])
            .map((p) => p.join(','))
            .join(' ')}
        />
        {HEART_POINTS.map(([x, y], i) => (
          <path key={i} className={`sj-sky__star${i < opened ? ' is-lit' : ''}${i === reading ? ' is-reading' : ''}${i === opened - 1 && fresh && !reduced ? ' is-new' : ''}`} d={starPath(x, y, i < opened ? 5.2 : 2.2)} />
        ))}
      </svg>

      <div className="sj-row">
        <button type="button" className="sj-jar" onClick={take} disabled={all} aria-label={all ? T.empty : `${T.take} – ${T.count(opened + 1, REASONS_COUNT)}`} aria-describedby="sj-hint">
          <JarArt left={left} reduced={reduced} />
        </button>
        <p className="sj-count serif" aria-live="polite">
          {T.count(opened, REASONS_COUNT)}
        </p>
      </div>
      <p className="gx__note" id="sj-hint">
        {all ? T.empty : T.takeHint}
      </p>

      {reading !== null && (
        <div className={`sj-card${fresh && !reduced ? ' sj-card--rise' : ''}`} ref={card} key={reading}>
          <PaperCard title={T.reasonTitle(reading + 1)} labelledBy="sj-title" className="sj-paper">
            <p>{personal.reasons[reading]}</p>
          </PaperCard>
          {opened > 1 && (
            <div className="sj-nav">
              <button type="button" className="btn btn--ghost btn--small" onClick={() => go(-1)} disabled={reading === 0} aria-label={reading > 0 ? T.reread(reading) : undefined}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => go(1)} disabled={reading >= opened - 1} aria-label={reading < opened - 1 ? T.reread(reading + 2) : undefined}>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {all && <p className="sj-all serif">{T.all}</p>}
    </div>
  );
}

function JarArt({ left, reduced }: { left: number; reduced: boolean }) {
  return (
    <svg viewBox="0 0 200 230" aria-hidden="true" focusable="false" className={reduced ? 'is-still' : ''}>
      <defs>
        <linearGradient id="sj-glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#cfe3ff" stopOpacity="0.32" />
          <stop offset="0.25" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="0.8" stopColor="#cfe3ff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#cfe3ff" stopOpacity="0.3" />
        </linearGradient>
        <radialGradient id="sj-glow" cx="0.5" cy="0.7" r="0.6">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.38" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <clipPath id="sj-inside">
          <path d="M40 58 Q34 70 34 92 L34 206 Q34 222 52 222 L148 222 Q166 222 166 206 L166 92 Q166 70 160 58 Z" />
        </clipPath>
      </defs>
      <ellipse cx="100" cy="150" rx="96" ry="80" fill="url(#sj-glow)" />
      <g clipPath="url(#sj-inside)">
        {JAR_STARS.slice(0, left).map((s, i) => (
          <path key={i} className="sj-jar__star" d={starPath(s.x, s.y, s.r, 0.5)} fill={s.fill} stroke="#b88a3a" strokeOpacity="0.5" strokeWidth="0.9" strokeLinejoin="round" transform={`rotate(${s.rot} ${s.x} ${s.y})`} style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
        ))}
      </g>
      {/* the glass */}
      <path d="M40 58 Q34 70 34 92 L34 206 Q34 222 52 222 L148 222 Q166 222 166 206 L166 92 Q166 70 160 58 Z" fill="url(#sj-glass)" stroke="#d9e8ff" strokeOpacity="0.7" strokeWidth="2.4" />
      <path d="M48 84 Q46 140 50 200" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" />
      {/* the lid and its ribbon */}
      <rect x="44" y="36" width="112" height="24" rx="6" fill="#c9a24e" stroke="#8a6420" strokeWidth="1.5" />
      <rect x="44" y="44" width="112" height="8" fill="#b8455f" />
      <path d="M100 48 q-22 -22 -26 -4 q4 12 26 4 q22 -22 26 -4 q-4 12 -26 4" fill="#d05a76" stroke="#8f2f47" strokeWidth="1.2" />
      <circle cx="100" cy="48" r="4" fill="#8f2f47" />
    </svg>
  );
}
