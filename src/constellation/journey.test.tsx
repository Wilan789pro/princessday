import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CONTINUE_ONLY_AFTER_MOMENT, GIFTS, NEEDS_GROWN_DRAGON, REALMS, giftById, giftCopy, giftsInRealm, realmById, type RealmId } from '../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../utils/experienceState';
import { Sky } from '../components/Constellation/Constellation';
import { RealmPage } from '../components/Constellation/RealmPage';
import { CONTINUE_AFTER_MS, GiftFrame } from '../components/Constellation/GiftFrame';
import {
  FRESH,
  JOURNEY_KEY,
  ORDER,
  complete,
  currentRealm,
  giftUnlocked,
  journeyStore,
  markSeen,
  nextGift,
  pendingReveals,
  realmComplete,
  realmUnlocked,
  sanitizeJourney,
  type Journey,
} from './journey';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), raw: m };
}

const fresh = (): Journey => sanitizeJourney(null);
/** Every gift up to and including `id` done. */
const doneThrough = (id: string): Journey => ORDER.slice(0, ORDER.indexOf(id) + 1).reduce(complete, fresh());

/** Every name that must stay hidden while its star or gift is not reached. */
const realmNames = (r: RealmId) => [realmById(r).name];
const giftNames = (r: RealmId) => giftsInRealm(r).flatMap((g) => [g.title, g.openTitle].filter(Boolean) as string[]);

describe('the journey order', () => {
  it('follows the stars: Kingdom → Heart → Dragon → Lounge → THE 25th STAR, gifts in order inside each', () => {
    expect(ORDER).toEqual([
      'royal-cake',
      'royal-atelier',
      'royal-letter',
      'star-jar',
      'open-when',
      'dragon-egg',
      'design-dragon',
      'feed-grow',
      'dragon-flight',
      'dracarys',
      'listening-lounge',
      'bracelet-studio',
      'the-25th-star',
    ]);
    expect(ORDER).toEqual([...GIFTS].sort((a, b) => a.number - b.number).map((g) => g.id));
  });

  it('a fresh journey opens only the first gift of the first star', () => {
    const j = fresh();
    expect(ORDER.filter((id) => giftUnlocked(j, id))).toEqual(['royal-cake']);
    expect(REALMS.filter((r) => realmUnlocked(j, r.id)).map((r) => r.id)).toEqual(['kingdom']);
    expect(currentRealm(j)).toBe('kingdom');
  });

  it('each completed gift opens exactly the next one; a finished star opens the next star', () => {
    let j = fresh();
    for (let i = 0; i < ORDER.length; i++) {
      expect(giftUnlocked(j, ORDER[i]), ORDER[i]).toBe(true);
      if (i + 1 < ORDER.length) expect(giftUnlocked(j, ORDER[i + 1]), ORDER[i + 1]).toBe(false);
      j = complete(j, ORDER[i]);
    }
    expect(currentRealm(j)).toBeNull();
    for (const r of REALMS) expect(realmComplete(j, r.id), r.id).toBe(true);
    expect(realmUnlocked(doneThrough('royal-atelier'), 'heart')).toBe(false);
    expect(realmUnlocked(doneThrough('royal-letter'), 'heart')).toBe(true);
    expect(realmUnlocked(doneThrough('bracelet-studio'), 'finale')).toBe(true);
    expect(realmUnlocked(doneThrough('listening-lounge'), 'finale')).toBe(false);
  });

  it('completed gifts stay open to revisit; completing twice changes nothing', () => {
    const j = doneThrough('open-when');
    for (const id of ORDER.slice(0, 5)) expect(giftUnlocked(j, id)).toBe(true);
    expect(complete(j, 'royal-cake')).toBe(j);
    expect(complete(j, 'not-a-gift')).toBe(j);
    expect(nextGift('royal-letter')).toBe('star-jar');
    expect(nextGift('the-25th-star')).toBeNull();
  });

  it('a newly opened star plays its reveal once, back on the stars', () => {
    let j = doneThrough('royal-letter');
    expect(pendingReveals(j)).toEqual(['heart']);
    j = markSeen(j, ['heart']);
    expect(pendingReveals(j)).toEqual([]);
    expect(pendingReveals(fresh())).toEqual([]); // the first star is awake from the start
  });

  it('the owner\'s "unlock all" opens every star and gift', () => {
    const j = { ...fresh(), all: true };
    for (const id of ORDER) expect(giftUnlocked(j, id), id).toBe(true);
    for (const r of REALMS) expect(realmUnlocked(j, r.id), r.id).toBe(true);
  });
});

