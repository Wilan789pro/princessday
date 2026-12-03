import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { giftById, realmById } from '../../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { ROYAL_NAME } from '../../content/royal';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import {
  BELLIES,
  BODIES,
  DEFAULT_DRAGON,
  EGGS,
  EYES,
  HORNS,
  NAME_MAX,
  PATTERNS,
  WARM_READY,
  WINGS,
  chooseEgg,
  cleanName,
  dragonStore,
  hatch,
  lookOf,
  shownLook,
  surpriseDragon,
  warm,
  type DragonLook,
} from './dragon';
import { Dragon, DragonFlying, Egg } from './DragonArt';
import DragonEgg from './DragonEgg';
import DesignDragon from './DesignDragon';
import Dracarys, { LANTERNS } from './Dracarys';
import DragonCompanion, { certificateLines } from './DragonCompanion';
import StarlitFlight, { realmNameOpacity } from './StarlitFlight';
import DragonPerch from './DragonPerch';

const IDS = ['dragon-egg', 'design-dragon', 'dracarys', 'dragon-companion', 'starlit-flight'] as const;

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

describe('Realm IV – The Dragon Sanctuary', () => {
  it('gifts 16–20 are ready, each with its own lazy body', () => {
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    for (const id of IDS) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    for (const f of ['DragonEgg', 'DesignDragon', 'Dracarys', 'DragonCompanion', 'StarlitFlight']) expect(reg).toMatch(new RegExp(`lazy\\(\\(\\) => import\\('\\./dragons/${f}'\\)\\)`));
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

  it('random combinations of every option render cleanly (seated and flying)', () => {
    const rnd = seeded(2026);
    const pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
    for (let i = 0; i < 60; i++) {
      const look: DragonLook = { body: pick(BODIES), belly: pick(BELLIES), wings: pick(WINGS), horns: pick(HORNS), eyes: pick(EYES), pattern: pick(PATTERNS) };
      const html = renderToStaticMarkup(<Dragon look={look} live />) + renderToStaticMarkup(<DragonFlying look={look} live />);
      expect(html, JSON.stringify(look)).not.toMatch(/undefined|NaN/);
      expect(html.match(/<svg/g)).toHaveLength(2);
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

  it('#16 offers five eggs to choose from', () => {
    const html = renderToStaticMarkup(<DragonEgg {...props('dragon-egg')} />);
    for (const name of ['Ember egg', 'Frost egg', 'Moss egg', 'Amethyst egg', 'Gold egg']) expect(html).toContain(`aria-label="${name}"`);
  });

  it('#17 never blocks: with no egg yet it asks for one', () => {
    const html = renderToStaticMarkup(<DesignDragon {...props('design-dragon')} />);
    expect(html).toContain('First, choose the egg');
    expect(html).toContain('aria-label="Gold egg"');
  });

  it('#18 has twelve unlit lanterns, a big named button and a way to design her own dragon', () => {
    expect(LANTERNS).toHaveLength(12);
    const html = renderToStaticMarkup(<Dracarys {...props('dracarys')} />);
    expect(html).toContain('aria-label="Dracarys – breathe fire to light the lanterns"');
    expect(html).toContain('0 of 12 lanterns lit');
    expect(html.match(/class="dc-lantern "/g)).toHaveLength(12);
    expect(html).toContain('Design your own dragon');
  });

  it('#19 certificate pairs Princess Prism with her dragon, and the name field is limited', () => {
    const html = renderToStaticMarkup(<DragonCompanion {...props('dragon-companion')} />);
    expect(html).toContain('maxLength="20"');
    expect(html).toContain('Certificate of Royal Companionship');
    expect(certificateLines('Pip').map((l) => l.text)).toEqual(expect.arrayContaining([ROYAL_NAME, 'Pip']));
    expect(certificateLines('  ').map((l) => l.text)).toContain('her dragon');
  });

  it('#19 the perch only appears once her dragon has a name', () => {
    expect(renderToStaticMarkup(<DragonPerch reduced={false} />)).toBe('');
  });

  it('#20 the flight names every realm in turn, with a still panorama under reduced motion', () => {
    for (let i = 0; i < 5; i++) {
      expect(realmNameOpacity(i, i / 4)).toBe(1);
      expect(realmNameOpacity(i, i / 4 + 0.2)).toBe(0);
    }
    const live = renderToStaticMarkup(<StarlitFlight {...props('starlit-flight')} />);
    expect(live).toContain('Pause');
    const still = renderToStaticMarkup(<StarlitFlight {...props('starlit-flight', true)} />);
    expect(still).toContain('fl-pano');
    expect(still).toContain('tabindex="0"');
    for (const r of ['The Royal Castle', 'The Dragon Sanctuary', 'The Starlight Memories']) expect(still).toContain(r);
  });
});
