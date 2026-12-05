import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_AVATAR } from '../avatar/config';
import { giftById, realmById } from '../content/gifts';
import type { GiftBodyProps } from './registry';
import PortraitPanel from './kingdom/PortraitPanel';
import { BACKDROPS, FRAMES, portraitStore } from './kingdom/stores';
import RoyalCake from './kingdom/RoyalCake';
import RoyalLetter from './heart/RoyalLetter';
import The25thStar, { FINALE_LANTERNS, WristBracelet } from './finale/The25thStar';
import { ROYAL_NAME } from '../content/royal';
import { PrincessAvatar } from '../components/Avatar/PrincessAvatar';
import { KNOWN_VISITOR_KEYS } from '../utils/experienceState';

function props(id: string, reduced = false): GiftBodyProps {
  const gift = giftById(id)!;
  return { gift, realm: realmById(gift.realm), reduced, onOpenGift: () => {} };
}
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('Star 1 – Her Kingdom', () => {
  it('the cake renders in both motion modes', () => {
    for (const reduced of [false, true]) expect(renderToStaticMarkup(<RoyalCake {...props('royal-cake', reduced)} />)).not.toMatch(/NaN|undefined/);
  });

  it('"Save portrait" lives in the Atelier as its own lazy chunk: four frames, four backdrops, a PNG', () => {
    const atl = read('../components/Atelier/Atelier.tsx');
    expect(atl).toMatch(/lazy\(\(\) => import\('\.\.\/\.\.\/gifts\/kingdom\/PortraitPanel'\)\)/);
    expect(atl).not.toMatch(/^import .*PortraitPanel/m);
    expect(FRAMES).toHaveLength(4);
    expect(BACKDROPS).toHaveLength(4);
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(portraitStore.key);
    const html = renderToStaticMarkup(<PortraitPanel look={{ ...DEFAULT_AVATAR }} onClose={() => {}} />);
    for (const n of ['Gilded frame', 'Floral frame', 'Starlit frame', 'Minimal frame', 'Velvet backdrop', 'Garden backdrop', 'Night sky backdrop', 'Ivory backdrop']) expect(html).toContain(`aria-label="${n}"`);
    expect(html).toContain('Save portrait');
    expect(html).not.toMatch(/NaN|undefined/);
  });

  it('the Atelier tabs wrap instead of overflowing', () => {
    const css = read('../components/Atelier/Atelier.css');
    expect(css).toMatch(/\.atl__tabs \{[^}]*flex-wrap: wrap;/);
    const shared = read('./shared/shared.css');
    expect(shared).toMatch(/\.gx__tabs \{[^}]*flex-wrap: wrap;/);
    expect(shared).not.toMatch(/\.gx__tabs \{[^}]*overflow-x: auto/);
  });
});

describe('Star I – the Royal Love Letter (moved from the Heart)', () => {
  it('renders; its words come only from the lazy personal content; its moment is "read to the end"', () => {
    expect(renderToStaticMarkup(<RoyalLetter {...props('royal-letter')} />)).not.toMatch(/NaN|undefined/);
    expect(giftById('royal-letter')?.realm).toBe('kingdom');
    const src = read('./heart/RoyalLetter.tsx');
    expect(src).toContain('paper.scrollTop + paper.clientHeight >= paper.scrollHeight - 12');
    expect(src).toContain('onMoment?.()');
  });

  it('the removed Heart gifts are gone (their keys stay registered as legacy)', () => {
    expect(existsSync(new URL('./heart/SweetestSurprise.tsx', import.meta.url))).toBe(false);
    expect(existsSync(new URL('./heart/NextChapter.tsx', import.meta.url))).toBe(false);
    expect(KNOWN_VISITOR_KEYS['prism:surprise:v1']).toMatch(/legacy/);
  });

  it('the Heart realm page keeps its rose and candlelight mood', () => {
    const css = read('../components/Constellation/Constellation.css');
    expect(css).toMatch(/.realm--heart/);
  });
});

describe('Star 5 – THE 25th STAR', () => {
  it('four realm stars join the centre; her princess, rising lanterns, the words and "Happy 25th Birthday"; no second back control', () => {
    for (const reduced of [false, true]) {
      const html = renderToStaticMarkup(<The25thStar {...props('the-25th-star', reduced)} />);
      expect((html.match(/class="fs-line/g) ?? []).length).toBe(4);
      expect((html.match(/class="fs-lantern"/g) ?? []).length).toBe(FINALE_LANTERNS.length);
      expect(html).toContain('fs-final');
      expect(html).toContain('class="paper');
      expect(html).toContain('Happy 25th Birthday');
      expect(html).toContain(ROYAL_NAME);
      expect(html).not.toContain('Return to the stars');
      expect(html).not.toContain('<button');
      expect(html).toContain('twenty-five lanterns');
      expect(html).not.toMatch(/NaN|undefined/);
      if (reduced) expect(html).toContain('is-still');
    }
  });

  it('exactly 25 lanterns, rising inside one 12 s cycle; the grown dragon stands with her by name', () => {
    expect(FINALE_LANTERNS).toHaveLength(25);
    for (const l of FINALE_LANTERNS) expect(l.d).toBeLessThan(12);
    const src = read('./finale/The25thStar.tsx');
    expect(src).toMatch(/<GrownDragon [^>]*pose="stand"/);
    expect(src).toContain('dragonName(dragon)');
    expect(src).toMatch(/onMoment?.()/);
  });

  it('her bracelet goes round her wrist (only when she has made one)', () => {
    const b = { id: 'a', cord: 'pink' as const, beads: [{ k: 'charm' as const, id: 'heart' as const }, { k: 'charm' as const, id: 'diamond' as const }, { k: 'letter' as const, v: 'P' }] };
    const html = renderToStaticMarkup(<PrincessAvatar size={120} wrist={<WristBracelet bracelet={b} />} />);
    expect(html).toContain('fs-wrist');
    expect((html.match(/<circle[^>]*fill="#e8344e"/g) ?? []).length).toBe(1);
    expect(renderToStaticMarkup(<PrincessAvatar size={120} />)).not.toContain('fs-wrist');
  });

  it('"Happy 25th Birthday" is a solid colour (forced dark modes darken gradient-clipped text)', () => {
    const css = read('./finale/finale.css');
    const rule = css.match(/\.fs-happy \{[^}]*\}/)?.[0] ?? '';
    expect(rule).toMatch(/color: #/);
    expect(rule).not.toMatch(/background-clip/);
  });
});

describe('budgets', () => {
  it('the main chunk stays within its budget (when a build is present)', () => {
    const dir = new URL('../../dist/assets/', import.meta.url);
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir).filter((x) => /^index-.*\.js$/.test(x))) {
      const kb = gzipSync(readFileSync(new URL(f, dir))).length / 1000;
      expect(kb, f).toBeLessThan(156);
    }
  });
});
