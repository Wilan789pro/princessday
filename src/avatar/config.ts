/**
 * What she can change in the Royal Atelier (gift 2):
 * gown, crown, glam (makeup layered ON TOP of her face) and accessories.
 * Never her likeness – skin, face, eyes, brows and hair live only in
 * likeness.ts and no field here can reach them.
 *
 * Every choice is an id from a curated list (no free colours), so a saved
 * look is always one of the designed options.
 * Saved on her device only: localStorage['prism:avatar:v2'] (JSON).
 */

export const OUTFIT_IDS = ['casual', 'ball-gown', 'a-line', 'flowing'] as const;
export const GOWN_COLOUR_IDS = ['gold', 'rose', 'ember', 'sapphire', 'starlight', 'midnight', 'aurora'] as const;
export const CROWN_IDS = ['none', 'heart-diamond', 'diamond-tiara', 'tiara-classic', 'crown-star', 'circlet-floral', 'crescent-diadem', 'royal-coronet'] as const;
export const GEM_IDS = ['ruby', 'sapphire', 'emerald', 'amethyst', 'rose-quartz', 'diamond'] as const;
export const LIP_IDS = ['natural', 'nude', 'rose', 'berry', 'red', 'peach-gloss'] as const;
export const BLUSH_IDS = ['none', 'peach', 'rose', 'coral', 'berry'] as const;
export const SHADOW_IDS = ['none', 'champagne', 'rose-gold', 'bronze', 'plum', 'smoky'] as const;
export const LINER_IDS = ['none', 'thin', 'flick', 'winged'] as const;
export const EARRING_IDS = ['none', 'studs', 'hoops', 'drops', 'heart-studs', 'diamond-drops'] as const;
export const NECKLACE_IDS = ['none', 'pendant', 'pearls', 'heart-pendant'] as const;
/** Her signature print: tiny hearts and diamonds over the gown (every silhouette). */
export const PRINT_IDS = ['none', 'hearts-diamonds'] as const;
/** A tiny touch on her cheek, layered on top (never a change to her face). */
export const CHEEK_IDS = ['none', 'diamond-gem', 'heart-mark'] as const;

export type OutfitId = (typeof OUTFIT_IDS)[number];
export type GownColourId = (typeof GOWN_COLOUR_IDS)[number];
export type CrownId = (typeof CROWN_IDS)[number];
export type GemId = (typeof GEM_IDS)[number];
export type LipId = (typeof LIP_IDS)[number];
export type BlushId = (typeof BLUSH_IDS)[number];
export type ShadowId = (typeof SHADOW_IDS)[number];
export type LinerId = (typeof LINER_IDS)[number];
export type EarringId = (typeof EARRING_IDS)[number];
export type NecklaceId = (typeof NECKLACE_IDS)[number];
export type PrintId = (typeof PRINT_IDS)[number];
export type CheekId = (typeof CHEEK_IDS)[number];

export interface AvatarConfig {
  // gown
  outfit: OutfitId;
  /** The gown's colourway (the casual outfit, "Her own style", ignores it). */
  colour: GownColourId;
  /** A few glints along a gown's hem. */
  sparkleHem: boolean;
  /** "Diamonds": a jewelled band of brilliants along a gown's neckline and waist (the key keeps its first name). */
  diamondHem: boolean;
  /** Hearts & diamonds print (on her own style: the top). */
  print: PrintId;
  // crown
  crown: CrownId;
  /** Gem colour for the crown – and for gem earrings. */
  gem: GemId;
  // glam: a layer on top of her face, never a change to it
  /** 'natural' = her own lip colour from the likeness. */
  lips: LipId;
  /** Added over her natural cheek blush. */
  blush: BlushId;
  shadow: ShadowId;
  /** Her signature is the flick. */
  liner: LinerId;
  /** A tiny highlight gleam on the cheekbones. */
  sparkle: boolean;
  /** A tiny diamond cheek gem or a heart beauty mark. */
  cheek: CheekId;
  // accessories
  /** Her signature sunglasses: pushed up on her head, or folded and hooked on her neckline when a crown is worn. */
  sunglasses: boolean;
  earrings: EarringId;
  necklace: NecklaceId;
}

export type AvatarAnimation = 'idle' | 'wave' | 'celebrate' | 'none';

/** Her own look: the casual outfit, natural lips, flick liner and her sunglasses. */
export const DEFAULT_AVATAR: Readonly<AvatarConfig> = Object.freeze({
  outfit: 'casual',
  colour: 'rose',
  sparkleHem: false,
  diamondHem: false,
  print: 'none',
  crown: 'none',
  gem: 'ruby',
  lips: 'natural',
  blush: 'none',
  shadow: 'none',
  liner: 'flick',
  sparkle: false,
  cheek: 'none',
  sunglasses: true,
  earrings: 'none',
  necklace: 'none',
});

