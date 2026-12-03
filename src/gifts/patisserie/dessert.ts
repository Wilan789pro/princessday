/**
 * HER DESSERTS – the Dessert Atelier's in-progress dessert (`prism:dessert:v1`)
 * and the Grimoire of every dessert she has kept (`prism:grimoire:v1`, at most
 * GRIMOIRE_MAX). Device only; corrupt data falls back to the defaults.
 */
import { createStore, isObj, oneOf, str } from '../shared/store';

export const BASES = ['layer', 'cupcake', 'macarons', 'tart', 'millefeuille'] as const;
export const FLAVOURS = ['strawberry', 'pistachio', 'vanilla', 'chocolate', 'lavender', 'lemon', 'raspberry', 'caramel'] as const;
export const FROSTINGS = ['swirl', 'smooth', 'drip', 'ruffle'] as const;
export const TOPPINGS = ['berries', 'cherry', 'gold', 'sprinkles', 'pearls', 'macarons', 'flowers', 'shards', 'citrus', 'stars'] as const;
export const FINISHES = ['none', 'drizzle', 'dusting'] as const;

export type BaseId = (typeof BASES)[number];
export type FlavourId = (typeof FLAVOURS)[number];
export type FrostingId = (typeof FROSTINGS)[number];
export type ToppingId = (typeof TOPPINGS)[number];
export type FinishId = (typeof FINISHES)[number];

export interface DessertLook {
  base: BaseId;
  flavour: FlavourId;
  frosting: FrostingId;
  /** Up to MAX_TOPPINGS, no repeats, in the order she chose them. */
  toppings: ToppingId[];
  finish: FinishId;
}

export interface DessertDraft extends DessertLook {
  name: string;
}

export interface SavedDessert extends DessertLook {
  id: string;
  name: string;
  /** ISO date-time when she added it to the Grimoire. */
  created: string;
}

export const MAX_TOPPINGS = 3;
export const NAME_MAX = 30;
export const GRIMOIRE_MAX = 50;

/** base (sponge/cream), shade (outline, depth), light (highlights). */
export const FLAVOUR_COLOURS: Record<FlavourId, { base: string; shade: string; light: string }> = {
  strawberry: { base: '#f7a8bf', shade: '#d06a8b', light: '#ffd8e4' },
  pistachio: { base: '#b9dba0', shade: '#6f9c55', light: '#e2f3d2' },
  vanilla: { base: '#fbe9c0', shade: '#d2b072', light: '#fff7e2' },
  chocolate: { base: '#8a5a3c', shade: '#55331f', light: '#b98563' },
  lavender: { base: '#cdb8ef', shade: '#8b6fc4', light: '#ece2ff' },
  lemon: { base: '#fbe58a', shade: '#cfae3a', light: '#fff5c4' },
  raspberry: { base: '#d84a78', shade: '#962a50', light: '#f39ab6' },
  caramel: { base: '#e0a45c', shade: '#a8692a', light: '#f6cf98' },
};

export const DEFAULT_DESSERT: DessertDraft = { base: 'layer', flavour: 'strawberry', frosting: 'swirl', toppings: ['berries'], finish: 'none', name: '' };

export function cleanText(v: unknown, max: number): string {
  return str(v, 400).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s{2,}/g, ' ').slice(0, max);
}

function toppingsOf(v: unknown): ToppingId[] {
  if (!Array.isArray(v)) return [];
  const out: ToppingId[] = [];
  for (const t of v) if (typeof t === 'string' && (TOPPINGS as readonly string[]).includes(t) && !out.includes(t as ToppingId) && out.length < MAX_TOPPINGS) out.push(t as ToppingId);
  return out;
}

export function sanitizeLook(raw: Record<string, unknown>): DessertLook {
  const d = DEFAULT_DESSERT;
  return {
    base: oneOf(BASES, raw.base, d.base),
    flavour: oneOf(FLAVOURS, raw.flavour, d.flavour),
    frosting: oneOf(FROSTINGS, raw.frosting, d.frosting),
    toppings: toppingsOf(raw.toppings),
    finish: oneOf(FINISHES, raw.finish, d.finish),
  };
}

export function lookOf(d: DessertLook): DessertLook {
  return { base: d.base, flavour: d.flavour, frosting: d.frosting, toppings: [...d.toppings], finish: d.finish };
}

export const draftStore = createStore<DessertDraft>(
  'prism:dessert:v1',
  (raw) => (isObj(raw) ? { ...sanitizeLook(raw), name: cleanText(raw.name, NAME_MAX) } : { ...DEFAULT_DESSERT, toppings: [...DEFAULT_DESSERT.toppings] }),
  () => ({ ...DEFAULT_DESSERT, toppings: [...DEFAULT_DESSERT.toppings] }),
);

function sanitizeSaved(raw: unknown, i: number): SavedDessert | null {
  if (!isObj(raw)) return null;
  const created = typeof raw.created === 'string' && !Number.isNaN(Date.parse(raw.created)) ? raw.created : new Date(0).toISOString();
  return { ...sanitizeLook(raw), id: str(raw.id, 40) || `d${i}`, name: cleanText(raw.name, NAME_MAX), created };
}

export const grimoireStore = createStore<SavedDessert[]>(
  'prism:grimoire:v1',
  (raw) => (Array.isArray(raw) ? raw.map(sanitizeSaved).filter((x): x is SavedDessert => !!x).slice(0, GRIMOIRE_MAX) : []),
  () => [],
);

/** Toggle a topping on or off; adding a fourth does nothing. */
export function toggleTopping(d: DessertLook, t: ToppingId): ToppingId[] {
  if (d.toppings.includes(t)) return d.toppings.filter((x) => x !== t);
  return d.toppings.length >= MAX_TOPPINGS ? d.toppings : [...d.toppings, t];
}

/** Add a dessert to the Grimoire (newest first). Returns null when the Grimoire is full. */
export function addToGrimoire(list: SavedDessert[], d: DessertDraft, when: Date, id = `d${when.getTime().toString(36)}${Math.floor(Math.random() * 1e4)}`): SavedDessert[] | null {
  if (list.length >= GRIMOIRE_MAX) return null;
  return [{ ...lookOf(d), id, name: cleanText(d.name, NAME_MAX).trim(), created: when.toISOString() }, ...list];
}

const pick = <T,>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length) % list.length];

/** "Surprise me": a different, random dessert (1–3 toppings, sometimes a finish). */
export function surpriseDessert(current: DessertLook, rnd: () => number = Math.random): DessertLook {
  for (let i = 0; i < 8; i++) {
    const n = 1 + Math.floor(rnd() * MAX_TOPPINGS);
    const toppings: ToppingId[] = [];
    while (toppings.length < n) {
      const t = pick(TOPPINGS, rnd);
      if (!toppings.includes(t)) toppings.push(t);
    }
    const next: DessertLook = { base: pick(BASES, rnd), flavour: pick(FLAVOURS, rnd), frosting: pick(FROSTINGS, rnd), toppings, finish: pick(FINISHES, rnd) };
    if (JSON.stringify(next) !== JSON.stringify(lookOf(current))) return next;
  }
  return { ...lookOf(current), flavour: FLAVOURS[(FLAVOURS.indexOf(current.flavour) + 1) % FLAVOURS.length] };
}

/** A stable small hash of a dessert, so its "spell" never changes between visits. */
export function dessertSeed(d: DessertLook & { name?: string }): number {
  const s = `${d.base}|${d.flavour}|${d.frosting}|${d.toppings.join(',')}|${d.finish}|${d.name ?? ''}`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
