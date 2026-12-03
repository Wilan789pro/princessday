import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GIFTS, giftById } from '../../content/gifts';
import { releaseCheck } from '../../content/releaseGuard';
import { atelierCopy } from '../../content/atelier';
import { DEFAULT_AVATAR } from '../../avatar/config';
import Atelier, { ATELIER_TABS, rowsFor } from './Atelier';

const html = renderToStaticMarkup(<Atelier />);

describe('THE ROYAL ATELIER (gift 3)', () => {
  it('gift 3 is ready; the other 24 are still placeholders', () => {
    expect(giftById('royal-atelier')?.status).toBe('ready');
    const others = GIFTS.filter((g) => g.id !== 'royal-atelier');
    expect(others).toHaveLength(24);
    for (const g of others) expect(g.status, g.id).toBe('placeholder');
    expect(releaseCheck(GIFTS, 0).pending).toHaveLength(24);
  });

  it('opens in gift 3 from its own lazy chunk (with the avatar), never in the main bundle', () => {
    const frame = readFileSync(new URL('../Constellation/GiftFrame.tsx', import.meta.url), 'utf8');
    expect(frame).toMatch(/const Body = GIFT_BODIES\[gift\.id\];/);
    const registry = readFileSync(new URL('../../gifts/registry.ts', import.meta.url), 'utf8');
    expect(registry).toMatch(/'royal-atelier': lazy\(\(\) => import\('\.\.\/components\/Atelier\/Atelier'\)\)/);
    const app = readFileSync(new URL('../../App.tsx', import.meta.url), 'utf8');
    expect(app).not.toMatch(/Atelier|PrincessAvatar|avatar\/config/);
  });

  it('four real tabs: a tablist with keyboard-ready tabs and a labelled panel', () => {
    expect(ATELIER_TABS).toEqual(['gown', 'crown', 'glam', 'accessories']);
    expect(html).toContain('role="tablist"');
    expect(html.match(/role="tab"/g)).toHaveLength(4);
    expect(html).toContain('aria-selected="true"');
    expect(html.match(/tabindex="-1"/g)?.length).toBeGreaterThanOrEqual(3);
    expect(html).toMatch(/role="tabpanel" id="atl-panel-gown" aria-labelledby="atl-tab-gown"/);
    for (const t of Object.values(atelierCopy.tabs)) expect(html).toContain(`>${t}</button>`);
  });

  it('swatches are drawn thumbnails with accessible names and a clear selected state', () => {
    for (const name of ['Her own style', 'Ball gown', 'A-line gown', 'Flowing gown']) expect(html).toContain(`aria-label="${name}"`);
    const gown = rowsFor('gown', { ...DEFAULT_AVATAR, outfit: 'ball-gown', colour: 'rose' });
    expect(gown.find((r) => r.id === 'colour')?.options.map((o) => o.name)).toContain('Rose ball gown');
    expect(rowsFor('gown', { ...DEFAULT_AVATAR, outfit: 'a-line' }).find((r) => r.id === 'colour')?.options.map((o) => o.name)).toContain('Midnight A-line gown');
    // every swatch in every tab has a distinct accessible name
    for (const tab of ATELIER_TABS)
      for (const outfit of ['casual', 'flowing'] as const) {
        const names = rowsFor(tab, { ...DEFAULT_AVATAR, outfit, crown: 'crown-star' }).flatMap((r) => r.options.map((o) => o.name));
        expect(new Set(names).size, `${tab}/${outfit}`).toBe(names.length);
      }
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1); // her own style, selected
    expect(html).toMatch(/aria-pressed="true" aria-label="Her own style"/);
    const thumbs = html.match(/class="atl-opt__thumb"><svg/g) ?? [];
    expect(thumbs.length).toBe(4);
  });

  it('putting on a crown tucks the sunglasses away; she can switch them back on', () => {
    const crown = rowsFor('crown', DEFAULT_AVATAR)[0].options.find((o) => o.key === 'tiara-classic')!;
    const crowned = crown.next(DEFAULT_AVATAR);
    expect(crowned).toMatchObject({ crown: 'tiara-classic', sunglasses: false });
    const on = rowsFor('accessories', crowned)[0].options.find((o) => o.key === 'true')!.next(crowned);
    expect(on.sunglasses).toBe(true);
    // swapping one crown for another keeps her choice
    const other = rowsFor('crown', on)[0].options.find((o) => o.key === 'crown-star')!.next(on);
    expect(other.sunglasses).toBe(true);
  });

  it('actions are all there; the save line is warm and short; nothing personal', () => {
    for (const label of [atelierCopy.surprise, atelierCopy.undo, atelierCopy.fresh, atelierCopy.save]) expect(html).toContain(label);
    expect(html).toContain('aria-live="polite"');
    for (const line of atelierCopy.saved) expect(line.length).toBeLessThanOrEqual(48);
    expect(atelierCopy.intro.length).toBeLessThanOrEqual(60);
    expect(JSON.stringify(atelierCopy)).not.toMatch(/timer|score|points|hurry|seconds/i);
  });

  it('saves as she goes, chimes through the AudioEngine (which honours mute) and never autoplays', () => {
    const src = readFileSync(new URL('./Atelier.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/useEffect\(\(\) => \{\s+if \(firstRender\.current\)[\s\S]+saveAvatar\(look\);\s+\}, \[look\]\);/);
    expect(src.match(/audio\.\w+\(/g)).toEqual(['audio.init(', 'audio.chime(']);
    const save = src.slice(src.indexOf('const save = () =>'), src.indexOf('const onTabKey'));
    expect(save).toContain('audio.chime(');
  });
});
