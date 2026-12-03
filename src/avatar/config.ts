/**
 * What she can change about her princess (Royal Atelier, Task 03): outfit,
 * crown, their colours and the sunglasses. Never her likeness – see likeness.ts.
 * Saved on her device only: localStorage['prism:avatar:v1'] (JSON).
 */

export const OUTFIT_IDS = ['casual', 'gown-starlight', 'gown-rose', 'gown-ember'] as const;
export const CROWN_IDS = ['none', 'tiara-classic', 'crown-star', 'circlet-floral'] as const;

export type OutfitId = (typeof OUTFIT_IDS)[number];
export type CrownId = (typeof CROWN_IDS)[number];

export interface AvatarConfig {
  outfit: OutfitId;
  /** Used by gowns; ignored by the casual outfit. */
  outfitColour?: string;
  crown: CrownId;
  gemColour?: string;
  /** Her signature sunglasses, pushed up on her head. */
  sunglasses: boolean;
}

export type AvatarAnimation = 'idle' | 'wave' | 'celebrate' | 'none';

export const DEFAULT_AVATAR: AvatarConfig = { outfit: 'casual', crown: 'none', sunglasses: true };

export const AVATAR_KEY = 'prism:avatar:v1';

const HEX = /^#[0-9a-f]{6}$/i;

/** Anything → a valid config. Unknown or malformed fields fall back to the default. */
export function sanitizeAvatar(raw: unknown): AvatarConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...DEFAULT_AVATAR };
  const r = raw as Record<string, unknown>;
  const out: AvatarConfig = {
    outfit: OUTFIT_IDS.includes(r.outfit as OutfitId) ? (r.outfit as OutfitId) : DEFAULT_AVATAR.outfit,
    crown: CROWN_IDS.includes(r.crown as CrownId) ? (r.crown as CrownId) : DEFAULT_AVATAR.crown,
    sunglasses: typeof r.sunglasses === 'boolean' ? r.sunglasses : DEFAULT_AVATAR.sunglasses,
  };
  if (typeof r.outfitColour === 'string' && HEX.test(r.outfitColour)) out.outfitColour = r.outfitColour;
  if (typeof r.gemColour === 'string' && HEX.test(r.gemColour)) out.gemColour = r.gemColour;
  return out;
}

type AvatarStorage = Pick<Storage, 'getItem' | 'setItem'>;

function local(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadAvatar(storage: AvatarStorage | null = local()): AvatarConfig {
  try {
    const raw = storage?.getItem(AVATAR_KEY);
    return raw ? sanitizeAvatar(JSON.parse(raw)) : { ...DEFAULT_AVATAR };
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
