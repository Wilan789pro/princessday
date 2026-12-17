/**
 * THE JOURNEY – five stars opened in order, and the gifts inside each star in
 * order too. Kept only on this device:
 *
 *   localStorage['prism:journey:v1'] = { done: [gift ids], seen: [realm ids], all: boolean }
 *
 * - `done`: gifts whose moment happened (or that she continued past). A gift is
 *   open once the gift before it is done; completed gifts stay re-openable.
 * - `seen`: realm stars whose wake-up reveal has played (their name is shown).
 * - `all`:  the owner's "unlock all" (only offered on a device with the owner key).
 *
 * Generous, never a trap: every gift offers "Continue ✨" after a short while
 * or any interaction (GiftFrame), so nothing can lock her out. A missing,
 * corrupt or tampered value means "the journey starts at the beginning".
 */
import { GIFTS, NEEDS_GROWN_DRAGON, REALMS, giftsInRealm, type RealmId } from '../content/gifts';
import { createStore, isObj, type KeyStorage } from '../gifts/shared/store';

export const JOURNEY_KEY = 'prism:journey:v1';

export interface Journey {
  done: string[];
  seen: RealmId[];
  all: boolean;
}

/** Every gift, in journey order. */
export const ORDER: readonly string[] = [...REALMS.flatMap((r) => giftsInRealm(r.id))].map((g) => g.id);
const REALM_IDS = REALMS.map((r) => r.id);

export const FRESH: Journey = { done: [], seen: ['kingdom'], all: false };

export function sanitizeJourney(raw: unknown): Journey {
  if (!isObj(raw)) return { ...FRESH, seen: [...FRESH.seen] };
  const list = (v: unknown, known: readonly string[]) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && known.includes(x)))] : []);
  const seen = list(raw.seen, REALM_IDS) as RealmId[];
  return { done: list(raw.done, ORDER), seen: seen.includes('kingdom') ? seen : ['kingdom', ...seen], all: raw.all === true };
}

export const journeyStore = createStore<Journey>(JOURNEY_KEY, sanitizeJourney, () => ({ ...FRESH, seen: [...FRESH.seen] }));

/** Fired on window whenever the journey is saved, so every view stays in step (e.g. the owner's toggle). */
export const JOURNEY_EVENT = 'prism-journey-change';

export function saveJourney(j: Journey, storage?: KeyStorage | null): Journey {
  journeyStore.save(j, storage);
  try {
    window.dispatchEvent(new Event(JOURNEY_EVENT));
  } catch {
    /* no window (tests) */
  }
  return j;
}

export function giftUnlocked(j: Journey, id: string): boolean {
  const i = ORDER.indexOf(id);
  if (i < 0) return false;
  if (j.all || i === 0) return true;
  // the Flight and the Lanterns wait for her dragon to be raised (Feed & Grow's moment)
  if (NEEDS_GROWN_DRAGON.includes(id) && !j.done.includes('feed-grow')) return false;
  return j.done.includes(ORDER[i - 1]) || j.done.includes(id);
}

export function giftDone(j: Journey, id: string): boolean {
  return j.done.includes(id);
}

export function realmUnlocked(j: Journey, realm: RealmId): boolean {
  const first = giftsInRealm(realm)[0];
  return !!first && giftUnlocked(j, first.id);
}

export function realmComplete(j: Journey, realm: RealmId): boolean {
  return giftsInRealm(realm).every((g) => j.done.includes(g.id));
}

/** The realm star that is waiting for her (glows), or null once the whole journey is done. */
export function currentRealm(j: Journey): RealmId | null {
  const id = ORDER.find((g) => !j.done.includes(g));
  return id ? (GIFTS.find((g) => g.id === id)?.realm ?? null) : null;
}

/** The gift after this one in the journey (null after the finale). */
export function nextGift(id: string): string | null {
  const i = ORDER.indexOf(id);
  return i >= 0 && i < ORDER.length - 1 ? ORDER[i + 1] : null;
}

/** Marks a gift done (its moment happened). Returns the same object if nothing changed. */
export function complete(j: Journey, id: string): Journey {
  if (!ORDER.includes(id) || j.done.includes(id)) return j;
  return { ...j, done: [...j.done, id] };
}

/** Realm stars that are open but have not yet played their wake-up reveal. */
export function pendingReveals(j: Journey): RealmId[] {
  return REALM_IDS.filter((r) => realmUnlocked(j, r) && !j.seen.includes(r));
}

export function markSeen(j: Journey, realms: readonly RealmId[]): Journey {
  const add = realms.filter((r) => !j.seen.includes(r));
  return add.length ? { ...j, seen: [...j.seen, ...add] } : j;
}

/** A realm's name may be shown (DOM, labels) only once it is open. */
export function realmNameShown(j: Journey, realm: RealmId): boolean {
  return realmUnlocked(j, realm);
}

export const NUMERALS = ['I', 'II', 'III', 'IV', 'V'] as const;
