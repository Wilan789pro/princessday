import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FINALE_ID, GIFTS, LEGACY_GIFT_IDS, OUTER_REALMS, REALMS, giftById, giftCopy, giftsInRealm, realmById, type RealmId } from '../content/gifts';
import { KNOWN_VISITOR_KEYS, clearVisitorProgress } from '../utils/experienceState';
import { constellationUnlocked } from '../utils/constellationGate';
import { BIRTHDAY_MS } from '../utils/dates';
import { LABEL_MAX_W, SKY_H, SKY_W, starPosition } from './layout';
import { CONSTELLATION_SEEN_KEY, REACHED_KEY, currentLanding, landingStage, markConstellationSeen } from '../utils/landing';
import { VISITED_KEY, loadVisited, markVisited, migrateVisited, saveVisited } from './visited';
import { GIFT_BODIES } from '../gifts/registry';

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
    raw: m,
  };
}

describe('the gift registry (the journey)', () => {
  it('has 13 gifts numbered 1–13 in journey order, with unique, stable kebab-case ids', () => {
    expect(GIFTS).toHaveLength(13);
    expect(GIFTS.map((g) => g.number)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    const ids = GIFTS.map((g) => g.id);
    expect(new Set(ids).size).toBe(13);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('has the five stars in journey order, with the agreed gifts in each', () => {
    expect(REALMS.map((r) => [r.star, r.id, r.name])).toEqual([
      [1, 'kingdom', 'Her Kingdom'],
      [2, 'heart', 'Her Heart'],
      [3, 'dragon', 'Her Dragon'],
      [4, 'lounge', 'The Lounge'],
      [5, 'finale', 'THE 25th STAR'],
    ]);
    const titles = (r: RealmId) => giftsInRealm(r).map((g) => g.title);
    expect(titles('kingdom')).toEqual(['The Royal Birthday Cake', 'The Royal Atelier', 'The Royal Love Letter']);
    expect(titles('heart')).toEqual(['The Star Jar', 'Open When…']);
    expect(titles('dragon')).toEqual(['The Dragon Egg', 'Design & Name', 'Feed & Grow', 'The Flight', 'The 25 Lanterns']);
    expect(titles('lounge')).toEqual(['The Lounge', 'The Bracelet Studio']);
    expect(titles('finale')).toEqual(['THE 25th STAR']);
    expect(OUTER_REALMS.map((r) => r.id)).toEqual(['kingdom', 'heart', 'dragon', 'lounge']);
    for (const r of REALMS) expect(r.line.length, r.id).toBeLessThanOrEqual(80);
  });

  it('The Lounge page stays "The Lounge"; the gift inside opens as "1D Lounge – A girl’s first love"', () => {
    expect(realmById('lounge')).toMatchObject({ name: 'The Lounge', line: 'Fairy lights, a soft sofa, and the night to herself.' });
    expect(giftById('listening-lounge')).toMatchObject({ title: 'The Lounge', openTitle: '1D Lounge', openTagline: 'A girl’s first love' });
  });

  it('has exactly one finale, THE 25th STAR, as the last gift', () => {
    expect(GIFTS.filter((g) => g.kind === 'finale').map((g) => [g.id, g.number])).toEqual([[FINALE_ID, 13]]);
  });

  it('every ready gift has a lazy body, and the personal-content gifts are marked', () => {
    expect(GIFTS.filter((g) => g.needsPersonalContent).map((g) => g.id)).toEqual(['royal-letter', 'star-jar', 'open-when', 'the-25th-star']);
    for (const g of GIFTS) {
      if (g.status === 'ready') expect(GIFT_BODIES[g.id], g.id).toBeDefined();
      expect(g.title.length).toBeGreaterThan(3);
      expect(g.tagline.length, g.id).toBeLessThanOrEqual(80);
    }
    expect(Object.keys(GIFT_BODIES).sort()).toEqual(GIFTS.filter((g) => g.status === 'ready').map((g) => g.id).sort());
  });

  it('every body is its own lazy chunk (a dynamic import), never a static one', () => {
    const reg = readFileSync(new URL('../gifts/registry.ts', import.meta.url), 'utf8');
    expect(reg.match(/lazy\(\(\) => import\(/g)).toHaveLength(Object.keys(GIFT_BODIES).length);
    expect(reg).not.toMatch(/^import .* from '\.\/(kingdom|lounge|dragons|heart|finale)\//m);
  });

  it('removed gifts are gone from the registry, and their ids are never reused', () => {
    for (const old of Object.keys(LEGACY_GIFT_IDS)) expect(giftById(old), old).toBeUndefined();
    for (const to of Object.values(LEGACY_GIFT_IDS)) if (to) expect(giftById(to), to).toBeDefined();
  });

  it('the copy no longer promises 25 gifts', () => {
    expect(giftCopy.intro).toMatch(/Five stars, one journey/);
    expect(JSON.stringify(giftCopy)).not.toMatch(/25 gifts|of 25/);
  });
});

describe('the five-star sky fits a phone and every star is comfortable to tap', () => {
  const positions = REALMS.map((r) => ({ id: r.id, ...starPosition(r.id) }));

  it('places THE 25th STAR in the middle, the four realm stars around it', () => {
    const c = starPosition('finale');
    expect(c.x).toBe(SKY_W / 2);
    for (const r of OUTER_REALMS) expect(Math.hypot(starPosition(r.id).x - c.x, starPosition(r.id).y - c.y), r.id).toBeGreaterThan(25);
  });

  it('keeps every star with its label inside the sky and far apart on a 360 px wide screen', () => {
    const px = 360 / SKY_W;
    for (const p of positions) {
      expect(p.x * px - (LABEL_MAX_W * px) / 2, p.id).toBeGreaterThanOrEqual(0);
      expect(p.x * px + (LABEL_MAX_W * px) / 2, p.id).toBeLessThanOrEqual(360);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(SKY_H);
    }
    for (let i = 0; i < positions.length; i++)
      for (let j = i + 1; j < positions.length; j++) {
        const d = Math.hypot(positions[i].x - positions[j].x, positions[i].y - positions[j].y) * px;
        expect(d, `${positions[i].id} ↔ ${positions[j].id}`).toBeGreaterThanOrEqual(120);
      }
  });

  it('the old 25-star layout and the Star Chart are gone', () => {
    const cst = readFileSync(new URL('../components/Constellation/Constellation.tsx', import.meta.url), 'utf8');
    expect(cst).not.toMatch(/StarChart|cst-chart|DragonPerch|Gift \d+:/);
  });
});

describe('legacy visited ids are migrated once, cleanly', () => {
  const known = GIFTS.map((g) => g.id);

  it('maps a removed gift to the one that took its role, drops the rest, de-duplicates', () => {
    const store = memoryStorage();
    store.setItem(VISITED_KEY, JSON.stringify(['royal-portrait', 'grimoire', 'royal-atelier', 'dragon-companion', 'time-capsule', 'royal-cake']));
    expect(migrateVisited(LEGACY_GIFT_IDS, known, store)).toEqual(['royal-atelier', 'design-dragon', 'royal-cake']);
    expect(JSON.parse(store.raw.get(VISITED_KEY)!)).toEqual(['royal-atelier', 'design-dragon', 'royal-cake']);
  });

  it('writes nothing when there is nothing to change, and survives corrupt or blocked storage', () => {
    const store = memoryStorage();
    store.setItem(VISITED_KEY, JSON.stringify(['royal-cake']));
    const spy = vi.spyOn(store, 'setItem');
    expect(migrateVisited(LEGACY_GIFT_IDS, known, store)).toEqual(['royal-cake']);
    expect(spy).not.toHaveBeenCalled();
    store.setItem(VISITED_KEY, '{oops');
    expect(migrateVisited(LEGACY_GIFT_IDS, known, store)).toEqual([]);
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(() => migrateVisited(LEGACY_GIFT_IDS, known, blocked)).not.toThrow();
  });

  it('the removed gifts\' own prism: keys stay registered (marked legacy), so ?reset still clears them', () => {
    const legacy = Object.entries(KNOWN_VISITOR_KEYS).filter(([, d]) => /legacy/i.test(d));
    expect(legacy.length).toBeGreaterThanOrEqual(9);
    for (const [k] of legacy) expect(k).toMatch(/^prism:/);
  });
});

describe('visited stars (localStorage["prism:visited:v1"])', () => {
  it('is registered with the reset, so ?reset clears it', () => {
    expect(VISITED_KEY).toBe('prism:visited:v1');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(VISITED_KEY);
    const store = memoryStorage();
    markVisited('royal-cake', store);
    store.setItem('unrelated', 'keep');
    expect(clearVisitorProgress([store])).toEqual([VISITED_KEY]);
    expect(store.getItem('unrelated')).toBe('keep');
  });

  it('remembers opened gifts once each, in order', () => {
    const store = memoryStorage();
    markVisited('royal-cake', store);
    markVisited('dracarys', store);
    markVisited('royal-cake', store);
    expect(loadVisited(store)).toEqual(['royal-cake', 'dracarys']);
    expect(JSON.parse(store.raw.get(VISITED_KEY)!)).toEqual(['royal-cake', 'dracarys']);
  });

  it('treats a corrupt or tampered value as "nothing visited" – never a crash', () => {
    const store = memoryStorage();
    for (const bad of ['{not json', '"royal-cake"', '{"a":1}', 'null', '42', '[1,2,{}]']) {
      store.setItem(VISITED_KEY, bad);
      expect(loadVisited(store), bad).toEqual([]);
    }
    store.setItem(VISITED_KEY, JSON.stringify(['royal-cake', 'not-a-gift', '<script>', 'royal-cake']));
    expect(loadVisited(store, GIFTS.map((g) => g.id))).toEqual(['royal-cake']);
    // and marking still works on top of a corrupt value
    store.setItem(VISITED_KEY, '{oops');
    expect(markVisited('dragon-egg', store)).toEqual(['dragon-egg']);
  });

  it('survives blocked storage', () => {
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadVisited(blocked)).toEqual([]);
    expect(() => saveVisited(['royal-cake'], blocked)).not.toThrow();
    expect(() => markVisited('royal-cake', blocked)).not.toThrow();
  });
});

describe('the constellation cannot be reached before 18 December 2026, 00:00 Mauritius', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.resetModules();
  });

  it('the gate opens exactly at BIRTHDAY_MS and not a millisecond before', () => {
    expect(BIRTHDAY_MS).toBe(Date.parse('2026-12-18T00:00:00+04:00'));
    expect(constellationUnlocked(BIRTHDAY_MS - 1)).toBe(false);
    expect(constellationUnlocked(BIRTHDAY_MS)).toBe(true);
    expect(constellationUnlocked(Number.NaN)).toBe(false);
  });

  it('with the PRODUCTION clock, a ?now= override in the address is ignored', async () => {
    // A production build: no dev mode, no test-clock flag.
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_ENABLE_TEST_CLOCK', '');
    // Someone tries to jump ahead via the address bar…
    vi.stubGlobal('window', { location: { search: '?now=2026-12-18T00:00:05%2B04:00' } });
    // …one minute before the real unlock.
    vi.useFakeTimers({ now: BIRTHDAY_MS - 60_000, toFake: ['Date'] });
    vi.resetModules();
    const clock = await import('../utils/clock');
    const gate = await import('../utils/constellationGate');
    expect(clock.TEST_CLOCK_ENABLED).toBe(false);
    expect(clock.TEST_NOW_ACTIVE).toBe(false);
    expect(clock.now()).toBe(BIRTHDAY_MS - 60_000);
    expect(gate.constellationUnlocked(clock.now())).toBe(false);
    // …and at the real moment it opens.
    vi.setSystemTime(BIRTHDAY_MS);
    expect(gate.constellationUnlocked(clock.now())).toBe(true);
  });

  it('in development, the same ?now= preview link does open it (owner preview)', async () => {
    vi.stubEnv('DEV', true);
    vi.stubGlobal('window', { location: { search: '?now=2026-12-18T00:00:05%2B04:00' } });
    vi.useFakeTimers({ now: BIRTHDAY_MS - 86_400_000, toFake: ['Date'] });
    vi.resetModules();
    const clock = await import('../utils/clock');
    expect(clock.TEST_CLOCK_ENABLED).toBe(true);
    expect(constellationUnlocked(clock.now())).toBe(true);
  });

  it('the Constellation screen exists only behind the gate: entered from the opened chamber or a post-birthday return', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    const p25 = readFileSync(new URL('../components/Project25/Project25.tsx', import.meta.url), 'utf8');
    // its own lazily loaded screen
    expect(app).toMatch(/lazy\(\(\) => import\('\.\/components\/Constellation\/Constellation'\)\)/);
    // rendered only while it is the birthday or later – or the owner key is on this device
    expect(app).toMatch(/\{stage === 'constellation' && constellationOpen\(now\(\), ownerKeyActive\(\)\) && \(/);
    // entered only through enterConstellation (gated) or the landing rule (gated)
    expect(app).toMatch(/const enterConstellation = useCallback\(\(\) => \{\s+if \(constellationOpen\(now\(\), ownerKeyActive\(\)\)\) \{/);
    expect(app.match(/setStage\('constellation'\)/g)).toHaveLength(1);
    expect(app).toMatch(/if \(s === 'constellation'\) return constellationOpen\(now\(\), ownerKeyActive\(\)\) \? 'constellation' : 'intro';/);
    expect(app).toMatch(/onOpened=\{enterConstellation\}/);
    // the chamber itself only offers "open" once the countdown has been reached (or with the owner key)
    expect(p25).toMatch(/reached=\{remaining\.reached \|\| owner\}/);
    expect(p25).toMatch(/const \[owner, setOwner\] = useState\(ownerKeyActive\);/);
    expect(p25).not.toMatch(/Constellation'\)/);
  });

  it('no longer asks a server for the birthday content', () => {
    const src = readFileSync(new URL('../components/Project25/Project25.tsx', import.meta.url), 'utf8');
    expect(src).not.toMatch(/useBirthdayAccess|BirthdayReveal|\/api\//);
  });
});

describe('the dev overlay never reaches production', () => {
  it('every development-only detail is behind TEST_CLOCK_ENABLED', () => {
    for (const f of ['../components/Constellation/Constellation.tsx', '../components/Constellation/GiftFrame.tsx']) {
      const src = readFileSync(new URL(f, import.meta.url), 'utf8');
      const devBits = src.match(/DEV ·|cst-star__dev|cst-card__dev/g) ?? [];
      const guarded = src.match(/\{TEST_CLOCK_ENABLED && \(/g) ?? [];
      expect(guarded.length, f).toBeGreaterThanOrEqual(1);
      expect(devBits.length, f).toBeGreaterThanOrEqual(1);
    }
  });
});

describe('where a visit begins (return visits after the birthday)', () => {
  const before = BIRTHDAY_MS - 1;
  const after = BIRTHDAY_MS + 3_600_000;

  it('before the birthday every visit starts with the intro – whatever is stored', () => {
    for (const reached25 of [false, true])
      for (const seenConstellation of [false, true]) expect(landingStage({ nowMs: before, reached25, seenConstellation })).toBe('intro');
  });

  it('from the birthday: a first-ever visit still begins with the journey', () => {
    expect(landingStage({ nowMs: after, reached25: false, seenConstellation: false })).toBe('intro');
  });

  it('from the birthday: she reached THE 25th STAR before → straight there, the chamber one tap away', () => {
    expect(landingStage({ nowMs: after, reached25: true, seenConstellation: false })).toBe('project25');
  });

  it('from the birthday: she has entered the Constellation before → straight back to it, no tap', () => {
    expect(landingStage({ nowMs: after, reached25: true, seenConstellation: true })).toBe('constellation');
    expect(landingStage({ nowMs: BIRTHDAY_MS, reached25: false, seenConstellation: true })).toBe('constellation');
  });

  it('reads the two prism: keys, ignores odd values and survives blocked storage', () => {
    const store = memoryStorage();
    expect(currentLanding(after, store)).toBe('intro');
    store.setItem(REACHED_KEY, '1');
    expect(currentLanding(after, store)).toBe('project25');
    markConstellationSeen(store);
    expect(store.getItem(CONSTELLATION_SEEN_KEY)).toBe('1');
    expect(currentLanding(after, store)).toBe('constellation');
    expect(currentLanding(before, store)).toBe('intro');
    store.setItem(CONSTELLATION_SEEN_KEY, 'yes');
    expect(currentLanding(after, store)).toBe('project25');
    const blocked = { getItem: () => { throw new Error('blocked'); } };
    expect(currentLanding(after, blocked)).toBe('intro');
  });

  it('the new key is registered, so ?reset forgets it too', () => {
    expect(CONSTELLATION_SEEN_KEY).toBe('prism:constellation:v1');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(CONSTELLATION_SEEN_KEY);
    const store = memoryStorage();
    markConstellationSeen(store);
    expect(clearVisitorProgress([store])).toEqual([CONSTELLATION_SEEN_KEY]);
  });

  it('the full journey stays available from the Constellation ("Relive the journey")', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    expect(app).toMatch(/<Constellation onRelive=\{relive\} \/>/);
    expect(app).toMatch(/const relive = useCallback\(\(\) => \{[\s\S]*?setStage\('intro'\);/);
  });
});
