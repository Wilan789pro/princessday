import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrincessAvatar } from '../components/Avatar/PrincessAvatar';
import { KNOWN_VISITOR_KEYS } from '../utils/experienceState';
import { avatarPreviewRequested } from '../utils/devPreview';
import {
  AVATAR_KEY,
  BLUSH_IDS,
  CROWN_IDS,
  DEFAULT_AVATAR,
  EARRING_IDS,
  GEM_IDS,
  GOWN_COLOUR_IDS,
  LEGACY_AVATAR_KEY,
  LINER_IDS,
  LIP_IDS,
  NECKLACE_IDS,
  OUTFIT_IDS,
  SHADOW_IDS,
  loadAvatar,
  migrateV1,
  sanitizeAvatar,
  saveAvatar,
  type AvatarConfig,
} from './config';
import { CROWNS } from './crowns';
import { LIKENESS } from './likeness';
import { OUTFITS } from './outfits';
import { GOWN_COLOURS } from './palette';
import { surpriseLook } from './surprise';

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    raw: m,
  };
}

/** A small seeded PRNG, so the "random" samples are the same on every run. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const render = (config: AvatarConfig, extra = {}) => renderToStaticMarkup(<PrincessAvatar config={config} glow {...extra} />);
const look = (over: Partial<AvatarConfig>): AvatarConfig => ({ ...DEFAULT_AVATAR, ...over });

/** Every option of every category, as a single-field change from her default look. */
const SINGLE_CHANGES: Partial<AvatarConfig>[] = [
  ...OUTFIT_IDS.flatMap((outfit) => GOWN_COLOUR_IDS.map((colour) => ({ outfit, colour }))),
  { outfit: 'ball-gown', sparkleHem: true },
  { outfit: 'a-line', sparkleHem: true },
  { outfit: 'flowing', sparkleHem: true },
  ...OUTFIT_IDS.map((outfit) => ({ outfit, print: 'hearts-diamonds' as const, diamondHem: true })),
  { cheek: 'diamond-gem' as const },
  { cheek: 'heart-mark' as const },
  ...CROWN_IDS.flatMap((crown) => GEM_IDS.map((gem) => ({ crown, gem }))),
  ...LIP_IDS.map((lips) => ({ lips })),
  ...BLUSH_IDS.map((blush) => ({ blush })),
  ...SHADOW_IDS.map((shadow) => ({ shadow })),
  ...LINER_IDS.map((liner) => ({ liner })),
  { sparkle: true },
  { sunglasses: false },
  ...EARRING_IDS.map((earrings) => ({ earrings })),
  ...NECKLACE_IDS.map((necklace) => ({ necklace })),
];

function randomLook(rand: () => number): AvatarConfig {
  const p = <T,>(l: readonly T[]) => l[Math.floor(rand() * l.length)];
  return {
    outfit: p(OUTFIT_IDS),
    colour: p(GOWN_COLOUR_IDS),
    sparkleHem: rand() < 0.5,
    diamondHem: rand() < 0.5,
    print: rand() < 0.5 ? 'hearts-diamonds' : 'none',
    crown: p(CROWN_IDS),
    gem: p(GEM_IDS),
    lips: p(LIP_IDS),
    blush: p(BLUSH_IDS),
    shadow: p(SHADOW_IDS),
    liner: p(LINER_IDS),
    sparkle: rand() < 0.5,
    cheek: p(['none', 'diamond-gem', 'heart-mark'] as const),
    sunglasses: rand() < 0.5,
    earrings: p(EARRING_IDS),
    necklace: p(NECKLACE_IDS),
  };
}

/** The heaviest look we can build: every layer on, the busiest options. */
const HEAVIEST: AvatarConfig = {
  outfit: 'flowing',
  colour: 'midnight',
  sparkleHem: true,
  diamondHem: true,
  print: 'hearts-diamonds',
  crown: 'royal-coronet',
  gem: 'rose-quartz',
  lips: 'peach-gloss',
  blush: 'coral',
  shadow: 'plum',
  liner: 'winged',
  sparkle: true,
  cheek: 'diamond-gem',
  sunglasses: true,
  earrings: 'drops',
  necklace: 'pearls',
};