export const AVATAR_KEY = 'prism:avatar:v2';
/** The Task 02 shape (outfit/crown/hex colours/sunglasses); migrated once, then removed. */
export const LEGACY_AVATAR_KEY = 'prism:avatar:v1';

type Choice = { [K in keyof AvatarConfig]: AvatarConfig[K] extends boolean ? never : K }[keyof AvatarConfig];

const CHOICES: { [K in Choice]: readonly AvatarConfig[K][] } = {
  outfit: OUTFIT_IDS,
  colour: GOWN_COLOUR_IDS,
  crown: CROWN_IDS,
  gem: GEM_IDS,
  lips: LIP_IDS,
  blush: BLUSH_IDS,
  shadow: SHADOW_IDS,
  liner: LINER_IDS,
  earrings: EARRING_IDS,
  necklace: NECKLACE_IDS,
  print: PRINT_IDS,
  cheek: CHEEK_IDS,
};

const FLAGS = ['sparkleHem', 'diamondHem', 'sparkle', 'sunglasses'] as const;

/**
 * Anything → a valid look. Unknown fields are dropped; a malformed field
 * falls back to its default (the rest of the look is kept).
 */
export function sanitizeAvatar(raw: unknown): AvatarConfig {
  const out: AvatarConfig = { ...DEFAULT_AVATAR };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const r = raw as Record<string, unknown>;
  for (const key of Object.keys(CHOICES) as Choice[]) {
    const list = CHOICES[key] as readonly string[];
    if (typeof r[key] === 'string' && list.includes(r[key] as string)) (out as unknown as Record<string, string>)[key] = r[key] as string;
  }
  for (const key of FLAGS) if (typeof r[key] === 'boolean') out[key] = r[key] as boolean;
  return out;
}

/** The v1 gowns become ball gowns in their colour; v1 gem hexes map to the matching gem. */
const V1_OUTFIT: Record<string, Pick<AvatarConfig, 'outfit' | 'colour'>> = {
  casual: { outfit: 'casual', colour: DEFAULT_AVATAR.colour },
  'gown-starlight': { outfit: 'ball-gown', colour: 'midnight' },
  'gown-rose': { outfit: 'ball-gown', colour: 'rose' },
  'gown-ember': { outfit: 'ball-gown', colour: 'ember' },
};
const V1_GEM: Record<string, GemId> = { '#5fb3f5': 'sapphire', '#e94b6a': 'ruby', '#f7b6cf': 'rose-quartz' };
const V1_CROWN_GEM: Record<string, GemId> = { 'tiara-classic': 'sapphire', 'crown-star': 'ruby', 'circlet-floral': 'rose-quartz' };

export function migrateV1(raw: unknown): AvatarConfig {
  const out: AvatarConfig = { ...DEFAULT_AVATAR };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const r = raw as Record<string, unknown>;
  const outfit = typeof r.outfit === 'string' ? V1_OUTFIT[r.outfit] : undefined;
  if (outfit) Object.assign(out, outfit);
  if (typeof r.crown === 'string' && r.crown in V1_CROWN_GEM) {
    out.crown = r.crown as CrownId;
    out.gem = V1_CROWN_GEM[r.crown];
  }
  if (typeof r.gemColour === 'string' && V1_GEM[r.gemColour.toLowerCase()]) out.gem = V1_GEM[r.gemColour.toLowerCase()];
  if (typeof r.sunglasses === 'boolean') out.sunglasses = r.sunglasses;
  return out;
}

type AvatarStorage = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;

function local(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Her saved look; a v1 save is migrated (once); anything corrupt gives her default look. */
export function loadAvatar(storage: AvatarStorage | null = local()): AvatarConfig {
  try {
    const raw = storage?.getItem(AVATAR_KEY);
    if (raw) return sanitizeAvatar(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_AVATAR };
  }
  try {
    const legacy = storage?.getItem(LEGACY_AVATAR_KEY);
    if (!legacy) return { ...DEFAULT_AVATAR };
    const look = migrateV1(JSON.parse(legacy));
    saveAvatar(look, storage);
    storage?.removeItem?.(LEGACY_AVATAR_KEY);
    return look;
  } catch {
    return { ...DEFAULT_AVATAR };
  }
}

export function saveAvatar(config: AvatarConfig, storage: AvatarStorage | null = local()): void {
  try {
    storage?.setItem(AVATAR_KEY, JSON.stringify(sanitizeAvatar(config)));
  } catch {
    /* storage blocked: she keeps her princess for this visit */
  }
}
