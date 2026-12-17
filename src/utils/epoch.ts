/**
 * JOURNEY EPOCH – a clean slate for every release before the birthday.
 *
 * Every release up to (and including) the final 17 December deploy bumps
 * JOURNEY_EPOCH. On load, a browser whose stored epoch (`prism:epoch`) differs
 * forgets everything she made AFTER the birthday gate (journey, gifts, avatar,
 * dragon, bracelets…) – so no data from an older version can leak into the
 * new one. Her pre-birthday gifts and history (sound, bouquet, star wish,
 * reached25, the star entrance…) are never touched.
 *
 * NEVER bump JOURNEY_EPOCH after 18 December 00:00 (Mauritius): it would erase
 * her progress. Two guards make that impossible by accident:
 *  1. at runtime nothing is wiped once the birthday has come (the new epoch is
 *     just recorded);
 *  2. epoch.test.ts fails the build (CI runs the tests before every deploy)
 *     when, from the birthday on, JOURNEY_EPOCH differs from FROZEN_EPOCH –
 *     the value committed with the final 17 December release.
 */
import { BIRTHDAY_MS } from './dates';

/** Bump on every release before the birthday ('YYYY-MM-DD' + a letter). */
export const JOURNEY_EPOCH = '2026-12-17a';

/**
 * Set this to JOURNEY_EPOCH in the final 17 December release (null until then).
 * From the birthday on, the tests require JOURNEY_EPOCH === FROZEN_EPOCH.
 */
export const FROZEN_EPOCH: string | null = '2026-12-17a';

export const EPOCH_KEY = 'prism:epoch';

/** Everything she makes after the birthday gate (and the legacy gifts of earlier versions). */
export const POST_BIRTHDAY_KEYS = [
  'prism:journey:v1',
  'prism:visited:v1',
  'prism:constellation:v1',
  'prism:avatar:v2',
  'prism:avatar:v1',
  'prism:portrait:v1',
  'prism:cake:v1',
  'prism:letter:v1',
  'prism:jar:v1',
  'prism:openwhen:v1',
  'prism:bracelets:v1',
  'prism:dragon:v1',
  'prism:surprise:v1',
  'prism:legend:v1',
  'prism:dessert:v1',
  'prism:grimoire:v1',
  'prism:tea:v1',
  'prism:passport:v1',
  'prism:dreams:v1',
  'prism:journal:v1',
  'prism:mixtape:v1',
  'prism:capsule:v1',
] as const;

/** Never wiped by an epoch change: her earlier gifts, history and device preferences. */
export const KEPT_KEYS = [
  'prism:sound',
  'prism:reached25',
  'prism:star-entrance:v1',
  'prism:bouquet',
  'prism:star-wish',
  'prism:garden-secrets',
  'prism:owner-key:v1',
  'prism:chunk-reload',
  'prism:resume',
  EPOCH_KEY,
] as const;

type Area = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function areas(): Area[] {
  const out: Area[] = [];
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      if (typeof window !== 'undefined' && window[name]) out.push(window[name]);
    } catch {
      /* blocked */
    }
  }
  return out;
}

/** Removes every post-birthday key from the given storages. Returns the keys that were present. */
export function wipePostBirthday(stores: Pick<Storage, 'getItem' | 'removeItem'>[] = areas()): string[] {
  const gone: string[] = [];
  for (const s of stores) {
    for (const k of POST_BIRTHDAY_KEYS) {
      try {
        if (s.getItem(k) !== null) gone.push(k);
        s.removeItem(k);
      } catch {
        /* ignore */
      }
    }
  }
  return gone;
}

/**
 * Run once at start-up, before anything reads a store. A different (or missing)
 * stored epoch wipes the post-birthday keys – only before the birthday – and
 * records the current epoch.
 */
export function applyEpoch(nowMs: number, stores: Area[] = areas(), epoch: string = JOURNEY_EPOCH): { wiped: string[] } {
  const local = stores[0];
  if (!local) return { wiped: [] };
  let stored: string | null = null;
  try {
    stored = local.getItem(EPOCH_KEY);
  } catch {
    return { wiped: [] };
  }
  if (stored === epoch) return { wiped: [] };
  const wiped = nowMs < BIRTHDAY_MS ? wipePostBirthday(stores) : [];
  try {
    local.setItem(EPOCH_KEY, epoch);
  } catch {
    /* ignore */
  }
  return { wiped };
}
