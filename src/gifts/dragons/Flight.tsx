import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactElement } from 'react';
import { FastForward, Pause, Play, RotateCcw } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { loadAvatar, type AvatarConfig } from '../../avatar/config';
import { flightCopy as T } from '../../content/dragons';
import type { GiftBodyProps } from '../registry';
import { GrownDragon, MOUTH, STAND_SEAT } from './GrownDragon';
import { Rider } from './Rider';
import { LANDMARKS } from './landmarks';
import { Ripples } from './Ripples';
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
/** She takes off from a grassy hill at dusk; the sun sets behind her and the night comes over the world. */
const SKY_KEYS: [number, Sky][] = [
  [0, DUSK],
  [0.3, DUSK],
  [0.62, NIGHT],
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
const CLOUDS = Array.from({ length: 30 }, (_, i) => ({ x: 420 + i * 290 + ((i * 53) % 120), y: 60 + ((i * 71) % 200), s: 0.6 + ((i * 13) % 7) * 0.12 }));
const FAR_HILLS = `M0 ${GROUND - 40} ${Array.from({ length: 24 }, (_, i) => `Q${i * 120 + 60} ${GROUND - 120 - ((i * 37) % 70)} ${i * 120 + 120} ${GROUND - 40 - ((i * 23) % 30)}`).join(' ')} V500 H0 Z`;
const GROUND_PATH = `M-200 ${GROUND} ${Array.from({ length: Math.ceil((WORLD_END + 400) / 200) }, (_, i) => `Q${-200 + i * 200 + 100} ${GROUND - 10 - ((i * 29) % 16)} ${-200 + i * 200 + 200} ${GROUND}`).join(' ')} V500 H-200 Z`;

/** The moon: a crescent on the sky (no disc behind it). */
const MOON = 'M318 46 a24 24 0 1 0 22 35 a19 19 0 1 1 -22 -35 Z';

/* ------------------------------------------------------------ where the pair is (scene units, 400 × 500) */

type Stance = 'ground' | 'crouch' | 'spread' | 'flap' | 'fly' | 'landed' | 'folded';
type Place = { x: number; y: number; k: number };
/** The grassy hill she takes off from: its top, where the dragon stands. */
const HILL_TOP = 404;
const ON_HILL: Place = { x: 26, y: HILL_TOP - 282 * 0.62, k: 0.62 };
const LIFTED: Place = { x: 40, y: 150, k: 0.7 };
const CRUISE: Place = { x: 8, y: 80, k: 0.743 };
const APPROACH: Place = { x: 22, y: GROUND - 214 * 0.6, k: 0.6 };
/** On the shore of the lake, at the very end. */
const ON_SHORE: Place = { x: 18, y: GROUND - 2 - 282 * 0.56, k: 0.56 };

/** The take-off: crouch, wings spread, two strong flaps, lift-off (ms from "Take off"). */
/** The longest step the clock takes per frame: keeps time on slow phones (≥4 fps), yet no jump after a hidden tab. */
const MAX_STEP_MS = 250;
export const TAKEOFF = { crouch: 0, spread: 450, flap: 900, puff: 1150, lift: 1500, airborne: 2100 } as const;
/** The landing glide starts here (flight progress) and touches down at the end. */
const DESCEND_FROM = 0.88;

const mixPlace = (a: Place, b: Place, k: number): Place => {
  const e = k * k * (3 - 2 * k);
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: a.k + (b.k - a.k) * e };
};

/** Where the pair is during the take-off (ms since "Take off"). */
export function takeoffPlace(ms: number): Place {
  if (ms < TAKEOFF.lift) {
    // the crouch: settle a few units lower, then spring
    const c = ms < TAKEOFF.spread ? Math.sin((ms / TAKEOFF.spread) * Math.PI * 0.5) * 6 : Math.max(0, 6 - ((ms - TAKEOFF.spread) / 300) * 6);
    return { ...ON_HILL, y: ON_HILL.y + c };
  }
  return mixPlace(ON_HILL, LIFTED, Math.min(1, (ms - TAKEOFF.lift) / (TAKEOFF.airborne - TAKEOFF.lift)));
}

/** Where the pair is during the flight (progress 0–1): climbing to cruise, cruising, gliding down to the shore. */
export function flightPlace(p: number, t: number): Place {
  if (p < DESCEND_FROM) return mixPlace(LIFTED, CRUISE, Math.min(1, t / 1600));
  return mixPlace(CRUISE, APPROACH, Math.min(1, (p - DESCEND_FROM) / (1 - DESCEND_FROM)));
}

