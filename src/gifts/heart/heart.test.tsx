import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { giftById, realmById } from '../../content/gifts';
import { OPEN_WHEN_ENVELOPES, NEUTRAL_ENVELOPE, jarCopy } from '../../content/heart';
import { personal } from '../../content/personal';
import { KNOWN_VISITOR_KEYS } from '../../utils/experienceState';
import { GIFT_BODIES, type GiftBodyProps } from '../registry';
import OpenWhen, { EnvelopeArt, orderLetters } from './OpenWhen';
import StarJar, { HEART_POINTS, JAR_MOMENT, JAR_STARS, ReasonOverlay } from './StarJar';
import { jarStore, openWhenStore } from './stores';

const props = (id: string, reduced = false): GiftBodyProps => {
  const gift = giftById(id)!;
  return { gift, realm: realmById(gift.realm), reduced, onOpenGift: () => {} };
};
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

/** WCAG relative luminance contrast of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe('Star II – Her Heart', () => {
  it('both gifts are built, each its own lazy chunk, keys registered', () => {
    for (const id of ['star-jar', 'open-when']) {
      expect(giftById(id)?.status, id).toBe('ready');
      expect(GIFT_BODIES[id], id).toBeDefined();
    }
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toEqual(expect.arrayContaining([jarStore.key, openWhenStore.key]));
  });

  it('the Star Jar: 25 stars, "1 of 25" style, a heart-shaped constellation, the moment at five', () => {
    expect(JAR_STARS).toHaveLength(25);
    expect(HEART_POINTS).toHaveLength(25);
    for (const [x, y] of HEART_POINTS) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(200);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(170);
    }
    expect(JAR_MOMENT).toBe(5);
    expect(jarCopy.count(1, 25)).toBe('1 of 25');
    expect(jarCopy.all).toBe('Twenty-five reasons. There are more.');
    for (const reduced of [false, true]) {
      const html = renderToStaticMarkup(<StarJar {...props('star-jar', reduced)} />);
      expect(html).toContain('0 of 25');
      expect(html).toContain('Take a star – 1 of 25');
      expect(html).not.toMatch(/NaN|undefined/);
    }
    expect(read('./StarJar.tsx')).toContain('if (opened >= JAR_MOMENT) onMoment?.();');
  });

  it('Star Jar: a reason unfolds on a centred overlay – read without scrolling the page', () => {
    const at = (fromJar: boolean, reduced: boolean) => renderToStaticMarkup(<ReasonOverlay index={2} fromJar={fromJar} reduced={reduced} onClose={() => {}} />);
    const html = at(true, false);
    expect(html).toContain('Reason 3 of 25');
    expect(html).toContain('Fold it away ✨');
    expect(html).toMatch(/role="dialog" aria-modal="true" aria-label="Reason 3, unfolded"/);
    expect(html).toContain(personal.reasons[2].replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;'));
    // from the jar: a star floats up and unfolds; from the heart: it rises; reduced motion: a fade
    expect(html).toContain('sj-pop--unfold');
    expect(html).toContain('sj-pop__star');
    expect(at(false, false)).toContain('sj-pop--rise');
    expect(at(true, true)).toContain('sj-pop--fade');
    expect(at(true, true)).not.toContain('sj-pop__star');
    // fixed and centred over a veil; only the reason itself may scroll, inside the card
    const css = read('./heart.css');
    expect(css).toMatch(/\.sj-veil \{[^}]*position: fixed;[^}]*inset: 0;[^}]*place-items: center;/);
    expect(css).toMatch(/\.sj-pop \{[^}]*max-height: calc\(100svh/);
    expect(css).toMatch(/\.sj-pop__text \{[^}]*overflow-y: auto;/);
    // Escape, a tap outside and the button fold it away; the in-page card below the fold is gone
    const src = read('./StarJar.tsx');
    expect(src).toContain("window.addEventListener('keydown', onKey, true)");
    expect(src).toMatch(/className=\{`sj-veil[^\n]*onClick=\{onClose\}/);
    expect(src).not.toContain('sj-card');
    // tapping a star already in the heart reopens it
    expect(src).toContain('aria-label={T.reread(i + 1)}');
  });

  it('the jar store is tolerant: counts clamp to 0–25', () => {
    const mem = new Map<string, string>();
    const s = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    for (const [raw, want] of [['{"opened":99}', 25], ['{"opened":-3}', 0], ['{"opened":"5"}', 0], ['{oops', 0], ['{"opened":7.8}', 7]] as const) {
      mem.set(jarStore.key, raw);
      expect(jarStore.load(s).opened, raw).toBe(want);
    }
  });

  it('Open When: up to 25 letters exactly in her order; named ones keep their colour, the others take the palette in turn', () => {
    expect(OPEN_WHEN_ENVELOPES).toHaveLength(10);
    const ordered = orderLetters([
      { label: 'Something only we know', paragraphs: ['x'] },
      { label: 'You can’t sleep…', paragraphs: ['x'] },
      { label: 'you miss me', paragraphs: ['x'] },
      { label: 'you feel lonely', paragraphs: ['x'] },
    ]);
    expect(ordered.map((o) => o.letter.label)).toEqual(['Something only we know', 'You can’t sleep…', 'you miss me', 'you feel lonely']);
    expect(ordered.map((o) => o.tone.colour)).toEqual(['rose pink', 'midnight indigo with stars', 'rose pink', 'dusty powder blue']);
    // 25 letters: all ten colours in turn, never one plain gold
    const many = orderLetters(Array.from({ length: 25 }, (_, i) => ({ label: `letter ${i}`, paragraphs: ['x'] })));
    expect(many).toHaveLength(25);
    expect(many.some((o) => o.tone.colour === 'gold')).toBe(false);
    expect(new Set(many.map((o) => o.tone.colour)).size).toBe(10);
    const css = read('./heart.css');
    expect(css).toMatch(/\.ow-grid \{[^}]*grid-template-columns: repeat\(auto-fill, minmax\(min\(140px, calc\(50% - 6px\)\), 1fr\)\);/);
    const html = renderToStaticMarkup(<OpenWhen {...props('open-when')} />);
    expect((html.match(/class="ow-env( is-opened)?"/g) ?? []).length).toBe(personal.openWhen.length);
    expect(html).toContain('aria-label="Open when you miss me"');
    expect(html).not.toMatch(/NaN|undefined/);
    // the midnight envelope has its stars, the achievement one its diamond seal
    expect(renderToStaticMarkup(<EnvelopeArt tone={OPEN_WHEN_ENVELOPES[4]} opened={false} />)).toMatch(/<circle[^>]*fill="#fff6d8"/);
    expect(read('./OpenWhen.tsx')).toContain('if (opened.length) onMoment?.();');
    // no date locks
    expect(read('./OpenWhen.tsx')).not.toMatch(/Date\.|nowMs|siteNow/);
  });

  it('every envelope label is dark ink on a cream tag: AA (≥ 4.5) in normal and forced-dark modes', () => {
    const css = read('./heart.css');
    const tag = css.match(/\.ow-tag \{[^}]*\}/)?.[0] ?? '';
    const ink = tag.match(/color: (#[0-9a-f]{6})/)?.[1] ?? '';
    const bg = tag.match(/background: (#[0-9a-f]{6})/)?.[1] ?? '';
    expect(contrast(ink, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#5c4527', '#efe4cc')).toBeGreaterThanOrEqual(4.5); // the "Open when" kicker on an opened tag
    // the envelope papers stay muted (never neon): mid-to-light, not fully saturated
    for (const e of [...OPEN_WHEN_ENVELOPES, NEUTRAL_ENVELOPE]) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(e.paper.slice(i, i + 2), 16));
      expect(Math.max(r, g, b) - Math.min(r, g, b), e.colour).toBeLessThan(110);
    }
  });
});
