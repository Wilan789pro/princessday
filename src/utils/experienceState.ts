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
  'prism:chunk-reload': 'when this tab last reloaded itself to fetch the parts of a newer release (at most once in 10 minutes; session only)',
  'prism:resume': 'where she was in the stars just before that automatic reload (session only, read once)',
  'prism:epoch': 'the release marker this browser last saw (a newer release wipes post-birthday data before the birthday; see JOURNEY_EPOCH)',
  'prism:reached25': 'has reached THE 25th STAR (enables "Skip to THE 25th STAR")',
  'prism:bouquet': 'the bouquet she created in the Garden',
  'prism:star-wish': 'her wish from "A Wish Upon a Star", for the Royal Seal certificate (session)',
  'prism:star-entrance:v1': 'THE 25th STAR one-time entrance already played',
  'prism:constellation:v1': 'has entered the Constellation (from the birthday on, return visits land there directly)',
  'prism:avatar:v2': 'her princess look from the Royal Atelier: gown, crown, glam, accessories (JSON of curated ids; never her likeness)',
  'prism:avatar:v1': 'legacy: the Task 02 avatar config, migrated to v2 on first load and then removed',
  'prism:owner-key:v1': 'owner key entered at the hidden chamber mark (opens the Constellation early on this device)',
  'prism:visited:v1': 'which gifts she has opened (JSON array of gift ids; legacy ids are migrated on load)',
  'prism:journey:v1': 'the journey: gifts completed in order, star reveals played, owner unlock-all (JSON)',
  'prism:cake:v1': 'Her Kingdom: her birthday wish typed at the Royal Cake (device only)',
  'prism:portrait:v1': 'Her Kingdom: the Atelier portrait panel – frame, backdrop and nameplate',
  'prism:bracelets:v1': 'The Lounge: her friendship bracelets',
  'prism:dragon:v1': 'Her Dragon: her dragon (egg, warmth, hatched, colours and shapes, name, treats and stage)',
  'prism:letter:v1': 'Her Kingdom: the Royal Love Letter seal already broken',
  'prism:jar:v1': 'Her Heart: how many reasons she has taken from the Star Jar',
  'prism:openwhen:v1': 'Her Heart: which Open When letters she has opened',
  'prism:surprise:v1': 'legacy (removed gift: The Sweetest Surprise) – cleared by ?reset',
  'prism:legend:v1': 'legacy (removed gift: The Legend Begins) – cleared by ?reset',
  'prism:dessert:v1': 'legacy (removed gift: The Dessert Atelier) – cleared by ?reset',
  'prism:grimoire:v1': 'legacy (removed gift: The Grimoire of Sweets) – cleared by ?reset',
  'prism:tea:v1': 'legacy (removed gift: A Royal Afternoon Tea) – cleared by ?reset',
  'prism:passport:v1': 'legacy (removed gift: The Future Passport) – cleared by ?reset',
  'prism:dreams:v1': 'legacy (removed gift: The Dream Experience Collection) – cleared by ?reset',
  'prism:journal:v1': 'legacy (removed gift: The Royal Travel Journal) – cleared by ?reset',
  'prism:mixtape:v1': 'legacy (removed gift: The Midnight Mixtape) – cleared by ?reset',
  'prism:capsule:v1': 'legacy (removed gift: The Time Capsule) – cleared by ?reset',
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
