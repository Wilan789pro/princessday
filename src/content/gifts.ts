/**
 * THE JOURNEY – the gift registry.
 *
 * Five stars, opened in order: Her Kingdom, Her Heart, Her Dragon, Her Lounge,
 * then THE 25th STAR. Inside each star the gifts open in order too. A star's
 * name and its gifts' names stay hidden until it is reached (see
 * constellation/journey.ts). This file is only imported by the lazily loaded Constellation chunk.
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
  /** Order along the whole journey, 1–13. */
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
  /** Title and line shown inside the opened gift, if different from its card. */
  openTitle?: string;
  openTagline?: string;
}

export interface Realm {
  id: RealmId;
  /** The star's number in the sky, 1–5. */
  star: number;
  name: string;
  /**
   * One short line on the realm's page. It is visible while the gifts inside are
   * still sealed, so it evokes the place only: never a gift's name or a hint at
   * one (see SPOILER_WORDS and its test).
   */
  line: string;
  /** Main colour and a soft companion (matched to theme.css). */
  colour: string;
  soft: string;
}

export const REALMS: readonly Realm[] = [
  { id: 'kingdom', star: 1, name: 'Her Kingdom', line: 'A castle on the hill, its windows lit for her.', colour: '#f2c66d', soft: '#fff4dc' },
  { id: 'heart', star: 2, name: 'Her Heart', line: 'Something kept safe, just for her.', colour: '#f4a6c0', soft: '#fbe9dc' },
  { id: 'dragon', star: 3, name: 'Her Dragon', line: 'Something stirs beneath the mountain.', colour: '#ff8f57', soft: '#8a5cc9' },
  { id: 'lounge', star: 4, name: 'Her Lounge', line: 'Fairy lights, a soft sofa, and the night to herself.', colour: '#c9a8f4', soft: '#a8dfff' },
  { id: 'finale', star: 5, name: 'THE 25th STAR', line: 'The last star – and the brightest.', colour: '#fff3c4', soft: '#bfe3ff' },
];

/** The four realms around the central star (the finale is not a realm page). */
/**
 * Words a realm's line (and anything shown before its gifts open) must never
 * contain: its gifts' titles and key nouns. Checked by gifts.spoilers.test.ts.
 */
export const SPOILER_WORDS: Readonly<Record<RealmId, readonly string[]>> = {
  kingdom: ['cake', 'candle', 'birthday', 'song', 'sing', 'crown', 'tiara', 'gown', 'dress', 'atelier', 'portrait', 'letter', 'seal', 'love'],
  heart: ['jar', 'reason', 'paper', 'fold', 'letter', 'envelope', 'open when', 'feeling', 'note'],
  dragon: ['egg', 'hatch', 'design', 'name', 'feed', 'grow', 'treat', 'flight', 'fly', 'wing', 'ride', 'lantern', 'fire', 'flame', 'dracarys', 'twenty-five', '25'],
  lounge: ['record', 'vinyl', 'song', 'music', 'play', 'listen', 'band', '1d', 'one direction', 'first love', 'bracelet', 'bead', 'charm', 'thread', 'studio'],
  finale: [],
};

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

/** The journey, in order: each gift opens the next (constellation/journey.ts). */
export const GIFTS: readonly Gift[] = [
  // ⭐ I Her Kingdom
  g(1, 'royal-cake', 'kingdom', 'The Royal Birthday Cake', 'moment', 'M', 'Twenty-five candles, your song, and one big breath.'),
  g(2, 'royal-atelier', 'kingdom', 'The Royal Atelier', 'centrepiece', 'L', 'Her gown, her crown – and a portrait to keep.'),
  g(3, 'royal-letter', 'kingdom', 'The Royal Letter', 'keepsake', 'S', 'A sealed letter, waiting for the royal seal to be broken.', true),
  // ⭐ II Her Heart
  g(4, 'star-jar', 'heart', 'The Star Jar', 'keepsake', 'M', 'Twenty-five little stars, each holding one reason.', true, 'ready'),
  g(5, 'open-when', 'heart', 'Open When…', 'keepsake', 'M', 'Sealed letters for every kind of day.', true, 'ready'),
  // ⭐ III Her Dragon
  g(6, 'dragon-egg', 'dragon', 'The Dragon Egg', 'moment', 'M', 'Choose an egg, and feel it warm and wobble.'),
  g(7, 'design-dragon', 'dragon', 'Design & Name', 'centrepiece', 'L', 'The egg hatches – shape, colour and name the dragon inside.'),
  g(8, 'feed-grow', 'dragon', 'Feed & Grow', 'centrepiece', 'L', 'Treats, cuddles, and a dragon growing up before your eyes.', false, 'ready'),
  g(9, 'dragon-flight', 'dragon', 'The Flight', 'moment', 'L', 'Climb on. The whole world is waiting below.', false, 'ready'),
  g(10, 'dracarys', 'dragon', 'The 25 Lanterns', 'moment', 'M', 'Over still water, your dragon lights one lantern for every year.'),
  // ⭐ IV Her Lounge
  { ...g(11, 'listening-lounge', 'lounge', 'The Lounge', 'centrepiece', 'L', 'Settle onto the sofa, choose a record, and let it play.'), openTitle: '1D Lounge', openTagline: 'A girl’s first love' },
  g(12, 'bracelet-studio', 'lounge', 'The Bracelet Studio', 'keepsake', 'M', 'Letter beads, charms and colours – thread a bracelet to keep.'),
  // ⭐ V THE 25th STAR
  g(13, 'the-25th-star', 'finale', 'THE 25th STAR', 'finale', 'M', 'The brightest star of all.', true),
];

export const FINALE_ID = 'the-25th-star';

/** Gifts whose "Continue" waits for their moment (no tap or timer shortcut): her dragon must be fully grown. */
export const CONTINUE_ONLY_AFTER_MOMENT: readonly string[] = ['feed-grow'];
/** Gifts that need her dragon raised to full size in Feed & Grow first (never a grown default). */
export const NEEDS_GROWN_DRAGON: readonly string[] = ['dragon-flight', 'dracarys'];

/**
 * Gifts that existed before. Their ids may still sit in `prism:visited:v1`;
 * each maps to the gift that took over its role, or to null (removed).
 * Never reuse one of these ids for something new.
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
  'sweetest-surprise': null,
  'next-chapter': null,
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

/** "13 gifts · 5 L / 6 M / 2 S" – development overview only. */
export function effortSummary(gifts: readonly Gift[] = GIFTS): string {
  const n = (e: Effort) => gifts.filter((x) => x.effort === e).length;
  return `${gifts.length} gifts · ${n('L')} L / ${n('M')} M / ${n('S')} S`;
}

export const giftCopy = {
  intro: 'Five stars, one journey. Follow the glowing one – each opens the next.',
  skyLabel: 'Five stars',
  sleeping: (numeral: string) => `Star ${numeral}, still sleeping`,
  notYet: 'Not yet…',
  sealedGift: (n: number) => `Gift ${n}, still sealed`,
  next: 'Next',
  continue: 'Continue ✨',
  continueLabel: 'Continue the journey',
  revealed: (name: string) => `A new star wakes: ${name}`,
  visited: 'Visited',
  notVisited: 'Not yet visited',
  someVisited: (n: number, of: number) => `${n} of ${of} opened`,
  close: 'Back to the stars',
  closeLabel: 'Close this gift and return to the stars',
  /** The finale's eyebrow (its title already says THE 25th STAR). */
  finaleEyebrow: 'Star V',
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
