import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { giftById, realmById } from '../../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import {
  BELLIES,
  BODIES,
  DEFAULT_DRAGON,
  DEFAULT_DRAGON_NAME,
  EGGS,
  EYES,
  HORNS,
  NAME_MAX,
  PATTERNS,
  WARM_READY,
  WINGS,
  chooseEgg,
  cleanName,
  dragonName,
  dragonStore,
  hatch,
  lookOf,
  shownLook,
  surpriseDragon,
  warm,
  type DragonLook,
} from './dragon';
import { Dragon, Egg } from './DragonArt';
import DragonEgg from './DragonEgg';
import DesignDragon from './DesignDragon';
import Lanterns, { HORIZON, LANTERNS, PER_BREATH, SKY_LANTERNS } from './Lanterns';

const IDS = ['dragon-egg', 'design-dragon', 'dracarys'] as const;

/** Render with her dragon saved (the stores read window.localStorage). */
function withDragon(d: object, fn: () => string): string {
  const data: Record<string, string> = { 'prism:dragon:v1': JSON.stringify(d) };
  const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v), removeItem: (k: string) => void delete data[k] };
  vi.stubGlobal('window', { localStorage: storage, sessionStorage: storage, location: { search: '' } });
  try {
    return fn();
  } finally {
    vi.unstubAllGlobals();
  }
}

function mem(init: Record<string, string> = {}): KeyStorage & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}

function props(id: string, reduced = false): GiftBodyProps {
  const gift = giftById(id)!;
  return { gift, realm: realmById(gift.realm), reduced, onOpenGift: () => {} };
}

