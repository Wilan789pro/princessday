import type { ReactElement } from 'react';

/**
 * Soft, irregular ripple arcs on water, drifting gently (still under reduced motion).
 * Shared by the Flight's lake and the Lanterns' water.
 */
export function Ripples({ at, spread = 1, colour = '#fff3c4' }: { at: readonly [number, number]; spread?: number; colour?: string }): ReactElement {
  const arcs = [
    [-26, 0, 22, 0.55],
    [10, 5, 30, 0.45],
    [-40, 12, 18, 0.35],
    [26, 16, 24, 0.32],
    [-8, 22, 36, 0.26],
    [44, 27, 16, 0.2],
  ] as const;
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${spread} 1)`} aria-hidden="true">
      {arcs.map(([x, y, w, o], i) => (
        <path
          key={i}
          className="fx-ripple"
          style={{ animationDelay: `${(-i * 0.9).toFixed(1)}s` }}
          d={`M${x - w / 2} ${y} q${(w * 0.25).toFixed(1)} -2.2 ${(w * 0.5).toFixed(1)} -0.6 t${(w * 0.5).toFixed(1)} 0.4`}
          fill="none"
          stroke={colour}
          strokeWidth={1.6 - i * 0.12}
          strokeLinecap="round"
          opacity={o}
        />
      ))}
    </g>
  );
}
