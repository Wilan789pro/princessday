/**
 * Where the five stars sit. Coordinates are in a 100 × 120 box that keeps its
 * aspect ratio. Four realm stars sit at the corners of a soft diamond around
 * the brighter central star. Each star's label sits under it inside its own
 * button, at most LABEL_MAX_W wide, so labels can never touch (two columns,
 * 50 units apart) – even at 360 px.
 */
import type { RealmId } from '../content/gifts';

export const SKY_W = 100;
export const SKY_H = 120;
/** Widest a label may be, in sky units (the columns are 50 apart). */
export const LABEL_MAX_W = 44;

export interface Point {
  x: number;
  y: number;
}

export const STAR_POSITIONS: Record<RealmId, Point> = {
  kingdom: { x: 25, y: 18 },
  lounge: { x: 75, y: 18 },
  finale: { x: 50, y: 56 },
  dragon: { x: 25, y: 94 },
  heart: { x: 75, y: 94 },
};

export function starPosition(realm: RealmId): Point {
  return STAR_POSITIONS[realm];
}

/** As CSS percentages of the sky box. */
export function toPercent(p: Point): { left: string; top: string } {
  return { left: `${(p.x / SKY_W) * 100}%`, top: `${(p.y / SKY_H) * 100}%` };
}
