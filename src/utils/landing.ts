/**
 * WHERE A VISIT BEGINS
 *
 * Before 18 December 2026, 00:00 Mauritius: always the intro, exactly as
 * before – no stored key can change that.
 *
 * From the birthday on, a RETURNING visitor is not sent through the journey
 * again:
 * - she has entered the Constellation before (prism:constellation:v1)
 *     → straight to the Constellation (no tap);
 * - she reached THE 25th STAR before (prism:reached25) but has never opened
 *     the chamber → straight to THE 25th STAR, where the chamber is already
 *     unsealed: one tap opens it – its first and only ceremony – and leads on.
 * A first-ever visit (no keys) still begins with the intro.
 * The full journey stays available from "Relive the journey".
 */
import { constellationOpen } from './constellationGate';
import { ownerKeyActive } from './ownerKey';

export const REACHED_KEY = 'prism:reached25';
export const CONSTELLATION_SEEN_KEY = 'prism:constellation:v1';

export type Landing = 'intro' | 'project25' | 'constellation';

export function landingStage(o: { nowMs: number; reached25: boolean; seenConstellation: boolean; ownerKey?: boolean }): Landing {
  if (!constellationOpen(o.nowMs, !!o.ownerKey)) return 'intro';
  if (o.seenConstellation) return 'constellation';
  if (o.reached25) return 'project25';
  return 'intro';
}

type Flags = Pick<Storage, 'getItem'>;

function local(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function flag(key: string, storage: Flags | null): boolean {
  try {
    return storage?.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** The landing for this browser right now. */
export function currentLanding(nowMs: number, storage: Flags | null = local()): Landing {
  return landingStage({
    nowMs,
    reached25: flag(REACHED_KEY, storage),
    seenConstellation: flag(CONSTELLATION_SEEN_KEY, storage),
    ownerKey: ownerKeyActive(storage),
  });
}

/** Remembers that she has entered the Constellation (only ever written after the birthday). */
export function markConstellationSeen(storage: Pick<Storage, 'setItem'> | null = local()): void {
  try {
    storage?.setItem(CONSTELLATION_SEEN_KEY, '1');
  } catch {
    /* ignore: she will simply be offered the chamber again */
  }
}
