import { useId, type ReactElement, type ReactNode } from 'react';
import { sparklePath } from '../../avatar/parts';
import { BELLY_COLOURS, BODY_COLOURS, EGG_COLOURS, type DragonLook, type EggId, type HornId, type PatternId, type WingId } from './dragon';
import './dragonArt.css';

/*
 * HER DRAGON, hand-drawn in SVG: an original round chibi (big head, tiny arms,
 * little wings, curled tail). Idle motion is CSS (dragonArt.css) and only runs
 * with `live`; every moving group sits in the svg's own coordinates.
 */

const INK = '#2a1d3a';
const HORN = '#fbe7c6';
const CHEEK = '#ff8fa8';

function useUid(): string {
  return useId().replace(/[^a-zA-Z0-9]/g, '');
}

/* ------------------------------------------------------------ wings (drawn to the right of a shoulder at 0,0) */

function Wing({ kind, base, shade, light, belly }: { kind: WingId; base: string; shade: string; light: string; belly: string }): ReactElement {
  switch (kind) {
    case 'feathered':
      return (
        <g>
          <path d="M0 0 C6 -24 26 -42 46 -40 C55 -39 57 -31 51 -27 C59 -25 59 -16 51 -14 C57 -9 54 -1 46 -2 C50 5 43 9 35 7 C23 7 10 7 0 6 Z" fill={base} stroke={shade} strokeWidth="2" strokeLinejoin="round" />
          <path d="M8 2 C14 -14 28 -28 42 -31 M10 4 C20 -6 34 -14 46 -18 M12 5 C24 2 34 0 42 -4" fill="none" stroke={light} strokeWidth="2" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    case 'fairy':
      return (
        <g opacity="0.95">
          <path d="M0 0 C2 -32 40 -50 52 -32 C60 -18 32 -6 0 0 Z" fill={belly} stroke={shade} strokeWidth="2" strokeLinejoin="round" />
          <path d="M0 3 C20 0 44 6 40 21 C36 33 8 24 0 3 Z" fill={light} stroke={shade} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="34" cy="-28" r="4" fill={base} opacity="0.7" />
          <circle cx="28" cy="14" r="3" fill={base} opacity="0.6" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M0 0 C10 -20 30 -38 54 -42 C49 -31 51 -22 56 -16 C45 -14 41 -8 43 -1 C33 -4 27 0 25 7 C17 2 8 3 0 6 Z" fill={light} stroke={shade} strokeWidth="2" strokeLinejoin="round" />
          <path d="M0 2 L54 -42 M2 3 L56 -16 M3 4 L43 -1" fill="none" stroke={shade} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="54" cy="-42" r="2.6" fill={base} stroke={shade} strokeWidth="1.2" />
        </g>
      );
  }
}

/* ------------------------------------------------------------ horns (at 0,0 = the top of the head) */

function Horns({ kind, shade, x = 100, y = 48, spread = 20 }: { kind: HornId; shade: string; x?: number; y?: number; spread?: number }): ReactElement {
  const one = (d: string, flip: boolean, key: string) => <path key={key} d={d} transform={`translate(${x + (flip ? -spread : spread)} ${y}) scale(${flip ? -1 : 1} 1)`} fill={HORN} stroke={shade} strokeWidth="2" strokeLinejoin="round" />;
  switch (kind) {
    case 'swept':
      return <g>{[true, false].map((f) => one('M-6 8 C-9 -8 -2 -20 12 -27 C5 -17 6 -6 9 8 Z', f, String(f)))}</g>;
    case 'unicorn':
      return (
        <g transform={`translate(${x} ${y - 4})`}>
          <path d="M-7 6 L0 -28 L7 6 Z" fill={HORN} stroke={shade} strokeWidth="2" strokeLinejoin="round" />
          <path d="M-5 -2 L4 -6 M-3 -12 L3 -15 M-4 3 L5 0" stroke={shade} strokeWidth="1.4" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case 'crown':
      return (
        <g transform={`translate(${x} ${y - 4})`}>
          <path d="M-15 6 L-17 -10 L-8 -3 L0 -15 L8 -3 L17 -10 L15 6 Z" fill="#f2c66d" stroke="#a7761f" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="0" cy="-1" r="2.6" fill="#f4a6c0" />
          <circle cx="-17" cy="-11" r="1.8" fill="#fff3c4" />
          <circle cx="17" cy="-11" r="1.8" fill="#fff3c4" />
          <circle cx="0" cy="-16" r="2" fill="#fff3c4" />
        </g>
      );
    default:
      return <g>{[true, false].map((f) => one('M-7 8 Q-5 -10 0 -13 Q5 -10 7 8 Z', f, String(f)))}</g>;
  }
}

/* ------------------------------------------------------------ eyes (centred on 0,0) */

function Eye({ kind, shade, live }: { kind: DragonLook['eyes']; shade: string; live: boolean }): ReactElement {
  if (kind === 'happy') return <path d="M-8 2 Q0 -8 8 2" fill="none" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />;
  return (
    <g className={live ? 'dr-blink' : undefined}>
      <ellipse rx="8" ry="9.5" fill={INK} />
      {kind === 'starry' ? (
        <>
          <ellipse cy="1.5" rx="5.6" ry="6.6" fill={shade} />
          <path d={sparklePath(-1, -1, 4.4)} fill="#fff" />
          <circle cx="3.4" cy="4.6" r="1.3" fill="#fff" opacity="0.9" />
        </>
      ) : (
        <>
          <circle cx="-2.6" cy="-3.4" r="3.1" fill="#fff" />
          <circle cx="3" cy="3.2" r="1.5" fill="#fff" opacity="0.9" />
        </>
      )}
    </g>
  );
}

/* ------------------------------------------------------------ patterns */

const SPOTS_BODY: [number, number, number][] = [[74, 124, 5], [126, 120, 4.2], [68, 150, 4], [132, 150, 5], [120, 168, 3]];
const SPOTS_HEAD: [number, number, number][] = [[68, 66, 4.2], [133, 68, 5], [112, 49, 3.4], [86, 51, 3]];
const STARS_BODY: [number, number, number][] = [[70, 128, 4.4], [131, 132, 3.8], [76, 158, 3]];
const STARS_HEAD: [number, number, number][] = [[70, 62, 4], [131, 60, 3.6], [100, 50, 3.2]];

function Pattern({ kind, shade, area }: { kind: PatternId; shade: string; area: 'body' | 'head' }): ReactElement | null {
  if (kind === 'none') return null;
  if (kind === 'spots') return <g fill={shade} opacity="0.4">{(area === 'body' ? SPOTS_BODY : SPOTS_HEAD).map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</g>;
  if (kind === 'stars') return <g fill="#fff" opacity="0.85">{(area === 'body' ? STARS_BODY : STARS_HEAD).map(([x, y, r]) => <path key={`${x}${y}`} d={sparklePath(x, y, r)} />)}</g>;
  return (
    <g fill="none" stroke={shade} strokeWidth="4.2" strokeLinecap="round" opacity="0.42">
      {area === 'body' ? (
        <path d="M60 126 Q69 128 73 137 M58 145 Q67 147 71 156 M140 126 Q131 128 127 137 M142 145 Q133 147 129 156" />
      ) : (
        <path d="M90 45 Q93 52 91 58 M100 43 L100 56 M110 45 Q107 52 109 58" />
      )}
    </g>
  );
}

/* ------------------------------------------------------------ the seated dragon (front view) */

export interface DragonProps {
  look: DragonLook;
  /** Idle motion (breathing, blinking, tail sway, wing flutter). */
  live?: boolean;
  size?: number;
  className?: string;
  /** Accessible name; omit for decoration (aria-hidden). */
  label?: string;
  /** Drawn on top, inside the dragon's coordinates (e.g. a flame from the mouth at 100,104). */
  children?: ReactNode;
  x?: number;
  y?: number;
  /** Crop, e.g. for thumbnails. */
  viewBox?: string;
}

/** viewBox 0 0 200 200: the mouth is at (100, 104). */
export function Dragon({ look, live = false, size, className, label, children, x, y, viewBox = '0 0 200 200' }: DragonProps) {
  const uid = useUid();
  const c = BODY_COLOURS[look.body];
  const belly = BELLY_COLOURS[look.belly];
  const wing = <Wing kind={look.wings} base={c.base} shade={c.shade} light={c.light} belly={belly} />;
  return (
    <svg
      className={`dr ${live ? 'dr--live' : ''} ${className ?? ''}`}
      viewBox={viewBox}
      width={size}
      height={size}
      x={x}
      y={y}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      overflow="visible"
    >
      <defs>
        <clipPath id={`${uid}b`}>
          <ellipse cx="100" cy="138" rx="40" ry="38" />
        </clipPath>
        <clipPath id={`${uid}h`}>
          <ellipse cx="100" cy="80" rx="44" ry="38" />
        </clipPath>
        <radialGradient id={`${uid}g`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" stopColor={c.light} />
          <stop offset="0.55" stopColor={c.base} />
          <stop offset="1" stopColor={c.base} />
        </radialGradient>
      </defs>

      {/* tail */}
      <g className="dr-tail">
        <path d="M118 162 C150 176 180 162 177 136 C176 122 163 117 158 127" fill="none" stroke={c.shade} strokeWidth="19" strokeLinecap="round" />
        <path d="M118 162 C150 176 180 162 177 136 C176 122 163 117 158 127" fill="none" stroke={c.base} strokeWidth="14" strokeLinecap="round" />
        <path d="M158 127 C150 117 153 108 160 112 C163 104 172 108 168 116 Z" fill={c.shade} transform="rotate(-20 160 120)" />
      </g>

      {/* wings */}
      <g transform="translate(78 120) scale(-1 1)">
        <g className="dr-wing">{wing}</g>
      </g>
      <g transform="translate(122 120)">
        <g className="dr-wing">{wing}</g>
      </g>

      {/* body, belly, arms, feet */}
      <g className="dr-breathe">
        <ellipse cx="100" cy="138" rx="40" ry="38" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.5" />
        <g clipPath={`url(#${uid}b)`}>
          <Pattern kind={look.pattern} shade={c.shade} area="body" />
        </g>
        <ellipse cx="100" cy="148" rx="25" ry="26" fill={belly} />
        <path d="M80 138 Q100 144 120 138 M78 151 Q100 157 122 151 M82 164 Q100 169 118 164" fill="none" stroke={c.shade} strokeWidth="1.6" opacity="0.28" strokeLinecap="round" />
        <ellipse cx="70" cy="138" rx="7" ry="10" transform="rotate(25 70 138)" fill={c.base} stroke={c.shade} strokeWidth="2" />
        <ellipse cx="130" cy="138" rx="7" ry="10" transform="rotate(-25 130 138)" fill={c.base} stroke={c.shade} strokeWidth="2" />
      </g>
      {[82, 118].map((fx) => (
        <g key={fx}>
          <ellipse cx={fx} cy="174" rx="14" ry="8" fill={c.base} stroke={c.shade} strokeWidth="2" />
          {[-6, 0, 6].map((t) => (
            <circle key={t} cx={fx + t} cy="177" r="1.8" fill={c.light} />
          ))}
        </g>
      ))}

      {/* head */}
      <g className="dr-head">
        <Horns kind={look.horns} shade={c.shade} />
        {/* ear fins */}
        <path d="M60 70 L40 58 L46 74 L38 82 L60 84 Z" fill={belly} stroke={c.shade} strokeWidth="2" strokeLinejoin="round" />
        <path d="M140 70 L160 58 L154 74 L162 82 L140 84 Z" fill={belly} stroke={c.shade} strokeWidth="2" strokeLinejoin="round" />
        <ellipse cx="100" cy="80" rx="44" ry="38" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.5" />
        <g clipPath={`url(#${uid}h)`}>
          <Pattern kind={look.pattern} shade={c.shade} area="head" />
        </g>
        <ellipse cx="100" cy="99" rx="21" ry="13" fill={belly} stroke={c.shade} strokeWidth="1.6" strokeOpacity="0.5" />
        <circle cx="94" cy="95" r="1.7" fill={c.shade} />
        <circle cx="106" cy="95" r="1.7" fill={c.shade} />
        <path d="M93 104 Q96.5 107.5 100 104 Q103.5 107.5 107 104" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="71" cy="94" rx="7.5" ry="4.2" fill={CHEEK} opacity="0.45" />
        <ellipse cx="129" cy="94" rx="7.5" ry="4.2" fill={CHEEK} opacity="0.45" />
        <g transform="translate(81 78)">
          <Eye kind={look.eyes} shade={c.shade} live={live} />
        </g>
        <g transform="translate(119 78)">
          <Eye kind={look.eyes} shade={c.shade} live={live} />
        </g>
        {children}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------ the flying dragon (side view, facing right) */

/** viewBox 0 0 240 160. `rider` is drawn on its back, behind the near wing. */
export function DragonFlying({ look, live = false, rider, className }: { look: DragonLook; live?: boolean; rider?: ReactNode; className?: string }) {
  const uid = useUid();
  const c = BODY_COLOURS[look.body];
  const belly = BELLY_COLOURS[look.belly];
  const wing = <Wing kind={look.wings} base={c.base} shade={c.shade} light={c.light} belly={belly} />;
  return (
    <svg className={`dr dr-fly ${live ? 'dr--live' : ''} ${className ?? ''}`} viewBox="0 0 240 160" aria-hidden="true" focusable="false" overflow="visible">
      <defs>
        <clipPath id={`${uid}fb`}>
          <ellipse cx="108" cy="96" rx="46" ry="25" />
        </clipPath>
      </defs>
      {/* far wing (sweeps back, behind her) */}
      <g transform="translate(94 80) scale(-1.2 1.2) rotate(-6)">
        <g className="dr-flap dr-flap--far">{wing}</g>
      </g>
      {/* tail */}
      <g className="dr-fly-tail">
        <path d="M70 100 C44 110 24 96 8 104" fill="none" stroke={c.shade} strokeWidth="17" strokeLinecap="round" />
        <path d="M70 100 C44 110 24 96 8 104" fill="none" stroke={c.base} strokeWidth="12" strokeLinecap="round" />
        <path d="M8 104 C0 98 -6 104 -2 110 C-8 114 -2 122 6 114 Z" fill={c.shade} />
      </g>
      {rider}
      {/* body */}
      <ellipse cx="108" cy="96" rx="46" ry="25" fill={c.base} stroke={c.shade} strokeWidth="2.5" />
      <g clipPath={`url(#${uid}fb)`}>
        {look.pattern === 'spots' && [[90, 82, 5], [116, 80, 4], [134, 90, 4.5], [78, 96, 3.5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={c.shade} opacity="0.4" />)}
        {look.pattern === 'stripes' && <path d="M84 72 Q88 82 84 92 M100 71 Q104 81 100 91 M116 72 Q120 82 116 92 M132 75 Q135 83 132 91" fill="none" stroke={c.shade} strokeWidth="4" strokeLinecap="round" opacity="0.42" />}
        {look.pattern === 'stars' && [[88, 82, 4], [118, 80, 3.6], [136, 92, 3]].map(([x, y, r]) => <path key={x} d={sparklePath(x, y, r)} fill="#fff" opacity="0.85" />)}
        <ellipse cx="114" cy="112" rx="36" ry="12" fill={belly} />
      </g>
      {/* legs */}
      <ellipse cx="88" cy="118" rx="9" ry="6" fill={c.base} stroke={c.shade} strokeWidth="2" />
      <ellipse cx="128" cy="118" rx="9" ry="6" fill={c.base} stroke={c.shade} strokeWidth="2" />
      {/* neck + head */}
      <path d="M138 90 C150 80 156 72 160 64" fill="none" stroke={c.shade} strokeWidth="24" strokeLinecap="round" />
      <path d="M138 90 C150 80 156 72 160 64" fill="none" stroke={c.base} strokeWidth="19" strokeLinecap="round" />
      <g className="dr-fly-head">
        <Horns kind={look.horns} shade={c.shade} x={164} y={46} spread={look.horns === 'crown' || look.horns === 'unicorn' ? 0 : 8} />
        <path d="M150 58 L132 48 L138 62 L132 70 L150 70 Z" fill={belly} stroke={c.shade} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="168" cy="66" r="25" fill={c.base} stroke={c.shade} strokeWidth="2.5" />
        <ellipse cx="190" cy="76" rx="15" ry="10.5" fill={belly} stroke={c.shade} strokeWidth="1.6" strokeOpacity="0.5" />
        <circle cx="199" cy="72" r="1.6" fill={c.shade} />
        <path d="M188 84 Q193 87 198 83" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="176" cy="80" rx="6" ry="3.4" fill={CHEEK} opacity="0.45" />
        <g transform="translate(175 62) scale(0.85)">
          <Eye kind={look.eyes} shade={c.shade} live={live} />
        </g>
      </g>
      {/* near wing */}
      <g transform="translate(86 88) scale(-1.3 1.3) rotate(4)">
        <g className="dr-flap">{wing}</g>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------ eggs */

const EGG_PATH = 'M50 6 C74 6 90 46 90 72 C90 98 72 114 50 114 C28 114 10 98 10 72 C10 46 26 6 50 6 Z';

function EggMarks({ id, spot }: { id: EggId; spot: string }): ReactElement {
  switch (id) {
    case 'ember':
      return <path d="M12 70 L22 60 L32 72 L42 58 L52 72 L62 58 L72 72 L80 62 L90 72" fill="none" stroke={spot} strokeWidth="5" strokeLinejoin="round" opacity="0.85" />;
    case 'frost':
      return (
        <g fill={spot} opacity="0.9">
          {[[34, 36, 3], [62, 30, 2.4], [70, 60, 3.4], [30, 70, 2.6], [52, 88, 3], [74, 92, 2]].map(([x, y, r]) => (
            <path key={x} d={sparklePath(x, y, r * 1.6)} />
          ))}
        </g>
      );
    case 'moss':
      return (
        <g fill={spot} opacity="0.85">
          {[[34, 40, 7, -30], [64, 50, 6, 20], [36, 80, 8, 10], [66, 88, 6, -20], [52, 22, 4, 0]].map(([x, y, r, a]) => (
            <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.6} transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </g>
      );
    case 'amethyst':
      return (
        <g fill={spot} opacity="0.75">
          {[[36, 42, 7], [64, 56, 8], [40, 84, 9], [68, 92, 5], [52, 22, 5]].map(([x, y, r]) => (
            <path key={x} d={`M${x} ${y - r} L${x + r * 0.7} ${y} L${x} ${y + r} L${x - r * 0.7} ${y} Z`} />
          ))}
        </g>
      );
    default:
      return (
        <g fill={spot} opacity="0.95">
          {[[36, 40, 5], [64, 34, 4], [60, 66, 6], [32, 78, 4.5], [66, 96, 4]].map(([x, y, r]) => (
            <path key={x} d={sparklePath(x, y, r)} />
          ))}
        </g>
      );
  }
}

/** viewBox 0 0 100 120. `cracks` 0–3 draws hatching cracks. */
export function Egg({ id, cracks = 0, className, label }: { id: EggId; cracks?: number; className?: string; label?: string }) {
  const uid = useUid();
  const e = EGG_COLOURS[id];
  return (
    <svg className={className} viewBox="0 0 100 120" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false" overflow="visible">
      <defs>
        <radialGradient id={`${uid}e`} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.25" stopColor={e.shell} />
          <stop offset="1" stopColor={e.shell} />
        </radialGradient>
        <clipPath id={`${uid}c`}>
          <path d={EGG_PATH} />
        </clipPath>
      </defs>
      <path d={EGG_PATH} fill={`url(#${uid}e)`} />
      <g clipPath={`url(#${uid}c)`}>
        <EggMarks id={id} spot={e.spot} />
        <path d="M10 92 C30 112 70 112 90 92 L90 120 L10 120 Z" fill="#000" opacity="0.12" />
      </g>
      <path d={EGG_PATH} fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="2" />
      <ellipse cx="34" cy="30" rx="7" ry="11" transform="rotate(25 34 30)" fill="#fff" opacity="0.55" />
      {cracks > 0 && <path d="M50 20 L44 32 L52 38 L46 48" fill="none" stroke="#3b2a1e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {cracks > 1 && <path d="M18 62 L28 58 L32 66 L42 62" fill="none" stroke="#3b2a1e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {cracks > 2 && <path d="M82 56 L72 60 L74 70 L62 72" fill="none" stroke="#3b2a1e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

/** A woven nest, viewBox 0 0 200 80 (the egg sits on top of it at about y 20). */
export function Nest() {
  return (
    <svg viewBox="0 0 200 80" aria-hidden="true" focusable="false" className="dr-nest">
      <ellipse cx="100" cy="44" rx="92" ry="30" fill="#5a3b1c" />
      <ellipse cx="100" cy="36" rx="78" ry="18" fill="#2d1c0d" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 14 + i * 11.5;
        return <path key={i} d={`M${x - 10} ${44 + (i % 2) * 6} Q${x} ${30 + (i % 3) * 4} ${x + 14} ${48 - (i % 2) * 4}`} fill="none" stroke={i % 3 ? '#a8763c' : '#c99556'} strokeWidth="4" strokeLinecap="round" />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const x = 22 + i * 14;
        return <path key={i} d={`M${x - 12} ${60 + (i % 2) * 4} Q${x} ${50} ${x + 12} ${62}`} fill="none" stroke="#8a5a2a" strokeWidth="3.4" strokeLinecap="round" />;
      })}
    </svg>
  );
}
