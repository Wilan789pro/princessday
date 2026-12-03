import { BIRTHDAY_MS } from './dates';

/**
 * The Constellation exists only from 18 December 2026, 00:00 Mauritius.
 * Checked with the single experience clock (`now()`), which in a production
 * build is the device clock (plus server correction where an API exists):
 * the `?now=` test override only works in `vite dev` or with
 * VITE_ENABLE_TEST_CLOCK=true.
 */
export function constellationUnlocked(nowMs: number): boolean {
  return Number.isFinite(nowMs) && nowMs >= BIRTHDAY_MS;
}

/** The Constellation may be shown: it is the birthday (or later), or the owner key is on this device. */
export function constellationOpen(nowMs: number, ownerKey: boolean): boolean {
  return ownerKey || constellationUnlocked(nowMs);
}
