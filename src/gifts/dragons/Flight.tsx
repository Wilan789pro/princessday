import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { loadAvatar, type AvatarConfig } from '../../avatar/config';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { flightCopy as T } from '../../content/dragons';
import type { GiftBodyProps } from '../registry';
import { GrownDragon, SEAT } from './GrownDragon';
import { LANDMARKS } from './landmarks';
import { dragonName, dragonStore, shownLook, type DragonLook } from './dragon';
import '../shared/shared.css';
import './dragons.css';

/** About 70 seconds from take-off to landing. */
export const FLIGHT_MS = 70_000;
/** World units: the scene is 400 × 500; landmarks stand on the ground at GROUND. */
const VIEW_W = 400;
const GROUND = 440;
const FIRST = 560;
const GAP = 600;
/** Where each landmark stands in the world, and the lake at the end. */
export const LANDMARK_X = LANDMARKS.map((_, i) => FIRST + i * GAP);
export const LAKE_X = LANDMARK_X[LANDMARK_X.length - 1] + 700;
/** How far the world scrolls: the lake ends centred under her. */
export const DISTANCE = LAKE_X - VIEW_W * 0.55;
const WORLD_END = LAKE_X + 700;

/** Progress 0–1 → distance 0–1: a gentle take-off, a steady cruise, a slow glide down to land. */
export function travel(p: number): number {
  const q = Math.min(1, Math.max(0, p));
  return q * 0.86 + 0.14 * (q - Math.sin(2 * Math.PI * q) / (2 * Math.PI));
}

/* ------------------------------------------------------------ the sky: dawn → dusk → night */

type Sky = { top: string; mid: string; bottom: string; sil: string; rim: string; snow: string; ground: string; cloud: string; stars: number; moon: number };
const DAWN: Sky = { top: '#30407e', mid: '#c98bb3', bottom: '#ffd1a1', sil: '#4a3e6e', rim: '#ffe0b8', snow: '#fbeff0', ground: '#3b3462', cloud: '#fff1e6', stars: 0.1, moon: 0 };
const DUSK: Sky = { top: '#2a2160', mid: '#b8577a', bottom: '#ff9f5a', sil: '#3a2348', rim: '#ffbf8a', snow: '#f6d9d0', ground: '#2c1d3c', cloud: '#ffd3b8', stars: 0.25, moon: 0.2 };
const NIGHT: Sky = { top: '#050c22', mid: '#1a2858', bottom: '#36306a', sil: '#0f1634', rim: '#8ea4ff', snow: '#c9d4f2', ground: '#0b1029', cloud: '#7f8ec4', stars: 1, moon: 1 };
const SKY_KEYS: [number, Sky][] = [
  [0, DAWN],
  [0.2, DAWN],
  [0.42, DUSK],
  [0.52, DUSK],
  [0.7, NIGHT],
  [1, NIGHT],
];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, k: number) =>
  `#${hex(a)
    .map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0'))
    .join('')}`;

export function skyAt(p: number): Sky {
  const q = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < SKY_KEYS.length - 2 && q > SKY_KEYS[i + 1][0]) i++;
  const [p0, a] = SKY_KEYS[i];
  const [p1, b] = SKY_KEYS[i + 1];
  const k = p1 > p0 ? (q - p0) / (p1 - p0) : 0;
  const out = {} as Sky;
  for (const key of Object.keys(a) as (keyof Sky)[]) {
    const va = a[key];
    const vb = b[key];
    (out as Record<string, string | number>)[key] = typeof va === 'number' ? va + ((vb as number) - va) * k : mixHex(va, vb as string, k);
  }
  return out;
}

function paintSky(el: HTMLElement | null, s: Sky) {
  if (!el) return;
  const set = (k: string, v: string | number) => el.style.setProperty(k, String(v));
  set('--sky-top', s.top);
  set('--sky-mid', s.mid);
  set('--sky-bottom', s.bottom);
  set('--fl-sil', s.sil);
  set('--fl-rim', s.rim);
  set('--fl-snow', s.snow);
  set('--fl-ground', s.ground);
  set('--fl-cloud', s.cloud);
  set('--fl-stars', s.stars.toFixed(3));
  set('--fl-moon', s.moon.toFixed(3));
}

