import { CROWNS } from './crowns';
import {
  CROWN_IDS,
  EARRING_IDS,
  GEM_IDS,
  GOWN_COLOUR_IDS,
  NECKLACE_IDS,
  SHADOW_IDS,
  sanitizeAvatar,
  type AvatarConfig,
  type BlushId,
  type LinerId,
  type LipId,
  type OutfitId,
  type ShadowId,
} from './config';

type Rand = () => number;

const pick = <T>(list: readonly T[], rand: Rand): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
const chance = (p: number, rand: Rand) => rand() < p;

/** Bold lips get softer eyes and cheeks; softer lips can take any shadow. */
const BOLD_LIPS: readonly LipId[] = ['berry', 'red'];
const SOFT_LIPS: readonly LipId[] = ['natural', 'nude', 'rose', 'peach-gloss'];
const QUIET_SHADOWS: readonly ShadowId[] = ['none', 'champagne', 'bronze'];
const WARM_BLUSH: readonly BlushId[] = ['peach', 'rose', 'coral'];
const LINERS: readonly LinerId[] = ['flick', 'flick', 'flick', 'winged', 'winged', 'thin'];
const GOWNS: readonly OutfitId[] = ['ball-gown', 'a-line', 'flowing'];

/**
 * "Surprise me": a random, tasteful look. It only ever chooses wardrobe ids –
 * her likeness is not part of the config, so it can never be random. Her
 * sunglasses stay as she has them (tucked away under a crown). Never returns the look she already has.
 */
export function surpriseLook(current: AvatarConfig, rand: Rand = Math.random): AvatarConfig {
  for (let attempt = 0; attempt < 6; attempt++) {
    const crown = chance(0.85, rand) ? pick(CROWN_IDS.filter((c) => c !== 'none'), rand) : 'none';
    const lips = chance(0.3, rand) ? pick(BOLD_LIPS, rand) : pick(SOFT_LIPS, rand);
    const bold = BOLD_LIPS.includes(lips);
    const next = sanitizeAvatar({
      outfit: chance(0.88, rand) ? pick(GOWNS, rand) : 'casual',
      colour: pick(GOWN_COLOUR_IDS, rand),
      sparkleHem: chance(0.35, rand),
      diamondHem: chance(0.2, rand),
      print: chance(0.25, rand) ? 'hearts-diamonds' : 'none',
      crown,
      gem: crown !== 'none' && chance(0.5, rand) ? CROWNS[crown].defaultGem : pick(GEM_IDS, rand),
      lips,
      blush: bold ? (chance(0.5, rand) ? 'none' : 'rose') : chance(0.25, rand) ? 'none' : pick(WARM_BLUSH, rand),
      shadow: bold ? pick(QUIET_SHADOWS, rand) : pick(SHADOW_IDS, rand),
      liner: pick(LINERS, rand),
      sparkle: chance(0.4, rand),
      cheek: chance(0.2, rand) ? (chance(0.5, rand) ? 'diamond-gem' : 'heart-mark') : 'none',
      // with a crown, her sunglasses are tucked away (as when she picks a crown herself)
      sunglasses: crown === 'none' ? current.sunglasses : false,
      earrings: pick(EARRING_IDS, rand),
      necklace: chance(0.5, rand) ? 'none' : pick(NECKLACE_IDS, rand),
    });
    if (JSON.stringify(next) !== JSON.stringify(sanitizeAvatar(current))) return next;
  }
  return sanitizeAvatar({ ...current, colour: GOWN_COLOUR_IDS[(GOWN_COLOUR_IDS.indexOf(current.colour) + 1) % GOWN_COLOUR_IDS.length], outfit: current.outfit === 'casual' ? 'ball-gown' : current.outfit });
}
