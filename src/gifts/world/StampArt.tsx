import type { ReactElement } from 'react';
import { FONTS } from '../shared/canvas';
import { stampDate, stampLines, stampLook, type Motif, type Shape } from './passport';

const poly = (n: number, r: number, rot = 0) =>
  `M${Array.from({ length: n }, (_, i) => {
    const a = rot + (i * Math.PI * 2) / n;
    return `${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`;
  }).join(' L')} Z`;

function scallop(r: number, bumps = 18): string {
  const pts = Array.from({ length: bumps }, (_, i) => (i * Math.PI * 2) / bumps);
  const p = (a: number, rr: number) => `${(60 + Math.cos(a) * rr).toFixed(1)} ${(60 + Math.sin(a) * rr).toFixed(1)}`;
  return `M${p(0, r)} ${pts.map((a, i) => `Q${p(a + Math.PI / bumps, r + 6)} ${p(pts[(i + 1) % bumps] || Math.PI * 2, r)}`).join(' ')} Z`;
}

/** Outer and inner outline of each stamp shape (viewBox 0 0 120 120). */
const OUTLINE: Record<Shape, [string, string]> = {
  circle: ['M60 6 a54 54 0 1 0 0.01 0 Z', 'M60 13 a47 47 0 1 0 0.01 0 Z'],
  rect: ['M16 20 H104 a8 8 0 0 1 8 8 V92 a8 8 0 0 1 -8 8 H16 a8 8 0 0 1 -8 -8 V28 a8 8 0 0 1 8 -8 Z', 'M18 26 H102 a4 4 0 0 1 4 4 V90 a4 4 0 0 1 -4 4 H18 a4 4 0 0 1 -4 -4 V30 a4 4 0 0 1 4 -4 Z'],
  oval: ['M4 60 a56 44 0 1 0 112 0 a56 44 0 1 0 -112 0 Z', 'M11 60 a49 37 0 1 0 98 0 a49 37 0 1 0 -98 0 Z'],
  octagon: [poly(8, 56, Math.PI / 8), poly(8, 49, Math.PI / 8)],
  scallop: [scallop(48), 'M60 18 a42 42 0 1 0 0.01 0 Z'],
  hexagon: [poly(6, 57), poly(6, 50)],
  shield: ['M14 14 H106 V60 Q106 98 60 112 Q14 98 14 60 Z', 'M21 21 H99 V60 Q99 92 60 105 Q21 92 21 60 Z'],
};

/** Simple, generic travel motifs centred on 0,0 (about 24 units). */
export function MotifIcon({ id, ink }: { id: Motif; ink: string }): ReactElement {
  const line = { fill: 'none', stroke: ink, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (id) {
    case 'plane':
      return (
        <g fill={ink}>
          <path d="M-12 0 Q-12 -2 -9 -2 L10 -2 Q13 0 10 2 L-9 2 Q-12 2 -12 0 Z" />
          <path d="M-2 -2 L4 -11 L7 -11 L4 -2 Z M-2 2 L4 11 L7 11 L4 2 Z M-10 -2 L-12 -7 L-9 -7 L-6 -2 Z" />
        </g>
      );
    case 'star':
      return <path d="M0 -11 L3 -3.5 L11 -3.4 L4.8 1.6 L7 9.5 L0 5 L-7 9.5 L-4.8 1.6 L-11 -3.4 L-3 -3.5 Z" fill={ink} />;
    case 'sun':
      return (
        <g>
          <circle r="5" fill={ink} />
          <g {...line}>
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * Math.PI) / 4;
              return <path key={i} d={`M${(Math.cos(a) * 8).toFixed(1)} ${(Math.sin(a) * 8).toFixed(1)} L${(Math.cos(a) * 11.5).toFixed(1)} ${(Math.sin(a) * 11.5).toFixed(1)}`} />;
            })}
          </g>
        </g>
      );
    case 'mountain':
      return (
        <g>
          <path d="M-12 8 L-3 -8 L2 0 L5 -4 L12 8 Z" fill={ink} />
          <path d="M-5.6 -3.4 L-3 -8 L-0.6 -3.8 L-2 -2.4 L-3.4 -3.6 Z" fill="#fff" opacity="0.85" />
        </g>
      );
    case 'wave':
      return <path d="M-12 -3 q3 -4 6 0 t6 0 t6 0 t6 0 M-12 4 q3 -4 6 0 t6 0 t6 0 t6 0" {...line} />;
    case 'compass':
      return (
        <g>
          <circle r="10" {...line} />
          <path d="M0 -8 L3 0 L0 8 L-3 0 Z" fill={ink} />
          <circle r="1.4" fill="#fff" />
        </g>
      );
    case 'palm':
      return (
        <g>
          <path d="M1 11 Q-1 2 1 -5" {...line} strokeWidth={2.4} />
          <path d="M1 -5 Q-6 -10 -12 -4 Q-6 -7 1 -5 Q-3 -1 -8 4 Q-1 -1 1 -5 Q6 -11 12 -5 Q6 -7 1 -5 Q5 -1 9 4 Q3 -1 1 -5 Z" fill={ink} />
        </g>
      );
    case 'crown':
      return <path d="M-10 7 L-11 -6 L-5 0 L0 -9 L5 0 L11 -6 L10 7 Z" fill={ink} />;
    case 'bird':
      return <path d="M-12 -1 Q-6 -8 0 1 Q6 -8 12 -1 M-4 6 Q-1 2 2 6 Q5 2 8 6" {...line} />;
    case 'ship':
      return (
        <g>
          <path d="M-12 3 H12 L8 9 H-8 Z" fill={ink} />
          <path d="M0 3 V-11" {...line} />
          <path d="M1 -10 L10 1 H1 Z M-1 -7 L-8 1 H-1 Z" fill={ink} />
        </g>
      );
    case 'flower':
      return (
        <g fill={ink}>
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
            return <circle key={i} cx={(Math.cos(a) * 6).toFixed(1)} cy={(Math.sin(a) * 6).toFixed(1)} r="4.6" />;
          })}
          <circle r="3" fill="#fff" />
        </g>
      );
    case 'globe':
      return (
        <g {...line} strokeWidth={1.8}>
          <circle r="10.5" />
          <ellipse rx="4.5" ry="10.5" />
          <path d="M-10.5 0 H10.5 M-9 -5.5 H9 M-9 5.5 H9" />
        </g>
      );
    case 'heart':
      return <path d="M0 10 C-14 1 -11 -11 -3 -8 Q-1 -7 0 -4 Q1 -7 3 -8 C11 -11 14 1 0 10 Z" fill={ink} />;
    case 'moon':
      return <path d="M4 -11 A11 11 0 1 0 11 5 A9 9 0 1 1 4 -11 Z" fill={ink} />;
  }
}

