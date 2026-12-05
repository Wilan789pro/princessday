import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { KeyStorage } from '../shared/store';
import {
  ACCENT_SWATCHES,
  BELLY_SWATCHES,
  BODY_SWATCHES,
  DIAMOND,
  MEMBRANE_SWATCHES,
  NIGHT,
  SILHOUETTE_MIN,
  contrast,
  derivedBelly,
  derivedMembrane,
  fromOklch,
  normHex,
  oklch,
  paletteOf,
  tonesOf,
} from './colour';
import { DEFAULT_DRAGON, EYES, HORNS, LEGACY_BELLY, LEGACY_BODY, PATTERNS, WINGS, dragonStore, lookOf, surpriseDragon, type DragonLook } from './dragon';
import { Dragon } from './DragonArt';
import { GrownDragon, MOUTH, SEAT } from './GrownDragon';
import { ColourRow } from './ColourRow';

function mem(init: Record<string, string> = {}): KeyStorage {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const randomHex = (rnd: () => number) => '#' + Array.from({ length: 3 }, () => Math.floor(rnd() * 256).toString(16).padStart(2, '0')).join('');
const HEX = /^#[0-9a-f]{6}$/;
const EXTREMES = ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff', '#808080', '#0a1030', '#1a0000', '#fffff0'];

describe('Her dragon in any colour: automatic shading', () => {
  it('hex colours are normalised; anything else is rejected', () => {
    expect(normHex('#ABCDEF')).toBe('#abcdef');
    expect(normHex(' #abc ')).toBe('#aabbcc');
    for (const bad of ['abcdef', '#abcd', '#ggg000', 'red', 42, null, undefined, {}]) expect(normHex(bad), String(bad)).toBeNull();
  });

  it('OKLCH round-trips sRGB colours', () => {
    for (const hex of [...EXTREMES, ...BODY_SWATCHES.map((s) => s.hex)]) {
      const [L, C, h] = oklch(hex);
      const back = fromOklch(L, C, h);
      const diff = [1, 3, 5].map((i) => Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt(hex.slice(i, i + 2), 16)));
      expect(Math.max(...diff), `${hex} → ${back}`).toBeLessThanOrEqual(1);
    }
  });

  it('extremes (black, white, pure hues) keep a clear silhouette on the darkest night sky, and a visible outline', () => {
    const rnd = seeded(99);
    for (const hex of [...EXTREMES, ...Array.from({ length: 200 }, () => randomHex(rnd))]) {
      const t = tonesOf(hex);
      for (const v of Object.values(t)) expect(v, hex).toMatch(HEX);
      // the dragon reads against the night: either its colour or its outline stands clear
      expect(Math.max(contrast(t.base, NIGHT), contrast(t.shade, NIGHT)), hex).toBeGreaterThanOrEqual(SILHOUETTE_MIN);
      // the outline is never lost against the body itself
      expect(contrast(t.shade, t.base), hex).toBeGreaterThanOrEqual(1.8);
      // highlights are lighter, shadows darker (or equal at the very ends)
      expect(oklch(t.light)[0], hex).toBeGreaterThanOrEqual(oklch(t.base)[0] - 1e-3);
      expect(oklch(t.deep)[0], hex).toBeLessThanOrEqual(oklch(t.base)[0] + 1e-3);
    }
    // a black dragon gets a lighter rim; a light one a darker ink line
    expect(oklch(tonesOf('#000000').shade)[0]).toBeGreaterThan(0.4);
    expect(oklch(tonesOf('#ffffff').shade)[0]).toBeLessThan(0.8);
  });

  it('belly and wings follow the body harmoniously until she picks them', () => {
    for (const hex of EXTREMES) {
      expect(derivedBelly(hex), hex).toMatch(HEX);
      expect(derivedMembrane(hex), hex).toMatch(HEX);
      // a belly is a pale, soft tone (never a jarring hue on white / yellow)
      expect(oklch(derivedBelly(hex))[0], hex).toBeGreaterThan(0.8);
      expect(oklch(derivedBelly(hex))[1], hex).toBeLessThan(0.1);
    }
    const auto = paletteOf({ body: '#4fc0b8', belly: null, membrane: null, accent: null });
    expect(auto.belly.base).toBe(derivedBelly('#4fc0b8'));
    expect(auto.membrane.base).toBe(derivedMembrane('#4fc0b8'));
    expect(auto.horn.base).toBe('#fbe7c6'); // ivory horns
    expect(auto.crown.base).toBe('#f2c66d'); // a gold crown
    const mine = paletteOf({ body: '#4fc0b8', belly: '#ffeaa0', membrane: '#ef5b8c', accent: '#3c6fd8' });
    expect([mine.belly.base, mine.membrane.base, mine.horn.base, mine.crown.base]).toEqual(['#ffeaa0', '#ef5b8c', '#3c6fd8', '#3c6fd8']);
    // the diamond dragon shimmers; others do not
    expect(paletteOf({ body: DIAMOND, belly: null, membrane: null, accent: null }).sheen).not.toBeNull();
    expect(auto.sheen).toBeNull();
  });

  it('about 16 body swatches across the rainbow, black, white, gold, silver, pastel, deep, diamond and heart-rose', () => {
    expect(BODY_SWATCHES.length).toBeGreaterThanOrEqual(16);
    const ids = BODY_SWATCHES.map((s) => s.id);
    for (const id of ['ruby', 'ember', 'sunflower', 'emerald', 'sky', 'plum', 'onyx', 'snow', 'gold', 'silver', 'diamond', 'heart-rose', 'rose', 'midnight']) expect(ids).toContain(id);
    for (const list of [BODY_SWATCHES, BELLY_SWATCHES, MEMBRANE_SWATCHES, ACCENT_SWATCHES]) {
      expect(new Set(list.map((s) => s.id)).size).toBe(list.length);
      for (const s of list) expect(s.hex, s.id).toMatch(HEX);
    }
    // the old curated eight are all still there, with the same colours
    for (const [id, hex] of Object.entries(LEGACY_BODY)) expect(BODY_SWATCHES.find((s) => s.id === id)?.hex, id).toBe(hex);
  });
});

