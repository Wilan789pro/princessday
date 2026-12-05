import type { ReactElement } from 'react';
import { sparklePath } from '../../avatar/parts';
import { FONTS } from '../shared/canvas';
import { BEAD_HEX, CORD_HEX, type Bead, type Bracelet, type CharmId } from './bracelet';
import { Glow } from '../../components/Glow';

/** Her dragon's colours, for the dragon charm (her saved dragon, if hatched). */
export interface CharmDragon {
  base: string;
  shade: string;
  belly: string;
}
const LILAC_DRAGON: CharmDragon = { base: '#c9a8f4', shade: '#b79cf0', belly: '#efe4ff' };

/** Little charms (centred on 0,0, about 18 units). Original art: plain lettering, no logos. */
export function CharmIcon({ id, dragon = LILAC_DRAGON }: { id: CharmId; dragon?: CharmDragon }): ReactElement {
  const s = { stroke: '#8a6a2a', strokeWidth: 1, strokeLinejoin: 'round' as const };
  const gold = '#f2c66d';
  switch (id) {
    case 'heart':
      return <path d="M0 8 C-11 0 -8 -9 -2.4 -6.4 Q-1 -5.6 0 -3 Q1 -5.6 2.4 -6.4 C8 -9 11 0 0 8 Z" fill="#e0475b" {...s} />;
    case 'diamond':
      // a brilliant-cut diamond: table, crown facets and a pavilion point
      return (
        <g>
          <path d="M-9 -2.5 L-5 -7.5 L5 -7.5 L9 -2.5 L0 9 Z" fill="#e3f2ff" stroke="#6f8fbf" strokeWidth="1" strokeLinejoin="round" />
          <path d="M-9 -2.5 L9 -2.5 M-5 -7.5 L-2.5 -2.5 L0 9 M5 -7.5 L2.5 -2.5 L0 9 M-2.5 -2.5 L0 -7.5 L2.5 -2.5" fill="none" stroke="#8fb0de" strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M-7 -2.5 L-4.2 -6.4 L-2.6 -2.5 Z" fill="#ffffff" opacity="0.9" />
        </g>
      );
    case 'star':
      return <path d="M0 -9 L2.6 -2.9 L9 -2.7 L4 1.3 L5.8 7.7 L0 4.1 L-5.8 7.7 L-4 1.3 L-9 -2.7 L-2.6 -2.9 Z" fill={gold} {...s} />;
    case '1d':
      return (
        <g>
          <rect x="-9" y="-7.5" width="18" height="15" rx="3.4" fill="#fdfbf6" {...s} />
          <text y="3.6" textAnchor="middle" fontFamily={FONTS.sans} fontWeight="800" fontSize="10" letterSpacing="-0.4" fill="#1f2a55">
            1D
          </text>
        </g>
      );
    case '25':
      return (
        <g>
          <circle r="9" fill={gold} {...s} />
          <circle r="6.8" fill="none" stroke="#fff3c4" strokeOpacity="0.7" strokeWidth="0.8" />
          <text y="3.4" textAnchor="middle" fontFamily={FONTS.serif} fontWeight="700" fontSize="9.5" fill="#4a3210">
            25
          </text>
        </g>
      );
    case 'lantern':
      return (
        <g {...s} stroke="#8a4a1a">
          <Glow r={11} colour="#ffcf7a" strength={0.6} />
          <path d="M-5.4 -7 Q0 -9.4 5.4 -7 L7 5 Q0 8 -7 5 Z" fill="#ffb85a" />
          <path d="M-2.6 -8 L-3.2 6.4 M2.6 -8 L3.2 6.4" fill="none" strokeOpacity="0.5" />
          <ellipse cy="3" rx="1.6" ry="2.4" fill="#fff3c4" stroke="none" />
        </g>
      );
    case 'sunglasses':
      return (
        <g {...s} stroke="#1a1420">
          <path d="M-9.4 -3 H9.4" strokeWidth="1.4" />
          <path d="M-9 -3 H-1.4 Q-1.4 4.6 -5.4 4.6 Q-9 4.6 -9 -3 Z M1.4 -3 H9 Q9 4.6 5.4 4.6 Q1.4 4.6 1.4 -3 Z" fill="#2a2440" />
          <path d="M-7.4 -1.4 L-5.4 -1.4 M3 -1.4 L5 -1.4" stroke="#bfe3ff" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      );
    case 'mic':
      return (
        <g {...s} stroke="#4a4458">
          <path d="M-1.8 1.6 L-3 9 H3 L1.8 1.6 Z" fill="#3a3448" />
          <circle cy="-3.4" r="5.6" fill="#c8d0dc" />
          <path d="M-4 -5 H4 M-4.6 -2.4 H4.6 M-2 -8 V1 M2 -8 V1" stroke="#8a90a0" strokeWidth="0.7" />
        </g>
      );
    case 'cake':
      return (
        <g {...s}>
          <rect x="-8.6" y="1" width="17.2" height="7" rx="1.6" fill="#f4a6c0" />
          <rect x="-6" y="-4.4" width="12" height="5.8" rx="1.4" fill="#fff3e6" />
          <path d="M-8.6 3 Q-6 5 -4 3 Q-2 5 0 3 Q2 5 4 3 Q6 5 8.6 3" fill="none" stroke="#fff3e6" strokeWidth="1.2" />
          <path d="M0 -4.4 V-8" stroke="#8fc8ff" strokeWidth="1.6" />
          <ellipse cy="-9.6" rx="1.3" ry="1.9" fill="#ffbf5c" stroke="none" />
        </g>
      );
    case 'crown':
      return <path d="M-8 5 L-9 -5 L-4 -1 L0 -8 L4 -1 L9 -5 L8 5 Z" fill={gold} {...s} />;
    case 'note':
      return <path d="M-3.4 6 a3 2.6 0 1 1 1.4 -2.2 V-7 L6 -8.6 V3.4 a3 2.6 0 1 1 -1.4 -2.2 V-4.4 L-2 -3.2 V6 Z" fill="#8fc8ff" {...s} />;
    case 'dragon':
      return (
        <g {...s}>
          <path d="M-6 -2 L-10 -7 L-4 -5 Z M6 -2 L10 -7 L4 -5 Z" fill={dragon.shade} />
          <circle r="6.6" fill={dragon.base} />
          <ellipse cy="3.2" rx="3.4" ry="2.4" fill={dragon.belly} stroke="none" />
          <path d="M-3 -6 L-2 -9 L-0.6 -6 M3 -6 L2 -9 L0.6 -6" fill="#f2c66d" />
          <circle cx="-2.4" cy="-0.6" r="1.1" fill="#2a1840" stroke="none" />
          <circle cx="2.4" cy="-0.6" r="1.1" fill="#2a1840" stroke="none" />
          <path d="M-1.6 2.6 Q0 3.6 1.6 2.6" fill="none" stroke="#2a1840" />
        </g>
      );
  }
}

