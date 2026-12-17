import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { giftById, realmById } from '../../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import { BELLY_SWATCHES, BODY_SWATCHES } from './colour';
import {
  DEFAULT_DRAGON,
  DEFAULT_DRAGON_NAME,
  EGGS,
  EYES,
  GROWN_AT,
  HORNS,
  TREATS,
  TREATS_PER_STAGE,
  NAME_MAX,
  PATTERNS,
  WARM_READY,
  WINGS,
  chooseEgg,
  cleanName,
  dragonName,
  dragonStore,
  favouriteTreat,
  feed,
  growth,
  hatch,
  lookOf,
  shownLook,
  stageFor,
  surpriseDragon,
  warm,
  type DragonLook,
} from './dragon';
import { Dragon, Egg } from './DragonArt';
import DragonEgg from './DragonEgg';
import DesignDragon from './DesignDragon';
import FeedGrow, { TreatArt } from './FeedGrow';
import Flight, { DISTANCE, FLIGHT_MS, LAKE_X, LANDMARK_X, captionAt, skyAt, travel } from './Flight';
import { GrownDragon, SEAT } from './GrownDragon';
import { LANDMARKS } from './landmarks';
import Lanterns, { HORIZON, LANTERNS, LANTERN_COUNT, SKY_LANTERNS, lightCount } from './Lanterns';

