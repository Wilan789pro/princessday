import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Flame, RotateCcw, Sparkles } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { loadAvatar } from '../../avatar/config';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { lanternCopy as T } from '../../content/dragons';
import type { GiftBodyProps } from '../registry';
import { dragonName, dragonStore, shownLook } from './dragon';
import { FlameStream, mouthOf, type MouthPose, type Pt } from './FlameStream';
import { GrownDragon, MOUTH } from './GrownDragon';
import { RaisedFirst } from './RaisedFirst';
import { Ripples } from './Ripples';
import '../shared/shared.css';
import './dragons.css';

/** The scene is 360 × 520; the far shore (and the mirror line of the reflections) is at y = HORIZON. */
export const HORIZON = 300;
const W = 360;
const H = 520;

/** Exactly 25 lanterns: where each rests on the water before it is lit, and where it floats to (above the horizon). Fixed, so the scene is the same every time. */
export const LANTERN_COUNT = 25;
export const LANTERNS: { wx: number; wy: number; x: number; y: number; s: number }[] = Array.from({ length: LANTERN_COUNT }, (_, i) => {
  const y = 44 + ((i * 61 + 13) % 232);
  return { wx: 22 + ((i * 131) % 316), wy: 314 + ((i * 37) % 88), x: 18 + ((i * 89 + 40) % 324), y, s: Math.round((0.5 + (y / HORIZON) * 0.5) * 100) / 100 };
});
/** Each breath lights one to three lanterns (never more than are left). */
export function lightCount(left: number, rnd: () => number = Math.random): number {
  return Math.max(0, Math.min(left, 1 + Math.floor(rnd() * 3)));
}

const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 89 + 13) % W, y: (i * 53 + 7) % (HORIZON - 30), r: 0.5 + ((i * 7) % 5) * 0.22 }));
/** The finale's sky of tiny lanterns (fixed, so it looks the same each time). */
export const SKY_LANTERNS = Array.from({ length: 180 }, (_, i) => ({
  x: (i * 97.3 + 11) % W,
  y: 20 + ((i * 61.7) % (HORIZON - 40)),
  r: 0.9 + ((i * 13) % 7) * 0.22,
  dur: 16 + ((i * 7) % 11),
  delay: -((i * 3.7) % 26),
  drift: ((i % 7) - 3) * 3,
}));

const mirror = (y: number) => 2 * HORIZON - y;

/**
 * The order she lights them in: across the lake from left to right, so each breath's flame
 * sweeps between neighbours (never jumping across the scene). LIGHT_ORDER[n] is the n-th
 * lantern lit; RANK[i] is when lantern i is lit (it is lit once RANK[i] < lit).
 */
export const LIGHT_ORDER: number[] = LANTERNS.map((_, i) => i).sort((a, b) => LANTERNS[a].wx - LANTERNS[b].wx || a - b);
export const RANK: number[] = LANTERNS.map((_, i) => LIGHT_ORDER.indexOf(i));
/** Where her flame aims for the n-th lantern she lights: the middle of its paper, resting on the water. */
export const lanternTarget = (n: number): Pt => {
  const l = LANTERNS[LIGHT_ORDER[n]];
  return [l.wx, l.wy - 2];
};
/** How far she may turn her head to aim (degrees: down towards the water, a little up). */
export const AIM = { min: -30, max: 62, leadMs: 180 } as const;
/** Her dragon in the scene (a 420 × 260 drawing at x -14, y 96, 230 wide). */
const DRAGON = { x: -14, y: 96, k: 230 / 420 } as const;
const deg = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

type Breath = { id: number; from: number; targets: Pt[] };
/** One DRACARYS run: three lanterns per sweep (reach 200 + 2 × 280 + hold 260 + fade ≈ 1.2 s), a short gap – about 0.5 s a lantern. */
export const PER_BREATH = 3;
export const BREATH_GAP_MS = 260;
/** Reduced motion: one lantern every half second. */
export const REDUCED_STEP_MS = 500;

/** #10 THE 25 LANTERNS – she sits in a rowing boat bearing her dragon's name; her grown dragon circles above and each soft flame lights one to three lanterns that float up. Its moment: all 25 lit. */
/** Only the dragon she raised lights them: until it is fully grown, the way back to Feed & Grow. */
export default function Lanterns(props: GiftBodyProps) {
  return (
    <RaisedFirst onOpenGift={props.onOpenGift}>
      <LanternsScene {...props} />
    </RaisedFirst>
  );
}

