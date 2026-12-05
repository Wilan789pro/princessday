import type { CrownId } from '../config';
import type { CrownArt } from '../parts';
import { circletFloral } from './circletFloral';
import { crescentDiadem } from './crescentDiadem';
import { crownStar } from './crownStar';
import { diamondTiara } from './diamondTiara';
import { heartDiamond } from './heartDiamond';
import { royalCoronet } from './royalCoronet';
import { tiaraClassic } from './tiaraClassic';

/** Every crown, by id ('none' has no art). Add a module above and one line here. */
export const CROWNS: Record<Exclude<CrownId, 'none'>, CrownArt> = {
  'heart-diamond': heartDiamond,
  'diamond-tiara': diamondTiara,
  'tiara-classic': tiaraClassic,
  'crown-star': crownStar,
  'circlet-floral': circletFloral,
  'crescent-diadem': crescentDiadem,
  'royal-coronet': royalCoronet,
};
