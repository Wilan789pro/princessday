import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BIRTHDAY_MS } from './dates';
import { applyEpoch, EPOCH_KEY, FROZEN_EPOCH, JOURNEY_EPOCH, KEPT_KEYS, POST_BIRTHDAY_KEYS, wipePostBirthday } from './epoch';
import { KNOWN_VISITOR_KEYS } from './experienceState';
import { clearOwnerKey, OWNER_KEY } from './ownerKey';

function mem(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    m,
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

const BEFORE = BIRTHDAY_MS - 13 * 86400_000;
const AFTER = BIRTHDAY_MS + 3600_000;

/** Exactly what a release wipes … */
const WIPED = [
  'prism:journey:v1', 'prism:visited:v1', 'prism:constellation:v1', 'prism:avatar:v2', 'prism:avatar:v1', 'prism:portrait:v1',
  'prism:cake:v1', 'prism:letter:v1', 'prism:jar:v1', 'prism:openwhen:v1', 'prism:bracelets:v1', 'prism:dragon:v1',
  'prism:surprise:v1', 'prism:legend:v1', 'prism:dessert:v1', 'prism:grimoire:v1', 'prism:tea:v1', 'prism:passport:v1',
  'prism:dreams:v1', 'prism:journal:v1', 'prism:mixtape:v1', 'prism:capsule:v1',
];
/** … and exactly what it keeps. */
const KEPT = ['prism:sound', 'prism:reached25', 'prism:star-entrance:v1', 'prism:bouquet', 'prism:star-wish', 'prism:garden-secrets', 'prism:owner-key:v1', 'prism:chunk-reload', 'prism:resume', 'prism:epoch'];

const everything = () => Object.fromEntries([...WIPED, ...KEPT.filter((k) => k !== EPOCH_KEY)].map((k) => [k, '"x"']));

describe('journey epoch', () => {
  it('lists exactly which keys are wiped and which are kept', () => {
    expect([...POST_BIRTHDAY_KEYS].sort()).toEqual([...WIPED].sort());
    expect([...KEPT_KEYS].sort()).toEqual([...KEPT].sort());
  });

  it('classifies every known visitor key (a new key must be added to one list)', () => {
    const all = new Set<string>([...POST_BIRTHDAY_KEYS, ...KEPT_KEYS]);
    for (const k of Object.keys(KNOWN_VISITOR_KEYS)) expect(all.has(k), k).toBe(true);
    for (const k of all) expect(k in KNOWN_VISITOR_KEYS, k).toBe(true);
  });

  it('an old (or missing) epoch wipes every post-birthday key and keeps her earlier gifts', () => {
    for (const old of [null, '2026-11-30a']) {
      const local = mem({ ...everything(), ...(old ? { [EPOCH_KEY]: old } : {}) });
      const session = mem({ 'prism:dragon:v1': '{}', 'prism:star-wish': 'w' });
      const { wiped } = applyEpoch(BEFORE, [local, session]);
      expect(new Set(wiped)).toEqual(new Set(WIPED));
      expect([...local.m.keys()].sort()).toEqual([...KEPT].sort());
      expect(local.getItem(EPOCH_KEY)).toBe(JOURNEY_EPOCH);
      expect([...session.m.keys()]).toEqual(['prism:star-wish']);
    }
  });

  it('the current epoch changes nothing', () => {
    const local = mem({ ...everything(), [EPOCH_KEY]: JOURNEY_EPOCH });
    expect(applyEpoch(BEFORE, [local]).wiped).toEqual([]);
    expect(local.m.size).toBe(WIPED.length + KEPT.length);
  });

  it('never wipes from the birthday on (only records the epoch)', () => {
    const local = mem({ ...everything(), [EPOCH_KEY]: 'older' });
    expect(applyEpoch(AFTER, [local], 'newer').wiped).toEqual([]);
    expect(local.m.size).toBe(WIPED.length + KEPT.length);
    expect(local.getItem(EPOCH_KEY)).toBe('newer');
  });

  it('blocked storage never throws', () => {
    const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
    expect(applyEpoch(BEFORE, [bad]).wiped).toEqual([]);
    expect(wipePostBirthday([bad])).toEqual([]);
  });

  it('"Lock again" wipes every post-birthday key too', () => {
    const local = mem({ ...everything(), [OWNER_KEY]: '1' });
    clearOwnerKey(local);
    for (const k of WIPED) expect(local.getItem(k), k).toBeNull();
    expect(local.getItem(OWNER_KEY)).toBeNull();
    for (const k of ['prism:sound', 'prism:reached25', 'prism:bouquet', 'prism:star-entrance:v1']) expect(local.getItem(k), k).not.toBeNull();
  });
});

describe('epoch freeze guard (fails the build if the epoch changes after the birthday)', () => {
  it('the epoch is a release date before the birthday plus a letter', () => {
    expect(JOURNEY_EPOCH).toMatch(/^2026-12-(0[1-9]|1[0-7])[a-z]$/);
  });

  it('from the birthday on, JOURNEY_EPOCH must equal the committed FROZEN_EPOCH', () => {
    if (FROZEN_EPOCH !== null) expect(JOURNEY_EPOCH).toBe(FROZEN_EPOCH);
    if (Date.now() >= BIRTHDAY_MS) {
      expect(FROZEN_EPOCH, 'set FROZEN_EPOCH to the final 17 December epoch – never bump JOURNEY_EPOCH after the birthday').not.toBeNull();
    }
  });

  it('the epoch is the only place the version lives (no other module hard-codes it)', () => {
    const hits: string[] = [];
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = join(d, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(n) && !/epoch(\.test)?\.ts$/.test(n) && readFileSync(p, 'utf8').includes(JOURNEY_EPOCH)) hits.push(p);
      }
    };
    walk(join(__dirname, '..'));
    expect(hits).toEqual([]);
  });
});
