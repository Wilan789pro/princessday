/**
 * Which gifts she has opened, kept only on this device:
 * localStorage['prism:visited:v1'] = JSON array of gift ids.
 * A missing, corrupt or tampered value simply means "nothing visited yet".
 */
export const VISITED_KEY = 'prism:visited:v1';

type VisitedStorage = Pick<Storage, 'getItem' | 'setItem'>;

function local(): VisitedStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Visited ids, de-duplicated; with `known`, unknown ids are dropped. */
export function loadVisited(storage: VisitedStorage | null = local(), known?: readonly string[]): string[] {
  try {
    const raw = storage?.getItem(VISITED_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const ids = data.filter((x): x is string => typeof x === 'string' && /^[a-z0-9-]{1,64}$/.test(x));
    return [...new Set(known ? ids.filter((x) => known.includes(x)) : ids)];
  } catch {
    return [];
  }
}

export function saveVisited(ids: readonly string[], storage: VisitedStorage | null = local()): void {
  try {
    storage?.setItem(VISITED_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    /* storage full or blocked: the glow simply isn't remembered */
  }
}

/** Adds one id and returns the new list (unchanged if it was already there). */
export function markVisited(id: string, storage: VisitedStorage | null = local()): string[] {
  const ids = loadVisited(storage);
  if (ids.includes(id)) return ids;
  const next = [...ids, id];
  saveVisited(next, storage);
  return next;
}

/**
 * One-time clean-up for the five stars: visited ids of removed gifts are
 * mapped to the gift that took over their role (e.g. the Royal Portrait →
 * the Royal Atelier) or dropped, and anything unknown is removed. The key
 * keeps its name (v1). Returns the cleaned list; writes only if it changed.
 */
export function migrateVisited(
  legacy: Readonly<Record<string, string | null>>,
  known: readonly string[],
  storage: VisitedStorage | null = local(),
): string[] {
  const before = loadVisited(storage);
  const after = [...new Set(before.map((id) => (id in legacy ? legacy[id] : id)).filter((id): id is string => !!id && known.includes(id)))];
  if (after.length !== before.length || after.some((id, i) => id !== before[i])) saveVisited(after, storage);
  return after;
}
