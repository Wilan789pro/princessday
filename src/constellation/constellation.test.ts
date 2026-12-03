import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FINALE_ID, GIFTS, REALMS, effortSummary, giftsInRealm, type RealmId } from '../content/gifts';
import { KNOWN_VISITOR_KEYS, clearVisitorProgress } from '../utils/experienceState';
import { constellationUnlocked } from '../utils/constellationGate';
import { BIRTHDAY_MS } from '../utils/dates';
import { CLUSTERS, SKY_H, SKY_W, starPosition } from './layout';
import { CONSTELLATION_SEEN_KEY, REACHED_KEY, currentLanding, landingStage, markConstellationSeen } from '../utils/landing';
import { VISITED_KEY, loadVisited, markVisited, saveVisited } from './visited';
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

describe('the gift registry', () => {
  it('has exactly 25 gifts numbered 1–25 with unique, stable kebab-case ids', () => {
    expect(GIFTS).toHaveLength(25);
    expect(GIFTS.map((g) => g.number)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    const ids = GIFTS.map((g) => g.id);
    expect(new Set(ids).size).toBe(25);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('has five realms in order, with exactly five gifts each', () => {
    expect(REALMS.map((r) => r.id)).toEqual(['castle', 'patisserie', 'world', 'dragons', 'starlight']);
    for (const r of REALMS) expect(giftsInRealm(r.id), r.id).toHaveLength(5);
  });

  it('has exactly one finale (THE 25th STAR, number 25) and one centrepiece per realm', () => {
    const finales = GIFTS.filter((g) => g.kind === 'finale');
    expect(finales.map((g) => [g.id, g.number])).toEqual([[FINALE_ID, 25]]);
    const centrepieces = GIFTS.filter((g) => g.kind === 'centrepiece');
    expect(centrepieces).toHaveLength(5);
    expect(new Set(centrepieces.map((g) => g.realm)).size).toBe(5);
  });

  it('matches the agreed plan: effort mix, personal-content gifts, a gift is ready only once its body is built', () => {
    expect(effortSummary()).toBe('25 gifts · 5 L / 12 M / 8 S');
    expect(GIFTS.filter((g) => g.needsPersonalContent).map((g) => g.id)).toEqual([
      'royal-letter',
      'sweetest-surprise',
      'next-chapter',
      'the-25th-star',
    ]);
    for (const g of GIFTS) {
      if (g.status === 'ready') expect(GIFT_BODIES[g.id], g.id).toBeDefined();
      expect(g.title.length).toBeGreaterThan(3);
      expect(g.tagline.length, g.id).toBeLessThanOrEqual(80);
    }
  });
});

describe('the sky layout fits a phone and every star is comfortable to tap', () => {
  const positions = REALMS.flatMap((r) => giftsInRealm(r.id).map((g, i) => ({ id: g.id, ...starPosition(r.id, i) })));

  it('places the final star at the very centre of the starlight cluster', () => {
    expect(positions.find((p) => p.id === FINALE_ID)).toMatchObject(CLUSTERS.starlight.centre);
  });

  it('keeps every 44 px target inside the sky and at least 44 px apart on a 360 px wide screen', () => {
    const px = 360 / SKY_W; // the sky keeps its aspect ratio: same scale both ways
    for (const p of positions) {
      expect(p.x * px - 22).toBeGreaterThanOrEqual(0);
      expect(p.x * px + 22).toBeLessThanOrEqual(360);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(SKY_H);
    }
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const d = Math.hypot(positions[i].x - positions[j].x, positions[i].y - positions[j].y) * px;
        expect(d, `${positions[i].id} ↔ ${positions[j].id}`).toBeGreaterThanOrEqual(44);
      }
    }
  });

  it('gives every realm a cluster', () => {
    expect(Object.keys(CLUSTERS).sort()).toEqual(([...REALMS.map((r) => r.id)] as RealmId[]).sort());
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
    expect(markVisited('grimoire', store)).toEqual(['grimoire']);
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
