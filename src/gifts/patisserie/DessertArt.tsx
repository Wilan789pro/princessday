import type { ReactElement } from 'react';
import { sparklePath } from '../../avatar/parts';
import { FLAVOUR_COLOURS, type BaseId, type DessertLook, type FlavourId, type FrostingId, type ToppingId } from './dessert';

/*
 * HER DESSERTS, hand-drawn in SVG (viewBox 0 0 240 240, plate at the bottom).
 * Every base knows where its toppings sit and where a drizzle or dusting goes.
 */

const CREAM = '#fff7ea';
const PASTRY = '#e8b874';
const PASTRY_DARK = '#b9803c';

interface Geometry {
  /** Where toppings sit (three spots, back to front). */
  anchors: [number, number][];
  /** The top surface for a drizzle or dusting. */
  surface: { cx: number; cy: number; rx: number; ry: number };
}

const GEOMETRY: Record<BaseId, Geometry> = {
  layer: { anchors: [[92, 104], [120, 98], [148, 104]], surface: { cx: 120, cy: 112, rx: 54, ry: 9 } },
  cupcake: { anchors: [[120, 92], [100, 118], [140, 118]], surface: { cx: 120, cy: 128, rx: 34, ry: 18 } },
  macarons: { anchors: [[120, 92], [104, 122], [136, 122]], surface: { cx: 120, cy: 132, rx: 30, ry: 26 } },
  tart: { anchors: [[96, 162], [120, 156], [144, 162]], surface: { cx: 120, cy: 168, rx: 54, ry: 10 } },
  millefeuille: { anchors: [[90, 116], [120, 113], [150, 116]], surface: { cx: 120, cy: 124, rx: 56, ry: 6 } },
};

function frostingFill(f: FlavourId) {
  return f === 'chocolate' ? '#5a3420' : FLAVOUR_COLOURS[f].light;
}

/* ------------------------------------------------------------ bases */

function LayerCake({ f, frosting }: { f: FlavourId; frosting: FrostingId }) {
  const c = FLAVOUR_COLOURS[f];
  const top = frostingFill(f);
  return (
    <g>
      <rect x="62" y="112" width="116" height="92" rx="6" fill={c.base} stroke={c.shade} strokeWidth="2" />
      <rect x="62" y="140" width="116" height="7" fill={CREAM} opacity="0.9" />
      <rect x="62" y="170" width="116" height="7" fill={CREAM} opacity="0.9" />
      <path d="M66 120 V196" stroke={c.light} strokeWidth="5" strokeLinecap="round" opacity="0.5" />
      {frosting === 'ruffle' && (
        <path d={`M62 156 ${Array.from({ length: 8 }, (_, i) => `q7.25 ${i % 2 ? 9 : 9} 14.5 0`).join(' ')}`} fill="none" stroke={top} strokeWidth="6" strokeLinecap="round" />
      )}
      <path d="M62 116 Q62 104 120 104 Q178 104 178 116 V122 Q120 130 62 122 Z" fill={top} stroke={c.shade} strokeWidth="1.5" />
      {frosting === 'drip' && (
        <path d="M62 120 V132 a4 4 0 0 0 8 0 V124 Q76 126 80 126 V140 a4 4 0 0 0 8 0 V127 Q96 128 102 128 V136 a4 4 0 0 0 8 0 V128 Q118 129 124 128 V146 a4 4 0 0 0 8 0 V128 Q140 128 146 126 V136 a4 4 0 0 0 8 0 V125 Q162 124 166 123 V140 a4 4 0 0 0 8 0 V120 Z" fill={top} />
      )}
      {frosting === 'swirl' && [70, 86, 103, 120, 137, 154, 170].map((x) => <Rosette key={x} x={x} y={118} r={7} fill={top} stroke={c.shade} />)}
      {frosting === 'smooth' && <ellipse cx="100" cy="110" rx="22" ry="3" fill="#fff" opacity="0.55" />}
    </g>
  );
}

