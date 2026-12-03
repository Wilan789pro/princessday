import type { Gift } from './gifts';

/**
 * RELEASE GUARD. Until this moment, placeholder gifts may still ship (the site
 * only shows them from her birthday on). From here, a release with any
 * placeholder left fails – see gifts.release.test.ts and the Pages workflow.
 */
export const RELEASE_DEADLINE_ISO = '2026-12-16T00:00:00+04:00';
export const RELEASE_DEADLINE_MS = Date.parse(RELEASE_DEADLINE_ISO);

export interface ReleaseCheck {
  /** Gifts still marked 'placeholder' ("12 thailand-chapter"). */
  pending: string[];
  /** The same list once the deadline has passed (empty before it). */
  blocking: string[];
}

/** The personal words block a release from the deadline while they are still the committed example. */
export function personalBlocks(isExample: boolean, nowMs: number): boolean {
  return isExample && nowMs >= RELEASE_DEADLINE_MS;
}

export function releaseCheck(gifts: readonly Gift[], nowMs: number): ReleaseCheck {
  const pending = gifts.filter((g) => g.status === 'placeholder').map((g) => `${g.number} ${g.id}`);
  return { pending, blocking: nowMs >= RELEASE_DEADLINE_MS ? pending : [] };
}
