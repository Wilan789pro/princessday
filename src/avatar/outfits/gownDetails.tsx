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