function Cupcake({ f, frosting }: { f: FlavourId; frosting: FrostingId }) {
  const c = FLAVOUR_COLOURS[f];
  const top = frostingFill(f);
  return (
    <g>
      <path d="M82 156 L158 156 L148 204 L92 204 Z" fill={c.shade} opacity="0.85" />
      {[92, 102, 112, 122, 132, 142].map((x, i) => (
        <path key={x} d={`M${x - 2 + i * 0.4} 158 L${x + 2 - i * 0.2} 202`} stroke="#fff" strokeOpacity="0.3" strokeWidth="2" />
      ))}
      <ellipse cx="120" cy="156" rx="40" ry="9" fill={c.base} />
      {frosting === 'swirl' && (
        <g fill={top} stroke={c.shade} strokeWidth="1.5">
          <ellipse cx="120" cy="146" rx="42" ry="15" />
          <ellipse cx="120" cy="128" rx="32" ry="13" />
          <ellipse cx="120" cy="112" rx="21" ry="11" />
          <path d="M112 104 Q120 86 128 104 Z" />
        </g>
      )}
      {frosting === 'smooth' && (
        <g>
          <path d="M78 156 Q78 108 120 106 Q162 108 162 156 Q120 166 78 156 Z" fill={top} stroke={c.shade} strokeWidth="1.5" />
          <ellipse cx="104" cy="124" rx="10" ry="5" fill="#fff" opacity="0.5" transform="rotate(-30 104 124)" />
        </g>
      )}
      {frosting === 'drip' && (
        <path d="M80 156 Q80 110 120 108 Q160 110 160 156 L160 162 a4 4 0 0 1 -8 0 V158 Q146 160 140 160 V170 a4 4 0 0 1 -8 0 V160 Q124 161 118 160 V166 a4 4 0 0 1 -8 0 V160 Q102 160 96 158 V172 a4 4 0 0 1 -8 0 V158 Q84 158 80 156 Z" fill={top} stroke={c.shade} strokeWidth="1.5" />
      )}
      {frosting === 'ruffle' && (
        <g fill={top} stroke={c.shade} strokeWidth="1.3">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <ellipse key={`a${i}`} cx={84 + i * 12} cy={150} rx="9" ry="12" transform={`rotate(${(i - 3) * 14} ${84 + i * 12} 150)`} />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={`b${i}`} cx={96 + i * 12} cy={132} rx="9" ry="12" transform={`rotate(${(i - 2) * 16} ${96 + i * 12} 132)`} />
          ))}
          {[0, 1, 2].map((i) => (
            <ellipse key={`c${i}`} cx={108 + i * 12} cy={116} rx="8" ry="11" transform={`rotate(${(i - 1) * 18} ${108 + i * 12} 116)`} />
          ))}
        </g>
      )}
    </g>
  );
}

function MacaronTower({ f, frosting }: { f: FlavourId; frosting: FrostingId }) {
  const c = FLAVOUR_COLOURS[f];
  const rows = [5, 4, 3, 2, 1];
  const cream = frostingFill(f);
  return (
    <g>
      {frosting === 'ruffle' && <path d={`M52 206 ${Array.from({ length: 9 }, () => 'q7.5 -10 15 0').join(' ')}`} fill="#fff" stroke="#e8dccd" strokeWidth="1.5" />}
      {rows.map((n, r) =>
        Array.from({ length: n }, (_, i) => {
          const x = 120 + (i - (n - 1) / 2) * 25;
          const y = 194 - r * 23;
          const tint = (i + r) % 2 ? c.base : c.light;
          return (
            <g key={`${r}-${i}`}>
              <ellipse cx={x} cy={y + 4} rx="13" ry="7" fill={tint} stroke={c.shade} strokeWidth="1.3" />
              <rect x={x - 11} y={y - 1.5} width="22" height="4" rx="2" fill={CREAM} />
              <ellipse cx={x} cy={y - 4} rx="13" ry="7" fill={tint} stroke={c.shade} strokeWidth="1.3" />
              <ellipse cx={x - 4} cy={y - 6} rx="4" ry="1.6" fill="#fff" opacity="0.6" />
            </g>
          );
        }),
      )}
      {frosting === 'swirl' &&
        rows.slice(0, 4).flatMap((n, r) =>
          Array.from({ length: n - 1 }, (_, i) => <Rosette key={`s${r}${i}`} x={120 + (i - (n - 2) / 2) * 25} y={183 - r * 23} r={4.5} fill={cream} stroke={c.shade} />),
        )}
      {frosting === 'smooth' && <path d="M72 200 C100 186 120 170 132 150 C144 130 132 112 120 98" fill="none" stroke={cream} strokeWidth="5" strokeLinecap="round" opacity="0.9" />}
      {frosting === 'drip' && <path d="M108 98 Q120 90 132 98 V104 a3 3 0 0 1 -6 0 V101 Q120 102 116 101 V108 a3 3 0 0 1 -6 0 Z" fill={cream} />}
    </g>
  );
}