describe('localStorage["prism:journey:v1"]', () => {
  it('is versioned, registered with the reset, and round-trips', () => {
    expect(JOURNEY_KEY).toBe('prism:journey:v1');
    expect(journeyStore.key).toBe(JOURNEY_KEY);
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(JOURNEY_KEY);
    const s = memoryStorage();
    const j = markSeen(doneThrough('royal-letter'), ['heart']);
    journeyStore.save(j, s);
    expect(journeyStore.load(s)).toEqual(j);
  });

  it('corrupt or tampered data starts the journey from the beginning – never a crash', () => {
    const s = memoryStorage();
    for (const bad of ['{oops', 'null', '42', '"x"', '[]', '{"done":"royal-cake"}']) {
      s.setItem(JOURNEY_KEY, bad);
      expect(journeyStore.load(s), bad).toEqual(FRESH);
    }
    s.setItem(JOURNEY_KEY, JSON.stringify({ done: ['royal-cake', '<script>', 'royal-cake', 7], seen: ['lounge', 'nowhere'], all: 'yes' }));
    expect(journeyStore.load(s)).toEqual({ done: ['royal-cake'], seen: ['kingdom', 'lounge'], all: false });
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(journeyStore.load(blocked)).toEqual(FRESH);
    expect(() => journeyStore.save(fresh(), blocked)).not.toThrow();
  });
});

describe('hidden names: nothing of a star or gift that is not reached is in the markup', () => {
  const sky = (j: Journey) => renderToStaticMarkup(<Sky journey={j} waking={[]} onOpen={() => {}} />);

  it('a fresh sky names only Her Kingdom; the others are numerals, "Not yet…" and "still sleeping"', () => {
    const html = sky(fresh());
    expect(html).toContain('Her Kingdom');
    for (const r of ['heart', 'dragon', 'lounge', 'finale'] as const) for (const n of realmNames(r)) expect(html, n).not.toContain(n);
    for (const r of REALMS) for (const n of giftNames(r.id)) expect(html, n).not.toContain(n);
    expect(html).not.toMatch(/25th STAR/i);
    for (const n of ['II', 'III', 'IV', 'V']) expect(html).toContain(`aria-label="Star ${n}, still sleeping"`);
    expect((html.match(/Not yet…/g) ?? []).length).toBe(4);
    // veiled stars are not buttons: nothing to tap, nothing to name
    expect((html.match(/<button/g) ?? []).length).toBe(1);
  });

  it('each star\'s name appears only once it is reached', () => {
    const steps: [string, RealmId][] = [
      ['royal-letter', 'heart'],
      ['open-when', 'dragon'],
      ['dracarys', 'lounge'],
      ['bracelet-studio', 'finale'],
    ];
    for (const [through, opens] of steps) {
      const before = sky(doneThrough(ORDER[ORDER.indexOf(through) - 1]));
      const after = sky(doneThrough(through));
      for (const n of realmNames(opens).slice(0, 1)) {
        expect(before, `${opens} before`).not.toContain(n);
        expect(after, `${opens} after`).toContain(n);
      }
    }
  });

  it('inside a star, only reached gifts are named; the rest are "?" cards with a neutral label', () => {
    const page = (r: RealmId, j: Journey) =>
      renderToStaticMarkup(<RealmPage realm={realmById(r)} journey={j} reduced covered={false} onOpenGift={() => {}} onClose={() => {}} />);
    const html = page('kingdom', fresh());
    expect(html).toContain('The Royal Birthday Cake');
    expect(html).not.toContain('Royal Atelier');
    expect(html).not.toContain('Love Letter');
    expect(html).toContain('aria-label="Gift 2, still sealed"');
    expect(html).toContain('aria-label="Gift 3, still sealed"');
    expect(html).toMatch(/realm-card is-next/);
    const dragon = page('dragon', doneThrough('dragon-egg'));
    expect(dragon).toContain('Design &amp; Name');
    for (const n of ['Feed &amp; Grow', 'The Flight', '25 Lanterns']) expect(dragon, n).not.toContain(n);
    // The Lounge page keeps its gift's 1D reveal for inside the gift
    const lounge = page('lounge', doneThrough('dracarys'));
    expect(lounge).toContain('Fairy lights, a soft sofa');
    expect(lounge).not.toContain('1D Lounge');
    expect(lounge).not.toContain('first love');
  });
});

