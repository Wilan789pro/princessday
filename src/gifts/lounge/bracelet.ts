/** #4 The Bracelet Studio: beads, bracelets, presets and the device-only store. */
import { createStore, isObj, num, oneOf, str } from '../shared/store';

export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', '♥', '★'] as const;
export const BEAD_COLOURS = ['rose', 'coral', 'butter', 'mint', 'sky', 'lilac', 'pearl', 'midnight', 'gold', 'silver'] as const;
/** Original-art charms (no logos): plain "1D" lettering, her dragon, and her birthday things. Old ids (moon, butterfly, plane) are dropped on load. */
export const CHARMS = ['heart', 'diamond', '1d', 'dragon', 'crown', 'lantern', 'sunglasses', 'note', 'mic', 'star', 'cake', '25'] as const;
export const CORDS = ['white', 'black', 'gold', 'pink'] as const;
export type BeadColour = (typeof BEAD_COLOURS)[number];
export type CharmId = (typeof CHARMS)[number];
export type CordId = (typeof CORDS)[number];

export type Bead = { k: 'letter'; v: string } | { k: 'colour'; c: BeadColour } | { k: 'charm'; id: CharmId };

export interface Bracelet {
  id: string;
  cord: CordId;
  beads: Bead[];
}

export interface BraceletState {
  list: Bracelet[];
  at: number;
}

export const BEADS_MAX = 30;
export const BRACELETS_MAX = 20;

export const BEAD_HEX: Record<BeadColour, string> = {
  rose: '#f4a6c0',
  coral: '#ff8a7a',
  butter: '#ffe08a',
  mint: '#9fe3c0',
  sky: '#8fc8ff',
  lilac: '#c9a8f4',
  pearl: '#f6f1ea',
  midnight: '#2a3a6a',
  gold: '#e1b04f',
  silver: '#c8d0dc',
};

export const CORD_HEX: Record<CordId, string> = { white: '#f4f1ea', black: '#4a4258', gold: '#d9a943', pink: '#f08ab0' };

const newId = () => Math.random().toString(36).slice(2, 10);
export const blankBracelet = (id = newId()): Bracelet => ({ id, cord: 'white', beads: [] });

export function cleanBead(raw: unknown): Bead | null {
  if (!isObj(raw)) return null;
  if (raw.k === 'letter' && typeof raw.v === 'string' && (LETTERS as readonly string[]).includes(raw.v)) return { k: 'letter', v: raw.v };
  if (raw.k === 'colour' && (BEAD_COLOURS as readonly unknown[]).includes(raw.c)) return { k: 'colour', c: raw.c as BeadColour };
  if (raw.k === 'charm' && (CHARMS as readonly unknown[]).includes(raw.id)) return { k: 'charm', id: raw.id as CharmId };
  return null;
}

export function sanitizeBracelets(raw: unknown): BraceletState {
  const list: Bracelet[] = [];
  for (const b of isObj(raw) && Array.isArray(raw.list) ? raw.list : []) {
    if (!isObj(b)) continue;
    const beads = (Array.isArray(b.beads) ? b.beads : []).map(cleanBead).filter((x): x is Bead => !!x).slice(0, BEADS_MAX);
    list.push({ id: str(b.id, 20) || newId(), cord: oneOf(CORDS, b.cord, 'white'), beads });
    if (list.length >= BRACELETS_MAX) break;
  }
  if (!list.length) list.push(blankBracelet('b1'));
  return { list, at: Math.round(num(isObj(raw) ? raw.at : 0, 0, list.length - 1, 0)) };
}

export const braceletStore = createStore('prism:bracelets:v1', sanitizeBracelets, () => ({ list: [blankBracelet('b1')], at: 0 }));

export interface Preset {
  id: string;
  cord: CordId;
  beads: Bead[];
}

const L = (w: string): Bead[] => [...w].map((v) => ({ k: 'letter', v }) as Bead);
const C = (...c: BeadColour[]): Bead[] => c.map((x) => ({ k: 'colour', c: x }) as Bead);
const H = (...ids: CharmId[]): Bead[] => ids.map((id) => ({ k: 'charm', id }) as Bead);

/** Bracelets she can start from (each becomes her own new bracelet to change). */
export const PRESETS: readonly Preset[] = [
  // her name, with ❤️💎 at each end – like ❤️💎 Princess Prism 💎❤️
  { id: 'prism', cord: 'white', beads: [...H('heart', 'diamond'), ...L('PRISM'), ...H('diamond', 'heart')] },
  { id: 'midnight', cord: 'black', beads: [...C('midnight', 'silver'), ...H('star'), ...L('MIDNIGHT'), ...H('star'), ...C('silver', 'midnight')] },
  { id: 'lanterns', cord: 'gold', beads: [...C('butter', 'coral'), ...H('lantern', 'dragon', 'lantern'), ...C('coral', 'butter'), ...H('lantern', 'dragon', 'lantern'), ...C('butter')] },
  { id: 'birthday', cord: 'pink', beads: [...C('rose', 'gold'), ...H('crown'), ...L('PRISM'), ...H('25', 'cake'), ...C('gold', 'rose')] },
  { id: 'music', cord: 'white', beads: [...C('sky', 'lilac'), ...H('note', '1d', 'mic'), ...C('pearl'), ...H('sunglasses', 'heart'), ...C('lilac', 'sky')] },
];

export function fromPreset(p: Preset, id?: string): Bracelet {
  return { ...blankBracelet(id), cord: p.cord, beads: p.beads.slice(0, BEADS_MAX).map((b) => ({ ...b })) };
}

/** Letters of a word that can be beads (A–Z, 0–9, ♥ ★); other characters are skipped. */
export function wordToBeads(word: string): Bead[] {
  return [...word.toUpperCase().replace(/❤|♡|❤️/g, '♥').replace(/☆/g, '★')]
    .filter((ch) => (LETTERS as readonly string[]).includes(ch))
    .map((v) => ({ k: 'letter', v }) as Bead);
}

export function addBeads(b: Bracelet, beads: Bead[]): Bracelet {
  return { ...b, beads: [...b.beads, ...beads].slice(0, BEADS_MAX) };
}

/** Move the bead at `from` to `to` (both clamped). */
export function moveBead(b: Bracelet, from: number, to: number): Bracelet {
  if (from < 0 || from >= b.beads.length) return b;
  const t = Math.max(0, Math.min(b.beads.length - 1, to));
  if (t === from) return b;
  const beads = [...b.beads];
  const [x] = beads.splice(from, 1);
  beads.splice(t, 0, x);
  return { ...b, beads };
}

export function removeBead(b: Bracelet, i: number): Bracelet {
  return { ...b, beads: b.beads.filter((_, j) => j !== i) };
}

/** e.g. "PRISM, a rose bead and a star charm on a white cord" */
export function describeBracelet(b: Bracelet, names: { colours: Record<BeadColour, string>; charms: Record<CharmId, string>; cords: Record<CordId, string> }): string {
  if (!b.beads.length) return names.cords[b.cord];
  const word = b.beads.filter((x) => x.k === 'letter').map((x) => (x as { v: string }).v).join('');
  const colours = b.beads.filter((x) => x.k === 'colour').length;
  const charms = b.beads.filter((x) => x.k === 'charm').map((x) => names.charms[(x as { id: CharmId }).id].toLowerCase());
  const parts = [word && `the letters ${word}`, colours && `${colours} colour ${colours === 1 ? 'bead' : 'beads'}`, charms.length && charms.join(', ')].filter(Boolean);
  return `${parts.join(', ')} on a ${names.cords[b.cord].toLowerCase()}`;
}