function Tart({ f, frosting }: { f: FlavourId; frosting: FrostingId }) {
  const c = FLAVOUR_COLOURS[f];
  const cream = frostingFill(f);
  return (
    <g>
      <path d="M50 170 Q50 204 120 204 Q190 204 190 170 Z" fill={PASTRY} stroke={PASTRY_DARK} strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 56 + i * 11.6;
        return <path key={i} d={`M${x} 176 Q${x + 2} 196 ${x + 4} 198`} stroke={PASTRY_DARK} strokeOpacity="0.5" strokeWidth="1.6" fill="none" />;
      })}
      <ellipse cx="120" cy="170" rx="70" ry="15" fill={PASTRY} stroke={PASTRY_DARK} strokeWidth="2" />
      <ellipse cx="120" cy="169" rx="60" ry="11" fill={c.base} />
      <ellipse cx="104" cy="166" rx="20" ry="3" fill="#fff" opacity={frosting === 'smooth' ? 0.6 : 0.3} />
      {frosting === 'swirl' && Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return <Rosette key={i} x={120 + Math.cos(a) * 48} y={169 + Math.sin(a) * 7} r={5} fill={cream} stroke={c.shade} />;
      })}
      {frosting === 'drip' && <path d="M60 172 V180 a3.5 3.5 0 0 0 7 0 V176 Q86 180 92 180 V188 a3.5 3.5 0 0 0 7 0 V181 Q120 183 136 181 V190 a3.5 3.5 0 0 0 7 0 V180 Q166 178 172 176 V184 a3.5 3.5 0 0 0 7 0 V172 Q120 186 60 172 Z" fill={c.base} />}
      {frosting === 'ruffle' && (
        <g fill="#fff8ee" stroke="#e8d4bb" strokeWidth="1.2">
          {[[96, 166], [118, 160], [140, 166], [108, 172], [130, 172]].map(([x, y]) => (
            <path key={`${x}${y}`} d={`M${x - 9} ${y + 4} Q${x - 8} ${y - 6} ${x} ${y - 12} Q${x + 8} ${y - 6} ${x + 9} ${y + 4} Z`} />
          ))}
        </g>
      )}
    </g>
  );
}

function MilleFeuille({ f, frosting }: { f: FlavourId; frosting: FrostingId }) {
  const c = FLAVOUR_COLOURS[f];
  const pastry = (y: number) => (
    <g>
      <rect x="62" y={y} width="116" height="12" rx="3" fill={PASTRY} stroke={PASTRY_DARK} strokeWidth="1.5" />
      <path d={`M66 ${y + 5} h108 M70 ${y + 9} h100`} stroke={PASTRY_DARK} strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="6 4" />
    </g>
  );
  const cream = (y: number) => (
    <g>
      <rect x="64" y={y} width="112" height="14" fill={c.base} />
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx={70 + i * 14.3} cy={y + 7} r="6.5" fill={c.base} stroke={c.shade} strokeWidth="1" strokeOpacity="0.5" />
      ))}
    </g>
  );
  return (
    <g>
      {pastry(190)}
      {cream(176)}
      {pastry(164)}
      {cream(150)}
      {pastry(138)}
      <rect x="60" y="124" width="120" height="14" rx="3" fill={CREAM} stroke="#e8d4bb" strokeWidth="1.5" />
      {frosting === 'smooth' && <path d="M68 128 h104 M68 133 h104" stroke={c.shade} strokeWidth="1.6" strokeDasharray="2 10" opacity="0.8" />}
      {frosting === 'swirl' && [72, 88, 104, 120, 136, 152, 168].map((x) => <Rosette key={x} x={x} y={122} r={6} fill={frostingFill(f)} stroke={c.shade} />)}
      {frosting === 'drip' && <path d="M60 136 V144 a3.5 3.5 0 0 0 7 0 V137 H90 V150 a3.5 3.5 0 0 0 7 0 V137 H128 V146 a3.5 3.5 0 0 0 7 0 V137 H160 V152 a3.5 3.5 0 0 0 7 0 V137 H180 V134 H60 Z" fill={CREAM} />}
      {frosting === 'ruffle' && <path d={`M60 124 ${Array.from({ length: 8 }, () => 'q7.5 -9 15 0').join(' ')}`} fill={frostingFill(f)} stroke={c.shade} strokeWidth="1.2" />}
    </g>
  );
}