function expectClean(svg: string, what: string) {
  expect(svg, what).toMatch(/^<svg/);
  expect(svg.length, what).toBeLessThan(30_000);
  expect(svg, what).not.toMatch(/<image|<foreignObject|https?:\/\/(?!www\.w3\.org)|font-family|<text|NaN|undefined/);
  // her likeness is always there, unchanged
  expect(svg, what).toContain(`fill="${LIKENESS.skin}"`);
  expect(svg, what).toContain(`fill="${LIKENESS.hair}"`);
  expect(svg, what).toContain(`fill="${LIKENESS.eyes}"`);
}

describe('the avatar renders', () => {
  it('the default look renders, with an accessible name', () => {
    const svg = render(DEFAULT_AVATAR);
    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Princess Prism"');
  });

  it(`every item renders on its own over her default look (${SINGLE_CHANGES.length} looks)`, () => {
    for (const change of SINGLE_CHANGES) expectClean(render(look(change)), JSON.stringify(change));
  });

  it('50 random combinations render cleanly (seeded)', () => {
    const rand = seeded(2026_12_18);
    for (let i = 0; i < 50; i++) {
      const l = randomLook(rand);
      expectClean(render(l), JSON.stringify(l));
      expectClean(render(l, { animation: 'celebrate' }), `celebrate ${JSON.stringify(l)}`);
    }
  });

  it('the heaviest look stays under 30 kB of SVG', () => {
    const svg = render(HEAVIEST, { animation: 'celebrate' });
    expectClean(svg, 'heaviest');
    // eslint-disable-next-line no-console
    console.info(`Heaviest look (flowing/midnight + hem, coronet, full glam, drops, pearls, sunglasses, celebrating): ${svg.length} bytes of SVG`);
  });

  it('three distinct gown silhouettes, each in every colourway', () => {
    const shapes = (['ball-gown', 'a-line', 'flowing'] as const).map((outfit) => {
      const svg = render(look({ outfit, colour: 'rose' }));
      expect(svg).toContain(`data-silhouette="${outfit}"`);
      return svg;
    });
    expect(new Set(shapes).size).toBe(3);
    for (const colour of GOWN_COLOUR_IDS) expect(render(look({ outfit: 'a-line', colour }))).toContain(GOWN_COLOURS[colour].base);
    // the flowing skirt sways only while she is idle-animating
    expect(render(look({ outfit: 'flowing' }))).toContain('pa-flow');
    expect(render(look({ outfit: 'flowing' }), { animation: 'none' })).not.toContain('pa-flow');
  });

  it('the sunglasses really toggle, with or without any crown', () => {
    for (const crown of CROWN_IDS) {
      const on = render(look({ crown, sunglasses: true }));
      const off = render(look({ crown, sunglasses: false }));
      expect(on.length, crown).toBeGreaterThan(off.length);
    }
  });

  it('every glam and accessory choice changes the picture; "none" adds nothing', () => {
    const base = render(DEFAULT_AVATAR);
    for (const change of SINGLE_CHANGES) {
      const svg = render(look(change));
      const isDefault = Object.entries(change).every(([k, v]) => DEFAULT_AVATAR[k as keyof AvatarConfig] === v);
      if (isDefault) expect(svg, JSON.stringify(change)).toBe(base);
      else if (!('gem' in change && change.crown === 'none') && !('colour' in change && change.outfit === 'casual'))
        expect(svg, JSON.stringify(change)).not.toBe(base);
    }
  });

  it('every registered item has art, and the registries match the ids', () => {
    expect(Object.keys(OUTFITS).sort()).toEqual([...OUTFIT_IDS].sort());
    expect(Object.keys(CROWNS).sort()).toEqual(CROWN_IDS.filter((c) => c !== 'none').sort());
    expect(CROWN_IDS.filter((c) => c !== 'none')).toHaveLength(7);
    expect(GEM_IDS).toHaveLength(6);
  });
});

