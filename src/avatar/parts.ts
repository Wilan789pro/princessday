import type { ReactElement } from 'react';
import type { CrownId, OutfitId } from './config';

/**
 * Art contracts for wardrobe items. Coordinates are in the avatar's
 * 200 × 300 viewBox. Add an item by adding one module and registering it in
 * outfits/index.ts or crowns/index.ts – the core component never changes.
 */

export interface OutfitBodyProps {
  /** The garment colour (gowns); casual ignores it. */
  colour: string;
  /** Her skin tone, for necklines (from LIKENESS, never config). */
  skin: string;
  /** Warm rim light for dark edges. */
  rim: string;
}

export interface SleeveProps {
  colour: string;
  rim: string;
}

export interface OutfitArt {
  id: OutfitId;
  name: string;
  defaultColour: string;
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
  defaultGem: string;
  /** Sits on top of her head (head top ≈ y 38, centred on x 100). */
  Art: (p: { gem: string }) => ReactElement;
}

/** Shared metal colours for crowns and jewellery. */
export const GOLD = '#F2C66D';
export const GOLD_DEEP = '#B8892F';
export const SILVER = '#C9CEDA';
