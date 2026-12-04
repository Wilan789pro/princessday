import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MUSIC_VERIFIED_ON, TRACKS, embedUrl, trackById, watchUrl } from '../../content/music';
import { braceletCopy } from '../../content/starlight';
import { GIFTS, giftById, realmById } from '../../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import {
  BEADS_MAX,
  BEAD_COLOURS,
  BRACELETS_MAX,
  CHARMS,
  CORDS,
  LETTERS,
  addBeads,
  braceletStore,
  describeBracelet,
  moveBead,
  removeBead,
  sanitizeBracelets,
  wordToBeads,
  type Bead,
  type Bracelet,
} from './bracelet';
import { BraceletArt } from './BraceletArt';
import { SHELLS, STICKERS_MAX, TAPE_MAX, TAPE_NAME_MAX, TAPE_STICKERS, cleanTapeName, mixtapeStore, moveTrack, queueForLounge, sanitizeTape, takeLoungeQueue, toggleSticker, toggleTrack, type Mixtape } from './mixtape';
import ListeningLounge from './ListeningLounge';
import MidnightMixtape, { Cassette } from './MidnightMixtape';
import BraceletStudio from './BraceletStudio';
import TimeCapsule, { NOTE_MAX, OPENS_AT, capsuleStore, daysUntilOpen } from './TimeCapsule';
import The25thStar from './The25thStar';

const IDS = ['listening-lounge', 'midnight-mixtape', 'bracelet-studio', 'time-capsule', 'the-25th-star'] as const;
const FILES = ['ListeningLounge', 'MidnightMixtape', 'BraceletStudio', 'TimeCapsule', 'The25thStar'];

function mem(init: Record<string, string> = {}): KeyStorage & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}

