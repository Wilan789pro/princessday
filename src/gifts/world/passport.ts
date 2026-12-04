/**
 * Realm III data: passport stamps (#11), collected dream experiences (#13,
 * shown on the passport's Dreams page) and the generated look of each stamp.
 */
import { createStore, isObj } from '../shared/store';
import { COUNTRY_CODES, isCountry } from './countries';

/* ------------------------------------------------------------ stamps */

export interface Stamp {
  code: string;
  /** ISO time it was stamped. */
  at: string;
}

export interface PassportState {
  /** Newest first. */
  stamps: Stamp[];
}

const validTime = (v: unknown): v is string => typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v));

export function sanitizePassport(raw: unknown): PassportState {
  const list = isObj(raw) && Array.isArray(raw.stamps) ? raw.stamps : [];
  const seen = new Set<string>();
  const stamps: Stamp[] = [];
  for (const s of list) {
    if (!isObj(s) || !isCountry(s.code) || seen.has(s.code)) continue;
    seen.add(s.code);
    stamps.push({ code: s.code, at: validTime(s.at) ? new Date(s.at).toISOString() : new Date(0).toISOString() });
    if (stamps.length >= COUNTRY_CODES.length) break;
  }
  return { stamps };
}

export const passportStore = createStore('prism:passport:v1', sanitizePassport, () => ({ stamps: [] as Stamp[] }));

export const hasStamp = (p: PassportState, code: string) => p.stamps.some((s) => s.code === code);

/** Adds a stamp on top (no-op if it is already there or not a country). */
export function addStamp(p: PassportState, code: string, when: Date): PassportState {
  if (!isCountry(code) || hasStamp(p, code)) return p;
  return { stamps: [{ code, at: when.toISOString() }, ...p.stamps] };
}

export function removeStamp(p: PassportState, code: string): PassportState {
  return { stamps: p.stamps.filter((s) => s.code !== code) };
}

/* ------------------------------------------------------------ the look of a stamp */

export const SHAPES = ['circle', 'rect', 'oval', 'octagon', 'scallop', 'hexagon', 'shield'] as const;
export const INKS = ['#2a4a8a', '#b0283f', '#1f7a72', '#6a3fa0', '#2f6b3a', '#b45a1e', '#8a2f6a', '#3a5f9e'] as const;
export const MOTIFS = ['plane', 'star', 'sun', 'mountain', 'wave', 'compass', 'palm', 'crown', 'bird', 'ship', 'flower', 'globe', 'heart', 'moon'] as const;
export type Shape = (typeof SHAPES)[number];
export type Motif = (typeof MOTIFS)[number];

export interface StampLook {
  shape: Shape;
  ink: string;
  motif: Motif;
  /** degrees */
  tilt: number;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Always the same original stamp for the same country. */
export function stampLook(code: string): StampLook {
  const h = hash(`prism-${code}`);
  return {
    shape: SHAPES[h % SHAPES.length],
    ink: INKS[(h >>> 4) % INKS.length],
    motif: MOTIFS[(h >>> 9) % MOTIFS.length],
    tilt: ((h >>> 15) % 25) - 12,
  };
}

/** "18 DEC 2026" in Mauritius time. */
export function stampDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Indian/Mauritius' }).format(new Date(iso)).replace('Sept', 'Sep').toUpperCase();
  } catch {
    return iso.slice(0, 10);
  }
}

/** A stamp's name on one or two lines, and the font size that fits ~78 units. */
export function stampLines(name: string): { lines: string[]; size: number } {
  const upper = name.toUpperCase();
  let lines = [upper];
  if (upper.length > 13 && upper.includes(' ')) {
    const mid = upper.length / 2;
    let best = -1;
    for (let i = 0; i < upper.length; i++) if (upper[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
    lines = [upper.slice(0, best), upper.slice(best + 1)];
  }
  const longest = Math.max(...lines.map((l) => l.length));
  return { lines, size: Math.max(6, Math.min(13, 78 / (longest * 0.68))) };
}

/* ------------------------------------------------------------ dream experiences */

export const EXPERIENCES = ['aurora', 'balloons', 'blossoms', 'gondola', 'safari', 'reef', 'desert', 'cabin', 'lavender', 'villa', 'train', 'whales', 'summit', 'cafe', 'waterfall', 'fireflies'] as const;
export type ExperienceId = (typeof EXPERIENCES)[number];

export const dreamsStore = createStore(
  'prism:dreams:v1',
  (raw) => {
    const ids = isObj(raw) && Array.isArray(raw.ids) ? raw.ids : [];
    return { ids: EXPERIENCES.filter((e) => ids.includes(e)) as ExperienceId[] };
  },
  () => ({ ids: [] as ExperienceId[] }),
);

/** Collect or let go of one experience (kept in the list's own order). */
export function toggleDream(ids: readonly ExperienceId[], id: ExperienceId): ExperienceId[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : EXPERIENCES.filter((e) => e === id || ids.includes(e));
}
