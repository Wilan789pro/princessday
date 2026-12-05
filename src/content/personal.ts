/**
 * PERSONAL WORDS – her letter, her 25 reasons, the Open When letters, the finale.
 *
 * The repository is public, so the real words are never committed: they come
 * from src/content/personal.generated.json (git-ignored), written by
 * scripts/personal.mjs from private/messages.txt, or in CI from the
 * PRISM_PERSONAL_TXT (or PRISM_PERSONAL_JSON) secret; otherwise it is a copy of
 * personal.example.json (obvious placeholders). See PROGRESS.md.
 *
 * Import this ONLY from lazy gift chunks – never from the main bundle.
 */
import raw from './personal.generated.json';

export const REASONS_COUNT = 25;
export const OPEN_WHEN_MAX = 10;

export interface OpenWhenLetter {
  label: string;
  paragraphs: string[];
}

export interface PersonalWords {
  royalLetter: { title: string; paragraphs: string[]; signature: string };
  /** Exactly 25. */
  reasons: string[];
  /** 1–10 letters, in the order she wrote them. */
  openWhen: OpenWhenLetter[];
  finale: { message: string; signature: string };
}

/** The example file carries this marker; real words never do. */
export const PLACEHOLDER_MARK = '_placeholder';
/** The script sets these when the example's reasons / envelopes stand in for hers. */
export const EXAMPLE_REASONS = '_exampleReasons';
export const EXAMPLE_OPEN_WHEN = '_exampleOpenWhen';

const isText = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
const text = (v: unknown, fallback: string) => (isText(v) ? v : fallback);
const FALLBACK = '…';
const placeholderReason = (i: number) => `[Reason ${i + 1}]`;

/** Any JSON → complete words (a missing field becomes a placeholder, never a crash). */
export function readPersonal(data: unknown): { words: PersonalWords; isExample: boolean } {
  const d = (data && typeof data === 'object' && !Array.isArray(data) ? data : {}) as Record<string, unknown>;
  const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
  const letter = obj(d.royalLetter);
  const finale = obj(d.finale);
  const paragraphs = Array.isArray(letter.paragraphs) ? letter.paragraphs.filter(isText) : [];

  const given = Array.isArray(d.reasons) ? d.reasons.filter(isText).map((r) => r.trim()) : [];
  const reasonsReal = given.length === REASONS_COUNT;
  const reasons = Array.from({ length: REASONS_COUNT }, (_, i) => given[i] ?? placeholderReason(i));

  const openWhen = (Array.isArray(d.openWhen) ? d.openWhen : [])
    .map((x) => {
      const o = obj(x);
      const ps = Array.isArray(o.paragraphs) ? o.paragraphs.filter(isText) : [];
      return isText(o.label) && ps.length ? { label: o.label.trim(), paragraphs: ps } : null;
    })
    .filter((x): x is OpenWhenLetter => !!x)
    .slice(0, OPEN_WHEN_MAX);

  return {
    isExample: d[PLACEHOLDER_MARK] === true || d[EXAMPLE_REASONS] === true || d[EXAMPLE_OPEN_WHEN] === true || !reasonsReal || !openWhen.length,
    words: {
      royalLetter: { title: text(letter.title, FALLBACK), paragraphs: paragraphs.length ? paragraphs : [FALLBACK], signature: text(letter.signature, '') },
      reasons,
      openWhen: openWhen.length ? openWhen : [{ label: 'you miss me', paragraphs: [FALLBACK] }],
      finale: { message: text(finale.message, FALLBACK), signature: text(finale.signature, '') },
    },
  };
}

const read = readPersonal(raw);

export const personal: PersonalWords = read.words;
/** True while any of the words are still the committed placeholders (blocks a release from 16 Dec – releaseGuard.ts). */
export const personalIsExample: boolean = read.isExample;
