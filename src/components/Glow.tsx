import { useId, type CSSProperties } from 'react';

/**
 * A soft glow that renders the same everywhere: a radial gradient fading to a
 * fully transparent edge (never a flat semi-transparent disc, which reads as a
 * hard grey circle – especially when a browser's own dark mode recolours it).
 * The colour may be a CSS variable (it is set through style).
 */
export function Glow({ cx = 0, cy = 0, r, colour, strength = 0.5, className, style }: { cx?: number; cy?: number; r: number; colour: string; strength?: number; className?: string; style?: CSSProperties }) {
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <g className={className} style={style} data-glow="">
      <defs>
        <GlowGradient id={id} colour={colour} strength={strength} />
      </defs>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
    </g>
  );
}

/** The gradient alone, to share one definition between many glows of the same colour. */
export function GlowGradient({ id, colour, strength = 0.5 }: { id: string; colour: string; strength?: number }) {
  return (
    <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" style={{ stopColor: colour, stopOpacity: strength }} />
      <stop offset="0.45" style={{ stopColor: colour, stopOpacity: strength * 0.4 }} />
      <stop offset="1" style={{ stopColor: colour, stopOpacity: 0 }} />
    </radialGradient>
  );
}
