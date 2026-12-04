/**
 * FIVE STARS – the gift registry.
 *
 * Four realm stars around a brighter central star, THE 25th STAR. Every star
 * and every gift is open from the first moment on her birthday (no locks, no
 * order). This file is only imported by the lazily loaded Constellation chunk.
 *
 * Rules for editing:
 * - `id` is stable and used as a localStorage value: never rename one.
 * - Never invent personal memories, names, songs or facts about her. Gifts
 *   that need the owner's own words are marked `needsPersonalContent`.
 * - No third-party logos, artwork or audio: text mentions only, original visuals.
 */

export type RealmId = 'kingdom' | 'lounge' | 'dragon' | 'heart' | 'finale';
export type GiftKind = 'centrepiece' | 'moment' | 'keepsake' | 'finale';
/** Build size, shown in development only. */
export type Effort = 'S' | 'M' | 'L';
export type GiftStatus = 'placeholder' | 'ready';

export interface Gift {
  /** kebab-case, stable; used as a localStorage value – never rename. */
  id: string;
  /** Order across the whole sky, 1–11. */
  number: number;
  realm: RealmId;
  title: string;
  /** One gentle line shown on the gift's card. */
  tagline: string;
  kind: GiftKind;
  effort: Effort;
  status: GiftStatus;
  /** The owner must supply the words; never invent them. */
  needsPersonalContent?: boolean;
}

export interface Realm {
  id: RealmId;
  /** The star's number in the sky, 1–5. */
  star: number;
  name: string;
  /** One short line on the realm's page. */
  line: string;
  /** Main colour and a soft companion (matched to theme.css). */
  colour: string;
  soft: string;
}

export const REALMS: readonly Realm[] = [
  { id: 'kingdom', star: 1, name: 'Her Kingdom', line: 'A cake, a crown and a look that is all hers.', colour: '#f2c66d', soft: '#fff4dc' },
  { id: 'lounge', star: 2, name: 'The Lounge', line: 'Lights low, records on, beads on the table.', colour: '#c9a8f4', soft: '#a8dfff' },
  { id: 'dragon', star: 3, name: 'Her Dragon', line: 'An egg, a dragon of her own, and lanterns over still water.', colour: '#ff8f57', soft: '#8a5cc9' },
  { id: 'heart', star: 4, name: 'The Heart', line: 'Words kept for her, in candlelight.', colour: '#f4a6c0', soft: '#fbe9dc' },
  { id: 'finale', star: 5, name: 'THE 25th STAR', line: 'The brightest star of all.', colour: '#fff3c4', soft: '#bfe3ff' },
];

/** The four realms around the central star (the finale is not a realm page). */
export const OUTER_REALMS = REALMS.filter((r) => r.id !== 'finale');

const g = (
  number: number,
  id: string,
  realm: RealmId,
  title: string,
  kind: GiftKind,
  effort: Effort,
  tagline: string,
  needsPersonalContent = false,
  status: GiftStatus = 'ready',
): Gift => ({ id, number, realm, title, tagline, kind, effort, status, ...(needsPersonalContent ? { needsPersonalContent } : {}) });

