import { GOLD_DEEP, sparklePath } from './parts';
import { GEMS } from './palette';

/*
 * Her signature hearts and diamonds, shared by crowns, earrings, the pendant,
 * the gown print and the cheek gem. Original art.
 */

export const DIAMOND = GEMS.diamond.colour;
export const DIAMOND_EDGE = '#8FB6DE';
export const HEART_RED = '#E0345C';

/** A heart centred on (x, y), about 2·s wide. */
export function heartPath(x: number, y: number, s: number): string {
  return `M${x} ${y + s * 0.9} C${x - s * 1.25} ${y + s * 0.05} ${x - s * 1.05} ${y - s * 1.05} ${x} ${y - s * 0.45} C${x + s * 1.05} ${y - s * 1.05} ${x + s * 1.25} ${y + s * 0.05} ${x} ${y + s * 0.9} Z`;
}

/** A diamond (rhombus) centred on (x, y), height 2·s. */
export function diamondPath(x: number, y: number, s: number): string {
  return `M${x} ${y - s} L${x + s * 0.72} ${y} L${x} ${y + s} L${x - s * 0.72} ${y} Z`;
}

/** A brilliant-cut diamond seen from above: octagon girdle, table, facets and a sparkle. */
export function Brilliant({ x, y, r, glint = true }: { x: number; y: number; r: number; glint?: boolean }) {
  const pts = (k: number) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (Math.PI / 4) * i + Math.PI / 8;
      return `${(x + Math.cos(a) * r * k).toFixed(2)},${(y + Math.sin(a) * r * k).toFixed(2)}`;
    }).join(' ');
  return (
    <g data-gem="brilliant">
      <polygon points={pts(1)} fill={DIAMOND} stroke={DIAMOND_EDGE} strokeWidth={Math.max(0.3, r * 0.12)} strokeLinejoin="round" />
      <polygon points={pts(0.5)} fill="#FFFFFF" fillOpacity="0.85" stroke={DIAMOND_EDGE} strokeOpacity="0.7" strokeWidth={Math.max(0.2, r * 0.07)} />
      {/* facet lines only where they can be seen (small stones stay light on markup) */}
      {r >= 2.5 && (
      <path
        d={Array.from({ length: 8 }, (_, i) => {
          const a = (Math.PI / 4) * i + Math.PI / 8;
          return `M${(x + Math.cos(a) * r * 0.5).toFixed(2)} ${(y + Math.sin(a) * r * 0.5).toFixed(2)} L${(x + Math.cos(a) * r).toFixed(2)} ${(y + Math.sin(a) * r).toFixed(2)}`;
        }).join(' ')}
        stroke={DIAMOND_EDGE}
        strokeOpacity="0.6"
        strokeWidth={Math.max(0.2, r * 0.06)}
      />
      )}
      <path d={`M${x - r * 0.5} ${y - r * 0.1} L${x - r * 0.1} ${y - r * 0.5}`} stroke="#FFFFFF" strokeWidth={Math.max(0.25, r * 0.12)} strokeLinecap="round" />
      {glint && <path d={sparklePath(x + r * 0.55, y - r * 0.55, r * 0.95)} fill="#FFFFFF" />}
    </g>
  );
}

/** A crown or earring gem: a brilliant when the gem is Diamond, otherwise a round cabochon with a highlight. */
export function Gem({ cx, cy, r, gem, edge = false }: { cx: number; cy: number; r: number; gem: string; edge?: boolean }) {
  if (gem.toUpperCase() === DIAMOND.toUpperCase()) return <Brilliant x={cx} y={cy} r={r * 1.1} />;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={gem} stroke={edge ? GOLD_DEEP : undefined} strokeWidth={edge ? Math.max(0.5, r * 0.2) : undefined} />
      <circle cx={cx - r * 0.35} cy={cy - r * 0.35} r={Math.max(0.4, r * 0.3)} fill="#fff" fillOpacity="0.85" />
    </g>
  );
}

/** A faceted heart gem with a highlight. */
export function HeartGem({ x, y, s, fill = HEART_RED, edge = GOLD_DEEP }: { x: number; y: number; s: number; fill?: string; edge?: string }) {
  return (
    <g data-gem="heart">
      <path d={heartPath(x, y, s)} fill={fill} stroke={edge} strokeWidth={Math.max(0.4, s * 0.12)} strokeLinejoin="round" />
      <path d={`M${x} ${y - s * 0.3} L${x} ${y + s * 0.75}`} stroke="#000" strokeOpacity="0.12" strokeWidth={Math.max(0.3, s * 0.1)} />
      <ellipse cx={x - s * 0.45} cy={y - s * 0.3} rx={s * 0.22} ry={s * 0.14} transform={`rotate(-35 ${x - s * 0.45} ${y - s * 0.3})`} fill="#fff" fillOpacity="0.75" />
    </g>
  );
}