const IDS = ['dragon-egg', 'design-dragon', 'feed-grow', 'dragon-flight', 'dracarys'] as const;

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
  it('all five dragon gifts are ready, each with its own lazy body', () => {
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    for (const id of IDS) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    expect(giftById('dracarys')?.title).toBe('The 25 Lanterns');
    for (const f of ['DragonEgg', 'DesignDragon', 'FeedGrow', 'Flight', 'Lanterns']) expect(reg).toMatch(new RegExp(`lazy\\(\\(\\) => import\\('\\./dragons/${f}'\\)\\)`));
  });

  it('one dragon key, versioned and registered for the reset', () => {
    expect(dragonStore.key).toBe('prism:dragon:v1');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(dragonStore.key);
  });

  it('the dragon round-trips and falls back on corrupt data', () => {
    const st = mem();
    const d = { ...DEFAULT_DRAGON, egg: 'frost' as const, warmth: 3, hatched: true, body: '#4fc0b8', belly: '#ffeaa0', membrane: '#7fc3f2', accent: null, wings: 'fairy' as const, name: 'Pip' };
    dragonStore.save(d, st);
    expect(dragonStore.load(st)).toEqual(d);
    expect(dragonStore.load(mem({ 'prism:dragon:v1': '{oops' }))).toEqual(DEFAULT_DRAGON);
    expect(dragonStore.load(mem({ 'prism:dragon:v1': '[]' }))).toEqual(DEFAULT_DRAGON);
    const odd = dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify({ egg: 'plastic', warmth: 99, hatched: 'yes', body: 'neon', belly: 'plaid', membrane: '#12', accent: 42, horns: 'antlers', name: 'x'.repeat(80) }) }));
    expect(odd.egg).toBeNull();
    expect(odd.warmth).toBe(WARM_READY);
    expect(odd.hatched).toBe(false);
    expect(odd.body).toBe(DEFAULT_DRAGON.body);
    expect([odd.belly, odd.membrane, odd.accent]).toEqual([null, null, null]);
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
    expect(d.body).toBe('#f27a4e');
    for (let i = 0; i < 9; i++) d = warm(d);
    expect(d.warmth).toBe(WARM_READY);
    d = chooseEgg(d, 'moss');
    expect(d).toMatchObject({ egg: 'moss', warmth: 0, body: '#86d9a8', belly: null });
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
      const look: DragonLook = { body: pick(BODY_SWATCHES).hex, belly: rnd() < 0.5 ? null : pick(BELLY_SWATCHES).hex, membrane: null, accent: null, wings: pick(WINGS), horns: pick(HORNS), eyes: pick(EYES), pattern: pick(PATTERNS) };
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
    expect(shownLook({ ...DEFAULT_DRAGON, body: '#f27a4e' })).toEqual(lookOf(DEFAULT_DRAGON));
    expect(shownLook({ ...DEFAULT_DRAGON, body: '#f27a4e', hatched: true }).body).toBe('#f27a4e');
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
    expect(html).toContain(`Feed ${DEFAULT_DRAGON_NAME}`);
    // two tabs only (Task 08): Look (wings, horns, eyes, pattern, name) and Colours (body, belly, wings, horns)
    expect((html.match(/role="tab"/g) ?? []).length).toBe(2);
    for (const t of ['Look', 'Colours']) expect(html).toContain(`>${t}</button>`);
    for (const t of ['Wings', 'Horns', 'Eyes', 'Pattern', 'Name']) expect(html).toContain(`>${t}</p>`);
    const src = readFileSync(new URL('./DesignDragon.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/maxLength=\{NAME_MAX\}/);
    expect(src).toContain('nameAsk');
    expect(src).not.toMatch(/dragon-companion/);
  });

  it('#10 The 25 Lanterns: exactly 25, one to three per breath, "17 of 25", the grown dragon above, her boat with its name', () => {
    expect(LANTERN_COUNT).toBe(25);
    expect(LANTERNS).toHaveLength(25);
    // lanterns rest on the water and float to the sky above the far shore
    for (const l of LANTERNS) {
      expect(l.wy).toBeGreaterThan(HORIZON);
      expect(l.y).toBeLessThan(HORIZON);
    }
    for (const r of [0, 0.34, 0.5, 0.67, 0.99]) {
      const n = lightCount(25, () => r);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(3);
    }
    expect(lightCount(1, () => 0.99)).toBe(1); // never more than are left
    expect(SKY_LANTERNS.length).toBeGreaterThanOrEqual(100);
    const html = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip', treats: 14, stage: 2 }, () => renderToStaticMarkup(<Lanterns {...props('dracarys')} />));
    expect(html).toContain('aria-label="Dracarys – one breath of fire lights all 25 lanterns, one after another"');
    expect(html).toContain('DRACARYS!');
    expect(html).toMatch(/class="ln-count serif"[^>]*>0 of 25 <span/);
    expect(html.match(/class="ln-lantern "/g)).toHaveLength(25);
    expect(html).toContain('data-pose="seated"');
    expect(html).toMatch(/class="ln-boat__name"[^>]*>Pip</);
    expect(html).toContain('gd gd--fly');
    expect(html).toContain('rowing boat');
    expect(html).not.toContain('Design your own dragon');
    // never a film reference
    expect(html).not.toMatch(/Rapunzel|Tangled|Disney|tower/i);
    expect(readFileSync(new URL('./Lanterns.tsx', import.meta.url), 'utf8')).toContain('if (all) onMoment?.();');
  });

  it('#9 #10 before her dragon is fully grown: never a grown default – the way back to Feed & Grow', () => {
    for (const html of [renderToStaticMarkup(<Lanterns {...props('dracarys')} />), renderToStaticMarkup(<Flight {...props('dragon-flight')} />)]) {
      expect(html).toContain('data-raise-first');
      expect(html).toContain('still too little to fly');
      expect(html).toContain(DEFAULT_DRAGON_NAME);
      expect(html).not.toContain('gd gd--');
      expect(html).not.toContain('DRACARYS!');
      expect(html).not.toContain('Take off');
    }
    const young = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip', treats: 9, stage: 1 }, () => renderToStaticMarkup(<Lanterns {...props('dracarys')} />));
    expect(young).toContain('Pip is still too little to fly');
    expect(young).toContain('9 of 14 treats so far.');
  });

  it('#8 Feed & Grow: six treats, three stages of about seven treats, a favourite, no failing', () => {
    expect(TREATS).toEqual(['ember-pepper', 'starfruit', 'moon-berries', 'golden-fish', 'honey-cake', 'diamond-candy']);
    expect(TREATS_PER_STAGE).toBeGreaterThanOrEqual(6);
    expect(TREATS_PER_STAGE).toBeLessThanOrEqual(8);
    let d = hatch(DEFAULT_DRAGON);
    const grewAt: number[] = [];
    for (let i = 1; i <= GROWN_AT + 3; i++) {
      const r = feed(d);
      if (r.grew) grewAt.push(i);
      d = r.next;
    }
    expect(grewAt).toEqual([TREATS_PER_STAGE, GROWN_AT]);
    expect(d.stage).toBe(2);
    expect(d.treats).toBe(GROWN_AT); // grown dragons still enjoy treats; nothing breaks
    expect(growth(d)).toBe(1);
    expect(growth({ treats: 3, stage: 0 })).toBeCloseTo(3 / TREATS_PER_STAGE);
    // the stage is persisted, never goes backwards, and corrupt values are tamed
    const st = mem();
    dragonStore.save(d, st);
    expect(dragonStore.load(st)).toMatchObject({ treats: GROWN_AT, stage: 2 });
    expect(dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify({ treats: -5, stage: 9 }) }))).toMatchObject({ treats: 0, stage: 2 });
    expect(stageFor(GROWN_AT, 0)).toBe(2);
    expect(stageFor(0, 1)).toBe(1);
    // a favourite treat, the same every time for the same dragon
    expect(TREATS).toContain(favouriteTreat({ name: 'Pip', egg: null }));
    expect(favouriteTreat({ name: 'Pip', egg: null })).toBe(favouriteTreat({ name: 'pip', egg: 'gold' }));
    for (const t of TREATS) expect(renderToStaticMarkup(<TreatArt id={t} />)).not.toMatch(/undefined|NaN/);
  });

  it('#8 renders every stage with her name, a growth meter and the tray; its moment is "grown"', () => {
    for (const [stage, treats] of [[0, 0], [1, 9], [2, 14]] as const) {
      const html = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip', treats, stage }, () => renderToStaticMarkup(<FeedGrow {...props('feed-grow')} />));
      expect(html).toMatch(/class="dr-name serif">Pip</);
      expect(html).toContain('role="progressbar"');
      expect(html.match(/class="fg-treat"/g)).toHaveLength(6);
      expect(html).toContain('aria-label="Pet Pip');
      expect(html).not.toMatch(/undefined|NaN/);
      if (stage === 2) expect(html).toContain('Fly with Pip');
    }
    const src = readFileSync(new URL('./FeedGrow.tsx', import.meta.url), 'utf8');
    expect(src).toContain('if (stage >= 2) onMoment?.();');
    expect(src).not.toMatch(/setInterval|countdown|hungry for too long|starv/i); // no timers, no failure
  });

  it('the grown dragon is its own original module and keeps her colours, horns, eyes and pattern', () => {
    const rnd = seeded(25);
    const pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
    for (let i = 0; i < 40; i++) {
      const look: DragonLook = { body: pick(BODY_SWATCHES).hex, belly: rnd() < 0.5 ? null : pick(BELLY_SWATCHES).hex, membrane: null, accent: null, wings: pick(WINGS), horns: pick(HORNS), eyes: pick(EYES), pattern: pick(PATTERNS) };
      for (const pose of ['stand', 'fly'] as const) {
        const html = renderToStaticMarkup(<GrownDragon look={look} pose={pose} />);
        expect(html, JSON.stringify(look)).not.toMatch(/undefined|NaN/);
      }
    }
    const teal = renderToStaticMarkup(<GrownDragon look={{ ...lookOf(DEFAULT_DRAGON), body: '#4fc0b8', horns: 'crown' }} />);
    expect(teal).toContain('#4fc0b8');
    expect(teal).toContain('#f2c66d'); // the crown
    expect(SEAT[0]).toBeGreaterThan(0);
    // the young stage is the chibi with its grown-up touches
    expect(renderToStaticMarkup(<Dragon look={lookOf(DEFAULT_DRAGON)} grow={1} />)).not.toBe(renderToStaticMarkup(<Dragon look={lookOf(DEFAULT_DRAGON)} />));
  });

  it('#9 The Flight: about 70 s, eight landmarks in order with captions, dawn → dusk → night, a moonlit lake', () => {
    expect(FLIGHT_MS).toBeGreaterThanOrEqual(60_000);
    expect(FLIGHT_MS).toBeLessThanOrEqual(75_000);
    expect(LANDMARKS.map((l) => l.id)).toEqual(['eiffel', 'pisa', 'great-wall', 'thai-temple', 'rushmore', 'fuji', 'pyramids', 'liberty']);
    expect(LANDMARKS.find((l) => l.id === 'thai-temple')?.caption).toBe('Thailand: twice already 💛');
    // Mount Rushmore: a silhouette only, no faces
    const rush = renderToStaticMarkup(<svg>{LANDMARKS.find((l) => l.id === 'rushmore')!.draw()}</svg>);
    expect(rush).not.toMatch(/<circle|<ellipse|face|eye/i);
    expect(travel(0)).toBe(0);
    expect(travel(1)).toBeCloseTo(1);
    for (let p = 0.05; p < 1; p += 0.05) expect(travel(p)).toBeGreaterThan(travel(p - 0.05));
    // every landmark gets its caption on the way, then the lake
    const seen = new Set<number>();
    for (let t = 0; t <= FLIGHT_MS; t += 250) seen.add(captionAt(travel(t / FLIGHT_MS) * DISTANCE));
    for (let i = 0; i < LANDMARKS.length; i++) expect(seen.has(i), LANDMARKS[i].id).toBe(true);
    expect(captionAt(DISTANCE)).toBe(LANDMARKS.length);
    expect(LAKE_X).toBeGreaterThan(LANDMARK_X[LANDMARK_X.length - 1]);
    // the sky: dawn first, night at the end
    expect(skyAt(0).stars).toBeLessThan(0.3);
    expect(skyAt(1).stars).toBe(1);
    expect(skyAt(0.47).bottom).not.toBe(skyAt(0).bottom);
    // controls and the reduced-motion panorama
    const html = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip', treats: 14, stage: 2 }, () => renderToStaticMarkup(<Flight {...props('dragon-flight')} />));
    expect(html).toContain('Take off');
    expect(html).toContain('Pip');
    expect(html).toContain('data-pose="seated"');
    const still = withDragon({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip', treats: 14, stage: 2 }, () => renderToStaticMarkup(<Flight {...props('dragon-flight', true)} />));
    expect(still).toContain('class="fl-pano"');
    for (const l of LANDMARKS) expect(still).toContain(l.caption);
    const src = readFileSync(new URL('./Flight.tsx', import.meta.url), 'utf8');
    for (const s of ['T.pause', 'T.replay', 'T.skip', 'onMoment?.()']) expect(src).toContain(s);
  });

  it('the removed dragon gifts are gone for good', () => {
    for (const id of ['dragon-companion', 'starlit-flight']) expect(giftById(id), id).toBeUndefined();
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    expect(reg).not.toMatch(/DragonCompanion|StarlitFlight|Dracarys'/);
  });
});
