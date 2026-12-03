import type { OutfitId } from '../config';
import type { OutfitArt } from '../parts';
import { aLine } from './aLine';
import { ballGown } from './ballGown';
import { casual } from './casual';
import { flowing } from './flowing';

/** Every outfit, by id. Add a module above and one line here. */
export const OUTFITS: Record<OutfitId, OutfitArt> = {
  casual,
  'ball-gown': ballGown,
  'a-line': aLine,
  flowing,
};
