import type { CrownId } from '../config';
import type { CrownArt } from '../parts';
import { circletFloral } from './circletFloral';
import { crownStar } from './crownStar';
import { tiaraClassic } from './tiaraClassic';

/** Every crown, by id ('none' has no art). Add a module above and one line here. */
export const CROWNS: Record<Exclude<CrownId, 'none'>, CrownArt> = {
  'tiara-classic': tiaraClassic,
  'crown-star': crownStar,
  'circlet-floral': circletFloral,
};