describe('"Continue ✨" – generous, never a trap', () => {
  const frame = (id: string, done: boolean) => {
    const gift = giftById(id)!;
    return renderToStaticMarkup(<GiftFrame gift={gift} realm={realmById(gift.realm)} reduced done={done} onClose={() => {}} onMoment={() => {}} onContinue={id === 'the-25th-star' ? undefined : () => {}} />);
  };

  it('shows at once when the gift\'s moment has happened, and after 20 s or any interaction otherwise', () => {
    expect(frame('royal-cake', true)).toContain('Continue ✨');
    expect(frame('royal-cake', false)).not.toContain('Continue ✨');
    expect(CONTINUE_AFTER_MS).toBe(20_000);
    const src = readFileSync(new URL('../components/Constellation/GiftFrame.tsx', import.meta.url), 'utf8');
    expect(src).toContain('onPointerDownCapture={() => setTouched(true)}');
    expect(src).toContain('const canContinue = !!onContinue && (done || (!strict && (touched || waited)));');
  });

  it('Feed & Grow: "Continue" only once her dragon is fully grown; the Flight and the Lanterns wait for it', () => {
    expect(CONTINUE_ONLY_AFTER_MOMENT).toEqual(['feed-grow']);
    expect(NEEDS_GROWN_DRAGON).toEqual(['dragon-flight', 'dracarys']);
    const src = readFileSync(new URL('../components/Constellation/GiftFrame.tsx', import.meta.url), 'utf8');
    expect(src).toContain('const strict = CONTINUE_ONLY_AFTER_MOMENT.includes(gift.id);');
    // the journey: even with The Flight marked done (an old save), the Lanterns wait for Feed & Grow's moment
    const j = { done: ['royal-cake', 'royal-atelier', 'royal-letter', 'star-jar', 'open-when', 'dragon-egg', 'design-dragon', 'dragon-flight'], seen: ['kingdom'] as RealmId[], all: false };
    expect(giftUnlocked(j, 'dragon-flight')).toBe(false);
    expect(giftUnlocked(j, 'dracarys')).toBe(false);
    const grown = { ...j, done: [...j.done, 'feed-grow'] };
    expect(giftUnlocked(grown, 'dragon-flight')).toBe(true);
    expect(giftUnlocked(grown, 'dracarys')).toBe(true);
  });

  it('its place is kept before it appears, so nothing moves under her first tap (360 px: it wraps to a second row)', () => {
    const before = frame('royal-cake', false);
    expect(before).toMatch(/<span class="btn btn--gold gift__slot" aria-hidden="true"><\/span>/);
    expect(frame('royal-cake', true)).not.toContain('gift__slot');
    expect(frame('the-25th-star', true)).not.toContain('gift__slot');
    const css = readFileSync(new URL('../components/Constellation/Constellation.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.gift__slot \{[^}]*visibility: hidden;/);
    expect(css).toContain(`content: '${giftCopy.continue}'`);
  });

  it('the finale has no Continue and one back control only', () => {
    const html = frame('the-25th-star', true);
    expect(html).not.toContain('Continue ✨');
    expect(html).not.toContain('gift__x');
    expect((html.match(/Back to the stars/g) ?? []).length).toBe(1);
  });

  it('every gift reports its moment (or relies on Continue)', () => {
    const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
    expect(src('../gifts/kingdom/RoyalCake.tsx')).toContain('onMoment?.()');
    expect(src('../components/Atelier/Atelier.tsx')).toContain('onMoment?.()');
    expect(src('../gifts/heart/RoyalLetter.tsx')).toContain('onMoment?.()');
    for (const f of ['heart/StarJar', 'heart/OpenWhen', 'dragons/DragonEgg', 'dragons/DesignDragon', 'dragons/FeedGrow', 'dragons/Flight', 'dragons/Lanterns', 'lounge/ListeningLounge', 'lounge/BraceletStudio', 'finale/The25thStar']) expect(src(`../gifts/${f}.tsx`), f).toContain('onMoment?.()');
  });

  it('leaving Design & Name by any way leaves a named, hatched dragon behind', () => {
    const src = readFileSync(new URL('../components/Constellation/Constellation.tsx', import.meta.url), 'utf8');
    expect(src).toContain("if (cur === 'design-dragon' && id !== cur) ensureDragonNamed();");
    expect(src).toContain("if (id === 'design-dragon') ensureDragonNamed();");
  });
});