/** One bead centred on 0,0 (letter cubes ~18 units, round beads ~16). */
export function BeadArt({ bead, r = 8, dragon }: { bead: Bead; r?: number; dragon?: CharmDragon }): ReactElement {
  if (bead.k === 'colour') {
    return (
      <g>
        <circle r={r} fill={BEAD_HEX[bead.c]} stroke="rgba(0,0,0,0.25)" strokeWidth="0.8" />
        <circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.3} fill="#fff" opacity="0.55" />
      </g>
    );
  }
  if (bead.k === 'charm') {
    return (
      <g>
        <circle r={r * 0.38} fill="none" stroke="#d9a943" strokeWidth="1.6" />
        <g transform={`translate(0 ${r * 0.95}) scale(${r / 9})`}>
          <CharmIcon id={bead.id} dragon={dragon} />
        </g>
      </g>
    );
  }
  const s = r * 1.15;
  return (
    <g>
      <rect x={-s} y={-s} width={s * 2} height={s * 2} rx={s * 0.35} fill="#fdfbf6" stroke="rgba(0,0,0,0.25)" strokeWidth="0.8" />
      {bead.v === '★' ? (
        <path d={sparklePath(0, 0, s * 0.7)} fill="#e1b04f" />
      ) : bead.v === '♥' ? (
        <path transform={`scale(${s / 12})`} d="M0 8 C-12 0 -9 -10 -2.6 -7 Q-1 -6 0 -3.4 Q1 -6 2.6 -7 C9 -10 12 0 0 8 Z" fill="#e0475b" />
      ) : (
        <text y={s * 0.42} textAnchor="middle" fontFamily={FONTS.sans} fontWeight="800" fontSize={(s * 1.2).toFixed(1)} fill="#2a2430">
          {bead.v}
        </text>
      )}
    </g>
  );
}

/** Positions around an oval loop, starting at the front (bottom centre) and going round. */
export function beadSpots(n: number, cx = 150, cy = 100, rx = 120, ry = 70): { x: number; y: number; front: boolean }[] {
  if (!n) return [];
  const span = Math.min(Math.PI * 2, n * 0.21);
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 - span / 2 + (n === 1 ? span / 2 : (i * span) / (n - 1 || 1));
    return { x: cx - Math.cos(a) * rx, y: cy + Math.sin(a) * ry, front: Math.sin(a) > -0.2 };
  });
}

/** A bracelet laid on velvet (viewBox 0 0 300 200), the selected bead ringed. */
export function BraceletArt({ bracelet, selected = -1, label, dragon }: { bracelet: Bracelet; selected?: number; label?: string; dragon?: CharmDragon }) {
  const spots = beadSpots(bracelet.beads.length);
  const r = bracelet.beads.length > 22 ? 8 : 9.5;
  const order = spots.map((p, i) => ({ p, i })).sort((a, b) => a.p.y - b.p.y);
  return (
    <svg viewBox="0 0 300 200" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <ellipse cx="150" cy="100" rx="120" ry="70" fill="none" stroke={CORD_HEX[bracelet.cord]} strokeWidth="2.6" />
      <ellipse cx="150" cy="102" rx="120" ry="70" fill="none" stroke="#000" strokeOpacity="0.15" strokeWidth="2" />
      {/* the knot at the back */}
      <path d="M144 28 q6 -8 12 0 q-6 6 -12 0 Z M150 30 l-6 12 M150 30 l6 12" fill={CORD_HEX[bracelet.cord]} stroke={CORD_HEX[bracelet.cord]} strokeWidth="1.6" />
      {order.map(({ p, i }) => (
        <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`} opacity={p.front ? 1 : 0.85}>
          <BeadArt bead={bracelet.beads[i]} r={r} dragon={dragon} />
          {i === selected && <circle r={r * 1.7} fill="none" stroke="#bfe3ff" strokeWidth="2" strokeDasharray="3 2" />}
        </g>
      ))}
    </svg>
  );
}