/* ------------------------------------------------------------ scenery pieces */

function Cloud({ x, y, s }: { x: number; y: number; s: number }): ReactElement {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="fl-cloud">
      <ellipse cx="0" cy="0" rx="46" ry="14" />
      <ellipse cx="-18" cy="-8" rx="22" ry="14" />
      <ellipse cx="14" cy="-12" rx="26" ry="17" />
    </g>
  );
}

/** The grassy hill where her dragon waits at dusk. */
function Hill(): ReactElement {
  return (
    <g>
      <path d={`M-80 ${GROUND + 4} C0 ${GROUND - 6} 40 ${HILL_TOP} 170 ${HILL_TOP - 2} C280 ${HILL_TOP - 4} 330 ${GROUND - 8} 420 ${GROUND + 4} V500 H-80 Z`} className="fl-hill" />
      <path
        d={[30, 62, 96, 128, 164, 196, 232, 262, 296].map((x, i) => {
          const y = HILL_TOP + 2 + Math.abs(x - 170) * Math.abs(x - 170) * 0.0012 + (i % 2);
          return `M${x} ${y.toFixed(1)} q2 -7 5 -9 M${x + 4} ${y.toFixed(1)} q1 -5 -2 -8`;
        }).join(' ')}
        className="fl-grass"
      />
    </g>
  );
}

/** Home: a moonlit lake, the shore on the left where they land, the water to the right. */
function Lake(): ReactElement {
  return (
    <g transform={`translate(${LAKE_X} ${GROUND - 18})`}>
      <path className="fl-sil" d="M-460 0 Q-400 -50 -330 -22 Q-300 -60 -250 -20 L-250 0 Z M250 0 L250 -24 Q300 -64 350 -28 Q410 -56 460 0 Z" />
      {[-300, -270, -236, 262, 296, 330].map((x, i) => (
        <path key={x} className="fl-sil" d={`M${x} 0 L${x + 10} ${-40 - (i % 3) * 10} L${x + 20} 0 Z`} />
      ))}
      <ellipse cx="112" cy="30" rx="176" ry="30" fill="#16204a" />
      <ellipse cx="112" cy="30" rx="176" ry="30" fill="url(#fl-lake)" />
      {/* the moon's reflection: a few soft arcs, gently moving */}
      <Ripples at={[104, 18]} />
    </g>
  );
}

function Puff({ x, y, k }: { x: number; y: number; k: number }): ReactElement {
  return (
    <g className="fl-puff" transform={`translate(${x} ${y}) scale(${k})`} aria-hidden="true">
      {[-34, -18, 0, 18, 34].map((dx, i) => (
        <circle key={dx} cx={dx} cy={-6 - (i % 2) * 4} r={10 - Math.abs(dx) * 0.12} style={{ ['--dx' as string]: `${dx * 0.6}px` }} />
      ))}
      {[-24, 6, 28].map((dx) => (
        <path key={`s${dx}`} className="fl-puff__spark" d={sparkle(dx, -14, 4)} style={{ ['--dx' as string]: `${dx * 0.8}px` }} />
      ))}
    </g>
  );
}

const sparkle = (x: number, y: number, r: number) => `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`;

/* ------------------------------------------------------------ tap to breathe fire */

type Flame = { id: number; d: string; len: number; to: [number, number] };
/** At most one flame every this many ms. */
export const FIRE_GAP_MS = 600;
let fireHintShown = false;

/** A playful arc from the mouth to the tapped point (bulging upwards). */
export function flameArc(from: readonly [number, number], to: readonly [number, number]): { d: string; len: number } {
  const c: [number, number] = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 30 - Math.abs(to[0] - from[0]) * 0.12];
  let len = 0;
  let prev = from;
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    const u = 1 - t;
    const q: [number, number] = [u * u * from[0] + 2 * u * t * c[0] + t * t * to[0], u * u * from[1] + 2 * u * t * c[1] + t * t * to[1]];
    len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    prev = q;
  }
  const r = (v: number) => v.toFixed(1);
  return { d: `M${r(from[0])} ${r(from[1])} Q${r(c[0])} ${r(c[1])} ${r(to[0])} ${r(to[1])}`, len: Math.round(len) };
}