describe('her likeness is fixed', () => {
  it('the config cannot change skin, face, eyes, brows or hair', () => {
    const tampered = sanitizeAvatar({ ...DEFAULT_AVATAR, skin: '#00ff00', hair: '#ff0000', eyes: '#0000ff', liner: '#123456', lip: '#abcdef', face: 'round' });
    expect(Object.keys(tampered).sort()).toEqual(Object.keys(DEFAULT_AVATAR).sort());
    expect(tampered.liner).toBe('flick');
    const svg = render(tampered);
    expect(svg).toContain(LIKENESS.skin);
    expect(svg).toContain(LIKENESS.hair);
    expect(svg).not.toMatch(/#00ff00|#ff0000|#0000ff|#123456|#abcdef/i);
  });

  it('no wardrobe field is a likeness field, and makeup is only ever drawn on top', () => {
    // every wardrobe value is a curated id or a flag – never a colour that could reach her features
    for (const v of Object.values(sanitizeAvatar({ ...DEFAULT_AVATAR, blush: LIKENESS.blush, liner: LIKENESS.liner }))) expect(String(v)).toMatch(/^([a-z]+(-[a-z]+)*|true|false)$/);
    // brows and eyes are drawn identically whatever the glam
    const brows = /<path d="M71 91 Q80 84 92 88 Q81 87\.5 72 93\.2 Z" fill="#140E0E"><\/path>/;
    for (const change of SINGLE_CHANGES) expect(render(look(change)), JSON.stringify(change)).toMatch(brows);
  });

  it('the default glam is her own face: natural lips, flick liner, no added makeup', () => {
    expect(DEFAULT_AVATAR.lips).toBe('natural');
    expect(DEFAULT_AVATAR.liner).toBe('flick');
    expect([DEFAULT_AVATAR.blush, DEFAULT_AVATAR.shadow, DEFAULT_AVATAR.sparkle]).toEqual(['none', 'none', false]);
    const svg = render(DEFAULT_AVATAR);
    expect(svg).toContain(`fill="${LIKENESS.lip}"`);
    expect(svg).toContain('data-liner="flick"');
    expect(svg).toContain('<path d="M72.5 103.5 L68 100.4" stroke-width="2"></path>'); // her signature flick, unchanged
    expect(svg).not.toContain('data-glam');
  });

  it('"Surprise me" only ever picks wardrobe ids – never her likeness – and tucks her sunglasses away under a crown', () => {
    const rand = seeded(25);
    for (let i = 0; i < 200; i++) {
      const before = randomLook(rand);
      const after = surpriseLook(before, rand);
      expect(Object.keys(after).sort()).toEqual(Object.keys(DEFAULT_AVATAR).sort());
      expect(sanitizeAvatar(after)).toEqual(after);
      expect(after).not.toEqual(before);
      expect(after.sunglasses).toBe(after.crown === 'none' ? before.sunglasses : false);
      if (after.lips === 'red' || after.lips === 'berry') expect(['none', 'champagne', 'bronze']).toContain(after.shadow);
      expectClean(render(after), JSON.stringify(after));
    }
  });
});

describe('saved look (localStorage["prism:avatar:v2"])', () => {
  it('is registered, so ?reset clears it (and the legacy v1 key)', () => {
    expect(AVATAR_KEY).toBe('prism:avatar:v2');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(AVATAR_KEY);
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(LEGACY_AVATAR_KEY);
  });

  it('round-trips a full look', () => {
    const store = memoryStorage();
    saveAvatar(HEAVIEST, store);
    expect(loadAvatar(store)).toEqual(HEAVIEST);
  });

  it('falls back to her default look for corrupt values – never a crash', () => {
    const store = memoryStorage();
    for (const bad of ['{oops', '"casual"', '[1,2]', 'null', '42']) {
      store.setItem(AVATAR_KEY, bad);
      expect(loadAvatar(store), bad).toEqual(DEFAULT_AVATAR);
    }
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadAvatar(blocked)).toEqual(DEFAULT_AVATAR);
    expect(() => saveAvatar(DEFAULT_AVATAR, blocked)).not.toThrow();
  });

  it('a tampered field falls back on its own; the rest of the look is kept', () => {
    const store = memoryStorage();
    store.setItem(AVATAR_KEY, JSON.stringify({ ...HEAVIEST, outfit: 'pyjamas', gem: 'javascript:1', sparkle: 'yes', lips: '#ff0000' }));
    expect(loadAvatar(store)).toEqual({ ...HEAVIEST, outfit: 'casual', gem: 'ruby', sparkle: false, lips: 'natural' });
  });

  it('migrates a v1 save once, then removes it', () => {
    const store = memoryStorage();
    store.setItem(LEGACY_AVATAR_KEY, JSON.stringify({ outfit: 'gown-starlight', outfitColour: '#2B3F8F', crown: 'tiara-classic', gemColour: '#E94B6A', sunglasses: false }));
    const migrated = loadAvatar(store);
    expect(migrated).toEqual({ ...DEFAULT_AVATAR, outfit: 'ball-gown', colour: 'midnight', crown: 'tiara-classic', gem: 'ruby', sunglasses: false });
    expect(store.raw.has(LEGACY_AVATAR_KEY)).toBe(false);
    expect(JSON.parse(store.raw.get(AVATAR_KEY)!)).toEqual(migrated);
    expect(loadAvatar(store)).toEqual(migrated);
  });

  it('v1 migration: each old gown and crown, unknown gem hexes and junk', () => {
    expect(migrateV1({ outfit: 'gown-rose', crown: 'none', sunglasses: true })).toMatchObject({ outfit: 'ball-gown', colour: 'rose', crown: 'none' });
    expect(migrateV1({ outfit: 'gown-ember', crown: 'circlet-floral', gemColour: '#123456', sunglasses: true })).toMatchObject({ outfit: 'ball-gown', colour: 'ember', crown: 'circlet-floral', gem: 'rose-quartz' });
    expect(migrateV1({ outfit: 'casual', crown: 'crown-star', sunglasses: true })).toMatchObject({ outfit: 'casual', crown: 'crown-star', gem: 'ruby' });
    for (const junk of [null, 42, 'x', [], { outfit: 'pyjamas', crown: 'hat', skin: '#000000' }]) expect(migrateV1(junk)).toEqual(DEFAULT_AVATAR);
    const store = memoryStorage();
    store.setItem(LEGACY_AVATAR_KEY, '{broken');
    expect(loadAvatar(store)).toEqual(DEFAULT_AVATAR);
  });

  it('a v2 save wins over a leftover v1 save', () => {
    const store = memoryStorage();
    store.setItem(LEGACY_AVATAR_KEY, JSON.stringify({ outfit: 'gown-rose', crown: 'none', sunglasses: true }));
    saveAvatar(HEAVIEST, store);
    expect(loadAvatar(store)).toEqual(HEAVIEST);
  });
});

