/** #14 The Royal Travel Journal: pages, prompts and decorations (device only). */
import { journalCopy } from '../../content/world';
import { createStore, isObj, num, str } from '../shared/store';
import { isCountry } from './countries';

export const STICKERS = ['heart', 'star', 'plane', 'palm', 'camera', 'suitcase', 'shell', 'sun'] as const;
export type StickerId = (typeof STICKERS)[number];

export type Decor = { kind: 'stamp'; code: string } | { kind: 'sticker'; id: StickerId };

export interface JournalPage {
  id: string;
  /** index into journalCopy.prompts */
  prompt: number;
  text: string;
  decor: Decor[];
}

export interface JournalState {
  pages: JournalPage[];
  /** the page she was on */
  at: number;
}

export const TEXT_MAX = 2000;
export const PAGES_MAX = 30;
export const DECOR_MAX = 6;
const PROMPTS = journalCopy.prompts.length;

const newId = () => Math.random().toString(36).slice(2, 10);

export const blankPage = (prompt = 0, id = newId()): JournalPage => ({ id, prompt: ((prompt % PROMPTS) + PROMPTS) % PROMPTS, text: '', decor: [] });

const sameDecor = (a: Decor, b: Decor) => (a.kind === 'stamp' && b.kind === 'stamp' ? a.code === b.code : a.kind === 'sticker' && b.kind === 'sticker' ? a.id === b.id : false);

function cleanDecor(raw: unknown): Decor[] {
  if (!Array.isArray(raw)) return [];
  const out: Decor[] = [];
  for (const d of raw) {
    if (!isObj(d)) continue;
    const item: Decor | null = d.kind === 'stamp' && isCountry(d.code) ? { kind: 'stamp', code: d.code } : d.kind === 'sticker' && (STICKERS as readonly unknown[]).includes(d.id) ? { kind: 'sticker', id: d.id as StickerId } : null;
    if (item && !out.some((x) => sameDecor(x, item))) out.push(item);
    if (out.length >= DECOR_MAX) break;
  }
  return out;
}

export function sanitizeJournal(raw: unknown): JournalState {
  const list = isObj(raw) && Array.isArray(raw.pages) ? raw.pages : [];
  const pages: JournalPage[] = [];
  for (const p of list) {
    if (!isObj(p)) continue;
    pages.push({
      id: str(p.id, 20) || newId(),
      prompt: Math.round(num(p.prompt, 0, PROMPTS - 1, 0)),
      text: str(p.text, TEXT_MAX),
      decor: cleanDecor(p.decor),
    });
    if (pages.length >= PAGES_MAX) break;
  }
  if (!pages.length) pages.push(blankPage(0, 'p1'));
  const at = Math.round(num(isObj(raw) ? raw.at : 0, 0, pages.length - 1, 0));
  return { pages, at };
}

export const journalStore = createStore('prism:journal:v1', sanitizeJournal, () => ({ pages: [blankPage(0, 'p1')], at: 0 }));

/** Add or take away one decoration (at most DECOR_MAX on a page). */
export function toggleDecor(list: readonly Decor[], d: Decor): Decor[] {
  if (list.some((x) => sameDecor(x, d))) return list.filter((x) => !sameDecor(x, d));
  return list.length >= DECOR_MAX ? [...list] : [...list, d];
}

export const hasDecor = (list: readonly Decor[], d: Decor) => list.some((x) => sameDecor(x, d));

/** Every page as plain text, for the .txt download. */
export function journalText(state: JournalState, title: string): string {
  const parts = [title, '='.repeat(title.length), ''];
  state.pages.forEach((p, i) => {
    parts.push(`${i + 1}. ${journalCopy.prompts[p.prompt]}`, '', p.text.trim() || '…', '');
  });
  return parts.join('\n');
}
