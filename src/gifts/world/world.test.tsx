import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { journalCopy } from '../../content/world';
import { giftById, realmById } from '../../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import { COUNTRY_CODES, allCountries, countryName, flag, searchCountries } from './countries';
import { DECOR_MAX, PAGES_MAX, STICKERS, TEXT_MAX, journalStore, journalText, toggleDecor, type Decor } from './journal';
import { EXPERIENCES, INKS, MOTIFS, SHAPES, addStamp, dreamsStore, passportStore, removeStamp, stampDate, stampLines, stampLook, toggleDream, type PassportState } from './passport';
import { StampArt } from './StampArt';
import { ExperienceArt } from './ExperienceArt';
import FuturePassport from './FuturePassport';
import ThailandChapter from './ThailandChapter';
import DreamExperiences from './DreamExperiences';
import TravelJournal, { Sticker } from './TravelJournal';
import NextChapter from './NextChapter';

const IDS = ['future-passport', 'thailand-chapter', 'dream-experiences', 'travel-journal', 'next-chapter'] as const;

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

describe('Realm III – The World Awaits', () => {
  it('gifts 11–15 are ready, each with its own lazy body', () => {
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    for (const id of IDS) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    for (const f of ['FuturePassport', 'ThailandChapter', 'DreamExperiences', 'TravelJournal', 'NextChapter']) expect(reg).toMatch(new RegExp(`lazy\\(\\(\\) => import\\('\\./world/${f}'\\)\\)`));
  });

  it('every key is versioned and registered for the reset', () => {
    for (const s of [passportStore, dreamsStore, journalStore]) {
      expect(s.key).toMatch(/^prism:[a-z-]+:v1$/);
      expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(s.key);
    }
  });

  it('the whole ISO 3166-1 list, each with a name and a flag', () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    expect(new Set(COUNTRY_CODES).size).toBe(249);
    for (const c of COUNTRY_CODES) {
      expect(c).toMatch(/^[A-Z]{2}$/);
      expect(countryName(c), c).not.toBe(c);
      expect([...flag(c)]).toHaveLength(2);
    }
    expect(allCountries()[0].name < allCountries()[100].name).toBe(true);
  });

  it('search finds by name, accent-free spelling and common aliases', () => {
    expect(searchCountries('fra')[0].code).toBe('FR');
    expect(searchCountries('thai')[0].code).toBe('TH');
    expect(searchCountries('uk').map((c) => c.code)).toContain('GB');
    expect(searchCountries('curacao').map((c) => c.code)).toContain('CW');
    expect(searchCountries('mauritius')[0].code).toBe('MU');
    expect(searchCountries('zzzz')).toEqual([]);
    expect(searchCountries('  ')).toHaveLength(249);
  });

  it('stamps: no limit, no repeats, newest first, removable; stores round-trip and survive corrupt data', () => {
    let p: PassportState = { stamps: [] };
    for (const [i, c] of COUNTRY_CODES.entries()) p = addStamp(p, c, new Date(Date.UTC(2026, 11, 18, 0, i)));
    expect(p.stamps).toHaveLength(249);
    expect(addStamp(p, 'FR', new Date())).toBe(p);
    expect(addStamp({ stamps: [] }, 'XX', new Date()).stamps).toEqual([]);
    expect(p.stamps[0].code).toBe('ZW');
    p = removeStamp(p, 'TH');
    expect(p.stamps.some((s) => s.code === 'TH')).toBe(false);

    const st = mem();
    passportStore.save(p, st);
    expect(passportStore.load(st)).toEqual(p);
    dreamsStore.save({ ids: ['reef', 'aurora'] }, st);
    expect(dreamsStore.load(st).ids).toEqual(['aurora', 'reef']);

    const bad = mem({ 'prism:passport:v1': '{x', 'prism:dreams:v1': '[1]', 'prism:journal:v1': 'null' });
    expect(passportStore.load(bad)).toEqual({ stamps: [] });
    expect(dreamsStore.load(bad)).toEqual({ ids: [] });
    expect(journalStore.load(bad).pages).toHaveLength(1);
    const odd = passportStore.load(mem({ 'prism:passport:v1': JSON.stringify({ stamps: [{ code: 'FR', at: 'nope' }, { code: 'FR' }, { code: 'xx' }, 7, { code: 'JP', at: '2026-12-18T08:00:00Z' }] }) }));
    expect(odd.stamps.map((s) => s.code)).toEqual(['FR', 'JP']);
    expect(odd.stamps[1].at).toBe('2026-12-18T08:00:00.000Z');
  });

  it('every country gets a valid, stable stamp, and every stamp renders cleanly', () => {
    for (const c of COUNTRY_CODES) {
      const l = stampLook(c);
      expect(SHAPES).toContain(l.shape);
      expect(INKS).toContain(l.ink);
      expect(MOTIFS).toContain(l.motif);
      expect(Math.abs(l.tilt)).toBeLessThanOrEqual(12);
      expect(stampLook(c)).toEqual(l);
      const html = renderToStaticMarkup(<StampArt code={c} name={countryName(c)} at="2026-12-18T08:00:00Z" />);
      expect(html, c).not.toMatch(/undefined|NaN/);
    }
    // the generated set uses many different looks
    expect(new Set(COUNTRY_CODES.map((c) => JSON.stringify(stampLook(c)))).size).toBeGreaterThan(200);
    expect(stampDate('2026-12-17T21:00:00Z')).toBe('18 DEC 2026');
    const long = stampLines('South Georgia & South Sandwich Islands');
    expect(long.lines).toHaveLength(2);
    expect(long.size).toBeGreaterThanOrEqual(6);
  });

  it('random passport combinations render (stamps + dreams)', () => {
    const rnd = seeded(11);
    for (let i = 0; i < 20; i++) {
      let p: PassportState = { stamps: [] };
      const n = Math.floor(rnd() * 30);
      for (let k = 0; k < n; k++) p = addStamp(p, COUNTRY_CODES[Math.floor(rnd() * 249)], new Date());
      for (const s of p.stamps) expect(renderToStaticMarkup(<StampArt code={s.code} name={countryName(s.code)} at={s.at} />)).not.toMatch(/NaN|undefined/);
      let ids = toggleDream([], EXPERIENCES[Math.floor(rnd() * 16)]);
      ids = toggleDream(ids, EXPERIENCES[Math.floor(rnd() * 16)]);
      for (const id of ids) expect(EXPERIENCES).toContain(id);
    }
  });

  it('sixteen dream experiences, each drawn; collecting toggles', () => {
    expect(EXPERIENCES).toHaveLength(16);
    for (const id of EXPERIENCES) expect(renderToStaticMarkup(<ExperienceArt id={id} />)).not.toMatch(/NaN|undefined/);
    expect(toggleDream(toggleDream([], 'reef'), 'reef')).toEqual([]);
  });

  it('journal: pages, decorations and text are kept within limits', () => {
    const big = { pages: Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, prompt: 99, text: 'x'.repeat(3000), decor: [...STICKERS.map((id) => ({ kind: 'sticker', id })), { kind: 'stamp', code: 'FR' }, { kind: 'stamp', code: 'nope' }] })), at: 77 };
    const j = journalStore.load(mem({ 'prism:journal:v1': JSON.stringify(big) }));
    expect(j.pages).toHaveLength(PAGES_MAX);
    expect(j.at).toBe(PAGES_MAX - 1);
    expect(j.pages[0].text).toHaveLength(TEXT_MAX);
    expect(j.pages[0].decor).toHaveLength(DECOR_MAX);
    expect(j.pages[0].prompt).toBe(journalCopy.prompts.length - 1);
    const st = mem();
    journalStore.save(j, st);
    expect(journalStore.load(st)).toEqual(j);

    let d: Decor[] = [];
    for (const id of STICKERS) d = toggleDecor(d, { kind: 'sticker', id });
    expect(d).toHaveLength(DECOR_MAX);
    d = toggleDecor(d, { kind: 'sticker', id: 'heart' });
    expect(d).toHaveLength(DECOR_MAX - 1);
    const txt = journalText({ pages: [{ id: 'a', prompt: 0, text: 'Hello', decor: [] }], at: 0 }, 'Journal');
    expect(txt).toContain(journalCopy.prompts[0]);
    expect(txt).toContain('Hello');
    for (const id of STICKERS) expect(renderToStaticMarkup(<svg>{<Sticker id={id} />}</svg>)).not.toMatch(/NaN|undefined/);
  });

  it('#11 starts closed, with one clear action', () => {
    const html = renderToStaticMarkup(<FuturePassport {...props('future-passport')} />);
    expect(html).toContain('Open the passport');
  });

  it('#12 is a five-page illustrated journey with captions, still under reduced motion', () => {
    const html = renderToStaticMarkup(<ThailandChapter {...props('thailand-chapter', true)} />);
    expect(html).toContain('Page 1 of 5');
    expect(html).toContain('sframe--still');
    expect(html).not.toMatch(/<img/);
  });

  it('#13 shows all sixteen cards as toggles', () => {
    const html = renderToStaticMarkup(<DreamExperiences {...props('dream-experiences')} />);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(16);
  });

  it('#14 opens on a prompt with a writing field and both exports', () => {
    const html = renderToStaticMarkup(<TravelJournal {...props('travel-journal')} />);
    expect(html).toContain(journalCopy.prompts[0]);
    expect(html).toContain(`maxLength="${TEXT_MAX}"`);
    expect(html).toContain('Save page as image');
    expect(html).toContain('.txt');
  });

  it('#15 shows the glowing pin and the words beneath it', () => {
    const html = renderToStaticMarkup(<NextChapter {...props('next-chapter')} />);
    expect(html).toMatch(/Somewhere next|class="nc-kicker/);
    expect(html).toContain('class="paper');
  });
});
