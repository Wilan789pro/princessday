import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GIFTS, giftById } from '../../content/gifts';
import { releaseCheck } from '../../content/releaseGuard';
import { atelierCopy } from '../../content/atelier';
import Atelier, { ATELIER_TABS } from './Atelier';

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
    expect(frame).toMatch(/const Atelier = lazy\(\(\) => import\('\.\.\/Atelier\/Atelier'\)\);/);
    expect(frame).toMatch(/gift\.id === 'royal-atelier'/);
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
    expect(html).toContain('aria-label="Her own style"');
    expect(html).toContain('aria-label="Rose ball gown"');
    expect(html).toContain('aria-label="Rose A-line gown"');
    expect(html).toContain('aria-label="Rose flowing gown"');
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1); // her own style, selected
    expect(html).toMatch(/aria-pressed="true" aria-label="Her own style"/);
    const thumbs = html.match(/class="atl-opt__thumb"><svg/g) ?? [];
    expect(thumbs.length).toBe(4);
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
