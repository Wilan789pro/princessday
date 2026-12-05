/**
 * HER DRAGON – one persisted object shared by all five Dragon Sanctuary gifts
 * (#16 egg → #17 design → #18 DRACARYS → #19 name + certificate → #20 flight).
 * Device only (`prism:dragon:v1`); corrupt data falls back to the defaults.
 * An original chibi dragon: no franchise look-alikes.
 */
import { createStore, isObj, oneOf, str, bool, num } from '../shared/store';

export const EGGS = ['ember', 'frost', 'moss', 'amethyst', 'gold'] as const;
export const BODIES = ['ember', 'rose', 'lilac', 'sky', 'mint', 'teal', 'sunflower', 'midnight'] as const;
export const BELLIES = ['cream', 'blush', 'butter', 'lavender', 'seafoam', 'pearl'] as const;
export const WINGS = ['classic', 'feathered', 'fairy'] as const;
export const HORNS = ['nubs', 'swept', 'unicorn', 'crown'] as const;
export const EYES = ['sparkle', 'starry', 'happy'] as const;
export const PATTERNS = ['none', 'spots', 'stripes', 'stars'] as const;

export type EggId = (typeof EGGS)[number];
export type BodyId = (typeof BODIES)[number];
export type BellyId = (typeof BELLIES)[number];
export type WingId = (typeof WINGS)[number];
export type HornId = (typeof HORNS)[number];
export type EyeId = (typeof EYES)[number];
export type PatternId = (typeof PATTERNS)[number];

export interface DragonLook {
  body: BodyId;
  belly: BellyId;
  wings: WingId;
  horns: HornId;
  eyes: EyeId;
  pattern: PatternId;
}

export interface DragonState extends DragonLook {
  /** The egg she chose (#16 or #17); null until then. */
  egg: EggId | null;
  /** Warm taps on the egg (0 … WARM_READY). */
  warmth: number;
  hatched: boolean;
  /** Her dragon's name (#19), at most NAME_MAX characters. */
  name: string;
  /** Treats eaten in Feed & Grow (0 … GROWN_AT). */
  treats: number;
  /** 0 hatchling, 1 young, 2 grown – persisted so every later gift shows the grown dragon. */
  stage: Stage;
}

export type Stage = 0 | 1 | 2;
export const STAGE_NAMES = ['hatchling', 'young', 'grown'] as const;
/** Treats per stage: seven to grow from hatchling to young, seven more to grown. */
export const TREATS_PER_STAGE = 7;
export const GROWN_AT = TREATS_PER_STAGE * 2;

export const TREATS = ['ember-pepper', 'starfruit', 'moon-berries', 'golden-fish', 'honey-cake', 'diamond-candy'] as const;
export type TreatId = (typeof TREATS)[number];

export const WARM_READY = 5;
export const NAME_MAX = 20;

/** Colours: base, shade (outlines, wing bones, pattern), light (highlights). */
export const BODY_COLOURS: Record<BodyId, { base: string; shade: string; light: string }> = {
  ember: { base: '#f27a4e', shade: '#b8452a', light: '#ffb58f' },
  rose: { base: '#f29bb8', shade: '#c25f84', light: '#ffd0de' },
  lilac: { base: '#b79cf0', shade: '#7c5cc2', light: '#ddd0ff' },
  sky: { base: '#7fc3f2', shade: '#3f86c2', light: '#c4e6ff' },
  mint: { base: '#86d9a8', shade: '#3f9c6a', light: '#c9f2d8' },
  teal: { base: '#4fc0b8', shade: '#23807b', light: '#a6ece6' },
  sunflower: { base: '#f5c84f', shade: '#c08a1f', light: '#ffe9a6' },
  midnight: { base: '#4b5bb0', shade: '#283377', light: '#93a1e8' },
};

export const BELLY_COLOURS: Record<BellyId, string> = {
  cream: '#fff1d6',
  blush: '#ffd6e0',
  butter: '#ffeaa0',
  lavender: '#e6dcff',
  seafoam: '#d2f5e6',
  pearl: '#eef4fb',
};

export const EGG_COLOURS: Record<EggId, { shell: string; spot: string; glow: string }> = {
  ember: { shell: '#f08a5d', spot: '#ffd08a', glow: '#ff9a5c' },
  frost: { shell: '#bfe3fa', spot: '#ffffff', glow: '#a8dfff' },
  moss: { shell: '#8fc79a', spot: '#e3f3c6', glow: '#a8f0b4' },
  amethyst: { shell: '#b08ae6', spot: '#f0dcff', glow: '#d0a8ff' },
  gold: { shell: '#f2c66d', spot: '#fff3c4', glow: '#ffe08a' },
};

/** The colours a freshly hatched dragon takes from its egg. */
export const EGG_LOOK: Record<EggId, Pick<DragonLook, 'body' | 'belly'>> = {
  ember: { body: 'ember', belly: 'butter' },
  frost: { body: 'sky', belly: 'pearl' },
  moss: { body: 'mint', belly: 'cream' },
  amethyst: { body: 'lilac', belly: 'lavender' },
  gold: { body: 'sunflower', belly: 'cream' },
};

