import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactElement } from 'react';
import { Plane } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { feedCopy as T, treatNames } from '../../content/dragons';
import type { GiftBodyProps } from '../registry';
import { Dragon } from './DragonArt';
import { GrownDragon } from './GrownDragon';
import { GROWN_AT, TREATS, TREATS_PER_STAGE, dragonName, favouriteTreat, feed, shownLook, type Stage, type TreatId } from './dragon';
import { useDragon } from './useDragon';
import '../shared/shared.css';
import './dragons.css';

type Reaction = 'munch' | 'love' | 'nuzzle' | 'purr' | 'roll';
const PETS: Reaction[] = ['nuzzle', 'purr', 'roll'];
const CEREMONY_MS = 2800;

/** #8 FEED & GROW (Star III) – six treats, three stages, no timers, no failing. Its moment: grown. */
export default function FeedGrow({ reduced, onMoment, onOpenGift }: GiftBodyProps) {
  const [d, update] = useDragon();
  const [react, setReact] = useState<{ kind: Reaction; text: string; n: number } | null>(null);
  const [ceremony, setCeremony] = useState<Stage | null>(null);
  const [ghost, setGhost] = useState<{ treat: TreatId; x: number; y: number } | null>(null);
  const pets = useRef(0);
  const count = useRef(0);
  const target = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ treat: TreatId; x: number; y: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const timers = useRef<number[]>([]);

  const name = dragonName(d);
  const fav = favouriteTreat(d);
  const look = shownLook(d);
  const stage = d.stage;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (stage >= 2) onMoment?.();
  }, [stage, onMoment]);

  const say = (kind: Reaction, text: string) => setReact({ kind, text, n: ++count.current });

  const give = (t: TreatId) => {
    audio.init();
    const { next, grew } = feed(d);
    update(next);
    const love = t === fav;
    say(love ? 'love' : 'munch', love ? T.loves(name, treatNames[t]) : T.react[t](name));
    audio.chime(love ? 6 : 3);
    if (love) timers.current.push(window.setTimeout(() => audio.chime(8), 180));
    if (grew) {
      const show = () => {
        setCeremony(next.stage);
        [4, 6, 8, 10].forEach((n, i) => timers.current.push(window.setTimeout(() => audio.chime(n), i * 170)));
        timers.current.push(window.setTimeout(() => setCeremony(null), reduced ? CEREMONY_MS + 1200 : CEREMONY_MS));
      };
      if (reduced) show();
      else timers.current.push(window.setTimeout(show, 700));
    }
  };

  const pet = () => {
    audio.init();
    const i = pets.current++ % PETS.length;
    say(PETS[i], T.petReact[i](name));
    audio.chime(2 + i);
  };

  /* ---------------------------------------------------------------- drag a treat to the dragon (tap works too) */
  const onDown = (t: TreatId) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    drag.current = { treat: t, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const g = drag.current;
    if (!g) return;
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 10) return;
    g.moved = true;
    setGhost({ treat: g.treat, x: e.clientX, y: e.clientY });
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const g = drag.current;
    drag.current = null;
    setGhost(null);
    if (!g?.moved) return; // a tap: the click feeds
    suppressClick.current = true;
    const r = target.current?.getBoundingClientRect();
    if (r && e.clientX >= r.left - 20 && e.clientX <= r.right + 20 && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20) give(g.treat);
  };
  const onClick = (t: TreatId) => () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    give(t);
  };

  const got = stage >= 2 ? TREATS_PER_STAGE : d.treats - stage * TREATS_PER_STAGE;
  const stageName = T.stages[stage];

  return (
    <div className="gx fg">
      <p className="gx__lead serif">{T.lead(name)}</p>

      <div className={`gx__stage fg-stage fg-stage--${stage}`}>
        <div className="fg-glow" aria-hidden="true" />
        <button type="button" ref={target} className="fg-dragon" onClick={pet} aria-label={`${T.pet(name)} – ${T.stageLabel(name, stageName)}`}>
          <span key={react?.n ?? 0} className={`fg-mood${react && !reduced ? ` is-${react.kind}` : ''}`}>
            <span key={stage} className={`fg-body${!reduced && ceremony !== null ? ' is-growing' : ''}`}>
              {stage === 2 ? <GrownDragon look={look} live={!reduced} width="100%" /> : <Dragon look={look} live={!reduced} grow={stage === 1 ? 1 : 0} />}
            </span>
          </span>
          {react?.kind === 'love' && !reduced && (
            <span key={`h${react.n}`} className="fg-hearts" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} style={{ ['--i' as string]: i }}>
                  {i % 3 === 2 ? '💎' : '❤️'}
                </span>
              ))}
            </span>
          )}
        </button>
        {ceremony !== null && (
          <div className="fg-ceremony" role="status">
            <p className="fg-ceremony__title serif">{T.grew(name)}</p>
            <p className="fg-ceremony__line">{T.grewLine(T.stages[ceremony])}</p>
            {!reduced && (
              <span className="fg-burst" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <i key={i} style={{ ['--i' as string]: i }} />
                ))}
              </span>
            )}
          </div>
        )}
      </div>

      <p className="dr-name serif">{name}</p>

      <div className="fg-meter">
        <div className="fg-meter__bar" role="progressbar" aria-label={T.meterLabel} aria-valuemin={0} aria-valuemax={GROWN_AT} aria-valuenow={d.treats} aria-valuetext={stage >= 2 ? T.grown : `${stageName} · ${T.meter(got, TREATS_PER_STAGE)}`}>
          {[0, 1].map((s) => (
            <span key={s} className="fg-meter__seg">
              <span style={{ width: `${Math.round(Math.min(1, Math.max(0, (d.treats - s * TREATS_PER_STAGE) / TREATS_PER_STAGE)) * 100)}%` }} />
            </span>
          ))}
        </div>
        <p className="gx__note">
          <strong>{stageName}</strong> · {stage >= 2 ? T.grown : T.meter(got, TREATS_PER_STAGE)}
        </p>
      </div>

      <p className="fg-react serif" aria-live="polite">
        {react?.text ?? T.hint}
      </p>

      <ul className="fg-tray" aria-label={T.tray}>
        {TREATS.map((t) => (
          <li key={t}>
            <button type="button" className="fg-treat" aria-label={T.give(treatNames[t], name)} onClick={onClick(t)} onPointerDown={onDown(t)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => ((drag.current = null), setGhost(null))}>
              <TreatArt id={t} />
            </button>
          </li>
        ))}
      </ul>
      <p className="gx__note">{T.hint}</p>

      {stage >= 2 && (
        <div className="gx__actions">
          <button type="button" className="btn btn--gold" onClick={() => onOpenGift('dragon-flight')}>
            <Plane size={18} aria-hidden="true" /> {T.toFlight(name)}
          </button>
        </div>
      )}

      {ghost && (
        <span className="fg-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">
          <TreatArt id={ghost.treat} />
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ the six treats, drawn */

export function TreatArt({ id }: { id: TreatId }): ReactElement {
  switch (id) {
    case 'ember-pepper':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path d="M14 14 C26 12 36 20 38 32 C39 40 33 43 28 38 C22 32 16 26 12 18 C11 15 12 14 14 14 Z" fill="#e8442e" stroke="#9c2716" strokeWidth="1.6" />
          <path d="M17 17 C24 18 30 23 33 30" fill="none" stroke="#ff9a7a" strokeWidth="2" strokeLinecap="round" />
          <path d="M14 14 C12 10 13 7 16 6 M12 15 C9 14 8 12 9 10" fill="none" stroke="#3f8a3a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M34 12 C36 8 34 5 36 2 C40 6 41 10 38 13 C37 14 35 14 34 12 Z" fill="#ffb347" />
          <path d="M35 11 C36 9 36 7 37 6 C38 8 38 10 37 11 Z" fill="#fff1a8" />
        </svg>
      );
    case 'starfruit':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path d="M24 5 L29.5 17 L42 18.5 L32.5 27 L35.5 40 L24 33.5 L12.5 40 L15.5 27 L6 18.5 L18.5 17 Z" fill="#f7d65a" stroke="#b8901c" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M24 12 L24 28 M15 20 L24 26 M33 20 L24 26 M18 33 L24 28 M30 33 L24 28" stroke="#e9b93a" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="24" cy="26" r="2.4" fill="#fff6c8" />
        </svg>
      );
    case 'moon-berries':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path d="M24 6 C24 12 22 16 18 18 M24 6 C26 12 30 15 34 16" fill="none" stroke="#4f7a4a" strokeWidth="2" strokeLinecap="round" />
          {[
            [17, 24],
            [30, 22],
            [24, 31],
            [13, 34],
            [34, 33],
          ].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r="7" fill="#8fa6e8" stroke="#4a5fa8" strokeWidth="1.4" />
              <path d={`M${x - 2} ${y - 5} a5 5 0 1 0 5 6 a4 4 0 1 1 -5 -6 Z`} fill="#eef2ff" opacity="0.85" />
            </g>
          ))}
        </svg>
      );
    case 'golden-fish':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path d="M6 24 C12 12 28 10 36 22 L44 14 L42 24 L44 34 L36 26 C28 38 12 36 6 24 Z" fill="#f2c66d" stroke="#a7761f" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18 16 C22 22 22 28 18 33 M24 15 C28 22 28 28 24 34" fill="none" stroke="#d9a440" strokeWidth="1.4" />
          <circle cx="12" cy="22" r="2" fill="#3a2a10" />
          <circle cx="11.4" cy="21.4" r="0.7" fill="#fff" />
        </svg>
      );
    case 'honey-cake':
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <rect x="8" y="22" width="32" height="18" rx="3" fill="#e9b872" stroke="#9a6526" strokeWidth="1.6" />
          <rect x="8" y="29" width="32" height="4" fill="#fff1d6" />
          <path d="M8 22 C8 17 40 17 40 22 L40 25 C37 25 37 29 34 29 C31 29 32 25 28 25 C24 25 25 31 21 31 C17 31 18 25 14 25 C11 25 11 27 8 27 Z" fill="#f5b52a" stroke="#b07a12" strokeWidth="1.4" />
          <path d="M22 12 C20 8 24 6 26 9 C28 6 32 8 30 12 L26 16 Z" fill="#f4a6c0" />
        </svg>
      );
    default: // diamond candy
      return (
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path d="M10 18 L17 9 L31 9 L38 18 L24 40 Z" fill="#dff1ff" stroke="#6f8fbf" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10 18 L38 18 M17 9 L22 18 L24 40 M31 9 L26 18 L24 40 M22 18 L24 9 L26 18" fill="none" stroke="#8fb0de" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M14 18 L19 11 L22 18 Z" fill="#ffffff" opacity="0.9" />
          <path d="M5 8 l2 3 l3 -2 l-2 3 l3 2 l-3 -0.5 l-1 3 l-0.5 -3 l-3 1 l2 -2.5 Z" fill="#f2c66d" />
          <path d="M40 30 l1.5 2.5 l2.5 -1 l-1.5 2 l1.5 2 l-2.5 -0.5 l-1 2.5 l-0.5 -2.5 l-2.5 0.5 l2 -2 Z" fill="#f4a6c0" />
        </svg>
      );
  }
}
