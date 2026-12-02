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
