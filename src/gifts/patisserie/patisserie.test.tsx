import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { teaBlessings } from '../../content/patisserie';
import { giftById, realmById } from '../../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import {
  BASES,
  DEFAULT_DESSERT,
  FINISHES,
  FLAVOURS,
  FROSTINGS,
  GRIMOIRE_MAX,
  MAX_TOPPINGS,
  TOPPINGS,
  addToGrimoire,
  draftStore,
  grimoireStore,
  lookOf,
  surpriseDessert,
  toggleTopping,
  type DessertLook,
  type SavedDessert,
} from './dessert';
import { Dessert } from './DessertArt';
import { describeDessert, spellFor } from './words';
import PatisserieDoor from './PatisserieDoor';
import DessertAtelier from './DessertAtelier';
import Grimoire from './Grimoire';
import AfternoonTea, { CUPS, nextBlessing, teaStore } from './AfternoonTea';
import SweetestSurprise, { surpriseStore } from './SweetestSurprise';

const IDS = ['patisserie-door', 'dessert-atelier', 'grimoire', 'afternoon-tea', 'sweetest-surprise'] as const;

function mem(init: Record<string, string> = {}): KeyStorage & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}

function props(id: string, reduced = false): GiftBodyProps {
  const gift = giftById(id)!;
  return { gift, realm: realmById(gift.realm), reduced, onOpenGift: () => {} };
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('Realm II – The Little Royal Patisserie', () => {
  it('gifts 6–10 are ready, each with its own lazy body', () => {
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    for (const id of IDS) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    for (const f of ['PatisserieDoor', 'DessertAtelier', 'Grimoire', 'AfternoonTea', 'SweetestSurprise']) expect(reg).toMatch(new RegExp(`lazy\\(\\(\\) => import\\('\\./patisserie/${f}'\\)\\)`));
  });

  it('every key is versioned and registered for the reset', () => {
    for (const s of [draftStore, grimoireStore, teaStore, surpriseStore]) {
      expect(s.key).toMatch(/^prism:[a-z-]+:v1$/);
      expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(s.key);
    }
  });

  it('stores round-trip and fall back on corrupt data', () => {
    const st = mem();
    const draft = { base: 'tart' as const, flavour: 'lemon' as const, frosting: 'ruffle' as const, toppings: ['citrus' as const, 'gold' as const], finish: 'dusting' as const, name: 'Sunny Tart' };
    draftStore.save(draft, st);
    expect(draftStore.load(st)).toEqual(draft);
    teaStore.save({ cup: 'mint' }, st);
    expect(teaStore.load(st)).toEqual({ cup: 'mint' });
    surpriseStore.save({ opened: true }, st);
    expect(surpriseStore.load(st)).toEqual({ opened: true });

    const bad = mem({ 'prism:dessert:v1': '{x', 'prism:grimoire:v1': '{"a":1}', 'prism:tea:v1': '{"cup":"mug"}', 'prism:surprise:v1': 'null' });
    expect(draftStore.load(bad)).toEqual(DEFAULT_DESSERT);
    expect(grimoireStore.load(bad)).toEqual([]);
    expect(teaStore.load(bad)).toEqual({ cup: 'rose' });
    expect(surpriseStore.load(bad)).toEqual({ opened: false });

    const odd = draftStore.load(mem({ 'prism:dessert:v1': JSON.stringify({ base: 'pie', toppings: ['gold', 'gold', 'nails', 'cherry', 'stars', 'pearls'], name: 'x'.repeat(90) }) }));
    expect(odd.base).toBe('layer');
    expect(odd.toppings).toEqual(['gold', 'cherry', 'stars']);
    expect(odd.name).toHaveLength(30);
  });

  it('the Grimoire keeps valid desserts only, newest first, at most fifty', () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ ...lookOf(DEFAULT_DESSERT), id: `x${i}`, name: `D${i}`, created: '2026-12-18T10:00:00.000Z' }));
    const st = mem({ 'prism:grimoire:v1': JSON.stringify([...many.slice(0, 3), 'junk', 42, ...many.slice(3)]) });
    const loaded = grimoireStore.load(st);
    expect(loaded).toHaveLength(GRIMOIRE_MAX);
    expect(loaded[0].name).toBe('D0');
    expect(addToGrimoire(loaded, DEFAULT_DESSERT, new Date())).toBeNull();
    const one = addToGrimoire([], { ...DEFAULT_DESSERT, name: '  Rose\nCloud  ' }, new Date('2026-12-18T08:00:00Z'), 'id1')!;
    expect(one[0]).toMatchObject({ id: 'id1', name: 'Rose Cloud', created: '2026-12-18T08:00:00.000Z' });
    const two = addToGrimoire(one, { ...DEFAULT_DESSERT, name: 'Second' }, new Date(), 'id2')!;
    expect(two.map((x: SavedDessert) => x.id)).toEqual(['id2', 'id1']);
  });

  it('toppings: up to three, no repeats, tap again to remove', () => {
    let d: DessertLook = { ...lookOf(DEFAULT_DESSERT), toppings: [] };
    for (const t of ['gold', 'cherry', 'stars', 'pearls'] as const) d = { ...d, toppings: toggleTopping(d, t) };
    expect(d.toppings).toEqual(['gold', 'cherry', 'stars']);
    d = { ...d, toppings: toggleTopping(d, 'cherry') };
    expect(d.toppings).toEqual(['gold', 'stars']);
    expect(MAX_TOPPINGS).toBe(3);
  });

  it('random combinations of every option render cleanly', () => {
    const rnd = seeded(18);
    const pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
    for (let i = 0; i < 80; i++) {
      const toppings = [...new Set(Array.from({ length: Math.floor(rnd() * 4) }, () => pick(TOPPINGS)))];
      const look: DessertLook = { base: pick(BASES), flavour: pick(FLAVOURS), frosting: pick(FROSTINGS), toppings, finish: pick(FINISHES) };
      const html = renderToStaticMarkup(<Dessert look={look} />);
      expect(html, JSON.stringify(look)).not.toMatch(/undefined|NaN/);
      const spell = spellFor(look);
      expect(spell).toHaveLength(3);
      expect(spell.join(' ')).not.toMatch(/[{}]|undefined/);
      expect(describeDessert(look)).not.toMatch(/undefined/);
    }
  });

  it('every base, frosting and topping is drawn', () => {
    for (const base of BASES) for (const frosting of FROSTINGS) expect(renderToStaticMarkup(<Dessert look={{ ...lookOf(DEFAULT_DESSERT), base, frosting }} />).length).toBeGreaterThan(600);
  });

  it('spells are stable for the same dessert, and "Surprise me" always changes it', () => {
    expect(spellFor(DEFAULT_DESSERT)).toEqual(spellFor({ ...DEFAULT_DESSERT }));
    const rnd = seeded(3);
    let look = lookOf(DEFAULT_DESSERT);
    for (let i = 0; i < 30; i++) {
      const next = surpriseDessert(look, rnd);
      expect(next).not.toEqual(look);
      expect(next.toppings.length).toBeGreaterThanOrEqual(1);
      look = next;
    }
  });

  it('a new tea-time blessing is never the same as the last one', () => {
    expect(teaBlessings).toHaveLength(10);
    const rnd = seeded(9);
    let b = nextBlessing(-1, rnd);
    for (let i = 0; i < 40; i++) {
      const n = nextBlessing(b, rnd);
      expect(n).not.toBe(b);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(10);
      b = n;
    }
  });

  it('#6 starts with closed doors and one clear action', () => {
    const html = renderToStaticMarkup(<PatisserieDoor {...props('patisserie-door')} />);
    expect(html).toContain('Open the doors');
    expect(html).not.toContain('pd-case');
  });

  it('#7 has five tabs, a name field and "Add to my Grimoire"', () => {
    const html = renderToStaticMarkup(<DessertAtelier {...props('dessert-atelier')} />);
    expect(html.match(/role="tab"/g)).toHaveLength(5);
    expect(html).toContain('maxLength="30"');
    expect(html).toContain('Add to my Grimoire');
  });

  it('#8 with nothing saved invites her to the Dessert Atelier', () => {
    const html = renderToStaticMarkup(<Grimoire {...props('grimoire')} />);
    expect(html).toContain('Go to the Dessert Atelier');
  });

  it('#9 offers five teacups and the teapot', () => {
    expect(CUPS).toHaveLength(5);
    const html = renderToStaticMarkup(<AfternoonTea {...props('afternoon-tea')} />);
    expect(html).toContain('Pour the tea');
    for (const c of ['Rose porcelain', 'Gold-rimmed', 'Cornflower', 'Mint stripes', 'Lilac dots']) expect(html).toContain(`aria-label="${c} teacup"`);
  });

  it('#10 keeps the note hidden until the ribbon is pulled', () => {
    const html = renderToStaticMarkup(<SweetestSurprise {...props('sweetest-surprise')} />);
    expect(html).toContain('aria-label="Pull the ribbon"');
    expect(html).not.toContain('class="paper');
  });
});
