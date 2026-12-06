import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OUTER_REALMS, SPOILER_WORDS, giftCopy, giftsInRealm, realmById, type RealmId } from '../content/gifts';
import { RealmPage } from '../components/Constellation/RealmPage';
import { ORDER, complete, sanitizeJourney, type Journey } from './journey';

/*
 * No spoilers: a realm's page is seen while its gifts are still sealed "?", so
 * its line (and everything shown before a gift opens) must never name or hint at
 * a gift inside. SPOILER_WORDS in content/gifts.ts is the banned list per realm.
 */

// "star" is the sky's own word ("Star II", "A new star wakes"); the Star Jar is guarded by "jar", "reason", "paper", "fold".
const STOP = new Set(['royal', 'the', 'your', 'with', 'when', 'star']);
/** Key nouns from the realm's gift titles, e.g. "cake", "atelier", "letter". */
const titleWords = (r: RealmId) =>
  giftsInRealm(r)
    .flatMap((g) => [g.title, g.openTitle ?? ''])
    .flatMap((t) => t.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((w) => w.length >= 3 && !STOP.has(w));
const banned = (r: RealmId) => [...new Set([...SPOILER_WORDS[r], ...titleWords(r)])];
const has = (text: string, word: string) => new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es)?([^a-z0-9]|$)`, 'i').test(text);

/** The journey as it is the moment a realm is reached: every earlier gift done, nothing inside opened. */
const arriving = (r: RealmId): Journey => {
  const first = ORDER.indexOf(giftsInRealm(r)[0].id);
  return ORDER.slice(0, first).reduce(complete, sanitizeJourney(null));
};
const text = (html: string) =>
  html
    .replace(/aria-label="([^"]*)"/g, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

describe('no spoilers in realm copy', () => {
  it('every outer realm has its own banned list', () => {
    for (const r of OUTER_REALMS) expect(SPOILER_WORDS[r.id].length, r.id).toBeGreaterThan(5);
  });

  for (const r of OUTER_REALMS) {
    it(`${r.name}: its line names none of its gifts ("${r.line}")`, () => {
      for (const w of banned(r.id)) expect(has(r.line, w), `"${w}" in ${r.id} line`).toBe(false);
    });

    it(`${r.name}: arriving on the page, the title and line give nothing away`, () => {
      const html = renderToStaticMarkup(<RealmPage realm={realmById(r.id)} journey={arriving(r.id)} reduced covered={false} onOpenGift={() => {}} onClose={() => {}} />);
      // the eyebrow ("Star II") and the realm's own name are allowed; everything else stays neutral
      const hero = text(html.slice(html.indexOf('realm__hero'), html.indexOf('realm__cards')))
        .replace(/Star [IV]+/, ' ')
        .replace(r.name, ' ');
      expect(hero).toContain(r.line);
      for (const w of banned(r.id)) expect(has(hero, w), `"${w}" in ${r.id} hero`).toBe(false);
      // the sealed gifts: neutral words only
      const later = giftsInRealm(r.id).slice(1);
      for (const g of later) expect(text(html), g.title).not.toContain(g.title);
      expect((html.match(new RegExp(giftCopy.notYet, 'g')) ?? []).length).toBe(later.length);
    });
  }

  it('the copy shown before a gift opens is neutral', () => {
    // ("Star III, still sleeping" names the sky's own stars, so it is not checked against the Star Jar's words)
    const neutral = [giftCopy.notYet, giftCopy.sealedGift(2), giftCopy.revealed('Her Dragon')].join(' ');
    for (const r of OUTER_REALMS) for (const w of SPOILER_WORDS[r.id]) expect(has(neutral, w), w).toBe(false);
  });

  it('THE 25th STAR keeps its line', () => {
    expect(realmById('finale').line).toBe('The last star – and the brightest.');
  });
});
