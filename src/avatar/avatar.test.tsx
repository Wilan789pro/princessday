import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PrincessAvatar } from '../components/Avatar/PrincessAvatar';
import { KNOWN_VISITOR_KEYS } from '../utils/experienceState';
import { avatarPreviewRequested } from '../utils/devPreview';
import { AVATAR_KEY, CROWN_IDS, DEFAULT_AVATAR, OUTFIT_IDS, loadAvatar, sanitizeAvatar, saveAvatar, type AvatarConfig } from './config';
import { CROWNS } from './crowns';
import { LIKENESS } from './likeness';
import { OUTFITS } from './outfits';

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    raw: m,
  };
}

const render = (config: AvatarConfig, extra = {}) => renderToStaticMarkup(<PrincessAvatar config={config} glow {...extra} />);

describe('the avatar renders', () => {
  it('the default config renders, with an accessible name', () => {
    const svg = render(DEFAULT_AVATAR);
    expect(svg).toMatch(/^<svg/);
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Princess Prism"');
  });

  it('every outfit × crown × sunglasses combination renders, small and self-contained', () => {
    let count = 0;
    for (const outfit of OUTFIT_IDS)
      for (const crown of CROWN_IDS)
        for (const sunglasses of [true, false]) {
          const svg = render({ outfit, crown, sunglasses });
          count++;
          expect(svg.length, `${outfit}/${crown}/${sunglasses}`).toBeLessThan(25_000);
          expect(svg).not.toMatch(/<image|<foreignObject|https?:\/\/(?!www\.w3\.org)|font-family|<text/);
        }
    expect(count).toBe(32);
  });

  it('gown and gem colours from the config are used', () => {
    const svg = render({ outfit: 'gown-rose', outfitColour: '#123456', crown: 'tiara-classic', gemColour: '#abcdef', sunglasses: false });
    expect(svg).toContain('#123456');
    expect(svg.toLowerCase()).toContain('#abcdef');
  });

  it('the sunglasses really toggle, with or without a crown', () => {
    for (const crown of CROWN_IDS) {
      const on = render({ outfit: 'casual', crown, sunglasses: true });
      const off = render({ outfit: 'casual', crown, sunglasses: false });
      expect(on.length, crown).toBeGreaterThan(off.length);
    }
  });

  it('her likeness comes only from the constants – the config cannot change it', () => {
    const tampered = sanitizeAvatar({ outfit: 'casual', crown: 'none', sunglasses: true, skin: '#00ff00', hair: '#ff0000', eyes: '#0000ff' });
    expect(Object.keys(tampered).sort()).toEqual(['crown', 'outfit', 'sunglasses']);
    const svg = render(tampered as AvatarConfig);
    expect(svg).toContain(LIKENESS.skin);
    expect(svg).toContain(LIKENESS.hair);
    expect(svg).not.toMatch(/#00ff00|#ff0000|#0000ff/i);
  });

  it('every registered item has art, and the registries match the ids', () => {
    expect(Object.keys(OUTFITS).sort()).toEqual([...OUTFIT_IDS].sort());
    expect(Object.keys(CROWNS).sort()).toEqual(CROWN_IDS.filter((c) => c !== 'none').sort());
  });
});

describe('saved avatar (localStorage["prism:avatar:v1"])', () => {
  it('is registered, so ?reset clears it', () => {
    expect(AVATAR_KEY).toBe('prism:avatar:v1');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(AVATAR_KEY);
  });

  it('round-trips a valid config', () => {
    const store = memoryStorage();
    const c: AvatarConfig = { outfit: 'gown-ember', outfitColour: '#aa3311', crown: 'crown-star', gemColour: '#22ccff', sunglasses: false };
    saveAvatar(c, store);
    expect(loadAvatar(store)).toEqual(c);
  });

  it('falls back to the default for corrupt or tampered values – never a crash', () => {
    const store = memoryStorage();
    for (const bad of ['{oops', '"casual"', '[1,2]', 'null', '42']) {
      store.setItem(AVATAR_KEY, bad);
      expect(loadAvatar(store), bad).toEqual(DEFAULT_AVATAR);
    }
    store.setItem(AVATAR_KEY, JSON.stringify({ outfit: 'pyjamas', crown: 'hat', sunglasses: 'yes', outfitColour: 'red', gemColour: 'javascript:1' }));
    expect(loadAvatar(store)).toEqual(DEFAULT_AVATAR);
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadAvatar(blocked)).toEqual(DEFAULT_AVATAR);
    expect(() => saveAvatar(DEFAULT_AVATAR, blocked)).not.toThrow();
  });
});

describe('the likeness preview page is development-only', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('?avatar is ignored when the dev gate is off', () => {
    expect(avatarPreviewRequested('?avatar', false)).toBe(false);
    expect(avatarPreviewRequested('?avatar', true)).toBe(true);
    expect(avatarPreviewRequested('?stage=intro', true)).toBe(false);
  });

  it('in a production build (no dev mode, no test-clock flag) it cannot be reached', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_ENABLE_TEST_CLOCK', '');
    vi.resetModules();
    const { avatarPreviewRequested: prodCheck } = await import('../utils/devPreview');
    expect(prodCheck('?avatar')).toBe(false);
  });

  it('the page is only imported behind the dev gate, so production builds do not even contain it', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    expect(app).toMatch(/const AvatarPreview = TEST_CLOCK_ENABLED \? lazy\(\(\) => import\('\.\/components\/Avatar\/AvatarPreview'\)\) : null;/);
    expect(app).toMatch(/if \(AvatarPreview && avatarPreviewRequested\(window\.location\.search\)\)/);
    expect(app.match(/AvatarPreview/g)).toHaveLength(4); // the declaration, the guard and the render
  });

  it('likeness tuning is honoured only in development', () => {
    const src = readFileSync(new URL('../components/Avatar/PrincessAvatar.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/const L: Likeness = TEST_CLOCK_ENABLED && tuning \? \{ \.\.\.LIKENESS, \.\.\.tuning \} : LIKENESS;/);
  });
});

describe('expressions and the Royal Atelier preview', () => {
  it('default is the gentle closed smile; Celebrate switches to the happy face', () => {
    const calm = renderToStaticMarkup(<PrincessAvatar config={DEFAULT_AVATAR} />);
    expect(calm).not.toContain('data-expression');
    const party = renderToStaticMarkup(<PrincessAvatar config={DEFAULT_AVATAR} animation="celebrate" />);
    expect(party).toContain('data-expression="happy-mouth"');
    expect(party.match(/data-expression="happy-eyes"/g)).toHaveLength(2);
    expect(renderToStaticMarkup(<PrincessAvatar config={DEFAULT_AVATAR} expression="happy" />)).toContain('happy-mouth');
  });

  it('sunglasses are on by default – her signature', () => {
    expect(DEFAULT_AVATAR.sunglasses).toBe(true);
    expect(DEFAULT_AVATAR.outfit).toBe('casual');
  });

  it('gift 3 shows her avatar from its own lazy chunk, and stays a placeholder', async () => {
    const frame = readFileSync(new URL('../components/Constellation/GiftFrame.tsx', import.meta.url), 'utf8');
    expect(frame).toMatch(/const AtelierPreview = lazy\(\(\) => import\('\.\/AtelierPreview'\)\);/);
    expect(frame).toMatch(/gift\.id === 'royal-atelier'/);
    const { giftById } = await import('../content/gifts');
    expect(giftById('royal-atelier')?.status).toBe('placeholder');
  });
});