/** Which caption shows at a scroll position: the landmark under her, the lake at the end, or none. */
export function captionAt(x: number): number {
  if (LAKE_X - x <= VIEW_W * 0.9) return LANDMARKS.length; // the lake
  let best = -1;
  let gap = Infinity;
  LANDMARK_X.forEach((lx, k) => {
    const sx = lx - x; // where it stands on screen
    if (sx < 30 - LANDMARKS[k].half * 0.4 || sx > VIEW_W - 30) return;
    const g = Math.abs(sx - VIEW_W * 0.5);
    if (g < gap) [best, gap] = [k, g];
  });
  return best;
}

/* ------------------------------------------------------------ fixed scenery */

const STARS = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97 + 11) % VIEW_W, y: (i * 37 + 5) % 260, r: 0.6 + ((i * 7) % 5) * 0.25 }));
const CLOUDS = Array.from({ length: 30 }, (_, i) => ({ x: 200 + i * 290 + ((i * 53) % 120), y: 60 + ((i * 71) % 200), s: 0.6 + ((i * 13) % 7) * 0.12 }));
const FAR_HILLS = `M0 ${GROUND - 40} ${Array.from({ length: 24 }, (_, i) => `Q${i * 120 + 60} ${GROUND - 120 - ((i * 37) % 70)} ${i * 120 + 120} ${GROUND - 40 - ((i * 23) % 30)}`).join(' ')} V500 H0 Z`;
const GROUND_PATH = `M-200 ${GROUND} ${Array.from({ length: Math.ceil((WORLD_END + 400) / 200) }, (_, i) => `Q${-200 + i * 200 + 100} ${GROUND - 10 - ((i * 29) % 16)} ${-200 + i * 200 + 200} ${GROUND}`).join(' ')} V500 H-200 Z`;

function Cloud({ x, y, s }: { x: number; y: number; s: number }): ReactElement {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="fl-cloud">
      <ellipse cx="0" cy="0" rx="46" ry="14" />
      <ellipse cx="-18" cy="-8" rx="22" ry="14" />
      <ellipse cx="14" cy="-12" rx="26" ry="17" />
    </g>
  );
}

function Lake(): ReactElement {
  return (
    <g transform={`translate(${LAKE_X} ${GROUND - 18})`}>
      <path className="fl-sil" d="M-460 0 Q-400 -50 -330 -22 Q-300 -60 -250 -20 L-250 0 Z M250 0 L250 -24 Q300 -64 350 -28 Q410 -56 460 0 Z" />
      {[-300, -270, -236, 262, 296, 330].map((x, i) => (
        <path key={x} className="fl-sil" d={`M${x} 0 L${x + 10} ${-40 - (i % 3) * 10} L${x + 20} 0 Z`} />
      ))}
      <ellipse cx="0" cy="30" rx="330" ry="48" fill="#16204a" />
      <ellipse cx="0" cy="30" rx="330" ry="48" fill="url(#fl-lake)" />
      {[0, 1, 2, 3, 4].map((k) => (
        <rect key={k} x={-12 - k * 4} y={8 + k * 9} width={24 + k * 8} height="1.6" rx="0.8" fill="#fff3c4" opacity={0.5 - k * 0.08} />
      ))}
    </g>
  );
}

/** Her saved Atelier look, seated in the saddle (her seat at 100,245 in the avatar's 200 × 300 frame). */
export function Rider({ look, scale = 0.36 }: { look: AvatarConfig; scale?: number }): ReactElement {
  return (
    <g transform={`translate(${SEAT[0] - 100 * scale} ${SEAT[1] - 245 * scale}) scale(${scale})`}>
      <PrincessAvatar config={look} pose="seated" size={300} />
    </g>
  );
}

function FlyingPair({ look, rider, live, label }: { look: DragonLook; rider: AvatarConfig; live: boolean; label?: string }): ReactElement {
  return (
    <GrownDragon look={look} pose="fly" live={live} width="100%" label={label}>
      <Rider look={rider} />
    </GrownDragon>
  );
}

/* ------------------------------------------------------------ the gift */

