import { describe, expect, it } from 'vitest';
import { GIFTS, type Gift } from './gifts';
import { personalIsExample } from './personal';
import { RELEASE_DEADLINE_MS, personalBlocks, releaseCheck } from './releaseGuard';

/**
 * RELEASE GUARD. The GitHub Pages deploy runs the tests with PRISM_RELEASE=1
 * (.github/workflows/deploy.yml). From 16 December 2026, 00:00 Mauritius,
 * a deploy fails while any gift is still a placeholder; before that it passes
 * with a note. Local runs leave the variable unset.
 */
const RELEASE = process.env.PRISM_RELEASE === '1';

describe('release guard', () => {
  it.skipIf(!RELEASE)('PRISM_RELEASE=1: no placeholder gifts from 16 December (Mauritius) on', () => {
    const r = releaseCheck(GIFTS, Date.now());
    if (r.pending.length && !r.blocking.length) {
      console.info(`Release guard: ${r.pending.length} gift(s) still placeholders (allowed until 16 Dec 2026, 00:00 Mauritius): ${r.pending.join(', ')}`);
    }
    expect(r.blocking, 'These gifts are still placeholders – finish them before releasing').toEqual([]);
  });

  it.skipIf(!RELEASE)('PRISM_RELEASE=1: the personal words are real from 16 December (Mauritius) on', () => {
    if (personalIsExample && !personalBlocks(true, Date.now())) {
      console.info('Release guard: the personal words are still the placeholders (allowed until 16 Dec 2026, 00:00 Mauritius). Add the PRISM_PERSONAL_TXT secret (letter, 25 REASONS, at least one OPEN WHEN, finale) on 17 December.');
    }
    expect(personalBlocks(personalIsExample, Date.now()), 'The build still uses placeholder personal words (letter, REASONS or OPEN WHEN) – update the PRISM_PERSONAL_TXT secret').toBe(false);
  });

  it('the example personal words block a release only from the deadline; real words never do', () => {
    expect(personalBlocks(true, RELEASE_DEADLINE_MS - 1)).toBe(false);
    expect(personalBlocks(true, RELEASE_DEADLINE_MS)).toBe(true);
    expect(personalBlocks(false, RELEASE_DEADLINE_MS + 86_400_000)).toBe(false);
  });

  const ready = (g: Gift): Gift => ({ ...g, status: 'ready' });

  it('before the deadline: placeholders are listed but do not block', () => {
    const r = releaseCheck(GIFTS, RELEASE_DEADLINE_MS - 1);
    expect(r.pending).toHaveLength(GIFTS.filter((g) => g.status === 'placeholder').length);
    expect(r.blocking).toEqual([]);
  });

  it('from the deadline: every placeholder blocks the release', () => {
    expect(RELEASE_DEADLINE_MS).toBe(Date.parse('2026-12-16T00:00:00+04:00'));
    const gifts = GIFTS.map((g, i): Gift => (i === 6 ? { ...g, status: 'placeholder' } : ready(g)));
    expect(releaseCheck(gifts, RELEASE_DEADLINE_MS).blocking).toEqual(['7 design-dragon']);
    expect(releaseCheck(gifts, RELEASE_DEADLINE_MS + 86_400_000).blocking).toEqual(['7 design-dragon']);
  });

  it('with every gift ready, nothing blocks – before or after the deadline', () => {
    const all = GIFTS.map(ready);
    expect(releaseCheck(all, RELEASE_DEADLINE_MS - 1).blocking).toEqual([]);
    expect(releaseCheck(all, RELEASE_DEADLINE_MS + 1).blocking).toEqual([]);
  });
});