export const DEFAULT_LOOK: DragonLook = { body: 'lilac', belly: 'lavender', wings: 'classic', horns: 'nubs', eyes: 'sparkle', pattern: 'stars' };
export const DEFAULT_DRAGON: DragonState = { ...DEFAULT_LOOK, egg: null, warmth: 0, hatched: false, name: '', treats: 0, stage: 0 };

/** Names typed by her: trimmed of line breaks and control characters, at most NAME_MAX characters. */
/** Shown while she has not chosen a name (never saved, so she can still choose). */
export const DEFAULT_DRAGON_NAME = 'Little Star';

/** The name to show under her dragon. */
export function dragonName(d: Pick<DragonState, 'name'>): string {
  return d.name.trim() || DEFAULT_DRAGON_NAME;
}

export function cleanName(v: unknown): string {
  return str(v, 200).replace(/[\u0000-\u001f\u007f]/g, '').slice(0, NAME_MAX);
}

export function sanitizeDragon(raw: unknown): DragonState {
  if (!isObj(raw)) return { ...DEFAULT_DRAGON };
  const d = DEFAULT_DRAGON;
  const egg = typeof raw.egg === 'string' && (EGGS as readonly string[]).includes(raw.egg) ? (raw.egg as EggId) : null;
  return {
    egg,
    warmth: Math.round(num(raw.warmth, 0, WARM_READY, 0)),
    hatched: bool(raw.hatched),
    body: oneOf(BODIES, raw.body, d.body),
    belly: oneOf(BELLIES, raw.belly, d.belly),
    wings: oneOf(WINGS, raw.wings, d.wings),
    horns: oneOf(HORNS, raw.horns, d.horns),
    eyes: oneOf(EYES, raw.eyes, d.eyes),
    pattern: oneOf(PATTERNS, raw.pattern, d.pattern),
    name: cleanName(raw.name),
    treats: Math.round(num(raw.treats, 0, GROWN_AT, 0)),
    stage: stageFor(Math.round(num(raw.treats, 0, GROWN_AT, 0)), num(raw.stage, 0, 2, 0)),
  };
}

/** The stage the treats have earned (a stored stage never goes backwards, never beyond what was earned + 0). */
export function stageFor(treats: number, stored = 0): Stage {
  const earned = treats >= GROWN_AT ? 2 : treats >= TREATS_PER_STAGE ? 1 : 0;
  return Math.max(earned, Math.min(2, Math.round(stored))) as Stage;
}

/** Growth inside the current stage, 0 … 1 (1 once grown). */
export function growth(d: Pick<DragonState, 'treats' | 'stage'>): number {
  if (d.stage >= 2) return 1;
  return Math.min(1, Math.max(0, (d.treats - d.stage * TREATS_PER_STAGE) / TREATS_PER_STAGE));
}

/** Her dragon's favourite treat: fixed by its name (or egg), so it is always the same one. */
export function favouriteTreat(d: Pick<DragonState, 'name' | 'egg'>): TreatId {
  const key = (d.name.trim() || d.egg || 'dragon').toLowerCase();
  let h = 7;
  for (const ch of key) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return TREATS[h % TREATS.length];
}

/** One treat eaten: returns the new state and whether it just grew. Grown dragons keep enjoying treats. */
export function feed(d: DragonState): { next: DragonState; grew: boolean } {
  const treats = Math.min(GROWN_AT, d.treats + 1);
  const stage = stageFor(treats, d.stage);
  return { next: { ...d, hatched: true, egg: d.egg ?? 'amethyst', treats, stage }, grew: stage > d.stage };
}

export const dragonStore = createStore<DragonState>('prism:dragon:v1', sanitizeDragon, () => ({ ...DEFAULT_DRAGON }));

/** Pick an egg: a new egg starts cold again (only before hatching). */
export function chooseEgg(d: DragonState, egg: EggId): DragonState {
  if (d.hatched || d.egg === egg) return d;
  return { ...d, egg, warmth: 0, ...EGG_LOOK[egg] };
}

export function warm(d: DragonState): DragonState {
  return { ...d, warmth: Math.min(WARM_READY, d.warmth + 1) };
}

export function hatch(d: DragonState): DragonState {
  const egg = d.egg ?? 'amethyst';
  return { ...d, egg, warmth: WARM_READY, hatched: true };
}

const pick = <T,>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length) % list.length];

/** "Surprise me": a new random look that differs from the current one. */
export function surpriseDragon(current: DragonLook, rnd: () => number = Math.random): DragonLook {
  for (let i = 0; i < 8; i++) {
    const next: DragonLook = { body: pick(BODIES, rnd), belly: pick(BELLIES, rnd), wings: pick(WINGS, rnd), horns: pick(HORNS, rnd), eyes: pick(EYES, rnd), pattern: pick(PATTERNS, rnd) };
    if (JSON.stringify(next) !== JSON.stringify(lookOf(current))) return next;
  }
  return { ...current, body: BODIES[(BODIES.indexOf(current.body) + 1) % BODIES.length] };
}

export function lookOf(d: DragonLook): DragonLook {
  return { body: d.body, belly: d.belly, wings: d.wings, horns: d.horns, eyes: d.eyes, pattern: d.pattern };
}

/** The look to draw: her dragon once hatched, otherwise the friendly default. */
export function shownLook(d: DragonState): DragonLook {
  return d.hatched ? lookOf(d) : DEFAULT_LOOK;
}