function Rosette({ x, y, r, fill, stroke }: { x: number; y: number; r: number; fill: string; stroke: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} strokeWidth="1.2" strokeOpacity="0.6" />
      <path d={`M${x - r * 0.55} ${y} a${r * 0.55} ${r * 0.55} 0 1 1 ${r * 0.55} ${r * 0.55}`} fill="none" stroke={stroke} strokeWidth="1" strokeOpacity="0.5" />
    </g>
  );
}

/* ------------------------------------------------------------ toppings (centred on 0,0) */

const SPRINKLE_COLOURS = ['#f4a6c0', '#a8dfff', '#fbe58a', '#b9dba0', '#cdb8ef', '#ff9a5c'];

export function Topping({ id }: { id: ToppingId }): ReactElement {
  switch (id) {
    case 'berries':
      return (
        <g>
          <circle cx="-5" cy="1" r="5" fill="#d6334f" />
          <circle cx="5" cy="2" r="5" fill="#4b5bb0" />
          <circle cx="0" cy="-5" r="4.6" fill="#d6334f" />
          {[[-6, -1], [4, 0], [-1, -7]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="1.3" fill="#fff" opacity="0.7" />
          ))}
        </g>
      );
    case 'cherry':
      return (
        <g>
          <path d="M0 -4 C2 -12 6 -16 10 -18" stroke="#5a8a3a" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle r="6.5" fill="#c8102e" />
          <circle cx="-2.2" cy="-2.4" r="1.8" fill="#fff" opacity="0.75" />
        </g>
      );
    case 'gold':
      return (
        <g fill="#e8c25a" stroke="#fff3c4" strokeWidth="0.8">
          <path d="M-9 -2 L-3 -8 L1 -3 L-4 2 Z" />
          <path d="M2 -6 L9 -4 L6 2 L1 0 Z" />
          <path d="M-3 3 L4 2 L2 7 L-4 7 Z" />
        </g>
      );
    case 'sprinkles':
      return (
        <g>
          {[[-8, -2, 20], [-3, 4, -40], [3, -4, 70], [8, 2, -10], [0, -1, 120], [-6, 6, 60], [6, 7, 10]].map(([x, y, a], i) => (
            <rect key={i} x={x - 3} y={y - 1} width="6" height="2.2" rx="1.1" fill={SPRINKLE_COLOURS[i % SPRINKLE_COLOURS.length]} transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </g>
      );
    case 'pearls':
      return (
        <g fill="#fdfbf6" stroke="#d8cfc0" strokeWidth="0.8">
          {[[-6, 1], [0, -4], [6, 1], [0, 5], [-2, 0]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3" />
          ))}
        </g>
      );
    case 'macarons':
      return (
        <g>
          <ellipse cy="3" rx="9" ry="4.4" fill="#a8dfff" stroke="#5f9fd0" strokeWidth="1" />
          <rect x="-7.5" y="-1.4" width="15" height="2.8" rx="1.4" fill={CREAM} />
          <ellipse cy="-3" rx="9" ry="4.4" fill="#a8dfff" stroke="#5f9fd0" strokeWidth="1" />
        </g>
      );
    case 'flowers':
      return (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 4.6} cy={Math.sin((a * Math.PI) / 180) * 4.6} r="4.2" fill="#f4a6c0" stroke="#d06a8b" strokeWidth="0.6" />
          ))}
          <circle r="2.8" fill="#fbe58a" />
        </g>
      );
    case 'shards':
      return (
        <g>
          <path d="M-8 6 L-3 -12 L2 6 Z" fill="#3d2416" />
          <path d="M1 6 L7 -8 L10 6 Z" fill="#55331f" />
          <path d="M-3 -12 L-1 -2" stroke="#8a5a3c" strokeWidth="1" />
        </g>
      );
    case 'citrus':
      return (
        <g>
          <path d="M-9 2 A9 9 0 0 1 9 2 Z" fill="#fbe58a" stroke="#e0b52a" strokeWidth="1.6" />
          <path d="M0 2 L0 -5 M0 2 L-5 -3 M0 2 L5 -3" stroke="#fff5c4" strokeWidth="1.2" />
        </g>
      );
    default:
      return (
        <g fill="#f2c66d">
          <path d={sparklePath(0, -2, 7)} />
          <path d={sparklePath(-8, 5, 3.5)} />
          <path d={sparklePath(8, 4, 3)} />
        </g>
      );
  }
}