describe('the likeness preview page is development-only', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('?avatar is ignored when the dev gate is off', () => {
    expect(avatarPreviewRequested('?avatar', false)).toBe(false);
    expect(avatarPreviewRequested('?avatar', true)).toBe(true);
    expect(avatarPreviewRequested('?stage=intro', true)).toBe(false);
  });

  it('in a production build (no dev mode, no test-clock flag) it cannot be reached', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_ENABLE_TEST_CLOCK', '');
    vi.resetModules();
    const { avatarPreviewRequested: prodCheck } = await import('../utils/devPreview');
    expect(prodCheck('?avatar')).toBe(false);
  });

  it('the page is only imported behind the dev gate, so production builds do not even contain it', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    expect(app).toMatch(/const AvatarPreview = TEST_CLOCK_ENABLED \? lazy\(\(\) => import\('\.\/components\/Avatar\/AvatarPreview'\)\) : null;/);
    expect(app).toMatch(/if \(AvatarPreview && avatarPreviewRequested\(window\.location\.search\)\)/);
    expect(app.match(/AvatarPreview/g)).toHaveLength(4); // the declaration, the guard and the render
  });

  it('likeness tuning is honoured only in development', () => {
    const src = readFileSync(new URL('../components/Avatar/PrincessAvatar.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/const L: Likeness = TEST_CLOCK_ENABLED && tuning \? \{ \.\.\.LIKENESS, \.\.\.tuning \} : LIKENESS;/);
  });
});

