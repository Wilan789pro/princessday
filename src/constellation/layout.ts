/**
 * Where the 25 stars sit. Coordinates are in a 100 × 156 box that keeps its
 * aspect ratio, so 1 unit = (sky width / 100) px in both directions. Five
 * clusters (one per realm); the final star sits at the very centre.
 */
import type { RealmId } from '../content/gifts';

export const SKY_W = 100;
export const SKY_H = 156;

export interface Point {
  x: number;
  y: number;
}

/** Cluster centres and the realm label position. */
export const CLUSTERS: Record<RealmId, { centre: Point; label: Point; pattern: Point[] }> = {
  castle: {
    centre: { x: 25, y: 24 },
    label: { x: 25, y: 46 },
    // a little crown
    pattern: [{ x: -18, y: -8 }, { x: -9, y: 6 }, { x: 0, y: -12 }, { x: 9, y: 6 }, { x: 18, y: -8 }],
  },
  patisserie: {
    centre: { x: 75, y: 24 },
    label: { x: 72, y: 46 },
    // a curl of ribbon
    pattern: [{ x: -16, y: 6 }, { x: -8, y: -8 }, { x: 6, y: -12 }, { x: 16, y: 0 }, { x: 4, y: 12 }],
  },
  starlight: {
    centre: { x: 50, y: 78 },
    label: { x: 50, y: 104 },
    // four stars around the final, central star (the 5th slot is the centre)
    pattern: [{ x: -22, y: -14 }, { x: 22, y: -14 }, { x: -22, y: 16 }, { x: 22, y: 16 }, { x: 0, y: 0 }],
  },
  world: {
    centre: { x: 25, y: 128 },
    label: { x: 25, y: 152 },
    // a flight path
    pattern: [{ x: -18, y: 0 }, { x: -6, y: -10 }, { x: 6, y: 0 }, { x: 18, y: -10 }, { x: 4, y: 14 }],
  },
  dragons: {
    centre: { x: 75, y: 128 },
    label: { x: 75, y: 152 },
    // a wing
    pattern: [{ x: -16, y: -10 }, { x: -2, y: -6 }, { x: 10, y: 4 }, { x: -6, y: 10 }, { x: 18, y: -10 }],
  },
};

/** Position of the n-th gift (0–4) of a realm. */
export function starPosition(realm: RealmId, indexInRealm: number): Point {
  const c = CLUSTERS[realm];
  const p = c.pattern[indexInRealm] ?? { x: 0, y: 0 };
  return { x: c.centre.x + p.x, y: c.centre.y + p.y };
}

/** As CSS percentages of the sky box. */
export function toPercent(p: Point): { left: string; top: string } {
  return { left: `${(p.x / SKY_W) * 100}%`, top: `${(p.y / SKY_H) * 100}%` };
}