/** #9 THE FLIGHT (Star III) – she rides her grown dragon over the world; its moment: landing (or skip / Continue). */
export default function Flight({ reduced, onMoment }: GiftBodyProps) {
  const [d] = useState(() => dragonStore.load());
  const [rider] = useState(loadAvatar);
  const look = shownLook(d);
  const name = dragonName(d);
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [cap, setCap] = useState(-1);
  const t = useRef(0);
  const last = useRef<number | null>(null);
  const raf = useRef(0);
  const scene = useRef<HTMLDivElement>(null);
  const far = useRef<SVGGElement>(null);
  const mid = useRef<SVGGElement>(null);
  const near = useRef<SVGGElement>(null);
  const pair = useRef<HTMLDivElement>(null);
  const capRef = useRef(-1);

  const draw = useCallback(() => {
    const p = t.current / FLIGHT_MS;
    const x = travel(p) * DISTANCE;
    far.current?.setAttribute('transform', `translate(${(-x * 0.22).toFixed(1)} 0)`);
    mid.current?.setAttribute('transform', `translate(${(-x).toFixed(1)} 0)`);
    near.current?.setAttribute('transform', `translate(${(-x * 1.5).toFixed(1)} 0)`);
    paintSky(scene.current, skyAt(p));
    // gliding down to the lake at the end
    const land = Math.max(0, (p - 0.9) / 0.1);
    if (pair.current) pair.current.style.transform = `translate(${(land * 6).toFixed(2)}%, ${(land * 46).toFixed(2)}%) rotate(${(land * 4).toFixed(2)}deg)`;
    const c = captionAt(x);
    if (c !== capRef.current) {
      capRef.current = c;
      setCap(c);
      if (c >= 0) audio.chime(3 + (c % 5));
    }
  }, []);

  const land = useCallback(() => {
    setRunning(false);
    setDone(true);
    onMoment?.();
  }, [onMoment]);

  // the timeline: one rAF loop while running
  useEffect(() => {
    if (!running) return;
    const step = (now: number) => {
      if (last.current !== null) t.current = Math.min(FLIGHT_MS, t.current + (now - last.current));
      last.current = now;
      draw();
      if (t.current >= FLIGHT_MS) {
        land();
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf.current);
      last.current = null;
    };
  }, [running, draw, land]);

  useEffect(() => {
    if (!reduced) draw();
  }, [reduced, draw]);

  const start = () => {
    audio.init();
    audio.swell(2);
    t.current = 0;
    setStarted(true);
    setDone(false);
    setRunning(true);
  };
  const skip = () => {
    t.current = FLIGHT_MS;
    draw();
    setStarted(true);
    land();
  };

  if (reduced) return <Panorama look={look} rider={rider} name={name} onEnd={() => onMoment?.()} />;

  const caption = cap === LANDMARKS.length ? T.lake : cap >= 0 ? LANDMARKS[cap].caption : '';

  return (
    <div className="gx fl">
      <p className="gx__lead serif">{T.lead(name)}</p>

      <div className={`gx__stage fl-scene${running ? ' is-flying' : ''}${done ? ' is-landed' : ''}`} ref={scene} role="img" aria-label={T.scene(name)}>
        <div className="fl-sky" aria-hidden="true" />
        <svg className="fl-world" viewBox={`0 0 ${VIEW_W} 500`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="fl-temple-glow">
              <stop offset="0" stopColor="#ffd98a" stopOpacity="0.45" />
              <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="fl-lake" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3a4790" stopOpacity="0.8" />
              <stop offset="1" stopColor="#0b1029" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="fl-stars">
            {STARS.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#eef3ff" />
            ))}
          </g>
          <g className="fl-moon">
            <circle cx="322" cy="70" r="34" fill="#fff3c4" opacity="0.18" />
            <path d="M318 46 a24 24 0 1 0 22 35 a19 19 0 1 1 -22 -35 Z" fill="#fff3c4" />
          </g>
          <g ref={far}>
            <path className="fl-far" d={FAR_HILLS} />
          </g>
          <g ref={mid}>
            <path className="fl-ground" d={GROUND_PATH} />
            {LANDMARKS.map((l, i) => (
              <g key={l.id} transform={`translate(${LANDMARK_X[i]} ${GROUND + 4})`}>
                {l.draw()}
              </g>
            ))}
            <Lake />
          </g>
          <g ref={near}>
            {CLOUDS.map((c, i) => (
              <Cloud key={i} {...c} />
            ))}
          </g>
        </svg>
        <div className="fl-pair" ref={pair}>
          <div className="fl-bob">
            <FlyingPair look={look} rider={rider} live={running} />
          </div>
        </div>
        <p className="fl-caption serif" aria-live="polite" key={cap}>
          {caption}
        </p>
        {!started && (
          <button type="button" className="btn btn--gold fl-go" onClick={start}>
            <Play size={18} aria-hidden="true" /> {T.start}
          </button>
        )}
      </div>

      {done && <p className="fl-landed serif">{T.landed(name)}</p>}

      {started && (
        <div className="gx__actions">
          {!done && (
            <button type="button" className="btn btn--ghost btn--small" onClick={() => setRunning((r) => !r)} aria-pressed={!running}>
              {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />} {running ? T.pause : T.play}
            </button>
          )}
          <button type="button" className="btn btn--ghost btn--small" onClick={start}>
            <RotateCcw size={18} aria-hidden="true" /> {T.replay}
          </button>
          {!done && (
            <button type="button" className="btn btn--ghost btn--small" onClick={skip}>
              <FastForward size={18} aria-hidden="true" /> {T.skip}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ reduced motion: a still panorama to scroll */

const PANO_SKY: CSSProperties = {
  background: `linear-gradient(90deg, ${DAWN.bottom} 0%, ${DAWN.mid} 18%, ${DUSK.mid} 42%, ${DUSK.top} 55%, ${NIGHT.mid} 72%, ${NIGHT.top} 100%)`,
};

function Panorama({ look, rider, name, onEnd }: { look: DragonLook; rider: AvatarConfig; name: string; onEnd: () => void }): ReactElement {
  const ended = useRef(false);
  const places = LANDMARKS.map((l) => l.caption).join(', ');
  const W = LAKE_X + 380; // the panorama ends at the lake
  return (
    <div className="gx fl">
      <p className="gx__lead serif">{T.lead(name)}</p>
      <div
        className="fl-pano"
        tabIndex={0}
        role="region"
        aria-label={T.panoramaLabel(name, places)}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (!ended.current && el.scrollLeft + el.clientWidth >= el.scrollWidth - 40) {
            ended.current = true;
            onEnd();
          }
        }}
      >
        <div className="fl-pano__strip" style={{ ...PANO_SKY, aspectRatio: `${W} / 500` }}>
          <svg viewBox={`0 0 ${W} 500`} aria-hidden="true" focusable="false" style={{ ['--fl-sil' as string]: '#2a2346', ['--fl-rim' as string]: '#ffd3a8', ['--fl-snow' as string]: '#f2eef8', ['--fl-ground' as string]: '#1d1733', ['--fl-cloud' as string]: '#f3e6f2' } as CSSProperties}>
            <defs>
              <radialGradient id="fl-temple-glow">
                <stop offset="0" stopColor="#ffd98a" stopOpacity="0.45" />
                <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="fl-lake" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3a4790" stopOpacity="0.8" />
                <stop offset="1" stopColor="#0b1029" stopOpacity="0" />
              </linearGradient>
            </defs>
            {STARS.map((s, i) => (
              <circle key={i} cx={LAKE_X - 600 + s.x * 3} cy={s.y} r={s.r} fill="#eef3ff" opacity="0.8" />
            ))}
            <path d={`M${LAKE_X + 140} 46 a24 24 0 1 0 22 35 a19 19 0 1 1 -22 -35 Z`} fill="#fff3c4" />
            <path className="fl-ground" d={GROUND_PATH} />
            {LANDMARKS.map((l, i) => (
              <g key={l.id} transform={`translate(${LANDMARK_X[i]} ${GROUND + 4})`}>
                {l.draw()}
                <text className="fl-pano__cap" x="0" y="44" textAnchor="middle">
                  {l.caption}
                </text>
              </g>
            ))}
            <Lake />
            <text className="fl-pano__cap" x={LAKE_X} y={GROUND + 48} textAnchor="middle">
              {T.lake}
            </text>
            <svg x="20" y="120" width="330" height="205" viewBox="0 0 420 260" overflow="visible">
              <GrownDragon look={look} pose="fly" width="100%">
                <Rider look={rider} />
              </GrownDragon>
            </svg>
          </svg>
        </div>
      </div>
      <p className="gx__note">{T.panorama}</p>
    </div>
  );
}
