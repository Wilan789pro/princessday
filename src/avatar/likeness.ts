/**
 * PRINCESS PRISM – LIKENESS CONSTANTS
 *
 * Her look is fixed here and nowhere else. The avatar config (outfit, crown,
 * gem colours, sunglasses) can NEVER change these. The dev preview
 * (?avatar in `npm run dev`) has a tuning panel whose "Copy constants"
 * button produces a replacement for this object.
 *
 * No reference photo is, or may ever be, stored in this repository.
 */
export const LIKENESS = {
  /** owner-tuned (Task 07) */
  skin: '#FFAD7A',
  /** soft shading on the neck and under the chin */
  skinShade: '#CE9573',
  /** warm cheek blush */
  blush: '#DF8168',
  /** gentle closed-lip smile */
  lip: '#8F4A3E',
  /** very dark brown / near-black */
  hair: '#1E1A1C',
  /** cool sheen on the hair */
  hairSheen: '#5B5A6E',
  /** dark brown eyes */
  eyes: '#3B2418',
  /** defined dark eyeliner and brows */
  liner: '#140E0E',
} as const;

export type Likeness = { -readonly [K in keyof typeof LIKENESS]: string };

/** Warm rim light so near-black hair and clothes read on the dark themes. */
export const RIM_LIGHT = '#FFCF9A';
