import type { BlushId, GemId, GownColourId, LipId, ShadowId } from './config';
import type { GownStyle } from './parts';
import { GOLD, SILVER } from './parts';

/**
 * Curated palettes for the Royal Atelier: a few beautiful options chosen to
 * suit her warm medium-brown skin and the site's night-sky colours.
 */

export const GOWN_COLOURS: Record<GownColourId, GownStyle & { name: string }> = {
  gold: { name: 'Gold', base: '#D9A441', trim: '#FFF1C9' },
  rose: { name: 'Rose', base: '#E58FB2', trim: GOLD },
  ember: { name: 'Ember', base: '#C9452A', trim: GOLD },
  sapphire: { name: 'Sapphire', base: '#2F5FC4', trim: SILVER },
  starlight: { name: 'Starlight silver', base: '#B9C3D9', trim: '#FFFFFF' },
  midnight: { name: 'Midnight', base: '#232C63', trim: SILVER, stars: true },
  aurora: { name: 'Aurora', base: '#3AA39B', trim: '#E9FFF8' },
};

export const GEMS: Record<GemId, { name: string; colour: string }> = {
  ruby: { name: 'Ruby', colour: '#E94B6A' },
  sapphire: { name: 'Sapphire', colour: '#5FB3F5' },
  emerald: { name: 'Emerald', colour: '#3FBF8A' },
  amethyst: { name: 'Amethyst', colour: '#A77BE0' },
  'rose-quartz': { name: 'Rose quartz', colour: '#F7B6CF' },
  diamond: { name: 'Diamond', colour: '#EAF4FF' },
};

/** 'natural' has no colour here: it is her own lip colour (LIKENESS.lip). */
export const LIPS: Record<LipId, { name: string; colour: string | null; gloss?: boolean }> = {
  natural: { name: 'Natural', colour: null },
  nude: { name: 'Nude', colour: '#9C5C4A' },
  rose: { name: 'Rose', colour: '#B5566C' },
  berry: { name: 'Berry', colour: '#8A2E4E' },
  red: { name: 'Red', colour: '#B32230' },
  'peach-gloss': { name: 'Peach gloss', colour: '#D9806A', gloss: true },
};

export const BLUSHES: Record<BlushId, { name: string; colour: string | null }> = {
  none: { name: 'No blush', colour: null },
  peach: { name: 'Peach', colour: '#F2967A' },
  rose: { name: 'Rose', colour: '#E07A94' },
  coral: { name: 'Coral', colour: '#F2735E' },
  berry: { name: 'Berry', colour: '#B84A6C' },
};

export const SHADOWS: Record<ShadowId, { name: string; colour: string | null }> = {
  none: { name: 'No eyeshadow', colour: null },
  champagne: { name: 'Champagne', colour: '#EBD1A0' },
  'rose-gold': { name: 'Rose gold', colour: '#D99A8A' },
  bronze: { name: 'Bronze', colour: '#A66E3A' },
  plum: { name: 'Plum', colour: '#84508A' },
  smoky: { name: 'Smoky', colour: '#4C4552' },
};
