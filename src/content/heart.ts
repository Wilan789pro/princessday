/** Her Kingdom's letter, and STAR II – HER HEART: the Star Jar and the Open When letters (their words are personal: content/personal.ts). */

export const letterCopy = {
  lead: 'A letter, sealed for Your Highness alone.',
  sealLabel: 'Break the seal',
  sealHint: 'Tap the seal to open.',
  fold: 'Fold the letter away',
  envelopeLabel: 'A cream envelope closed with a sapphire wax seal',
} as const;

export const jarCopy = {
  lead: 'A jar of folded paper stars. Each one holds a reason.',
  take: 'Take a star',
  takeHint: 'Tap the jar to unfold the next star.',
  count: (n: number, of: number) => `${n} of ${of}`,
  /** The unfolded star's heading, on the overlay. */
  reasonOf: (n: number, of: number) => `Reason ${n} of ${of}`,
  fold: 'Fold it away ✨',
  foldLabel: 'Fold this reason away',
  overlayLabel: (n: number) => `Reason ${n}, unfolded`,
  skyHint: 'Tap a star in the heart to read its reason again.',
  jarLabel: (left: number) => (left ? `A glass jar holding ${left} folded paper ${left === 1 ? 'star' : 'stars'}` : 'An empty glass jar, every star unfolded'),
  skyLabel: (n: number) => (n ? `${n} unfolded ${n === 1 ? 'star' : 'stars'}, joined into a little constellation` : 'An empty patch of sky, waiting for stars'),
  reread: (n: number) => `Read reason ${n} again`,
  all: 'Twenty-five reasons. There are more.',
  empty: 'Every star is out of the jar.',
} as const;

export const openWhenCopy = {
  lead: 'Letters for every feeling. Open one whenever you need it.',
  prefix: 'Open when',
  label: (label: string, opened: boolean) => `Open when ${label}${opened ? ' (opened)' : ''}`,
  back: 'Back to the letters',
  hint: 'Tap an envelope to break its seal.',
} as const;

/**
 * The ten envelopes, in order, each with its own muted colour. `paper` is the
 * envelope, `deep` its seal and ribbon. The label always sits on a cream tag in
 * dark ink (AA in every mode). Labels compare without case, curly quotes or a
 * trailing "…" (see scripts/personal.mjs → labelKey).
 */
export interface EnvelopeTone {
  key: string;
  label: string;
  colour: string;
  paper: string;
  deep: string;
  stars?: boolean;
  diamond?: boolean;
}

export const OPEN_WHEN_ENVELOPES: readonly EnvelopeTone[] = [
  { key: 'you miss me', label: 'you miss me', colour: 'rose pink', paper: '#d9a0b0', deep: '#9c4f66' },
  { key: "you're feeling sad", label: 'you’re feeling sad', colour: 'dusty powder blue', paper: '#a7bccf', deep: '#56708f' },
  { key: "you're feeling anxious", label: 'you’re feeling anxious', colour: 'sage green', paper: '#afc2a5', deep: '#5f7a55' },
  { key: "you're feeling happy", label: 'you’re feeling happy', colour: 'sunshine yellow', paper: '#e8d48a', deep: '#a3842a' },
  { key: "you can't sleep", label: 'you can’t sleep', colour: 'midnight indigo with stars', paper: '#3f4580', deep: '#262a5e', stars: true },
  { key: 'you need a laugh', label: 'you need a laugh', colour: 'coral', paper: '#e6a290', deep: '#ad5843' },
  { key: "you're doubting yourself", label: 'you’re doubting yourself', colour: 'royal purple', paper: '#9a82bf', deep: '#583d87' },
  { key: "you've achieved something big", label: 'you’ve achieved something big', colour: 'diamond silver', paper: '#cdd2dc', deep: '#7c869b', diamond: true },
  { key: "we've had a fight", label: 'we’ve had a fight', colour: 'warm apricot', paper: '#ecbe96', deep: '#ad6e3c' },
  { key: "you're having a bad day at work", label: 'you’re having a bad day at work', colour: 'fresh teal', paper: '#84c0b8', deep: '#3a7c74' },
];

/** A label she wrote that is not one of the ten: neutral gold. */
export const NEUTRAL_ENVELOPE: Omit<EnvelopeTone, 'key' | 'label'> = { colour: 'gold', paper: '#dcc183', deep: '#97762a' };

/** The same comparison as the script: lower case, straight quotes, no trailing "…", single spaces. */
export const labelKey = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/(\.\.\.|…)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

export function toneFor(label: string): EnvelopeTone {
  const k = labelKey(label);
  return OPEN_WHEN_ENVELOPES.find((e) => e.key === k) ?? { ...NEUTRAL_ENVELOPE, key: k, label: label.trim() };
}

/** A label as shown: her spelling, without a trailing "…" (the envelope adds its own). */
export const shownLabel = (s: string) => s.replace(/(\.\.\.|…)\s*$/, '').trim();