export const GIFTS: readonly Gift[] = [
  // ⭐ 1 Her Kingdom
  g(1, 'royal-cake', 'kingdom', 'The Royal Birthday Cake', 'moment', 'S', 'Twenty-five candles, one wish, and a breath to blow them out.'),
  g(2, 'royal-atelier', 'kingdom', 'The Royal Atelier', 'centrepiece', 'L', 'Your princess, your gown, your crown – and a portrait to keep.'),
  // ⭐ 2 The Lounge
  g(3, 'listening-lounge', 'lounge', 'The Listening Lounge', 'centrepiece', 'L', 'Settle onto the sofa, choose a record, and let it play.'),
  g(4, 'bracelet-studio', 'lounge', 'The Bracelet Studio', 'keepsake', 'M', 'Letter beads, charms and colours – thread a bracelet to keep.'),
  // ⭐ 3 Her Dragon
  g(5, 'dragon-egg', 'dragon', 'The Dragon Egg', 'moment', 'M', 'Choose an egg, and feel it warm and wobble.'),
  g(6, 'design-dragon', 'dragon', 'Design Your Dragon', 'centrepiece', 'L', 'The egg hatches – shape, colour and name the dragon inside.'),
  g(7, 'dracarys', 'dragon', 'The Lanterns', 'moment', 'M', 'Over still water, your dragon lights the lanterns.'),
  // ⭐ 4 The Heart
  g(8, 'royal-letter', 'heart', 'The Royal Love Letter', 'keepsake', 'S', 'A sealed letter, waiting for the royal seal to be broken.', true),
  g(9, 'sweetest-surprise', 'heart', 'The Sweetest Surprise', 'keepsake', 'S', 'A ribboned box with something hidden inside.', true),
  g(10, 'next-chapter', 'heart', 'The Next Chapter', 'keepsake', 'S', 'A map with one glowing pin: somewhere next.', true),
  // ⭐ 5 THE 25th STAR
  g(11, 'the-25th-star', 'finale', 'THE 25th STAR', 'finale', 'M', 'The brightest star of all.', true),
];

export const FINALE_ID = 'the-25th-star';

/**
 * Gifts that existed before the five stars. Their ids may still sit in
 * `prism:visited:v1`; each maps to the gift that took over its role, or to
 * null (removed). Never reuse one of these ids for something new.
 */
export const LEGACY_GIFT_IDS: Readonly<Record<string, string | null>> = {
  'royal-portrait': 'royal-atelier',
  'legend-begins': null,
  'patisserie-door': null,
  'dessert-atelier': null,
  grimoire: null,
  'afternoon-tea': null,
  'future-passport': null,
  'thailand-chapter': null,
  'dream-experiences': null,
  'travel-journal': null,
  'dragon-companion': 'design-dragon',
  'starlit-flight': null,
  'midnight-mixtape': 'listening-lounge',
  'time-capsule': null,
};

export function giftById(id: string): Gift | undefined {
  return GIFTS.find((x) => x.id === id);
}

export function realmById(id: RealmId): Realm {
  return REALMS.find((r) => r.id === id) ?? REALMS[0];
}

export function giftsInRealm(realm: RealmId): Gift[] {
  return GIFTS.filter((x) => x.realm === realm);
}

/** "11 gifts · 3 L / 4 M / 4 S" – development overview only. */
export function effortSummary(gifts: readonly Gift[] = GIFTS): string {
  const n = (e: Effort) => gifts.filter((x) => x.effort === e).length;
  return `${gifts.length} gifts · ${n('L')} L / ${n('M')} M / ${n('S')} S`;
}

export const giftCopy = {
  intro: 'Five stars, all yours. Open them in any order – there are no locks tonight.',
  skyLabel: 'Five stars: four realms around THE 25th STAR',
  visited: 'Visited',
  notVisited: 'Not yet visited',
  someVisited: (n: number, of: number) => `${n} of ${of} opened`,
  close: 'Back to the stars',
  closeLabel: 'Close this gift and return to the stars',
  realmClose: 'Back to the stars',
  realmCloseLabel: (name: string) => `Close ${name} and return to the stars`,
  open: (title: string) => `Open ${title}`,
  loading: 'The stars are gathering…',
  relive: 'Relive the journey from the beginning',
  placeholder: {
    centrepiece: 'Being crafted in the royal workshop.',
    centrepieceSub: 'Something special is taking shape here. It will be ready for you very soon.',
    card: 'This gift is still being wrapped.',
    cardSub: 'The ribbon is nearly tied.',
    personal: 'A message is being written…',
    personalSub: 'These words will come from the heart, not from a template.',
  },
};