function FireBreath({ f }: { f: Flame }): ReactElement {
  const style = { ['--len' as string]: f.len } as CSSProperties;
  return (
    <g className="fl-fire" style={style} aria-hidden="true">
      <path d={f.d} className="fl-fire__outer" pathLength={f.len} />
      <path d={f.d} className="fl-fire__inner" pathLength={f.len} />
      <g transform={`translate(${f.to[0].toFixed(1)} ${f.to[1].toFixed(1)})`} className="fl-fire__land">
        <circle r="9" className="fl-fire__glow" />
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={sparkle(0, 0, 4)} className="fl-fire__spark" style={{ ['--a' as string]: `${a}deg` }} />
        ))}
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ the gift */

/** #9 THE FLIGHT (Star III) – from a grassy hill at dusk she rides her grown dragon over the world, and they land by a moonlit lake. */
export default function Flight({ reduced, onMoment }: GiftBodyProps) {
  const [d] = useState(() => dragonStore.load());
  const [rider] = useState(loadAvatar);
  const look = shownLook(d);
  const name = dragonName(d);
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [cap, setCap] = useState(-1);
  const [stance, setStance] = useState<Stance>('ground');
  const [puffs, setPuffs] = useState<{ id: number; x: number; y: number; k: number }[]>([]);
  const [flames, setFlames] = useState<Flame[]>([]);
  const [hint, setHint] = useState(false);
  /** ms since "Take off" (the take-off comes first, then FLIGHT_MS of flight). */
  const clock = useRef(0);
  const last = useRef<number | null>(null);
  const raf = useRef(0);
  const scene = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const far = useRef<SVGGElement>(null);
  const mid = useRef<SVGGElement>(null);
  const near = useRef<SVGGElement>(null);
  const pairG = useRef<SVGGElement>(null);
  const capRef = useRef(-1);
  const stanceRef = useRef<Stance>('ground');
  const place = useRef<Place>(ON_HILL);
  const lastFire = useRef(0);
  const ids = useRef(0);
  const timers = useRef<number[]>([]);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const puff = useCallback((at: Place) => {
    const id = ++ids.current;
    // under the dragon's feet (standing feet at about 150…280 × 282 in its own frame)
    setPuffs((l) => [...l, { id, x: at.x + 210 * at.k, y: at.y + 282 * at.k, k: at.k * 1.4 }]);
    window.setTimeout(() => setPuffs((l) => l.filter((p) => p.id !== id)), 1400);
  }, []);

  const setStanceOnce = (s: Stance) => {
    if (stanceRef.current === s) return;
    stanceRef.current = s;
    setStance(s);
  };

  const draw = useCallback(() => {
    const ms = clock.current;
    const t = Math.max(0, ms - TAKEOFF.airborne);
    const p = Math.min(1, t / FLIGHT_MS);
    const x = travel(p) * DISTANCE;
    far.current?.setAttribute('transform', `translate(${(-x * 0.22).toFixed(1)} 0)`);
    mid.current?.setAttribute('transform', `translate(${(-x).toFixed(1)} 0)`);
    near.current?.setAttribute('transform', `translate(${(-x * 1.5).toFixed(1)} 0)`);
    paintSky(scene.current, skyAt(p));
    const at = ms < TAKEOFF.airborne ? takeoffPlace(ms) : flightPlace(p, t);
    place.current = at;
    pairG.current?.setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)}) scale(${at.k.toFixed(3)})`);
    if (stanceRef.current !== 'landed' && stanceRef.current !== 'folded' && stanceRef.current !== 'ground') {
      const s: Stance = ms < TAKEOFF.spread ? 'crouch' : ms < TAKEOFF.flap ? 'spread' : ms < TAKEOFF.airborne ? 'flap' : 'fly';
      setStanceOnce(s);
    }
    const c = ms < TAKEOFF.airborne ? -1 : captionAt(x);
    if (c !== capRef.current) {
      capRef.current = c;
      setCap(c);
      if (c >= 0) audio.chime(3 + (c % 5));
    }
  }, []);

  const touchDown = useCallback(() => {
    setRunning(false);
    setDone(true);
    setFlames([]);
    // touch down on the shore: a soft landing puff, the wings still open – then folded, and settled
    place.current = ON_SHORE;
    pairG.current?.setAttribute('transform', `translate(${ON_SHORE.x} ${ON_SHORE.y}) scale(${ON_SHORE.k})`);
    setStanceOnce('landed');
    puff(ON_SHORE);
    later(() => setStanceOnce('folded'), 900);
    onMoment?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onMoment, puff]);

  // the timeline: one rAF loop while running
  useEffect(() => {
    if (!running) return;
    const step = (now: number) => {
      if (last.current !== null) clock.current = Math.min(TAKEOFF.airborne + FLIGHT_MS, clock.current + Math.min(MAX_STEP_MS, now - last.current));
      last.current = now;
      const before = clock.current;
      draw();
      if (before >= TAKEOFF.puff && !puffed.current) {
        puffed.current = true;
        puff(ON_HILL);
      }
      if (clock.current >= TAKEOFF.airborne + FLIGHT_MS) {
        touchDown();
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf.current);
      last.current = null;
    };
  }, [running, draw, touchDown, puff]);
  const puffed = useRef(false);

  useEffect(() => {
    if (!reduced) draw();
  }, [reduced, draw]);

  // the one-time hint, once she is in the air
  useEffect(() => {
    if (stance !== 'fly' || fireHintShown) return;
    fireHintShown = true;
    setHint(true);
    const id = window.setTimeout(() => setHint(false), 4500);
    return () => window.clearTimeout(id);
  }, [stance]);

  const start = () => {
    audio.init();
    audio.swell(2);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    clock.current = 0;
    puffed.current = false;
    capRef.current = -1;
    setCap(-1);
    setFlames([]);
    stanceRef.current = 'crouch';
    setStance('crouch');
    setStarted(true);
    setDone(false);
    setRunning(true);
  };
  const skip = () => {
    clock.current = TAKEOFF.airborne + FLIGHT_MS;
    draw();
    setStarted(true);
    touchDown();
  };

  /** Tap anywhere in the sky: a playful flame from her dragon's mouth to that point (never pausing the flight). */
  const breathe = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!running || stanceRef.current !== 'fly') return;
    const nowMs = performance.now();
    if (nowMs - lastFire.current < FIRE_GAP_MS) return;
    const el = svg.current;
    const m = el?.getScreenCTM();
    if (!el || !m) return;
    lastFire.current = nowMs;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const at = place.current;
    const mouth: [number, number] = [at.x + MOUTH.fly[0] * at.k, at.y + MOUTH.fly[1] * at.k];
    const to: [number, number] = [Math.max(mouth[0] + 24, q.x), q.y];
    const { d, len } = flameArc(mouth, to);
    const id = ++ids.current;
    setFlames((l) => [...l.slice(-3), { id, d, len, to }]);
    setHint(false);
    audio.chime(6);
    window.setTimeout(() => setFlames((l) => l.filter((f) => f.id !== id)), 1300);
  };

  if (reduced) return <Panorama look={look} rider={rider} name={name} onEnd={() => onMoment?.()} />;

  const caption = cap === LANDMARKS.length ? T.lake : cap >= 0 ? LANDMARKS[cap].caption : '';
  const onGround = stance === 'ground' || stance === 'crouch' || stance === 'spread' || stance === 'landed' || stance === 'folded';
  const flying = running && stance === 'fly';

  return (
    <div className="gx fl">
      <p className="gx__lead serif">{T.lead(name)}</p>

      <div className={`gx__stage fl-scene${running ? ' is-flying' : ''}${done ? ' is-landed' : ''}`} ref={scene} role="img" aria-label={T.scene(name)}>
        <div className="fl-sky" aria-hidden="true" />
        <svg ref={svg} className="fl-world" viewBox={`0 0 ${VIEW_W} 500`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" onPointerDown={breathe}>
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
            <path d={MOON} fill="#fff3c4" />
          </g>
          <g ref={far}>
            <path className="fl-far" d={FAR_HILLS} />
          </g>
          <g ref={mid}>
            <path className="fl-ground" d={GROUND_PATH} />
            <Hill />
            {LANDMARKS.map((l, i) => (
              <g key={l.id} transform={`translate(${LANDMARK_X[i]} ${GROUND + 4})`}>
                {l.draw()}
              </g>
            ))}
            <Lake />
          </g>
          {/* clouds drift behind the pair, so they never cover her face */}
          <g ref={near}>
            {CLOUDS.map((c, i) => (
              <Cloud key={i} {...c} />
            ))}
          </g>
          {/* her dragon and ❤️💎 Princess Prism 💎❤️™ – standing on the hill, in the air, then on the shore */}
          <g ref={pairG} transform={`translate(${ON_HILL.x} ${ON_HILL.y}) scale(${ON_HILL.k})`} className={`fl-pair fl-pair--${stance}`}>
            <g className={flying ? 'fl-bob' : undefined}>
              {onGround || stance === 'flap' ? (
                <GrownDragon look={look} wings={stance === 'flap' ? 'flap' : stance === 'spread' || stance === 'landed' ? 'spread' : 'fold'} saddle live={stance !== 'crouch'} width={400} height={300} className={stance === 'crouch' ? 'gd--crouch' : stance === 'flap' ? 'gd--strong' : undefined}>
                  <Rider look={rider} at={STAND_SEAT} live={stance === 'flap'} wind={stance === 'flap'} />
                </GrownDragon>
              ) : (
                <GrownDragon look={look} pose="fly" live={running} width={420} height={260}>
                  <Rider look={rider} live={running} />
                </GrownDragon>
              )}
            </g>
          </g>
          {puffs.map((p) => (
            <Puff key={p.id} x={p.x} y={p.y} k={p.k} />
          ))}
          {flames.map((f) => (
            <FireBreath key={f.id} f={f} />
          ))}
        </svg>
        <p className="fl-caption serif" aria-live="polite" key={cap}>
          {caption}
        </p>
        {hint && (
          <p className="fl-hint" role="status">
            {T.fireHint}
          </p>
        )}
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
  /** Reduced motion: a tap leaves a small warm glow instead of a flame. */
  const [glows, setGlows] = useState<{ id: number; x: number; y: number }[]>([]);
  const n = useRef(0);
  const glow = (e: ReactPointerEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM();
    if (!m) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const id = ++n.current;
    setGlows((l) => [...l.slice(-4), { id, x: q.x, y: q.y }]);
    window.setTimeout(() => setGlows((l) => l.filter((g) => g.id !== id)), 1600);
  };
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
          <svg viewBox={`0 0 ${W} 500`} aria-hidden="true" focusable="false" onPointerDown={glow} style={{ ['--fl-sil' as string]: '#2a2346', ['--fl-rim' as string]: '#ffd3a8', ['--fl-snow' as string]: '#f2eef8', ['--fl-ground' as string]: '#1d1733', ['--fl-cloud' as string]: '#f3e6f2' } as CSSProperties}>
            <defs>
              <radialGradient id="fl-temple-glow">
                <stop offset="0" stopColor="#ffd98a" stopOpacity="0.45" />
                <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="fl-lake" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3a4790" stopOpacity="0.8" />
                <stop offset="1" stopColor="#0b1029" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="fl-warm">
                <stop offset="0" stopColor="#ffd27a" stopOpacity="0.9" />
                <stop offset="0.5" stopColor="#ff9a4a" stopOpacity="0.35" />
                <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
              </radialGradient>
            </defs>
            {STARS.map((s, i) => (
              <circle key={i} cx={LAKE_X - 600 + s.x * 3} cy={s.y} r={s.r} fill="#eef3ff" opacity="0.8" />
            ))}
            <path d={`M${LAKE_X + 140} 46 a24 24 0 1 0 22 35 a19 19 0 1 1 -22 -35 Z`} fill="#fff3c4" />
            <path className="fl-ground" d={GROUND_PATH} />
            <Hill />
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
            <svg x={ON_HILL.x} y={ON_HILL.y} width={400 * ON_HILL.k} height={300 * ON_HILL.k} viewBox="0 0 400 300" overflow="visible">
              <GrownDragon look={look} wings="fold" saddle width="100%">
                <Rider look={rider} at={STAND_SEAT} wind={false} />
              </GrownDragon>
            </svg>
            <svg x={LAKE_X - 202} y={ON_SHORE.y} width={400 * ON_SHORE.k} height={300 * ON_SHORE.k} viewBox="0 0 400 300" overflow="visible">
              <GrownDragon look={look} wings="fold" width="100%" />
            </svg>
            {glows.map((g) => (
              <circle key={g.id} className="fl-warm" cx={g.x} cy={g.y} r="26" fill="url(#fl-warm)" />
            ))}
          </svg>
        </div>
      </div>
      <p className="gx__note">{T.panorama}</p>
    </div>
  );
}