/** Deterministic random numbers for repeatable "random" combinations. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('Star 3 – Her Dragon', () => {
  it('the egg, design and the lanterns are ready, each with its own lazy body', () => {
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    for (const id of IDS) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    expect(giftById('dracarys')?.title).toBe('The 25 Lanterns');
    for (const f of ['DragonEgg', 'DesignDragon', 'Lanterns']) expect(reg).toMatch(new RegExp(`lazy\\(\\(\\) => import\\('\\./dragons/${f}'\\)\\)`));
  });

  it('one dragon key, versioned and registered for the reset', () => {
    expect(dragonStore.key).toBe('prism:dragon:v1');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(dragonStore.key);
  });

  it('the dragon round-trips and falls back on corrupt data', () => {
    const st = mem();
    const d = { ...DEFAULT_DRAGON, egg: 'frost' as const, warmth: 3, hatched: true, body: 'teal' as const, wings: 'fairy' as const, name: 'Pip' };
    dragonStore.save(d, st);
    expect(dragonStore.load(st)).toEqual(d);
    expect(dragonStore.load(mem({ 'prism:dragon:v1': '{oops' }))).toEqual(DEFAULT_DRAGON);
    expect(dragonStore.load(mem({ 'prism:dragon:v1': '[]' }))).toEqual(DEFAULT_DRAGON);
    const odd = dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify({ egg: 'plastic', warmth: 99, hatched: 'yes', body: 'neon', horns: 'antlers', name: 'x'.repeat(80) }) }));
    expect(odd.egg).toBeNull();
    expect(odd.warmth).toBe(WARM_READY);
    expect(odd.hatched).toBe(false);
    expect(odd.body).toBe(DEFAULT_DRAGON.body);
    expect(odd.horns).toBe(DEFAULT_DRAGON.horns);
    expect(odd.name).toHaveLength(NAME_MAX);
  });

  it('names are cleaned: no control characters, at most 20 characters', () => {
    expect(cleanName('Ember\nSpark\u0007')).toBe('EmberSpark');
    expect(cleanName('a'.repeat(30))).toHaveLength(20);
    expect(cleanName(42)).toBe('');
  });

  it('eggs warm up to ready, a new egg starts cold, and a hatched dragon keeps its egg', () => {
    let d = chooseEgg(DEFAULT_DRAGON, 'ember');
    expect(d.body).toBe('ember');
    for (let i = 0; i < 9; i++) d = warm(d);
    expect(d.warmth).toBe(WARM_READY);
    d = chooseEgg(d, 'moss');
    expect(d).toMatchObject({ egg: 'moss', warmth: 0, body: 'mint' });
    d = hatch(d);
    expect(d.hatched).toBe(true);
    expect(chooseEgg(d, 'gold')).toBe(d);
    // opened #17 first, with no egg chosen: never blocked
    expect(hatch(DEFAULT_DRAGON)).toMatchObject({ hatched: true, egg: 'amethyst' });
  });

  it('random combinations of every option render cleanly', () => {
    const rnd = seeded(2026);
    const pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
    for (let i = 0; i < 60; i++) {
      const look: DragonLook = { body: pick(BODIES), belly: pick(BELLIES), wings: pick(WINGS), horns: pick(HORNS), eyes: pick(EYES), pattern: pick(PATTERNS) };
      const html = renderToStaticMarkup(<Dragon look={look} live />);
      expect(html, JSON.stringify(look)).not.toMatch(/undefined|NaN/);
      expect(html.match(/<svg/g)).toHaveLength(1);
    }
    for (const e of EGGS) expect(renderToStaticMarkup(<Egg id={e} cracks={3} />)).not.toMatch(/undefined|NaN/);
  });

  it('"Surprise me" always changes the look', () => {
    const rnd = seeded(7);
    let look = lookOf(DEFAULT_DRAGON);
    for (let i = 0; i < 30; i++) {
      const next = surpriseDragon(look, rnd);
      expect(next).not.toEqual(look);
      look = next;
    }
    expect(surpriseDragon(look, () => 0)).not.toEqual(look);
  });

  it('before hatching, every gift shows the friendly default dragon', () => {
    expect(shownLook({ ...DEFAULT_DRAGON, body: 'ember' })).toEqual(lookOf(DEFAULT_DRAGON));
    expect(shownLook({ ...DEFAULT_DRAGON, body: 'ember', hatched: true }).body).toBe('ember');
  });

  it('a name she has not chosen yet shows a gentle default (never saved)', () => {
    expect(dragonName({ name: '' })).toBe(DEFAULT_DRAGON_NAME);
    expect(dragonName({ name: '   ' })).toBe(DEFAULT_DRAGON_NAME);
    expect(dragonName({ name: 'Pip' })).toBe('Pip');
    expect(DEFAULT_DRAGON.name).toBe('');
    expect(DEFAULT_DRAGON_NAME.length).toBeLessThanOrEqual(NAME_MAX);
  });

  it('#5 offers five eggs to choose from', () => {
    const html = renderToStaticMarkup(<DragonEgg {...props('dragon-egg')} />);
    for (const name of ['Ember egg', 'Frost egg', 'Moss egg', 'Amethyst egg', 'Gold egg']) expect(html).toContain(`aria-label="${name}"`);
  });

  it('#5 shows her dragon\'s name under it once hatched', () => {
    const html = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip' }, () => renderToStaticMarkup(<DragonEgg {...props('dragon-egg')} />));
    expect(html).toMatch(/class="dr-name serif">Pip</);
  });

  it('#6 never blocks: with no egg yet it asks for one', () => {
    const html = renderToStaticMarkup(<DesignDragon {...props('design-dragon')} />);
    expect(html).toContain('First, choose the egg');
    expect(html).toContain('aria-label="Gold egg"');
  });

  it('#6 once hatched: the name under the dragon, a rename step, and every tab', () => {
    const html = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: '' }, () => renderToStaticMarkup(<DesignDragon {...props('design-dragon')} />));
    expect(html).toContain(`>${DEFAULT_DRAGON_NAME}</p>`);
    expect(html).toContain('Rename');
    expect(html).toContain('Light the lanterns together');
    for (const t of ['Colour', 'Belly', 'Wings', 'Horns', 'Eyes', 'Pattern']) expect(html).toContain(`>${t}</button>`);
    const src = readFileSync(new URL('./DesignDragon.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/maxLength=\{NAME_MAX\}/);
    expect(src).toContain('nameAsk');
    expect(src).not.toMatch(/dragon-companion/);
  });

  it('#7 The Lanterns: twelve lanterns on the water, a soft flame button, a boat with her and her named dragon', () => {
    expect(LANTERNS).toHaveLength(12);
    expect(LANTERNS.length % PER_BREATH).toBe(0);
    // lanterns rest on the water and float to the sky above the far shore
    for (const l of LANTERNS) {
      expect(l.wy).toBeGreaterThan(HORIZON);
      expect(l.y).toBeLessThan(HORIZON);
    }
    expect(SKY_LANTERNS.length).toBeGreaterThanOrEqual(100);
    const html = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip' }, () => renderToStaticMarkup(<Lanterns {...props('dracarys')} />));
    expect(html).toContain('aria-label="Dracarys – a soft flame to light the next lanterns"');
    expect(html).toContain('DRACARYS!');
    expect(html).toContain('0 of 12 lanterns lit');
    expect(html.match(/class="ln-lantern "/g)).toHaveLength(12);
    expect(html).toContain('data-pose="seated"');
    expect(html).toMatch(/class="ln-boat__name"[^>]*>Pip</);
    expect(html).toContain('rowing boat');
    expect(html).not.toContain('Design your own dragon');
    // never a film reference
    expect(html).not.toMatch(/Rapunzel|Tangled|Disney|tower/i);
  });

  it('#7 without a hatched dragon, a friendly default stands in and invites her to design one', () => {
    const html = renderToStaticMarkup(<Lanterns {...props('dracarys')} />);
    expect(html).toContain('Design your own dragon');
    expect(html).toContain(DEFAULT_DRAGON_NAME);
  });

  it('the removed dragon gifts are gone for good', () => {
    for (const id of ['dragon-companion', 'starlit-flight']) expect(giftById(id), id).toBeUndefined();
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    expect(reg).not.toMatch(/DragonCompanion|StarlitFlight|Dracarys'/);
  });
});