/** One original passport stamp: its shape, ink, motif and tilt come from the country code. */
export function StampArt({ code, name, at, className, label }: { code: string; name: string; at: string; className?: string; label?: string }) {
  const look = stampLook(code);
  const [outer, inner] = OUTLINE[look.shape];
  const { lines, size } = stampLines(name);
  const nameY = lines.length > 1 ? 66 : 71;
  return (
    <svg className={className} viewBox="0 0 120 120" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <g transform={`rotate(${look.tilt} 60 60)`} opacity="0.9">
        <path d={outer} fill="none" stroke={look.ink} strokeWidth="3.2" />
        <path d={inner} fill="none" stroke={look.ink} strokeWidth="1.1" strokeDasharray={look.shape === 'circle' || look.shape === 'oval' ? '3 2' : undefined} />
        <g transform="translate(60 42)">
          <MotifIcon id={look.motif} ink={look.ink} />
        </g>
        <text textAnchor="middle" fontFamily={FONTS.sans} fontWeight="800" fontSize={size.toFixed(1)} letterSpacing="0.4" fill={look.ink}>
          {lines.map((l, i) => (
            <tspan key={i} x="60" y={nameY + i * (size + 1.5)}>
              {l}
            </tspan>
          ))}
        </text>
        <text x="60" y="89" textAnchor="middle" fontFamily={FONTS.mono} fontWeight="600" fontSize="7.4" letterSpacing="0.6" fill={look.ink}>
          {stampDate(at)}
        </text>
      </g>
    </svg>
  );
}