/* ------------------------------------------------------------ the dessert */

const DUST = Array.from({ length: 34 }, (_, i) => ({ a: (i * 137.5 * Math.PI) / 180, d: Math.sqrt((i + 0.5) / 34) }));

/** Draw a dessert. `size` sets the px width/height; omit to fill its box. */
export function Dessert({ look, label, size, className }: { look: DessertLook; label?: string; size?: number; className?: string }) {
  const g = GEOMETRY[look.base];
  const Base = { layer: LayerCake, cupcake: Cupcake, macarons: MacaronTower, tart: Tart, millefeuille: MilleFeuille }[look.base];
  // only the swirl rises to a peak; the other cupcake frostings are lower and rounder
  const anchors = look.base === 'cupcake' && look.frosting !== 'swirl' ? [[120, 106] as [number, number], ...g.anchors.slice(1)] : g.anchors;
  const spots = anchors.map((p, i) => ({ p, t: look.toppings.length ? look.toppings[i % look.toppings.length] : null }));
  const s = g.surface;
  const drizzleColour = look.flavour === 'chocolate' ? CREAM : '#5a3420';
  return (
    <svg className={className} viewBox="0 0 240 240" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {/* plate */}
      <ellipse cx="120" cy="208" rx="96" ry="15" fill="#e9eef5" stroke="#b9c6d6" strokeWidth="1.5" />
      <ellipse cx="120" cy="206" rx="78" ry="10" fill="#f7f9fc" />
      <Base f={look.flavour} frosting={look.frosting} />
      {look.finish === 'drizzle' && (
        <path
          d={`M${s.cx - s.rx} ${s.cy - 2} Q${s.cx - s.rx + s.rx / 6} ${s.cy + s.ry * 0.9 + 3} ${s.cx - s.rx + s.rx / 3} ${s.cy} ${Array.from({ length: 5 }, (_, i) => `T${s.cx - s.rx + ((i + 2) * s.rx) / 3} ${s.cy}`).join(' ')}`}
          fill="none"
          stroke={drizzleColour}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
        />
      )}
      {spots.map(({ p, t }, i) =>
        t ? (
          <g key={i} transform={`translate(${p[0]} ${p[1]}) scale(${i === 0 && look.base !== 'cupcake' && look.base !== 'macarons' ? 1 : 1.05})`}>
            <Topping id={t} />
          </g>
        ) : null,
      )}
      {look.finish === 'dusting' && (
        <g fill="#fff" opacity="0.85">
          {DUST.map((d, i) => (
            <circle key={i} cx={s.cx + Math.cos(d.a) * d.d * s.rx} cy={s.cy - 4 + Math.sin(d.a) * d.d * (s.ry + 4)} r={0.9 + (i % 3) * 0.35} />
          ))}
        </g>
      )}
    </svg>
  );
}