describe('expressions', () => {
  it('default is the gentle closed smile; Celebrate switches to the happy face', () => {
    const calm = renderToStaticMarkup(<PrincessAvatar config={DEFAULT_AVATAR} />);
    expect(calm).not.toContain('data-expression');
    const party = renderToStaticMarkup(<PrincessAvatar config={DEFAULT_AVATAR} animation="celebrate" />);
    expect(party).toContain('data-expression="happy-mouth"');
    expect(party.match(/data-expression="happy-eyes"/g)).toHaveLength(2);
    expect(renderToStaticMarkup(<PrincessAvatar config={DEFAULT_AVATAR} expression="happy" />)).toContain('happy-mouth');
  });

  it('her lipstick carries into the happy smile', () => {
    const svg = renderToStaticMarkup(<PrincessAvatar config={look({ lips: 'red' })} animation="celebrate" />);
    expect(svg).toContain('stroke="#B32230"');
  });

  it('only the left earring is drawn: her right ear is always behind her hair', () => {
    for (const earrings of ['studs', 'hoops', 'drops'] as const) {
      const svg = render(look({ earrings, gem: 'emerald' }));
      // studs and drops use the gem; one earring means one gem colour (and no second lobe at x 142.5)
      expect(svg, earrings).not.toMatch(/cx="142.5"|M142.5 /);
    }
  });

  it('the sunglasses lenses are light and glossy, not dark blobs', () => {
    const svg = render(look({ crown: 'crown-star', sunglasses: true }));
    expect(svg).toContain('stop-color="#C9D6F2"');
    expect(svg).not.toContain('stop-color="#0B0A0E"');
  });

  it('sunglasses are on by default – her signature', () => {
    expect(DEFAULT_AVATAR.sunglasses).toBe(true);
    expect(DEFAULT_AVATAR.outfit).toBe('casual');
  });
});

describe('Task 08: details in their own zones; sunglasses with a crown', () => {
  const GOWNS = OUTFIT_IDS.filter((o) => o !== 'casual');
  const allOn = (outfit: (typeof OUTFIT_IDS)[number], colour: (typeof GOWN_COLOUR_IDS)[number]) =>
    look({ outfit, colour, sparkleHem: true, diamondHem: true, print: 'hearts-diamonds', crown: 'heart-diamond', sunglasses: true });
  const ys = (svg: string, detail: string) => {
    const g = svg.split(`data-detail="${detail}"`)[1]?.split('</g>')[0] ?? '';
    return [...g.matchAll(/\s(?:cy|y)="([\d.]+)"|d="M([\d.]+) ([\d.]+)/g)].map((m) => +(m[1] ?? m[3]));
  };

  it('all details on: every silhouette × colour renders print, a jewelled band and a hem sparkle – each in its own zone', () => {
    for (const outfit of GOWNS)
      for (const colour of GOWN_COLOUR_IDS) {
        const svg = render(allOn(outfit, colour));
        const tag = `${outfit}/${colour}`;
        expect(svg, tag).toContain('data-detail="hearts-diamonds-print"');
        expect(svg, tag).toContain('data-detail="diamond-band"');
        expect(svg, tag).toContain('data-detail="sparkle-hem"');
        expect(svg, tag).not.toContain('diamond-hem');
        // the jewels sit on the neckline and the waist (above y 222); the sparkle only on the hem (below y 280)
        const band = ys(svg, 'diamond-band');
        const hem = ys(svg, 'sparkle-hem');
        expect(band.length, tag).toBeGreaterThan(8);
        expect(Math.max(...band), tag).toBeLessThan(222);
        expect(Math.min(...hem), tag).toBeGreaterThan(280);
        // the print is inset: clipped away from the hem
        expect(svg, tag).toMatch(/<clipPath[^>]*><path[^>]*transform="translate\(0 -1\d\)"/);
      }
  });

  it('with a crown, the sunglasses are folded on her neckline – never on her head; without one, pushed up on her head', () => {
    for (const outfit of OUTFIT_IDS)
      for (const crown of CROWN_IDS) {
        const svg = render(look({ outfit, crown, sunglasses: true }));
        const onNeck = svg.includes('data-sunglasses="neckline"');
        expect(onNeck, `${outfit}/${crown}`).toBe(crown !== 'none');
      }
    expect(render(look({ crown: 'heart-diamond', sunglasses: false }))).not.toContain('data-sunglasses');
  });

  it('the fringe is smooth: one closed curve of cubic strands, no zig-zag of straight quadratic points', () => {
    const svg = render(DEFAULT_AVATAR);
    const fringe = svg.match(/<path d="(M54 100 C52 60 [^"]+)"/)?.[1] ?? '';
    expect(fringe).not.toBe('');
    expect(fringe).not.toMatch(/Q/);
    expect((fringe.match(/C/g) ?? []).length).toBeGreaterThanOrEqual(15);
  });
});
