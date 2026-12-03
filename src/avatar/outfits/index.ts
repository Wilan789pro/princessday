import type { OutfitId } from '../config';
import type { OutfitArt } from '../parts';
import { casual } from './casual';
import { gownEmber } from './gownEmber';
import { gownRose } from './gownRose';
import { gownStarlight } from './gownStarlight';

/** Every outfit, by id. Add a module above and one line here. */
export const OUTFITS: Record<OutfitId, OutfitArt> = {
  casual,
  'gown-starlight': gownStarlight,
  'gown-rose': gownRose,
  'gown-ember': gownEmber,
};
