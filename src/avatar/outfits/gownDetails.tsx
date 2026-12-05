import { useId } from 'react';
import { DIAMOND, DIAMOND_EDGE, HEART_RED, diamondPath, heartPath } from '../gems';
import { sparklePath, type GownStyle } from '../parts';

/*
 * The three gown details each have their own zone, so all three together stay
 * elegant and none hides another:
 *   Print     – the bodice and skirt fabric (kept clear of the neckline, waist and hem)
 *   Diamonds  – a jewelled band along the neckline and the waist
 *   Sparkle   – only along the hem edge
 */

type Pt = readonly [number, number];

/** Points along a quadratic curve (t from a to b), for jewels that follow a seam. */
export function along(p0: Pt, c: Pt, p1: Pt, n: number, a = 0.08, b = 0.92): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1);
    const u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]] as Pt;
  });
}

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

/** "Sparkle hem": glints and tiny dots only along the hem edge. */
export function HemSparkles({ on, points }: { on: boolean; points: readonly Pt[] }) {
  if (!on) return null;
  return (
    <g fill="#FFF6DC" data-detail="sparkle-hem">
      {points.map(([x, y], i) => (
        <path key={i} d={sparklePath(x, y - 0.5, i % 2 ? 2.2 : 3.2)} />
      ))}
      {points.slice(1).map(([x, y], i) => (
        <circle key={`d${i}`} cx={(x + points[i][0]) / 2} cy={(y + points[i][1]) / 2 - 0.5} r="0.8" fillOpacity="0.85" />
      ))}
    </g>
  );
}

/**
 * "Hearts & diamonds" print: a light, airy ❤️/💎 motif on the fabric itself,
 * inset from the shape's top (neckline) and bottom (waist/hem) so the jewels
 * and the hem sparkle keep their own space.
 */
export function GownPrint({ on, shapes, top = 0, bottom = 0 }: { on: boolean; shapes: readonly string[]; top?: number; bottom?: number }) {
  const id = `print${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (!on) return null;
  return (
    <g data-detail="hearts-diamonds-print">
      <defs>
        <pattern id={id} width="17" height="17" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
          <path d={heartPath(4, 4.4, 1.45)} fill={HEART_RED} fillOpacity="0.8" />
          <path d={diamondPath(12.5, 12.6, 1.7)} fill={DIAMOND} fillOpacity="0.9" stroke={DIAMOND_EDGE} strokeWidth="0.3" />
        </pattern>
        {shapes.map((d, i) => (
          <clipPath key={i} id={`${id}c${i}`}>
            <path d={d} transform={`translate(0 ${-bottom})`} />
          </clipPath>
        ))}
      </defs>
      {shapes.map((d, i) => (
        <g key={d} clipPath={`url(#${id}c${i})`}>
          <path d={d} transform={top ? `translate(0 ${top})` : undefined} fill={`url(#${id})`} />
        </g>
      ))}
    </g>
  );
}

/** "Diamonds": a jewelled band – small round brilliants along the neckline and the waist (light SVG: one style, a few glints). */
export function JewelBand({ on, neck, waist }: { on: boolean; neck: readonly Pt[]; waist: readonly Pt[] }) {
  if (!on) return null;
  const r = (x: number) => Math.round(x * 10) / 10;
  const jewels = [...neck.map(([x, y], i) => [x, y, i % 2 ? 1.2 : 1.55] as const), ...waist.map(([x, y], i) => [x, y, i % 2 ? 1.35 : 1.75] as const)];
  return (
    <g data-detail="diamond-band">
      <g fill={DIAMOND} stroke={DIAMOND_EDGE} strokeWidth="0.4">
        {jewels.map(([x, y, s], i) => (
          <circle key={i} cx={r(x)} cy={r(y)} r={s} />
        ))}
      </g>
      <g fill="#fff">
        {jewels.map(([x, y, s], i) => (i % 3 === 0 ? <circle key={i} cx={r(x - s * 0.35)} cy={r(y - s * 0.35)} r={r(s * 0.38)} /> : null))}
      </g>
    </g>
  );
}
