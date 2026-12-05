/**
 * OWNER KEY – lets the owner open the Constellation early on the live site,
 * through a hidden mark beneath the chamber door.
 *
 * Only the SHA-256 hash of the code is in the repository – never the code.
 * Input is trimmed and lower-cased before hashing.
 * The key is kept on this device: localStorage['prism:owner-key:v1'] = '1'.
 * Three wrong codes disable the mark until the page is reloaded.
 */
import { VISITED_KEY } from '../constellation/visited';
import { wipePostBirthday } from './epoch';

export const OWNER_KEY = 'prism:owner-key:v1';

/** SHA-256 (hex) of the trimmed, lower-cased owner code. */
export const OWNER_CODE_HASH = '16b974583155fdcb11fb6832a37be09c18c7acecbfb352c25a35512bfd755a33';

export const MAX_OWNER_ATTEMPTS = 3;

export function normaliseCode(input: string): string {
  return input.trim().toLowerCase();
}

export async function sha256Hex(text: string, subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle): Promise<string> {
  if (!subtle) throw new Error('Web Crypto is not available');
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** True only for the right code. Never throws: no crypto or no hash means "no". */
export async function checkOwnerCode(input: string, expectedHash: string = OWNER_CODE_HASH, subtle?: SubtleCrypto): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(expectedHash)) return false;
  const code = normaliseCode(input);
  if (!code) return false;
  try {
    const hash = await sha256Hex(code, subtle);
    let diff = 0;
    for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
    return diff === 0;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- 3 strikes
let strikes = 0;

/** Records a wrong code; returns true once the mark must be disabled. */
export function recordWrongCode(): boolean {
  strikes += 1;
  return strikes >= MAX_OWNER_ATTEMPTS;
}

export function ownerMarkDisabled(): boolean {
  return strikes >= MAX_OWNER_ATTEMPTS;
}

/** Tests only: a fresh page load. */
export function resetOwnerStrikes(): void {
  strikes = 0;
}

// ---------------------------------------------------------------- the flag
type FlagStorage = Pick<Storage, 'getItem'>;

function local(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Exactly '1' counts; anything else (missing, corrupt, blocked) is "no key". */
export function ownerKeyActive(storage: FlagStorage | null = local()): boolean {
  try {
    return storage?.getItem(OWNER_KEY) === '1';
  } catch {
    return false;
  }
}

export function setOwnerKey(storage: Pick<Storage, 'setItem'> | null = local()): void {
  try {
    storage?.setItem(OWNER_KEY, '1');
  } catch {
    /* ignore */
  }
}

/** The journey's key (constellation/journey.ts) – a literal here so the main bundle never loads the gift registry. */
export const JOURNEY_KEY_LITERAL = 'prism:journey:v1';

/** "Lock again": forget the key and every post-birthday key (journey, gifts, avatar, dragon…), so testing starts from a true fresh start. */
export function clearOwnerKey(storage: Pick<Storage, 'removeItem'> | null = local()): void {
  try {
    storage?.removeItem(OWNER_KEY);
    storage?.removeItem(VISITED_KEY);
    storage?.removeItem(JOURNEY_KEY_LITERAL);
  } catch {
    /* ignore */
  }
  // every post-birthday key (local and session), so the owner retests from a true fresh start
  const areas: Pick<Storage, 'getItem' | 'removeItem'>[] = storage && 'getItem' in storage ? [storage as Pick<Storage, 'getItem' | 'removeItem'>] : [];
  try {
    if (typeof window !== 'undefined' && window.sessionStorage && (window.sessionStorage as unknown) !== storage) areas.push(window.sessionStorage);
  } catch {
    /* blocked */
  }
  wipePostBirthday(areas);
  try {
    window.dispatchEvent(new Event('prism-journey-change'));
  } catch {
    /* no window */
  }
}

/** Owner only: is "unlock all" on for the journey? */
export function ownerUnlockAll(storage: Pick<Storage, 'getItem'> | null = local()): boolean {
  try {
    const j: unknown = JSON.parse(storage?.getItem(JOURNEY_KEY_LITERAL) ?? 'null');
    return !!j && typeof j === 'object' && (j as { all?: unknown }).all === true;
  } catch {
    return false;
  }
}

/** Owner only: switch "unlock all" (keeps the rest of the journey as it is). */
export function setOwnerUnlockAll(on: boolean, storage: Pick<Storage, 'getItem' | 'setItem'> | null = local()): void {
  try {
    let j: Record<string, unknown> = {};
    try {
      const raw: unknown = JSON.parse(storage?.getItem(JOURNEY_KEY_LITERAL) ?? 'null');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) j = raw as Record<string, unknown>;
    } catch {
      /* corrupt: start fresh */
    }
    storage?.setItem(JOURNEY_KEY_LITERAL, JSON.stringify({ ...j, all: on }));
    window.dispatchEvent(new Event('prism-journey-change'));
  } catch {
    /* ignore */
  }
}
