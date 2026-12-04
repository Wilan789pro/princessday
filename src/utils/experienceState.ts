/**
 * VISITOR EXPERIENCE STATE
 *
 * Everything the site remembers about a visitor lives in this browser under
 * keys starting with "prism:" (see the inventory below). Nothing else is used:
 * no cookies, no IndexedDB, no server. In-memory progress (crystals collected,
 * glints found, Garden chapter, dates/countdown phases, the chamber's state)
 * is rebuilt from scratch on every page load.
 *
 * RESET ENTIRE EXPERIENCE (open the site with ?reset) removes every "prism:"
 * key from this browser's local and session storage – and nothing else – then
 * restarts from the very beginning. It affects this browser/device only.
 */

export const PRISM_KEY_PREFIX = 'prism:';

/** Inventory of every persisted visitor key (kept in sync by a test that scans the source). */
export const KNOWN_VISITOR_KEYS = {
  'prism:sound': 'sound on/off preference',
  'prism:reached25': 'has reached THE 25th STAR (enables "Skip to THE 25th STAR")',
  'prism:bouquet': 'the bouquet she created in the Garden',
  'prism:star-wish': 'her wish from "A Wish Upon a Star", for the Royal Seal certificate (session)',
  'prism:star-entrance:v1': 'THE 25th STAR one-time entrance already played',
  'prism:constellation:v1': 'has entered the Constellation (from the birthday on, return visits land there directly)',
  'prism:avatar:v2': 'her princess look from the Royal Atelier: gown, crown, glam, accessories (JSON of curated ids; never her likeness)',
  'prism:avatar:v1': 'legacy: the Task 02 avatar config, migrated to v2 on first load and then removed',
  'prism:owner-key:v1': 'owner key entered at the hidden chamber mark (opens the Constellation early on this device)',
  'prism:visited:v1': 'which Constellation gifts she has opened (JSON array of gift ids)',
  'prism:cake:v1': 'gift 1: her birthday wish typed at the Royal Cake (device only)',
  'prism:letter:v1': 'gift 2: the Royal Love Letter seal already broken',
  'prism:portrait:v1': 'gift 4: Royal Portrait frame, backdrop and nameplate choice',
  'prism:legend:v1': 'gift 5: the Legend storybook page she was reading',
  'prism:dessert:v1': 'gift 7: the dessert she is building in the Dessert Atelier (and its name)',
  'prism:grimoire:v1': 'gift 8: every dessert she added to the Grimoire of Sweets (at most 50)',
  'prism:tea:v1': 'gift 9: her favourite teacup',
  'prism:surprise:v1': 'gift 10: the Sweetest Surprise box already untied',
  'prism:passport:v1': 'gift 11: her passport stamps',
  'prism:dreams:v1': 'gift 13: the dream experiences she collected',
  'prism:journal:v1': 'gift 14: her travel journal pages',
  'prism:mixtape:v1': 'gift 22: her Midnight Mixtape',
  'prism:bracelets:v1': 'gift 23: her friendship bracelets',
  'prism:capsule:v1': 'gift 24: her Time Capsule note (sealed until 18 December 2027)',
  'prism:dragon:v1': 'gifts 16–20: her dragon (egg, warmth, hatched, colours and shapes, name)',
  'prism:garden-secrets': 'legacy: removed Five Little Secrets progress (session)',
} as const;

/** The hidden entrance: https://…/princessday/?reset opens the reset dialog. */
export const RESET_PARAM = 'reset';

export function wantsReset(search: string): boolean {
  return new URLSearchParams(search).has(RESET_PARAM);
}

type StorageLike = Pick<Storage, 'length' | 'key' | 'removeItem'>;

function browserStorages(): StorageLike[] {
  const out: StorageLike[] = [];
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      if (typeof window !== 'undefined' && window[name]) out.push(window[name]);
    } catch {
      /* blocked storage: nothing stored there either */
    }
  }
  return out;
}

function prismKeys(s: StorageLike): string[] {
  const keys: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const k = s.key(i);
    if (k && k.startsWith(PRISM_KEY_PREFIX)) keys.push(k);
  }
  return keys;
}

/** Every "prism:" key currently present in the given storages. */
export function visitorKeys(storages: StorageLike[] = browserStorages()): string[] {
  return storages.flatMap((s) => {
    try {
      return prismKeys(s);
    } catch {
      return [];
    }
  });
}

/** Removes every "prism:" key from local and session storage. Returns the removed keys. */
export function clearVisitorProgress(storages: StorageLike[] = browserStorages()): string[] {
  const removed: string[] = [];
  for (const s of storages) {
    try {
      for (const k of prismKeys(s)) {
        s.removeItem(k);
        removed.push(k);
      }
    } catch {
      /* ignore */
    }
  }
  return removed;
}

/** The very beginning of the experience (no ?stage, no ?reset, no #hash). */
export function startUrl(): string {
  return typeof window === 'undefined' ? '/' : window.location.pathname;
}
