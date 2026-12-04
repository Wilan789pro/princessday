/** #22 The Midnight Mixtape, and the hand-over of a queue to #21 The Listening Lounge. */
import { TRACKS } from '../../content/music';
import { createStore, isObj, oneOf, str } from '../shared/store';

export const TAPE_MAX = 12;
export const TAPE_NAME_MAX = 30;
export const STICKERS_MAX = 4;
export const SHELLS = ['midnight', 'pearl', 'rose', 'mint', 'lilac', 'clear'] as const;
export const TAPE_STICKERS = ['heart', 'star', 'moon', 'crown', 'flower', 'bolt', 'note', 'sparkle'] as const;
export type ShellId = (typeof SHELLS)[number];
export type TapeStickerId = (typeof TAPE_STICKERS)[number];

export interface Mixtape {
  name: string;
  shell: ShellId;
  stickers: TapeStickerId[];
  /** track ids, in play order */
  tracks: string[];
}

export const DEFAULT_TAPE: Mixtape = { name: '', shell: 'midnight', stickers: ['star'], tracks: [] };

const TRACK_IDS = new Set(TRACKS.map((t) => t.id));
const cleanName = (v: unknown) => str(v, 200).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trimStart().slice(0, TAPE_NAME_MAX);

export function sanitizeTape(raw: unknown): Mixtape {
  if (!isObj(raw)) return { ...DEFAULT_TAPE, stickers: [...DEFAULT_TAPE.stickers] };
  const tracks = Array.isArray(raw.tracks) ? [...new Set(raw.tracks.filter((t): t is string => typeof t === 'string' && TRACK_IDS.has(t)))].slice(0, TAPE_MAX) : [];
  const stickers = Array.isArray(raw.stickers) ? [...new Set(raw.stickers.filter((s): s is TapeStickerId => (TAPE_STICKERS as readonly unknown[]).includes(s)))].slice(0, STICKERS_MAX) : [];
  return { name: cleanName(raw.name), shell: oneOf(SHELLS, raw.shell, 'midnight'), stickers, tracks };
}

export const mixtapeStore = createStore('prism:mixtape:v1', sanitizeTape, () => ({ ...DEFAULT_TAPE, stickers: [...DEFAULT_TAPE.stickers] }));

/** Add a song at the end (if there is room) or take it off. */
export function toggleTrack(t: Mixtape, id: string): Mixtape {
  if (t.tracks.includes(id)) return { ...t, tracks: t.tracks.filter((x) => x !== id) };
  if (!TRACK_IDS.has(id) || t.tracks.length >= TAPE_MAX) return t;
  return { ...t, tracks: [...t.tracks, id] };
}

/** Move a song one place up (-1) or down (+1). */
export function moveTrack(t: Mixtape, id: string, by: -1 | 1): Mixtape {
  const i = t.tracks.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= t.tracks.length) return t;
  const tracks = [...t.tracks];
  [tracks[i], tracks[j]] = [tracks[j], tracks[i]];
  return { ...t, tracks };
}

export function toggleSticker(t: Mixtape, s: TapeStickerId): Mixtape {
  if (t.stickers.includes(s)) return { ...t, stickers: t.stickers.filter((x) => x !== s) };
  return t.stickers.length >= STICKERS_MAX ? t : { ...t, stickers: [...t.stickers, s] };
}

export const cleanTapeName = cleanName;

/* ------------------------------------------------------------ the lounge queue (this visit only) */

export interface LoungeQueue {
  name: string;
  tracks: string[];
}

let pending: LoungeQueue | null = null;

/** "Play my mixtape": the Lounge picks this up when it opens. */
export function queueForLounge(q: LoungeQueue | null) {
  pending = q && q.tracks.length ? { name: q.name, tracks: [...q.tracks] } : null;
}

/** The Lounge takes the queue as it opens. It is cleared a tick later, so a second render of the same mount (React StrictMode) still sees it. */
export function takeLoungeQueue(): LoungeQueue | null {
  const q = pending;
  if (q) setTimeout(() => {
    if (pending === q) pending = null;
  }, 0);
  return q;
}