function props(id: string, reduced = false): GiftBodyProps {
  const gift = giftById(id)!;
  return { gift, realm: realmById(gift.realm), reduced, onOpenGift: () => {}, onClose: () => {} };
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const NAMES = { colours: braceletCopy.colours, charms: braceletCopy.charms, cords: braceletCopy.strings };

describe('Realm V – The Starlight Memories', () => {
  it('gifts 21–25 are ready, each with its own lazy body', () => {
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    for (const id of IDS) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    for (const f of FILES) expect(reg).toMatch(new RegExp(`lazy\\(\\(\\) => import\\('\\./starlight/${f}'\\)\\)`));
  });

  it('every one of the 25 gifts has a lazy body, and the registry imports no gift eagerly', () => {
    expect(GIFTS).toHaveLength(25);
    expect(GIFTS.map((g) => g.number)).toEqual(Array.from({ length: 25 }, (_, i) => i + 1));
    for (const g of GIFTS) {
      expect(g.status, g.id).toBe('ready');
      expect(GIFT_BODIES[g.id], g.id).toBeDefined();
    }
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    expect((reg.match(/lazy\(\(\) => import\(/g) ?? []).length).toBe(25);
    const eager = reg.split('\n').filter((l) => /^import\s/.test(l) && !/^import type\s/.test(l) && /from '\.\/(?!shared\/)/.test(l));
    expect(eager).toEqual([]);
  });

  it('the main chunk stays within its budget (when a build is present)', () => {
    const dir = new URL('../../../dist/assets/', import.meta.url);
    if (!existsSync(dir)) return;
    const main = readdirSync(dir).filter((f) => /^index-.*\.js$/.test(f));
    for (const f of main) {
      const kb = gzipSync(readFileSync(new URL(f, dir))).length / 1000;
      expect(kb, f).toBeLessThan(156);
    }
  });

  it('every key is versioned, registered for the reset, round-trips and survives corrupt data', () => {
    for (const s of [mixtapeStore, braceletStore, capsuleStore]) {
      expect(s.key).toMatch(/^prism:[a-z-]+:v1$/);
      expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(s.key);
    }
    const st = mem();
    const tape: Mixtape = { name: 'Night drive', shell: 'rose', stickers: ['moon', 'heart'], tracks: [TRACKS[19].id, TRACKS[0].id] };
    mixtapeStore.save(tape, st);
    expect(mixtapeStore.load(st)).toEqual(tape);
    const br = { list: [{ id: 'a', cord: 'gold' as const, beads: wordToBeads('Prism ♥') }], at: 0 };
    braceletStore.save(br, st);
    expect(braceletStore.load(st)).toEqual(br);
    const cap = { draft: 'Dear me at 26', sealed: true, sealedAt: '2026-12-18T10:00:00.000Z' };
    capsuleStore.save(cap, st);
    expect(capsuleStore.load(st)).toEqual(cap);

    for (const junk of ['{nope', '7', 'null', '[]', '"x"']) {
      const bad = mem({ 'prism:mixtape:v1': junk, 'prism:bracelets:v1': junk, 'prism:capsule:v1': junk });
      expect(mixtapeStore.load(bad).tracks).toEqual([]);
      expect(braceletStore.load(bad).list).toHaveLength(1);
      expect(capsuleStore.load(bad)).toEqual({ draft: '', sealed: false, sealedAt: '' });
    }
    // a seal with no valid date is not a seal
    expect(capsuleStore.load(mem({ 'prism:capsule:v1': JSON.stringify({ draft: 'x', sealed: true, sealedAt: 'soon' }) })).sealed).toBe(false);
    // unknown songs, repeats and too many are dropped
    const odd = sanitizeTape({ name: 'a\u0007b'.repeat(40), shell: 'gold', stickers: ['star', 'star', 'nope', ...TAPE_STICKERS], tracks: ['nope', TRACKS[0].id, TRACKS[0].id, ...TRACKS.map((t) => t.id)] });
    expect(odd.shell).toBe('midnight');
    expect(odd.tracks).toHaveLength(TAPE_MAX);
    expect(new Set(odd.tracks).size).toBe(TAPE_MAX);
    expect(odd.stickers.length).toBeLessThanOrEqual(STICKERS_MAX);
    expect(odd.name.length).toBeLessThanOrEqual(TAPE_NAME_MAX);
    expect(odd.name).not.toMatch(/[\u0000-\u001f]/);
    const many = sanitizeBracelets({ list: Array.from({ length: 40 }, (_, i) => ({ id: `x${i}`, cord: 'neon', beads: [...Array(50)].map(() => ({ k: 'letter', v: 'A' })) })), at: 99 });
    expect(many.list).toHaveLength(BRACELETS_MAX);
    expect(many.list[0].beads).toHaveLength(BEADS_MAX);
    expect(many.list[0].cord).toBe('white');
    expect(many.at).toBe(BRACELETS_MAX - 1);
  });

  it('music: official titles, 11-character YouTube ids, no repeats, verified', () => {
    expect(TRACKS.length).toBeGreaterThanOrEqual(20);
    expect(MUSIC_VERIFIED_ON).toMatch(/\d{1,2} \w+ 20\d\d/);
    for (const t of TRACKS) {
      expect(t.title.trim(), t.id).not.toBe('');
      expect(t.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(trackById(t.id)).toBe(t);
      expect(embedUrl(t.id)).toBe(`https://www.youtube-nocookie.com/embed/${t.id}?playsinline=1&rel=0&autoplay=1`);
      expect(watchUrl(t.id)).toBe(`https://www.youtube.com/watch?v=${t.id}`);
    }
    expect(new Set(TRACKS.map((t) => t.id)).size).toBe(TRACKS.length);
    expect(new Set(TRACKS.map((t) => t.title.toLowerCase())).size).toBe(TRACKS.length);
  });

  it('mixtape: at most 12, in order, moves stay in bounds; the lounge queue is taken once', async () => {
    let t: Mixtape = { name: '', shell: 'midnight', stickers: [], tracks: [] };
    for (const x of TRACKS) t = toggleTrack(t, x.id);
    expect(t.tracks).toEqual(TRACKS.slice(0, TAPE_MAX).map((x) => x.id));
    expect(toggleTrack(t, 'not-a-song')).toBe(t);
    t = toggleTrack(t, TRACKS[0].id);
    expect(t.tracks).toHaveLength(TAPE_MAX - 1);
    expect(moveTrack(t, t.tracks[0], -1)).toBe(t);
    expect(moveTrack(t, t.tracks.at(-1)!, 1)).toBe(t);
    const m = moveTrack(t, t.tracks[0], 1);
    expect(m.tracks.slice(0, 2)).toEqual([t.tracks[1], t.tracks[0]]);
    let s = t;
    for (const x of TAPE_STICKERS) s = toggleSticker(s, x);
    expect(s.stickers).toHaveLength(STICKERS_MAX);
    expect(cleanTapeName('  Hello\nthere  ')).toBe('Hello there ');

    queueForLounge({ name: 'Mine', tracks: [] });
    expect(takeLoungeQueue()).toBeNull();
    queueForLounge({ name: 'Mine', tracks: t.tracks });
    expect(takeLoungeQueue()?.tracks).toEqual(t.tracks);
    expect(takeLoungeQueue()?.tracks).toEqual(t.tracks); // same render, twice (StrictMode)
    await new Promise((r) => setTimeout(r, 5));
    expect(takeLoungeQueue()).toBeNull();
  });

  it('random mixtapes all render as a cassette', () => {
    const rnd = seeded(22);
    for (let n = 0; n < 60; n++) {
      const tracks = [...TRACKS].sort(() => rnd() - 0.5).slice(0, Math.floor(rnd() * (TAPE_MAX + 1))).map((x) => x.id);
      const tape = sanitizeTape({
        name: n % 3 ? 'Tape ' + n : 'W'.repeat(TAPE_NAME_MAX),
        shell: SHELLS[Math.floor(rnd() * SHELLS.length)],
        stickers: TAPE_STICKERS.filter(() => rnd() < 0.4),
        tracks,
      });
      const html = renderToStaticMarkup(<Cassette tape={tape} label="tape" spinning={n % 2 === 0} />);
      expect(html).toContain('<svg');
      expect(html).not.toMatch(/NaN|undefined/);
    }
  });

  it('bracelet: words become beads, moves are clamped, removal and description', () => {
    expect(wordToBeads('Prism 25 ♡!').map((b) => (b as { v: string }).v).join('')).toBe('PRISM25♥');
    expect(wordToBeads('é?')).toEqual([]);
    let b: Bracelet = { id: 'a', cord: 'white', beads: [] };
    b = addBeads(b, wordToBeads('ABC'));
    expect(moveBead(b, 0, 99).beads.map((x) => (x as { v: string }).v).join('')).toBe('BCA');
    expect(moveBead(b, 2, -5).beads.map((x) => (x as { v: string }).v).join('')).toBe('CAB');
    expect(moveBead(b, 7, 0)).toBe(b);
    expect(removeBead(b, 1).beads).toHaveLength(2);
    expect(addBeads(b, wordToBeads('X'.repeat(60))).beads).toHaveLength(BEADS_MAX);
    const d = describeBracelet(addBeads(b, [{ k: 'colour', c: 'rose' }, { k: 'charm', id: 'moon' }]), NAMES);
    expect(d).toMatch(/ABC/);
    expect(d).toMatch(/moon/i);
  });

  it('random bracelets all render, beads in place', () => {
    const rnd = seeded(23);
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];
    for (let n = 0; n < 80; n++) {
      const beads: Bead[] = Array.from({ length: Math.floor(rnd() * (BEADS_MAX + 1)) }, () => {
        const r = rnd();
        return r < 0.5 ? { k: 'letter', v: pick(LETTERS) } : r < 0.8 ? { k: 'colour', c: pick(BEAD_COLOURS) } : { k: 'charm', id: pick(CHARMS) };
      });
      const br: Bracelet = { id: 'r' + n, cord: pick(CORDS), beads };
      const html = renderToStaticMarkup(<BraceletArt bracelet={br} selected={beads.length ? n % beads.length : -1} label={describeBracelet(br, NAMES)} />);
      expect(html).toContain('<svg');
      expect(html).not.toMatch(/NaN|undefined/);
      expect((html.match(/translate\(/g) ?? []).length).toBeGreaterThanOrEqual(beads.length);
    }
  });

  it('capsule: sealed until 18 December 2027 in Mauritius', () => {
    expect(new Date(OPENS_AT).toISOString()).toBe('2027-12-17T20:00:00.000Z');
    expect(daysUntilOpen(Date.parse('2026-12-18T10:00:00+04:00'))).toBe(365);
    expect(daysUntilOpen(OPENS_AT - 1)).toBe(1);
    expect(daysUntilOpen(OPENS_AT)).toBe(0);
    expect(daysUntilOpen(OPENS_AT + 9e9)).toBe(0);
    expect(capsuleStore.load(mem({ 'prism:capsule:v1': JSON.stringify({ draft: 'x'.repeat(NOTE_MAX + 50) }) })).draft).toHaveLength(NOTE_MAX);
  });

  it('first states render, in both motion modes', () => {
    for (const reduced of [false, true]) {
      const lounge = renderToStaticMarkup(<ListeningLounge {...props('listening-lounge', reduced)} />);
      expect(lounge).toContain('ll-records');
      expect(lounge).not.toContain('<iframe');
      expect((lounge.match(/class="ll-record"/g) ?? []).length).toBe(TRACKS.length);
      const mix = renderToStaticMarkup(<MidnightMixtape {...props('midnight-mixtape', reduced)} />);
      expect(mix).toContain('mx-tape');
      const br = renderToStaticMarkup(<BraceletStudio {...props('bracelet-studio', reduced)} />);
      expect(br).toContain('br-stage');
      const tc = renderToStaticMarkup(<TimeCapsule {...props('time-capsule', reduced)} />);
      expect(tc).toContain('id="tc-note"');
      const fs = renderToStaticMarkup(<The25thStar {...props('the-25th-star', reduced)} />);
      expect(fs).toContain('Happy 25th Birthday');
      expect(fs).toContain('fs-final');
      expect((fs.match(/class="fs-line/g) ?? []).length).toBeGreaterThanOrEqual(20);
      if (reduced) expect(fs).toContain('is-still');
    }
  });
});
