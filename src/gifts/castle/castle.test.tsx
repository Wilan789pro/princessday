import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { giftById, realmById } from '../../content/gifts';
import { LEGEND } from '../../content/legend';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import type { KeyStorage } from '../shared/store';
import RoyalCake, { CANDLES } from './RoyalCake';
import RoyalLetter from './RoyalLetter';
import RoyalPortrait from './RoyalPortrait';
import LegendBegins from './LegendBegins';
import { cakeStore, legendStore, letterStore, portraitStore } from './stores';

const IDS = ['royal-cake', 'royal-letter', 'royal-portrait', 'legend-begins'] as const;

function mem(init: Record<string, string> = {}): KeyStorage & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => void (data[k] = v), removeItem: (k) => void delete data[k] };
}

function props(id: string): GiftBodyProps {
  const gift = giftById(id)!;
  return { gift, realm: realmById(gift.realm), reduced: false, onOpenGift: () => {} };
}

describe('Realm I – The Royal Castle', () => {
  it('gifts 1, 2, 4 and 5 are ready, each with its own lazy body', () => {
    for (const id of IDS) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    const reg = readFileSync(new URL('../registry.ts', import.meta.url), 'utf8');
    for (const f of ['RoyalCake', 'RoyalLetter', 'RoyalPortrait', 'LegendBegins']) expect(reg).toMatch(new RegExp(`lazy\\(\\(\\) => import\\('\\./castle/${f}'\\)\\)`));
  });

  it('every store key is versioned and registered for the reset', () => {
    for (const s of [cakeStore, letterStore, portraitStore, legendStore]) {
      expect(s.key).toMatch(/^prism:[a-z-]+:v1$/);
      expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(s.key);
    }
  });

  it('stores round-trip and fall back on corrupt data', () => {
    const st = mem();
    cakeStore.save({ wish: 'stars' }, st);
    expect(cakeStore.load(st)).toEqual({ wish: 'stars' });
    letterStore.save({ opened: true }, st);
    expect(letterStore.load(st)).toEqual({ opened: true });
    portraitStore.save({ frame: 'starlit', backdrop: 'garden', nameplate: false }, st);
    expect(portraitStore.load(st)).toEqual({ frame: 'starlit', backdrop: 'garden', nameplate: false });
    legendStore.save({ page: 2 }, st);
    expect(legendStore.load(st)).toEqual({ page: 2 });

    const bad = mem({ 'prism:cake:v1': '{nope', 'prism:letter:v1': '[1]', 'prism:portrait:v1': '{"frame":"neon","backdrop":7}', 'prism:legend:v1': '{"page":99}' });
    expect(cakeStore.load(bad)).toEqual({ wish: '' });
    expect(letterStore.load(bad)).toEqual({ opened: false });
    expect(portraitStore.load(bad)).toEqual({ frame: 'gilded', backdrop: 'velvet', nameplate: true });
    expect(legendStore.load(bad)).toEqual({ page: 0 });
    expect(cakeStore.load(mem({ 'prism:cake:v1': JSON.stringify({ wish: 'x'.repeat(500) }) })).wish).toHaveLength(120);
  });

  it('#1 the cake has 25 candles and starts unlit with one clear action', () => {
    expect(CANDLES).toHaveLength(25);
    const html = renderToStaticMarkup(<RoyalCake {...props('royal-cake')} />);
    expect(html).toContain('ck--unlit');
    expect(html).toContain('Light the candles');
    expect(html.match(/class="ck-flame"/g)).toHaveLength(25);
  });

  it('#2 the letter starts sealed behind a real, named button', () => {
    const html = renderToStaticMarkup(<RoyalLetter {...props('royal-letter')} />);
    expect(html).toMatch(/<button[^>]*class="rl-seal"[^>]*aria-label="Break the seal"/);
    expect(html).not.toContain('paper__title');
  });

  it('#4 the portrait frames her look with the royal nameplate and offers a way back to the Atelier', () => {
    const html = renderToStaticMarkup(<RoyalPortrait {...props('royal-portrait')} />);
    expect(html).toContain('aria-label="Portrait of Princess Prism in a gilded frame before a velvet backdrop"');
    expect(html).toContain('Princess Prism');
    expect(html).toContain('Change her look in the Royal Atelier');
    expect(html.match(/aria-pressed=/g)!.length).toBeGreaterThanOrEqual(9); // 4 frames + 4 backdrops + nameplate
  });

  it('#5 the legend opens on page 1 of 4 and names all five realms', () => {
    const html = renderToStaticMarkup(<LegendBegins {...props('legend-begins')} />);
    expect(html).toContain(`Page 1 of ${LEGEND.length}`);
    expect(html).toContain(LEGEND[0].title);
    const all = LEGEND.flatMap((p) => p.paragraphs).join(' ');
    for (const r of ['The Royal Castle', 'The Little Royal Patisserie', 'The World Awaits', 'The Dragon Sanctuary', 'The Starlight Memories']) expect(all).toContain(r);
  });
});
