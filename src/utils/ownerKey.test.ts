import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VISITED_KEY } from '../constellation/visited';
import { constellationOpen } from './constellationGate';
import { BIRTHDAY_MS } from './dates';
import { KNOWN_VISITOR_KEYS, clearVisitorProgress } from './experienceState';
import { CONSTELLATION_SEEN_KEY, REACHED_KEY, currentLanding, landingStage } from './landing';
import {
  MAX_OWNER_ATTEMPTS,
  OWNER_CODE_HASH,
  JOURNEY_KEY_LITERAL,
  OWNER_KEY,
  checkOwnerCode,
  clearOwnerKey,
  normaliseCode,
  ownerKeyActive,
  ownerMarkDisabled,
  ownerUnlockAll,
  recordWrongCode,
  resetOwnerStrikes,
  setOwnerKey,
  setOwnerUnlockAll,
  sha256Hex,
} from './ownerKey';

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
    raw: m,
  };
}

const BEFORE = BIRTHDAY_MS - 86_400_000;

describe('owner code check (SHA-256 of the trimmed, lower-cased code)', () => {
  // A test-only code, injected as its hash – never the real one.
  const TEST_CODE = 'Moonlit Teapot';
  let testHash = '';
  beforeEach(async () => {
    testHash = await sha256Hex(normaliseCode(TEST_CODE));
  });

  it('accepts the right code, ignoring case and surrounding spaces', async () => {
    expect(await checkOwnerCode('Moonlit Teapot', testHash)).toBe(true);
    expect(await checkOwnerCode('  moonlit teapot \n', testHash)).toBe(true);
    expect(await checkOwnerCode('MOONLIT TEAPOT', testHash)).toBe(true);
  });

  it('rejects everything else', async () => {
    for (const wrong of ['', '   ', 'moonlit', 'moonlit  teapot', 'moonlit teapot!', 'teapot moonlit', testHash]) {
      expect(await checkOwnerCode(wrong, testHash), JSON.stringify(wrong)).toBe(false);
    }
  });

  it('never accepts anything while no valid hash is configured', async () => {
    expect(await checkOwnerCode('Moonlit Teapot', '')).toBe(false);
    expect(await checkOwnerCode('Moonlit Teapot', 'not-a-hash')).toBe(false);
  });

  it('the committed value is a SHA-256 hash, not a code', () => {
    expect(OWNER_CODE_HASH).toMatch(/^[0-9a-f]{64}$/);
  });

  it('only the hash is in the source – the check never compares plaintext', () => {
    const src = readFileSync(new URL('./ownerKey.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/export const OWNER_CODE_HASH = '[0-9a-f]{64}';/);
    expect(src).toMatch(/sha256Hex\(code, subtle\)/);
  });
});

describe('three strikes', () => {
  afterEach(() => resetOwnerStrikes());

  it('disables the mark after three wrong codes, until the page is reloaded', () => {
    resetOwnerStrikes();
    expect(MAX_OWNER_ATTEMPTS).toBe(3);
    expect(ownerMarkDisabled()).toBe(false);
    expect(recordWrongCode()).toBe(false);
    expect(recordWrongCode()).toBe(false);
    expect(ownerMarkDisabled()).toBe(false);
    expect(recordWrongCode()).toBe(true);
    expect(ownerMarkDisabled()).toBe(true);
    resetOwnerStrikes(); // = a page reload
    expect(ownerMarkDisabled()).toBe(false);
  });

  it('wrong codes show a chamber refusal with no hint and no counter', () => {
    const src = readFileSync(new URL('../components/BirthdayChamber/OwnerMark.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/project25\.chamber\.refusals/);
    expect(src).not.toMatch(/attempts? left|try again|remaining|\{strikes|MAX_OWNER_ATTEMPTS/i);
  });
});

describe('the owner flag (localStorage["prism:owner-key:v1"])', () => {
  it('is registered, so ?reset clears it', () => {
    expect(OWNER_KEY).toBe('prism:owner-key:v1');
    expect(Object.keys(KNOWN_VISITOR_KEYS)).toContain(OWNER_KEY);
    const s = memoryStorage();
    setOwnerKey(s);
    expect(clearVisitorProgress([s])).toEqual([OWNER_KEY]);
  });

  it('opens the gate before the birthday; without it the pre-birthday gate is unchanged', () => {
    expect(constellationOpen(BEFORE, false)).toBe(false);
    expect(constellationOpen(BIRTHDAY_MS - 1, false)).toBe(false);
    expect(constellationOpen(BIRTHDAY_MS, false)).toBe(true);
    expect(constellationOpen(BEFORE, true)).toBe(true);
  });

  it('with the key, a returning visitor before the birthday lands one tap from the chamber', () => {
    const s = memoryStorage();
    s.setItem(REACHED_KEY, '1');
    expect(currentLanding(BEFORE, s)).toBe('intro');
    setOwnerKey(s);
    expect(currentLanding(BEFORE, s)).toBe('project25');
    expect(landingStage({ nowMs: BEFORE, reached25: false, seenConstellation: false, ownerKey: true })).toBe('intro');
  });

  it('a corrupt or unexpected flag counts as absent', () => {
    const s = memoryStorage();
    for (const bad of ['true', '0', 'yes', '{}', ' 1', '11']) {
      s.setItem(OWNER_KEY, bad);
      expect(ownerKeyActive(s), bad).toBe(false);
    }
    const blocked = { getItem: () => { throw new Error('blocked'); } };
    expect(ownerKeyActive(blocked)).toBe(false);
  });

  it('"Lock again" forgets the key and the visited stars, restoring the locked state', () => {
    const s = memoryStorage();
    setOwnerKey(s);
    s.setItem(VISITED_KEY, '["royal-cake"]');
    s.setItem(REACHED_KEY, '1');
    expect(constellationOpen(BEFORE, ownerKeyActive(s))).toBe(true);
    s.setItem('prism:journey:v1', JSON.stringify({ done: ['royal-cake'], seen: ['kingdom'], all: true }));
    clearOwnerKey(s);
    expect(s.getItem(OWNER_KEY)).toBeNull();
    expect(s.getItem(VISITED_KEY)).toBeNull();
    expect(s.getItem('prism:journey:v1')).toBeNull(); // the journey restarts from the first star
    expect(s.getItem(REACHED_KEY)).toBe('1'); // the journey's own progress stays
    expect(constellationOpen(BEFORE, ownerKeyActive(s))).toBe(false);
    expect(currentLanding(BEFORE, s)).toBe('intro');
  });

  it('the owner key never marks the Constellation as seen before the birthday', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    expect(app).toMatch(/if \(stage === 'constellation' && constellationUnlocked\(now\(\)\)\) markConstellationSeen\(\);/);
    expect(CONSTELLATION_SEEN_KEY).toBe('prism:constellation:v1');
  });

  it('"Lock again" exists only while the key is active', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    expect(app).toMatch(/\{owner && \(\s*<p className="owner-lock-row">/);
    expect(app).toMatch(/<button type="button" className="owner-lock mono" onClick=\{lockAgain\}>\s*Lock again/);
    // the owner's "unlock all" sits beside it, on the stars only
    expect(app).toMatch(/\{stage === 'constellation' && \(\s*<button\s+type="button"\s+className="owner-lock mono"\s+aria-pressed=\{unlockAll\}/);
    // in normal flow at the bottom of the page (never fixed over content)
    const css = readFileSync(new URL('../styles/theme.css', import.meta.url), 'utf8');
    const rule = css.match(/\.owner-lock-row \{[^}]*\}/)?.[0] ?? '';
    expect(rule).toContain('text-align: center');
    expect(rule).not.toMatch(/position:\s*(fixed|absolute)/);
    expect(app).toMatch(/const \[owner, setOwner\] = useState\(ownerKeyActive\);/);
  });
});

describe('owner "unlock all" (stored in the journey, prism:journey:v1)', () => {
  it('switches on and off without touching the rest of the journey; corrupt data counts as off', () => {
    const s = memoryStorage();
    expect(ownerUnlockAll(s)).toBe(false);
    s.setItem(JOURNEY_KEY_LITERAL, JSON.stringify({ done: ['royal-cake'], seen: ['kingdom'] }));
    setOwnerUnlockAll(true, s);
    expect(ownerUnlockAll(s)).toBe(true);
    expect(JSON.parse(s.getItem(JOURNEY_KEY_LITERAL)!)).toEqual({ done: ['royal-cake'], seen: ['kingdom'], all: true });
    setOwnerUnlockAll(false, s);
    expect(ownerUnlockAll(s)).toBe(false);
    s.setItem(JOURNEY_KEY_LITERAL, '{oops');
    expect(ownerUnlockAll(s)).toBe(false);
    setOwnerUnlockAll(true, s);
    expect(JSON.parse(s.getItem(JOURNEY_KEY_LITERAL)!)).toEqual({ all: true });
  });

  it('uses the same key as the journey module', async () => {
    const { JOURNEY_KEY } = await import('../constellation/journey');
    expect(JOURNEY_KEY_LITERAL).toBe(JOURNEY_KEY);
  });
});
