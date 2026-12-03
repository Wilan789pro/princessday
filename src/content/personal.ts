/**
 * PERSONAL WORDS – her letter and notes (gifts 2, 10, 15, 25).
 *
 * The repository is public, so the real words are never committed: they come
 * from src/content/personal.generated.json (git-ignored), written from the
 * PRISM_PERSONAL_JSON repository secret in CI, or copied from
 * personal.example.json (obvious placeholders) everywhere else.
 * See scripts/personal.mjs and PROGRESS.md.
 *
 * Import this ONLY from lazy gift chunks – never from the main bundle.
 */
import raw from './personal.generated.json';

export interface PersonalWords {
  royalLetter: { title: string; paragraphs: string[]; signature: string };
  sweetestSurprise: { message: string };
  nextChapter: { message: string; placeName?: string };
  finale: { message: string; signature: string };
}

/** The example file carries this marker; real words never do. */
export const PLACEHOLDER_MARK = '_placeholder';

const text = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v : fallback);
const FALLBACK = '…';

/** Any JSON → complete words (a missing field becomes "…", never a crash). */
export function readPersonal(data: unknown): { words: PersonalWords; isExample: boolean } {
  const d = (data && typeof data === 'object' ? data : {}) as Record<string, Record<string, unknown> | undefined>;
  const letter = d.royalLetter ?? {};
  const paragraphs = Array.isArray(letter.paragraphs) ? letter.paragraphs.filter((p): p is string => typeof p === 'string' && !!p.trim()) : [];
  const place = d.nextChapter?.placeName;
  return {
    isExample: (d as Record<string, unknown>)[PLACEHOLDER_MARK] === true,
    words: {
      royalLetter: { title: text(letter.title, FALLBACK), paragraphs: paragraphs.length ? paragraphs : [FALLBACK], signature: text(letter.signature, '') },
      sweetestSurprise: { message: text(d.sweetestSurprise?.message, FALLBACK) },
      nextChapter: { message: text(d.nextChapter?.message, FALLBACK), ...(typeof place === 'string' && place.trim() ? { placeName: place.trim() } : {}) },
      finale: { message: text(d.finale?.message, FALLBACK), signature: text(d.finale?.signature, '') },
    },
  };
}

const read = readPersonal(raw);

export const personal: PersonalWords = read.words;
/** True while the build uses the committed placeholders (blocks a release from 16 Dec – releaseGuard.ts). */
export const personalIsExample: boolean = read.isExample;
