import { describe, expect, it } from 'vitest';
import { GIFTS } from './gifts';

/**
 * RELEASE GUARD. The GitHub Pages deploy runs the tests with PRISM_RELEASE=1
 * (.github/workflows/deploy.yml), so a deploy to her live site fails while
 * any gift is still a placeholder. Local runs leave the variable unset and
 * stay green.
 */
const RELEASE = process.env.PRISM_RELEASE === '1';

const placeholders = () => GIFTS.filter((g) => g.status === 'placeholder').map((g) => `${g.number} ${g.id}`);

describe('release guard', () => {
  it.skipIf(!RELEASE)('PRISM_RELEASE=1: no gift may still be a placeholder', () => {
    expect(placeholders(), 'These gifts are still placeholders – finish them before releasing').toEqual([]);
  });

  it('knows which gifts are still placeholders (informational, never fails locally)', () => {
    expect(Array.isArray(placeholders())).toBe(true);
  });
});
