import type { ReactElement } from 'react';
import type { CrownId, GemId, OutfitId } from './config';

/**
 * Art contracts for wardrobe items. Coordinates are in the avatar's
 * 200 × 300 viewBox. Add an item by adding one module and registering it in
 * outfits/index.ts or crowns/index.ts – the core component never changes.
 */

/** A gown's colourway (palette.ts). */
export interface GownStyle {
  base: string;
  /** Belt, sash and edging. */
  trim: string;
  /** Scatter little stars over the skirt (Midnight). */
  stars?: boolean;
}

export interface OutfitBodyProps {
  gown: GownStyle;
  /** Her skin tone, for necklines (from LIKENESS, never config). */
  skin: string;
  /** Warm rim light for dark edges. */
  rim: string;
  /** Glints along the hem (gowns). */
  sparkleHem: boolean;
  /** Brilliant diamonds along the hem (gowns). */
  diamondHem?: boolean;
  /** Hearts & diamonds print over the gown (or her own style's top). */
  print?: boolean;
  /** Idle motion is on (e.g. the flowing skirt's sway). */
  moving: boolean;
}

export interface SleeveProps {
  gown: GownStyle;
  rim: string;
}

export interface OutfitArt {
  id: OutfitId;
  name: string;
  /** Torso, legs/skirt and shoes, drawn between the back arm and the neck. */
  Body: (p: OutfitBodyProps) => ReactElement;
  /**
   * The sleeve over ONE arm, in arm space: the shoulder pivot is (0, 0) and
   * the arm hangs down +y to a hand at about (4, 60).
   */
  Sleeve: (p: SleeveProps) => ReactElement;
}

export interface CrownArt {
  id: Exclude<CrownId, 'none'>;
  name: string;
  /** The gem it is designed with; picking the crown starts with this gem. */
  defaultGem: GemId;
  /** Sits on top of her head (head top ≈ y 38, centred on x 100). */
  Art: (p: { gem: string }) => ReactElement;
}

/** Shared metal colours for crowns and jewellery. */
export const GOLD = '#F2C66D';
export const GOLD_DEEP = '#B8892F';
export const SILVER = '#C9CEDA';
export const SILVER_DEEP = '#8E95A8';

/** Darken/lighten a #rrggbb colour by a factor (-1…1). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => {
    const c = (n >> shift) & 255;
    const v = amount < 0 ? c * (1 + amount) : c + (255 - c) * amount;
    return Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

/** A four-point sparkle centred on (x, y) with radius r. */
export function sparklePath(x: number, y: number, r: number): string {
  const k = r * 0.28;
  return `M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`;
}
