import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { flightCopy as T } from '../../content/dragons';
import { loadAvatar } from '../../avatar/config';
import { sparklePath } from '../../avatar/parts';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import type { GiftBodyProps } from '../registry';
import { dragonStore, shownLook } from './dragon';
import { DragonFlying } from './DragonArt';
import '../shared/shared.css';
import './dragons.css';

/** The flight lasts about 48 s; the realms pass at t = 0, ¼, ½, ¾, 1. */
export const FLIGHT_MS = 48000;
/** Stage is 3 : 4; a strip k stage-widths wide scrolls (k − 1) widths over the flight. */
const UNIT_W = 360;
const UNIT_H = 480;
const K = { far: 1.6, hills: 2.4, realms: 5, near: 7 } as const;

/** How visible realm i's name is at progress t (0 … 1). */
export function realmNameOpacity(i: number, t: number): number {
  const dist = Math.abs(t - i / 4);
  return dist > 0.1 ? 0 : dist < 0.05 ? 1 : 1 - (dist - 0.05) / 0.05;
}

/** #20 A FLIGHT BENEATH THE STARS – a calm parallax flight over the five realms; pause, fly again or leave at any time. */
export default function StarlitFlight({ reduced }: GiftBodyProps) {
  const [look] = useState(() => shownLook(dragonStore.load()));
  const [avatar] = useState(loadAvatar);
  const [playing, setPlaying] = useState(!reduced);
  const [t, setT] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const tRef = useRef(0);
  const raf = useRef(0);

  const apply = useCallback((p: number) => {
    tRef.current = p;
    stage.current?.style.setProperty('--t', p.toFixed(5));
    setT((old) => (Math.abs(old - p) > 0.004 || p === 1 || p === 0 ? p : old));
  }, []);

  useEffect(() => {
    if (!playing || reduced) return;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(250, now - last); // a hidden tab doesn't jump ahead
      last = now;
      const p = Math.min(1, tRef.current + dt / FLIGHT_MS);
      apply(p);
      if (p >= 1) setPlaying(false);
      else raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, reduced, apply]);

  const replay = () => {
    apply(0);
    setPlaying(true);
  };

  const rider = (
    <g transform="translate(80 -4) scale(0.36)">
      <PrincessAvatar config={avatar} size={300} />
    </g>
  );

  if (reduced) {
    return (
      <div className="gx fl">
        <p className="gx__lead serif">{T.stillLead}</p>
        <div className="fl-pano" role="region" aria-label={T.stage} tabIndex={0}>
          <div className="fl-pano__inner">
            <Sky />
            <svg className="fl-pano__realms" viewBox={`0 0 ${UNIT_W * K.realms} ${UNIT_H}`} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
              <Realms />
            </svg>
            <div className="fl-pano__rider">
              <DragonFlying look={look} rider={rider} />
            </div>
            {T.realms.map((r, i) => (
              <p key={r} className="fl-pano__name serif" style={{ left: `${((i + 0.5) / 5) * 100}%` }}>
                {r}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const done = t >= 1;
  const strip = (k: number, node: ReactElement, cls: string) => (
    <div className={`fl-layer ${cls}`} style={{ width: `${k * 100}%`, ['--shift' as string]: `${(-(k - 1) / k) * 100}%` } as CSSProperties} aria-hidden="true">
      <svg viewBox={`0 0 ${UNIT_W * k} ${UNIT_H}`} preserveAspectRatio="none">
        {node}
      </svg>
    </div>
  );

  return (
    <div className="gx fl">
      <p className="gx__lead serif">{T.lead}</p>
      <div ref={stage} className={`fl-stage ${playing ? '' : 'is-paused'}`} role="img" aria-label={T.stage}>
        <Sky />
        {strip(K.far, <FarStars />, 'fl-far')}
        {strip(K.hills, <Hills />, 'fl-hills')}
        {strip(K.realms, <Realms />, 'fl-realms')}
        <div className="fl-rider">
          <DragonFlying look={look} live={playing} rider={rider} />
        </div>
        {strip(K.near, <NearClouds />, 'fl-near')}
        {T.realms.map((r, i) => (
          <p key={r} className="fl-name serif" style={{ opacity: realmNameOpacity(i, t) }} aria-hidden="true">
            {r}
          </p>
        ))}
        {done && <p className="fl-name fl-name--home serif">{T.landed}</p>}
      </div>
      <p className="sr-only" aria-live="polite">
        {done ? T.landed : T.realms[Math.round(t * 4)]}
      </p>

      <div className="gx__actions">
        {!done && (
          <button type="button" className="btn btn--ghost btn--small" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />} {playing ? T.pause : T.play}
          </button>
        )}
        <button type="button" className={`btn btn--small ${done ? 'btn--gold' : 'btn--ghost'}`} onClick={replay}>
          <RotateCcw size={18} aria-hidden="true" /> {T.replay}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ the scenery */

function Sky() {
  return <div className="fl-sky" aria-hidden="true" />;
}

const FAR_STARS = Array.from({ length: 90 }, (_, i) => ({ x: (i * 67 + 11) % (UNIT_W * K.far), y: (i * 37 + 5) % 300, r: 0.6 + ((i * 7) % 5) * 0.3 }));

function FarStars() {
  return (
    <g>
      {FAR_STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#e9f2fc" opacity={0.3 + (i % 4) * 0.18} />
      ))}
      <path d="M150 70 a26 26 0 1 0 24 36 a20 20 0 1 1 -24 -36 Z" fill="#fff3c4" opacity="0.92" />
      {[[60, 40], [300, 120], [420, 60], [520, 150]].map(([x, y]) => (
        <path key={x} d={sparklePath(x, y, 5)} fill="#e9f2fc" opacity="0.8" />
      ))}
    </g>
  );
}

function Hills() {
  const w = UNIT_W * K.hills;
  let d = `M0 ${UNIT_H} L0 360`;
  for (let x = 0; x <= w; x += 72) d += ` Q${x + 36} ${330 + ((x / 72) % 3) * 14} ${x + 72} ${352 + ((x / 72) % 2) * 10}`;
  d += ` L${w} ${UNIT_H} Z`;
  return <path d={d} fill="#1b2650" opacity="0.9" />;
}

const WIN = '#f2c66d';
const SIL = '#0d1838';
const SIL2 = '#142452';

/** The five realms, one 360-wide segment each: castle, patisserie street, the world, dragon mountains, the starlit lounge. */
function Realms() {
  return (
    <g>
      {/* rolling ground under everything */}
      <path d={`M0 430 Q180 400 360 420 T720 418 T1080 424 T1440 414 T1800 420 V${UNIT_H} H0 Z`} fill={SIL} />

      {/* I – the castle */}
      <g>
        <rect x="110" y="300" width="140" height="125" fill={SIL2} />
        <rect x="80" y="260" width="40" height="165" fill={SIL2} />
        <rect x="240" y="260" width="40" height="165" fill={SIL2} />
        <rect x="160" y="230" width="40" height="80" fill={SIL2} />
        <path d="M74 262 L100 206 L126 262 Z M234 262 L260 206 L286 262 Z M154 232 L180 170 L206 232 Z" fill={SIL2} />
        <path d="M180 170 V150 L196 156 L180 162" fill="none" stroke={WIN} strokeWidth="2" />
        {[[94, 290], [254, 290], [172, 256], [132, 330], [212, 330], [94, 340], [254, 340]].map(([x, y]) => (
          <rect key={`${x}${y}`} x={x} y={y} width="12" height="18" rx="6" fill={WIN} opacity="0.85" />
        ))}
        <path d="M164 425 V384 Q180 364 196 384 V425 Z" fill={WIN} opacity="0.5" />
      </g>

      {/* II – the patisserie street */}
      <g>
        {[0, 1, 2].map((i) => {
          const x = 400 + i * 100;
          const h = 120 + (i % 2) * 30;
          return (
            <g key={i}>
              <rect x={x} y={425 - h} width="90" height={h} fill={SIL2} />
              <path d={`M${x - 6} ${425 - h + 30} h102 v14 ${Array.from({ length: 6 }, () => 'q-8.5 10 -17 0').join(' ')} Z`} fill={i === 1 ? '#f4a6c0' : '#d98aa6'} opacity="0.75" />
              <rect x={x + 14} y={425 - h + 60} width="62" height="40" rx="4" fill={WIN} opacity="0.8" />
              <path d={`M${x} ${425 - h} L${x + 45} ${425 - h - 30} L${x + 90} ${425 - h}`} fill={SIL2} />
            </g>
          );
        })}
        {/* the cupcake sign */}
        <g transform="translate(540 220)">
          <path d="M-18 6 L-12 30 H12 L18 6 Z" fill="#d98aa6" />
          <path d="M-22 6 Q-24 -12 0 -16 Q24 -12 22 6 Z" fill="#fbe9dc" />
          <circle cy="-20" r="5" fill="#e0475f" />
        </g>
        {[388, 692].map((x) => (
          <g key={x}>
            <rect x={x} y="360" width="4" height="65" fill={SIL2} />
            <circle cx={x + 2} cy="356" r="7" fill={WIN} opacity="0.9" />
          </g>
        ))}
      </g>

      {/* III – the world: a globe on a hill and islands in the sea */}
      <g>
        <path d="M720 430 Q800 380 860 400 Q930 340 1000 400 Q1050 390 1080 410 V480 H720 Z" fill={SIL2} />
        <g transform="translate(905 290)">
          <circle r="62" fill="#1f3a78" stroke="#5fd3c6" strokeWidth="3" />
          <ellipse rx="62" ry="22" fill="none" stroke="#5fd3c6" strokeOpacity="0.6" strokeWidth="2" />
          <ellipse rx="26" ry="62" fill="none" stroke="#5fd3c6" strokeOpacity="0.6" strokeWidth="2" />
          <path d="M-30 -30 q20 -10 34 6 q10 14 -6 22 q-18 4 -28 -28 Z M10 14 q20 -4 26 12 q-10 16 -26 6 Z" fill="#5fd3c6" opacity="0.8" />
          <path d="M0 62 V80 M-24 82 H24" stroke="#5fd3c6" strokeWidth="4" />
        </g>
        {[[760, 440], [1040, 445]].map(([x, y]) => (
          <g key={x}>
            <ellipse cx={x} cy={y} rx="34" ry="10" fill={SIL2} />
            <path d={`M${x} ${y - 6} Q${x + 4} ${y - 40} ${x - 2} ${y - 56}`} stroke={SIL2} strokeWidth="5" fill="none" />
            <path d={`M${x - 2} ${y - 56} q-24 -4 -30 10 M${x - 2} ${y - 56} q24 -6 30 8 M${x - 2} ${y - 56} q-8 -18 -24 -20 M${x - 2} ${y - 56} q10 -18 26 -18`} stroke={SIL2} strokeWidth="6" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>

      {/* IV – the dragon mountains */}
      <g>
        <path d="M1080 430 L1150 300 L1190 350 L1260 220 L1330 340 L1370 290 L1440 430 Z" fill={SIL2} />
        <path d="M1260 220 L1240 262 L1262 254 L1280 266 Z" fill="#e9f2fc" opacity="0.5" />
        <path d="M1240 430 Q1260 390 1282 430 Z" fill="#ff8f57" opacity="0.75" />
        {[[1170, 220, 1], [1350, 200, -1]].map(([x, y, f]) => (
          <path key={x} d="M0 0 q10 -4 16 2 l10 -10 l2 12 q8 4 14 0 q-6 8 -18 6 q-12 4 -24 -10 Z" transform={`translate(${x} ${y}) scale(${f} 1)`} fill={SIL2} />
        ))}
      </g>

      {/* V – the starlit lounge */}
      <g>
        <path d="M1520 425 V320 Q1620 250 1720 320 V425 Z" fill={SIL2} />
        <circle cx="1620" cy="340" r="30" fill={WIN} opacity="0.85" />
        <circle cx="1620" cy="340" r="8" fill={SIL2} />
        <circle cx="1620" cy="340" r="20" fill="none" stroke={SIL2} strokeWidth="2" opacity="0.6" />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={1532 + i * 22} cy={312 - Math.sin((i / 8) * Math.PI) * 52} r="3" fill="#a8dfff" />
        ))}
        <path d="M1560 400 h120" stroke={WIN} strokeWidth="3" opacity="0.7" />
        <path d="M1690 250 v-30 l18 -6 v30 M1690 250 a6 5 0 1 1 -1 -1 M1708 244 a6 5 0 1 1 -1 -1" fill="none" stroke="#d8e4f2" strokeWidth="3" />
        {[[1500, 220], [1760, 260], [1600, 200]].map(([x, y]) => (
          <path key={x} d={sparklePath(x, y, 7)} fill="#d8e4f2" />
        ))}
      </g>
    </g>
  );
}

const CLOUDS = Array.from({ length: 12 }, (_, i) => ({ x: i * 220 + ((i * 53) % 90), y: i % 3 === 0 ? 60 + (i % 4) * 20 : 440 + (i % 2) * 18, w: 120 + (i % 3) * 50 }));

function NearClouds() {
  return (
    <g fill="#d8e4f2">
      {CLOUDS.map((c, i) => (
        <g key={i} opacity={c.y < 200 ? 0.12 : 0.18}>
          <ellipse cx={c.x} cy={c.y} rx={c.w / 2} ry="16" />
          <ellipse cx={c.x - c.w / 5} cy={c.y - 10} rx={c.w / 4} ry="14" />
          <ellipse cx={c.x + c.w / 6} cy={c.y - 12} rx={c.w / 5} ry="13" />
        </g>
      ))}
    </g>
  );
}
