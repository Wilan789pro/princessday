/**
 * Device-only storage for gifts: one versioned `prism:*` key per store,
 * every access try/catch guarded, corrupt data → the default.
 * Register every key in KNOWN_VISITOR_KEYS (utils/experienceState.ts).
 */
export type KeyStorage = Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>>;

export interface Store<T> {
  key: string;
  load(storage?: KeyStorage | null): T;
  save(value: T, storage?: KeyStorage | null): void;
  clear(storage?: KeyStorage | null): void;
}

function area(kind: 'local' | 'session'): KeyStorage | null {
  try {
    if (typeof window === 'undefined') return null;
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * @param sanitize any parsed JSON → a valid value (never throws; falls back itself)
 * @param fallback a fresh default value
 */
export function createStore<T>(key: string, sanitize: (raw: unknown) => T, fallback: () => T, kind: 'local' | 'session' = 'local'): Store<T> {
  return {
    key,
    load(storage = area(kind)) {
      try {
        const raw = storage?.getItem(key);
        return raw ? sanitize(JSON.parse(raw)) : fallback();
      } catch {
        return fallback();
      }
    },
    save(value, storage = area(kind)) {
      try {
        storage?.setItem(key, JSON.stringify(value));
      } catch {
        /* storage blocked or full: the gift still works for this visit */
      }
    },
    clear(storage = area(kind)) {
      try {
        storage?.removeItem?.(key);
      } catch {
        /* ignore */
      }
    },
  };
}

/** Helpers for sanitizers. */
export const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback);
export const str = (v: unknown, max: number, fallback = ''): string => (typeof v === 'string' ? v.slice(0, max) : fallback);
export const bool = (v: unknown, fallback = false): boolean => (typeof v === 'boolean' ? v : fallback);
export const num = (v: unknown, min: number, max: number, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback);
