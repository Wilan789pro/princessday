import { useId } from 'react';
import { Brilliant, DIAMOND, DIAMOND_EDGE, HEART_RED, diamondPath, heartPath } from '../gems';
import { sparklePath, type GownStyle } from '../parts';

/** Little stars scattered over a skirt (the Midnight colourway). Points are per silhouette. */
export function SkirtStars({ gown, points }: { gown: GownStyle; points: readonly (readonly [number, number, number])[] }) {
  if (!gown.stars) return null;
  return (
    <g fill={gown.trim} fillOpacity="0.9">
      {points.map(([x, y, r], i) => (
        <path key={i} d={sparklePath(x, y, r * 2)} />
      ))}
    </g>
  );
}

/** "Sparkle hem": a few glints along the hem line. */
export function HemSparkles({ on, points }: { on: boolean; points: readonly (readonly [number, number])[] }) {
  if (!on) return null;
  return (
    <g fill="#FFF6DC" data-detail="sparkle-hem">
      {points.map(([x, y], i) => (
        <path key={i} d={sparklePath(x, y, i % 2 ? 2.6 : 3.6)} />
      ))}
    </g>
  );
}

/**
 * "Hearts & diamonds" print: a tiny repeating ❤️/💎 motif laid over the given
 * shapes (skirt, bodice or top), drawn with an SVG pattern.
 */
export function GownPrint({ on, shapes }: { on: boolean; shapes: readonly string[] }) {
  const id = `print${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (!on) return null;
  return (
    <g data-detail="hearts-diamonds-print">
      <defs>
        <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
          <path d={heartPath(3.2, 3.4, 1.7)} fill={HEART_RED} fillOpacity="0.9" />
          <path d={diamondPath(9.2, 9.2, 2)} fill={DIAMOND} stroke={DIAMOND_EDGE} strokeWidth="0.3" />
          <path d="M8.6 8.4 L9 8" stroke="#fff" strokeWidth="0.35" strokeLinecap="round" />
        </pattern>
      </defs>
      {shapes.map((d) => (
        <path key={d} d={d} fill={`url(#${id})`} />
      ))}
    </g>
  );
}

/** "Diamond hem": little brilliant-cut diamonds along the hem line. */
export function HemDiamonds({ on, points }: { on: boolean; points: readonly (readonly [number, number])[] }) {
  if (!on) return null;
  return (
    <g data-detail="diamond-hem">
      {points.map(([x, y], i) => (
        <Brilliant key={i} x={x} y={y - 1} r={i % 2 ? 2.2 : 2.8} glint={i % 2 === 0} />
      ))}
    </g>
  );
}