describe('Her dragon in any colour: saved data', () => {
  it('migrates the old palette ids to the same colours (her dragon looks exactly as she made it)', () => {
    const old = { egg: 'ember', warmth: 5, hatched: true, body: 'teal', belly: 'seafoam', wings: 'feathered', horns: 'crown', eyes: 'starry', pattern: 'stars', name: 'Nova', treats: 14, stage: 2 };
    const d = dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify(old) }));
    expect(d).toMatchObject({ body: LEGACY_BODY.teal, belly: LEGACY_BELLY.seafoam, membrane: null, accent: null, wings: 'feathered', name: 'Nova', stage: 2 });
    for (const [id, hex] of Object.entries(LEGACY_BODY)) expect(dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify({ body: id }) })).body, id).toBe(hex);
    for (const [id, hex] of Object.entries(LEGACY_BELLY)) expect(dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify({ belly: id }) })).belly, id).toBe(hex);
  });

  it('new colours round-trip; corrupt colours fall back to the defaults', () => {
    const st = mem();
    const d = { ...DEFAULT_DRAGON, hatched: true, body: '#123abc', belly: '#fedcba', membrane: '#00ff00', accent: '#ff00ff' };
    dragonStore.save(d, st);
    expect(dragonStore.load(st)).toEqual(d);
    const bad = dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify({ body: 'url(javascript:x)', belly: '#zzzzzz', membrane: ['#fff'], accent: '<b>' }) }));
    expect(bad).toMatchObject({ body: DEFAULT_DRAGON.body, belly: null, membrane: null, accent: null });
    // colours are stored lower-case
    expect(dragonStore.load(mem({ 'prism:dragon:v1': JSON.stringify({ body: '#ABCDEF' }) })).body).toBe('#abcdef');
  });

  it('"Surprise me" picks a swatch colour and lets belly, wings and horns follow it', () => {
    const rnd = seeded(3);
    let look = lookOf(DEFAULT_DRAGON);
    for (let i = 0; i < 20; i++) {
      look = surpriseDragon(look, rnd);
      expect(BODY_SWATCHES.map((s) => s.hex)).toContain(look.body);
      expect([look.belly, look.membrane, look.accent]).toEqual([null, null, null]);
    }
  });
});

