import type { ReactElement } from 'react';
import { sparklePath } from '../../avatar/parts';
import { FONTS } from '../shared/canvas';
import { BEAD_HEX, CORD_HEX, type Bead, type Bracelet, type CharmId } from './bracelet';

/** Little charms (centred on 0,0, about 18 units). */
export function CharmIcon({ id }: { id: CharmId }): ReactElement {
  const s = { stroke: '#8a6a2a', strokeWidth: 1, strokeLinejoin: 'round' as const };
  const gold = '#f2c66d';
  switch (id) {
    case 'heart':
      return <path d="M0 8 C-11 0 -8 -9 -2.4 -6.4 Q-1 -5.6 0 -3 Q1 -5.6 2.4 -6.4 C8 -9 11 0 0 8 Z" fill="#e0475b" {...s} />;
    case 'star':
      return <path d="M0 -9 L2.6 -2.9 L9 -2.7 L4 1.3 L5.8 7.7 L0 4.1 L-5.8 7.7 L-4 1.3 L-9 -2.7 L-2.6 -2.9 Z" fill={gold} {...s} />;
    case 'moon':
      return <path d="M3 -9 A9 9 0 1 0 9 3.6 A7 7 0 1 1 3 -9 Z" fill="#fff3c4" {...s} />;
    case 'crown':
      return <path d="M-8 5 L-9 -5 L-4 -1 L0 -8 L4 -1 L9 -5 L8 5 Z" fill={gold} {...s} />;
    case 'butterfly':
      return (
        <g {...s}>
          <path d="M0 0 C-4 -10 -11 -8 -9 -2 C-11 2 -6 8 0 2 Z" fill="#c9a8f4" />
          <path d="M0 0 C4 -10 11 -8 9 -2 C11 2 6 8 0 2 Z" fill="#c9a8f4" />
          <path d="M0 -4 V5" stroke="#3a2a40" strokeWidth="1.6" />
        </g>
      );
    case 'note':
      return <path d="M-3.4 6 a3 2.6 0 1 1 1.4 -2.2 V-7 L6 -8.6 V3.4 a3 2.6 0 1 1 -1.4 -2.2 V-4.4 L-2 -3.2 V6 Z" fill="#8fc8ff" {...s} />;
    case 'plane':
      return (
        <g fill="#cfe6ff" {...s}>
          <path d="M-9 0 Q-9 -1.8 -6.6 -1.8 L6.4 -1.8 Q9.4 0 6.4 1.8 L-6.6 1.8 Q-9 1.8 -9 0 Z" />
          <path d="M-2 -1.8 L2 -8 L4.4 -8 L2.6 -1.8 Z M-2 1.8 L2 8 L4.4 8 L2.6 1.8 Z" />
        </g>
      );
    case 'dragon':
      return (
        <g {...s}>
          <path d="M-6 -2 L-10 -7 L-4 -5 Z M6 -2 L10 -7 L4 -5 Z" fill="#b79cf0" />
          <circle r="6.6" fill="#c9a8f4" />
          <path d="M-3 -6 L-2 -9 L-0.6 -6 M3 -6 L2 -9 L0.6 -6" fill="#f2c66d" />
          <circle cx="-2.4" cy="-0.6" r="1.1" fill="#2a1840" stroke="none" />
          <circle cx="2.4" cy="-0.6" r="1.1" fill="#2a1840" stroke="none" />
          <path d="M-1.6 2.6 Q0 3.6 1.6 2.6" fill="none" stroke="#2a1840" />
        </g>
      );
  }
}

/** One bead centred on 0,0 (letter cubes ~18 units, round beads ~16). */
export function BeadArt({ bead, r = 8 }: { bead: Bead; r?: number }): ReactElement {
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
          <CharmIcon id={bead.id} />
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
export function BraceletArt({ bracelet, selected = -1, label }: { bracelet: Bracelet; selected?: number; label?: string }) {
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
          <BeadArt bead={bracelet.beads[i]} r={r} />
          {i === selected && <circle r={r * 1.7} fill="none" stroke="#bfe3ff" strokeWidth="2" strokeDasharray="3 2" />}
        </g>
      ))}
    </svg>
  );
}
