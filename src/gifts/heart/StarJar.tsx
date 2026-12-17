import { useCallback, useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/AudioEngine';
import { jarCopy as T } from '../../content/heart';
import { REASONS_COUNT, personal } from '../../content/personal';
import type { GiftBodyProps } from '../registry';
import { jarStore } from './stores';
import { NameText } from '../../components/RoyalName/NameText';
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
  /** The reason unfolded on the overlay (index), or null. */
  const [reading, setReading] = useState<number | null>(null);
  /** It came straight from the jar (it floats up and unfolds; its star is not in the heart yet). */
  const [fromJar, setFromJar] = useState(false);
  /** The star flying to its place in the heart after the overlay closed. */
  const [landing, setLanding] = useState<number | null>(null);
  const jarBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  // Read five before (and the journey was reset since)? The moment still counts.
  useEffect(() => {
    if (opened >= JAR_MOMENT) onMoment?.();
  }, [opened, onMoment]);

  const take = () => {
    if (opened >= REASONS_COUNT) return;
    audio.init();
    const n = opened + 1;
    audio.chime(n % 5 === 0 ? 5 : 2);
    jarStore.save({ opened: n });
    opener.current = jarBtn.current;
    setLanding(null);
    setOpened(n);
    setFromJar(true);
    setReading(n - 1);
  };

  const reopen = (i: number, el: HTMLElement | null) => {
    if (i >= opened) return;
    opener.current = el;
    setLanding(null);
    setFromJar(false);
    setReading(i);
  };

  const fold = useCallback(() => {
    // a fresh star flies from the overlay to its place in the heart
    if (reading !== null && fromJar) setLanding(reading);
    setReading(null);
    setFromJar(false);
    const back = opener.current;
    // the jar (or the star she tapped) gets the focus back, without moving the page
    requestAnimationFrame(() => back?.focus({ preventScroll: true }));
  }, [reading, fromJar]);

  const left = REASONS_COUNT - opened;
  const all = opened >= REASONS_COUNT;
  /** While a fresh star is unfolded on the overlay, its place in the heart waits for it. */
  const waiting = reading !== null && fromJar ? reading : null;

  return (
    <div className="gx sj">
      <p className="gx__lead serif">{T.lead}</p>

      <svg className="sj-sky" viewBox="0 0 200 170" role="group" aria-label={T.skyLabel(opened)}>
        <polyline
          className="sj-sky__line"
          points={HEART_POINTS.slice(0, waiting ?? opened)
            .concat(all && waiting === null ? [HEART_POINTS[0]] : [])
            .map((p) => p.join(','))
            .join(' ')}
        />
        {HEART_POINTS.map(([x, y], i) => {
          const lit = i < opened && i !== waiting;
          const cls = `sj-sky__star${lit ? ' is-lit' : ''}${i === reading ? ' is-reading' : ''}${i === landing && !reduced ? ' is-landing' : ''}`;
          if (!lit) return <path key={i} className={cls} d={starPath(x, y, 2.2)} aria-hidden="true" />;
          return (
            <g
              key={i}
              className="sj-sky__btn"
              role="button"
              tabIndex={0}
              aria-label={T.reread(i + 1)}
              onClick={(e) => reopen(i, e.currentTarget as unknown as HTMLElement)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  reopen(i, e.currentTarget as unknown as HTMLElement);
                }
              }}
            >
              <circle cx={x} cy={y} r="9" className="sj-sky__hit" />
              <path className={cls} d={starPath(x, y, 5.2)} />
            </g>
          );
        })}
      </svg>

      <div className="sj-row">
        <button ref={jarBtn} type="button" className="sj-jar" onClick={take} disabled={all} aria-label={all ? T.empty : `${T.take} – ${T.count(opened + 1, REASONS_COUNT)}`} aria-describedby="sj-hint">
          <JarArt left={left} reduced={reduced} />
        </button>
        <p className="sj-count serif" aria-live="polite">
          {T.count(opened, REASONS_COUNT)}
        </p>
      </div>
      <p className="gx__note" id="sj-hint">
        {all ? T.empty : T.takeHint}
        {opened > 0 && (
          <>
            <br />
            {T.skyHint}
          </>
        )}
      </p>

      {all && <p className="sj-all serif">{T.all}</p>}

      {reading !== null && <ReasonOverlay index={reading} fromJar={fromJar} reduced={reduced} onClose={fold} />}
    </div>
  );
}

/**
 * The unfolded star: centred over a soft dim veil, never below the fold. The
 * "Fold it away ✨" button, a tap outside or Escape close it (and only it).
 */
export function ReasonOverlay({ index, fromJar, reduced, onClose }: { index: number; fromJar: boolean; reduced: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    btn.current?.focus({ preventScroll: true });
    // Capture phase on window: runs before the gift frame's own keys, so Escape folds only the reason.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === 'Tab' && box.current) {
        const items = [...box.current.querySelectorAll<HTMLElement>('button, [tabindex="0"]')];
        const at = items.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        e.stopImmediatePropagation();
        items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const motion = reduced ? 'sj-pop--fade' : fromJar ? 'sj-pop--unfold' : 'sj-pop--rise';
  return (
    <div className={`sj-veil${reduced ? ' is-still' : ''}`} onClick={onClose} data-overlay="reason">
      <div ref={box} className={`sj-pop ${motion}`} role="dialog" aria-modal="true" aria-label={T.overlayLabel(index + 1)} onClick={(e) => e.stopPropagation()}>
        {fromJar && !reduced && <span className="sj-pop__star" aria-hidden="true" />}
        <article className="paper sj-paper sj-pop__paper">
          <h3 className="paper__title serif sj-pop__title">{T.reasonOf(index + 1, REASONS_COUNT)}</h3>
          <div className="paper__body sj-pop__text" tabIndex={0}>
            <p>
              <NameText text={personal.reasons[index]} />
            </p>
          </div>
          <button ref={btn} type="button" className="btn btn--ghost sj-pop__fold" onClick={onClose} aria-label={T.foldLabel}>
            {T.fold}
          </button>
        </article>
      </div>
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
