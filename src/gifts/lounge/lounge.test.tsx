import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MUSIC_VERIFIED_ON, TRACKS, embedUrl, trackById, watchUrl } from '../../content/music';
import { braceletCopy } from '../../content/lounge';
import { giftById, realmById } from '../../content/gifts';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import type { GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import {
  BEADS_MAX,
  BEAD_COLOURS,
  BRACELETS_MAX,
  CHARMS,
  CORDS,
  LETTERS,
  PRESETS,
  addBeads,
  braceletStore,
  cleanBead,
  describeBracelet,
  fromPreset,
  moveBead,
  removeBead,
  sanitizeBracelets,
  wordToBeads,
  type Bead,
  type Bracelet,
} from './bracelet';
import { BraceletArt, CharmIcon } from './BraceletArt';
import ListeningLounge, { ROOM, SCREEN } from './ListeningLounge';
import BraceletStudio from './BraceletStudio';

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

const NAMES = { colours: braceletCopy.colours, charms: braceletCopy.charms, cords: braceletCopy.strings };

describe('Star 2 – The Lounge: the Listening Lounge', () => {
  it('music: official titles, 11-character YouTube ids, no repeats, verified', () => {
    expect(TRACKS.length).toBeGreaterThanOrEqual(20);
    expect(MUSIC_VERIFIED_ON).toMatch(/\d{1,2} \w+ 20\d\d/);
    for (const t of TRACKS) {
      expect(t.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(trackById(t.id)).toBe(t);
      expect(watchUrl(t.id)).toBe(`https://www.youtube.com/watch?v=${t.id}`);
    }
    expect(new Set(TRACKS.map((t) => t.id)).size).toBe(TRACKS.length);
  });

  it('the player is the standard YouTube embed, starts after her tap, and may report its state to this page only', () => {
    const id = TRACKS[0].id;
    expect(embedUrl(id)).toBe(`https://www.youtube.com/embed/${id}?playsinline=1&rel=0&autoplay=1&enablejsapi=1`);
    expect(embedUrl(id, 'https://example.github.io')).toBe(`https://www.youtube.com/embed/${id}?playsinline=1&rel=0&autoplay=1&enablejsapi=1&origin=https%3A%2F%2Fexample.github.io`);
    const src = readFileSync(new URL('./ListeningLounge.tsx', import.meta.url), 'utf8');
    // messages are trusted only from YouTube and only from our own player frame
    expect(src).toMatch(/youtube\(-nocookie\)\?\\\.com\$/);
    expect(src).toContain('e.source !== frame.current?.contentWindow');
  });

  it('the screen is big enough for YouTube (≥ 200 × 200 px) from a 330 px wide room, with a CSS floor', () => {
    const at = (w: number) => ({ w: (SCREEN.w * w) / ROOM.w, h: (SCREEN.h * w) / ROOM.w });
    expect(at(330).h).toBeGreaterThanOrEqual(200);
    expect(at(330).w).toBeGreaterThanOrEqual(200);
    const css = readFileSync(new URL('./lounge.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.ll-screen \{[^}]*min-height: 200px;[^}]*min-width: 200px;/);
  });

  it('first state: no player until she taps, every record, her princess seated, no painting on the wall', () => {
    for (const reduced of [false, true]) {
      const html = renderToStaticMarkup(<ListeningLounge {...props('listening-lounge', reduced)} />);
      expect(html).not.toContain('<iframe');
      expect((html.match(/class="ll-record"/g) ?? []).length).toBe(TRACKS.length);
      expect(html).toContain('data-pose="seated"');
      expect(html).not.toContain('pa-sway'); // still while nothing plays
      expect(html).not.toContain('a masterpiece');
      expect(html).not.toMatch(/painting|frame on the wall|ll-poster/);
      expect(html).not.toMatch(/NaN|undefined/);
    }
  });

  it('the 1D poster is gone: no frame, no button, no easel, nothing builds or imports a poster', () => {
    for (const p of ['./ListeningLounge.tsx', '../finale/The25thStar.tsx', '../../content/finale.ts', '../../content/lounge.ts']) {
      const src = readFileSync(new URL(p, import.meta.url), 'utf8');
      expect(src, p).not.toMatch(/poster|PosterLightbox/i);
    }
    expect(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')).not.toContain('poster.mjs');
    expect(readFileSync(new URL('../../../.github/workflows/deploy.yml', import.meta.url), 'utf8')).not.toContain('poster.mjs');
    const ignore = readFileSync(new URL('../../../.gitignore', import.meta.url), 'utf8');
    expect(ignore).toMatch(/^private\/$/m);
    expect(ignore).toMatch(/^src\/assets\/generated\/$/m);
  });
});

describe('Star 2 – The Lounge: the Bracelet Studio', () => {
  it('the themed charms, in order; retired charms are dropped on load', () => {
    expect(CHARMS).toEqual(['heart', 'diamond', '1d', 'dragon', 'crown', 'lantern', 'sunglasses', 'note', 'mic', 'star', 'cake', '25']);
    for (const id of CHARMS) expect(braceletCopy.charms[id], id).toBeTruthy();
    for (const old of ['moon', 'butterfly', 'plane']) expect(cleanBead({ k: 'charm', id: old }), old).toBeNull();
    const loaded = sanitizeBracelets({ list: [{ id: 'a', cord: 'white', beads: [{ k: 'charm', id: 'moon' }, { k: 'charm', id: 'heart' }] }], at: 0 });
    expect(loaded.list[0].beads).toEqual([{ k: 'charm', id: 'heart' }]);
  });

  it('the diamond charm is a cut gem; heart and diamond carry their emoji', () => {
    const gem = renderToStaticMarkup(<svg><CharmIcon id="diamond" /></svg>);
    expect(gem).toContain('<path');
    expect(braceletCopy.charms.diamond).toContain('💎');
    expect(braceletCopy.charms.heart).toContain('❤️');
  });

  it('the 1D bead is plain lettering and the dragon charm wears her dragon\'s colours', () => {
    const one = renderToStaticMarkup(<svg><CharmIcon id="1d" /></svg>);
    expect(one).toContain('>1D</text>');
    const dragon = renderToStaticMarkup(<svg><CharmIcon id="dragon" dragon={{ base: '#123456', shade: '#234567', belly: '#345678' }} /></svg>);
    expect(dragon).toContain('#123456');
    expect(dragon).toContain('#345678');
  });

  it('presets are valid bracelets she can start from (PRISM first; MIDNIGHT; dragons and lanterns)', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['prism', 'midnight', 'lanterns', 'birthday', 'music']);
    for (const p of PRESETS) {
      expect(p.beads.length, p.id).toBeLessThanOrEqual(BEADS_MAX);
      for (const b of p.beads) expect(cleanBead(b), JSON.stringify(b)).toEqual(b);
      expect(braceletCopy.presets[p.id as keyof typeof braceletCopy.presets]).toBeTruthy();
    }
    const word = (b: Bracelet) => b.beads.filter((x) => x.k === 'letter').map((x) => (x as { v: string }).v).join('');
    const ids = (b: Bracelet) => b.beads.map((x) => (x.k === 'letter' ? x.v : x.k === 'charm' ? x.id : '?'));
    expect(ids(fromPreset(PRESETS[0]))).toEqual(['heart', 'diamond', 'P', 'R', 'I', 'S', 'M', 'diamond', 'heart']);
    expect(braceletCopy.presets.prism).toBe('❤️💎 PRISM 💎❤️');
    expect(word(fromPreset(PRESETS[1]))).toBe('MIDNIGHT');
    const lanterns = fromPreset(PRESETS[2]).beads.filter((x) => x.k === 'charm').map((x) => (x as { id: string }).id);
    expect(lanterns).toEqual(expect.arrayContaining(['dragon', 'lantern']));
    // a copy, never the preset itself
    const a = fromPreset(PRESETS[0]);
    a.beads[0] = { k: 'colour', c: 'rose' };
    expect(PRESETS[0].beads[0]).not.toEqual(a.beads[0]);
  });

  it('words become beads, moves are clamped, removal and description', () => {
    expect(wordToBeads('Prism 25 ♡!').map((b) => (b as { v: string }).v).join('')).toBe('PRISM25♥');
    let b: Bracelet = { id: 'a', cord: 'white', beads: [] };
    b = addBeads(b, wordToBeads('ABC'));
    expect(moveBead(b, 0, 99).beads.map((x) => (x as { v: string }).v).join('')).toBe('BCA');
    expect(moveBead(b, 7, 0)).toBe(b);
    expect(removeBead(b, 1).beads).toHaveLength(2);
    expect(addBeads(b, wordToBeads('X'.repeat(60))).beads).toHaveLength(BEADS_MAX);
    expect(describeBracelet(addBeads(b, [{ k: 'charm', id: 'lantern' }]), NAMES)).toMatch(/ABC.*lantern/i);
  });

  it('the store is versioned, registered for the reset, and survives corrupt data', () => {
    expect(braceletStore.key).toBe('prism:bracelets:v1');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(braceletStore.key);
    expect(braceletStore.load(mem({ 'prism:bracelets:v1': '{oops' })).list).toHaveLength(1);
    const many = sanitizeBracelets({ list: Array.from({ length: 40 }, () => ({ cord: 'neon', beads: Array.from({ length: 50 }, () => ({ k: 'letter', v: 'A' })) })), at: 99 });
    expect(many.list).toHaveLength(BRACELETS_MAX);
    expect(many.list[0].beads).toHaveLength(BEADS_MAX);
    expect(many.list[0].cord).toBe('white');
  });

  it('random bracelets all render, and the studio shows its presets', () => {
    const rnd = seeded(23);
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];
    for (let n = 0; n < 60; n++) {
      const beads: Bead[] = Array.from({ length: Math.floor(rnd() * (BEADS_MAX + 1)) }, () => {
        const r = rnd();
        return r < 0.5 ? { k: 'letter', v: pick(LETTERS) } : r < 0.75 ? { k: 'colour', c: pick(BEAD_COLOURS) } : { k: 'charm', id: pick(CHARMS) };
      });
      const html = renderToStaticMarkup(<BraceletArt bracelet={{ id: 'r', cord: pick(CORDS), beads }} />);
      expect(html).not.toMatch(/NaN|undefined/);
    }
    const studio = renderToStaticMarkup(<BraceletStudio {...props('bracelet-studio')} />);
    expect(studio).toContain('Start from a design');
    expect((studio.match(/br-thumb--preset/g) ?? []).length).toBe(PRESETS.length);
  });
});

describe('the Lounge plays on phones', () => {
  it('her tap brings the screen into view; once the player is ready it is told to play; errors offer YouTube instead of silence', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('./ListeningLounge.tsx', import.meta.url), 'utf8');
    expect(src).toContain("stage.current?.scrollIntoView?.({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });");
    expect(src).toContain("if (d?.event === 'onReady') {");
    expect(src).not.toContain("playerCommand(frame.current, 'playVideo');"); // phones refuse a scripted start: her tap on the screen plays it
    expect(src).toContain('{T.playOnYouTube}');
    expect(src).toContain('target="_blank" rel="noopener noreferrer"');
    expect(src).toContain("if (d?.event === 'onError') {");
    expect(src).toContain('{T.cantPlay}');
    expect(src).toContain('{T.tapToStart}');
    const { embedUrl } = await import('../../content/music');
    expect(embedUrl('x')).toContain('playsinline=1');
    expect(embedUrl('x', 'https://wilan789pro.github.io').startsWith('https://www.youtube.com/embed/x?')).toBe(true);
    expect(embedUrl('x', 'https://wilan789pro.github.io')).toContain('origin=https%3A%2F%2Fwilan789pro.github.io');
    expect(embedUrl('x')).toContain('enablejsapi=1');
  });
});