function LanternsScene({ reduced, onOpenGift, onMoment }: GiftBodyProps) {
  const [d] = useState(() => dragonStore.load());
  const [look] = useState(loadAvatar);
  const dragon = shownLook(d);
  const name = dragonName(d);
  const [lit, setLit] = useState(0);
  const [breath, setBreath] = useState(0);
  const [finale, setFinale] = useState(false);
  const [stream, setStream] = useState<Breath | null>(null);
  /** One press of DRACARYS: she keeps breathing, lantern after lantern, until all 25 are lit. */
  const [running, setRunning] = useState(false);
  const run = useRef(false);
  /** Lanterns lit so far, kept in step at once (the run reads it between breaths). */
  const litRef = useRef(0);
  const timers = useRef<number[]>([]);
  const busy = useRef(false);
  const ids = useRef(0);
  const scene = useRef<SVGSVGElement>(null);
  const head = useRef<SVGGElement>(null);
  const mouthG = useRef<SVGGElement>(null);
  const aim = useRef({ deg: 0, at: 0 });
  const settle = useRef(0);
  const all = lit >= LANTERNS.length;

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      cancelAnimationFrame(settle.current);
    },
    [],
  );
  useEffect(() => {
    if (all) onMoment?.();
  }, [all, onMoment]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  /** Her mouth right now (from the marker in her head; else where it is drawn). */
  const mouthNow = useCallback((): MouthPose | null => {
    const m = mouthOf(scene.current, mouthG.current);
    if (m) return m;
    return { at: [DRAGON.x + MOUTH.flyProud[0] * DRAGON.k, DRAGON.y + MOUTH.flyProud[1] * DRAGON.k], dir: [0.87, 0.5] };
  }, []);

  /** Turn her head (about the top of her neck) so her mouth points at the lantern, smoothly. */
  const aimAt = useCallback((to: Pt) => {
    const g = head.current;
    const base = mouthOf(scene.current, g);
    const mouth = mouthOf(scene.current, mouthG.current);
    if (!g || !base || !mouth) return;
    const a = aim.current;
    const want = Math.min(AIM.max, Math.max(AIM.min, a.deg + wrap(deg(base.at, to) - deg(base.at, mouth.at))));
    const now = performance.now();
    const k = a.at ? 1 - Math.exp(-(now - a.at) / 70) : 0.35;
    a.at = now;
    a.deg += (want - a.deg) * k;
    g.setAttribute('transform', `rotate(${a.deg.toFixed(1)})`);
  }, []);

  /** After the breath: her head back to its proud pose. */
  const settleHead = useCallback(() => {
    const a = aim.current;
    a.at = 0;
    const step = () => {
      a.deg *= 0.86;
      if (Math.abs(a.deg) < 0.4) a.deg = 0;
      head.current?.setAttribute('transform', `rotate(${a.deg.toFixed(1)})`);
      if (a.deg) settle.current = requestAnimationFrame(step);
    };
    cancelAnimationFrame(settle.current);
    settle.current = requestAnimationFrame(step);
  }, []);

  const finaleLater = () =>
    // the last lanterns rise, the scene holds, then the sky fills
    later(() => {
      setFinale(true);
      audio.golden();
    }, reduced ? 300 : 3600);

  /** The flame touches a lantern: it lights now (a flash, its glow blooms) and floats up. */
  const touched = (b: Breath, i: number) => {
    const n = b.from + i + 1;
    litRef.current = Math.max(litRef.current, n);
    setLit((v) => Math.max(v, n));
    audio.chime((n - 1) % 7);
    if (n >= LANTERNS.length) finaleLater();
  };
  /** One breath of the run: her flame sweeps across the next few lanterns, left to right. */
  const startBreath = (from: number) => {
    const next = Math.min(LANTERNS.length, from + PER_BREATH);
    if (next <= from) return;
    busy.current = true;
    cancelAnimationFrame(settle.current);
    audio.swell(1.4);
    setStream({ id: ++ids.current, from, targets: Array.from({ length: next - from }, (_, k) => lanternTarget(from + k)) });
  };
  const breathGone = () => {
    busy.current = false;
    setStream(null);
    if (run.current && litRef.current < LANTERNS.length) {
      // a short breath in, then the next sweep
      later(() => run.current && startBreath(litRef.current), BREATH_GAP_MS);
      return;
    }
    run.current = false;
    setRunning(false);
    settleHead();
  };

  const breathe = () => {
    audio.init();
    if (run.current || busy.current) return; // one press runs them all; no second press mid-run
    if (all) {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      litRef.current = 0;
      setLit(0);
      setFinale(false);
      return;
    }
    run.current = true;
    setRunning(true);
    if (!reduced) {
      startBreath(lit);
      return;
    }
    // reduced motion: a still warm glow at her mouth, and the lanterns light one after another
    setBreath((n) => n + 1);
    for (let i = lit; i < LANTERNS.length; i++)
      later(() => {
        litRef.current = Math.max(litRef.current, i + 1);
        setLit(i + 1);
        audio.chime(i % 7);
        if (i + 1 >= LANTERNS.length) {
          run.current = false;
          setRunning(false);
          finaleLater();
        }
      }, (i - lit + 1) * REDUCED_STEP_MS);
  };

  return (
    <div className="gx ln">
      <p className="gx__lead serif">{T.lead(name)}</p>

      <div className={`gx__stage ln-stage ${reduced ? 'is-still' : ''} ${finale ? 'is-finale' : ''}`}>
        <svg ref={scene} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.stage(lit, LANTERNS.length, name, finale)}>
          <defs>
            <linearGradient id="ln-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#050c22" />
              <stop offset="0.75" stopColor="#1a2858" />
              <stop offset="1" stopColor="#36306a" />
            </linearGradient>
            <linearGradient id="ln-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#262a5e" />
              <stop offset="0.35" stopColor="#141c44" />
              <stop offset="1" stopColor="#070c22" />
            </linearGradient>
            <radialGradient id="ln-paper" cx="0.5" cy="0.65" r="0.65">
              <stop offset="0" stopColor="#fff3c4" />
              <stop offset="0.55" stopColor="#ffbf5c" />
              <stop offset="1" stopColor="#e9783a" />
            </radialGradient>
            <radialGradient id="ln-halo">
              <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.5" />
              <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
            </radialGradient>
            {/* unlit: soft cream paper, a little shade at the edges */}
            <radialGradient id="ln-paper-off" cx="0.45" cy="0.4" r="0.75">
              <stop offset="0" stopColor="#fffaf0" />
              <stop offset="0.6" stopColor="#f3e7cc" />
              <stop offset="1" stopColor="#d9c39c" />
            </radialGradient>
            {/* the moment the flame touches: a white-gold flash */}
            <radialGradient id="ln-flash">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.4" stopColor="#ffe08a" stopOpacity="0.85" />
              <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ln-warm" cx="0.5" cy="0.7" r="0.7">
              <stop offset="0" stopColor="#ffb85a" stopOpacity="0.22" />
              <stop offset="1" stopColor="#ffb85a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ln-refl">
              <stop offset="0" stopColor="#ffd98a" stopOpacity="0.7" />
              <stop offset="0.45" stopColor="#ffb85a" stopOpacity="0.28" />
              <stop offset="1" stopColor="#ffb85a" stopOpacity="0" />
            </radialGradient>
            {/* she sits inside the boat: nothing of her below the gunwale */}
            <clipPath id="ln-in-boat">
              <rect x="0" y="0" width={W} height="452" />
            </clipPath>
            <clipPath id="ln-water-clip">
              <rect x="0" y={HORIZON} width={W} height={H - HORIZON} />
            </clipPath>
          </defs>

          {/* sky */}
          <rect width={W} height={HORIZON} fill="url(#ln-sky)" />
          {STARS.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e9f2fc" opacity={0.3 + (i % 3) * 0.2} />
          ))}
          <path d="M300 46 a20 20 0 1 0 18 29 a15.5 15.5 0 1 1 -18 -29 Z" fill="#fff3c4" opacity="0.92" />

          {/* the finale: hundreds of tiny lanterns drifting up */}
          {finale && (
            <g className="ln-sky-lanterns">
              {SKY_LANTERNS.map((l, i) => (
                <g key={i} transform={`translate(${l.x} ${reduced ? l.y : HORIZON - 6})`}>
                  <circle
                    className="ln-tiny"
                    r={l.r}
                    style={{ ['--dur' as string]: `${l.dur}s`, ['--delay' as string]: `${l.delay}s`, ['--drift' as string]: `${l.drift}px` } as CSSProperties}
                  />
                </g>
              ))}
            </g>
          )}

          {/* far shore: soft hills and a line of trees */}
          <path d={`M0 ${HORIZON - 14} Q50 ${HORIZON - 34} 104 ${HORIZON - 20} Q170 ${HORIZON - 44} 236 ${HORIZON - 22} Q300 ${HORIZON - 36} ${W} ${HORIZON - 18} V${HORIZON} H0 Z`} fill="#141a3e" />
          <path
            d={`M0 ${HORIZON} V${HORIZON - 8} ${Array.from({ length: 24 }, (_, i) => `L${i * 15 + 7} ${HORIZON - 8 - ((i * 7) % 5) * 2 - 6} L${i * 15 + 15} ${HORIZON - 7}`).join(' ')} L${W} ${HORIZON - 7} V${HORIZON} Z`}
            fill="#0d1230"
          />

          {/* the lake */}
          <rect y={HORIZON} width={W} height={H - HORIZON} fill="url(#ln-water)" />
          <g clipPath="url(#ln-water-clip)">
            {/* the moon's path on the water */}
            <Ripples at={[300, HORIZON + 14]} spread={0.8} />
            {/* reflections of the lit lanterns (mirrored about the shore line, stretched by the water) */}
            {LANTERNS.map((l, i) => {
              const on = RANK[i] < lit;
              const y = on ? mirror(l.y) : l.wy + 10;
              return (
                <g key={i} className={`ln-refl ${on ? 'is-lit' : ''}`} style={{ ['--x' as string]: `${l.x}px`, transform: `translate(${on ? l.x : l.wx}px, ${y}px)` } as CSSProperties}>
                  <ellipse rx={12 * l.s} ry={24 * l.s} fill="url(#ln-refl)" />
                  <ellipse rx={1.8 * l.s} ry={8 * l.s} fill="#fff3c4" opacity="0.55" />
                </g>
              );
            })}
            {finale && <rect className="ln-warm-water" y={HORIZON} width={W} height={H - HORIZON} fill="url(#ln-warm)" />}
            {/* the lake's own soft ripples */}
            <Ripples at={[80, HORIZON + 60]} spread={1.3} colour="#a8b8ff" />
            <Ripples at={[200, HORIZON + 130]} spread={1.6} colour="#a8b8ff" />
          </g>

          {/* the 25 lanterns: resting on the water, then lit and floating up */}
          {LANTERNS.map((l, i) => {
            const on = RANK[i] < lit;
            const k = Math.max(0, RANK[i] - (lit - 3));
            // lit by her flame: it floats up just after the flash (reduced motion: one after another)
            const d = reduced ? `${0.7 + k * 0.32}s` : '0.3s';
            return (
              <g
                key={i}
                className={`ln-lantern ${on ? 'is-lit' : ''}`}
                style={{ transform: `translate(${on ? l.x : l.wx}px, ${on ? l.y : l.wy}px)`, opacity: on ? Math.round((0.5 + (l.y / HORIZON) * 0.5) * 100) / 100 : 1, ['--d' as string]: d, ['--i' as string]: i } as CSSProperties}
              >
                <g className="ln-lantern__bob">
                  <g transform={`scale(${on ? l.s : l.s * 0.7})`}>
                    <circle className="ln-lantern__halo" r="30" fill="url(#ln-halo)" />
                    <circle className="ln-lantern__flash" r="22" fill="url(#ln-flash)" />
                    <path d="M-10 -13 Q0 -18 10 -13 L13 9 Q0 14 -13 9 Z" className="ln-lantern__paper" />
                    <path d="M-10 -13 Q0 -18 10 -13 M-5 -15 L-6 11 M5 -15 L6 11" fill="none" stroke="#5a3b1c" strokeOpacity="0.4" strokeWidth="1" />
                    <rect x="-6" y="10" width="12" height="3" rx="1" fill="#5a3b1c" opacity="0.7" />
                    <ellipse className="ln-lantern__flame" cx="0" cy="7" rx="2.4" ry="3.6" fill="#fff3c4" />
                  </g>
                </g>
              </g>
            );
          })}

          {/* her grown dragon, always in front of the lanterns (they rise behind it); no saddle – she is in her boat */}
          <g className="ln-dragon">
            <GrownDragon look={dragon} pose="fly" proud saddle={false} live={!reduced} x={DRAGON.x} y={DRAGON.y} width={230} height={142} headRef={head} mouthRef={mouthG}>
              {reduced && breath > 0 && !all && (
                <g key={breath} transform={`translate(${MOUTH.flyProud[0]} ${MOUTH.flyProud[1]}) rotate(30)`}>
                  <g className="ln-flame">
                    <path d="M0 0 C24 -4 48 -18 92 -14 C76 -6 82 0 102 3 C78 11 58 18 34 10 C20 6 10 3 0 0 Z" fill="#f2843c" opacity="0.85" />
                    <path d="M4 0 C22 -3 42 -11 74 -8 C62 -3 66 1 82 3 C62 8 46 12 28 6 C18 4 10 2 4 0 Z" fill="#ffbf5c" />
                    <path d="M8 0 C20 -2 34 -5 52 -4 C44 0 46 2 58 2 C44 6 32 6 20 3 C14 2 10 1 8 0 Z" fill="#fff3c4" />
                  </g>
                </g>
              )}
            </GrownDragon>
          </g>

          {/* her flame: from her mouth across the next lanterns (in front of her dragon, behind her boat) */}
          {stream && (
            <FlameStream
              key={stream.id}
              mouth={mouthNow}
              targets={stream.targets}
              size={11}
              lead={AIM.leadMs}
              onAim={aimAt}
              onTouch={(i) => touched(stream, i)}
              onDone={breathGone}
            />
          )}

          {/* her boat: her princess sits inside, her dragon perched on the bow */}
          <g className="ln-boat">
            <ellipse cx="190" cy="486" rx="128" ry="10" fill="#03060f" opacity="0.45" />
            {/* the boat's reflection */}
            <path d="M88 470 Q190 486 304 468 L292 490 Q190 506 100 490 Z" fill="#3a2418" opacity="0.25" />
            <g clipPath="url(#ln-in-boat)">
              <g transform="translate(116 360)">
                <PrincessAvatar config={look} pose="seated" size={128} />
              </g>
            </g>
            {/* oars */}
            <path d="M104 436 L54 482 M276 434 L326 478" stroke="#8a5a34" strokeWidth="3.4" strokeLinecap="round" />
            <ellipse cx="50" cy="486" rx="9" ry="3" fill="#8a5a34" transform="rotate(-40 50 486)" />
            <ellipse cx="330" cy="482" rx="9" ry="3" fill="#8a5a34" transform="rotate(40 330 482)" />
            {/* hull */}
            <path d="M74 440 Q190 456 314 436 L298 470 Q190 488 92 470 Z" fill="#7a4a2a" />
            <path d="M74 440 Q190 456 314 436" stroke="#c99556" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M84 456 Q190 470 306 452" stroke="#5a341c" strokeWidth="1.2" fill="none" opacity="0.7" />
            <text className="ln-boat__name" x="256" y="466" textAnchor="middle">
              {name}
            </text>
          </g>
        </svg>
      </div>

      <p className="ln-count serif" aria-live="polite">
        {T.lit(lit, LANTERNS.length)} <span className="ln-count__word">{T.litWord}</span>
      </p>
      {finale && <p className="ln-said serif">{T.finale}</p>}

      <div className="gx__actions">
        {all ? (
          <button type="button" className="btn btn--ghost" onClick={breathe}>
            <RotateCcw size={18} aria-hidden="true" /> {T.again}
          </button>
        ) : (
          <button type="button" className={`dc-btn${running ? ' is-burning' : ''}`} onClick={breathe} disabled={running} aria-label={running ? T.burningLabel : T.buttonLabel}>
            <Flame size={22} aria-hidden="true" /> {running ? T.burning : T.button}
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