describe('Her dragon in any colour: every stage, every wing, 20 random colours', () => {
  it('renders the hatchling, young, grown (standing, proud) and flying dragon cleanly in any colour', () => {
    const rnd = seeded(2512);
    const pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
    const colours = [...Array.from({ length: 20 }, () => randomHex(rnd))];
    for (const wings of WINGS) {
      for (const body of colours) {
        const look: DragonLook = {
          body,
          belly: rnd() < 0.5 ? null : randomHex(rnd),
          membrane: rnd() < 0.5 ? null : randomHex(rnd),
          accent: rnd() < 0.5 ? null : randomHex(rnd),
          wings,
          horns: pick(HORNS),
          eyes: pick(EYES),
          pattern: pick(PATTERNS),
        };
        const tag = JSON.stringify(look);
        const views = [
          renderToStaticMarkup(<Dragon look={look} live />),
          renderToStaticMarkup(<Dragon look={look} grow={1} />),
          renderToStaticMarkup(<GrownDragon look={look} live />),
          renderToStaticMarkup(<GrownDragon look={look} proud />),
          renderToStaticMarkup(<GrownDragon look={look} pose="fly" />),
          renderToStaticMarkup(<GrownDragon look={look} pose="fly" proud live />),
        ];
        for (const html of views) {
          expect(html, tag).not.toMatch(/undefined|NaN|null/);
          expect(html, tag).toContain(body);
        }
      }
    }
  });

  it('the flying dragon flaps between two wing positions only when live; still otherwise', () => {
    const look = lookOf(DEFAULT_DRAGON);
    const live = renderToStaticMarkup(<GrownDragon look={look} pose="fly" live />);
    expect(live.match(/gd-flap--up/g)).toHaveLength(2); // near + far wing
    expect(live.match(/gd-flap--down/g)).toHaveLength(2);
    expect(renderToStaticMarkup(<GrownDragon look={look} pose="fly" />)).not.toContain('gd-flap');
    expect(SEAT[1]).toBeGreaterThan(0);
    for (const m of Object.values(MOUTH)) for (const v of m) expect(Number.isFinite(v)).toBe(true);
  });

  it('the face is her hatchling’s: big almond eyes (no slit pupils), cheek blush, her horns', () => {
    const html = renderToStaticMarkup(<GrownDragon look={{ ...lookOf(DEFAULT_DRAGON), horns: 'unicorn', eyes: 'starry' }} />);
    expect(html).toContain('#ff8fa8'); // the blush
    expect(html).not.toMatch(/rx="2\.2" ry="5\.4"/); // the old slit pupil
    expect(html).not.toContain('#f2c66d" /><ellipse'); // no gold iris ring
  });

  it('"Any colour ✨" is a native colour picker over its own swatch; "Matches" follows the body', () => {
    const html = renderToStaticMarkup(<ColourRow id="t" label="Belly" what="belly" value={null} shown="#e6dcff" list={BELLY_SWATCHES} auto onPick={() => {}} />);
    expect(html).toContain('type="color"');
    expect(html).toContain('aria-label="Any colour for the belly"');
    expect(html).toMatch(/aria-pressed="true" aria-label="Belly that match her scales"/);
    const own = renderToStaticMarkup(<ColourRow id="t" label="Colour" what="scales" value="#123456" shown="#123456" list={BODY_SWATCHES} auto={false} onPick={() => {}} />);
    expect(own).toContain('dd-any is-on');
    expect(own).not.toContain('Matches');
  });
});
