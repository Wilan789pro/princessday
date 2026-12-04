/**
 * THE CONSTELLATION OF 25 – the gift registry.
 *
 * Five realms, twenty-five gifts, all open from the first moment on her
 * birthday (no locks, no order). This file is only imported by the lazily
 * loaded Constellation chunk.
 *
 * Rules for editing:
 * - `id` is stable and used as a localStorage value: never rename one.
 * - Never invent personal memories, names, songs or facts about her. Gifts
 *   that need the owner's own words are marked `needsPersonalContent`.
 * - No third-party logos, artwork or audio: text mentions only, original visuals.
 */

export type RealmId = 'castle' | 'patisserie' | 'world' | 'dragons' | 'starlight';
export type GiftKind = 'centrepiece' | 'moment' | 'keepsake' | 'finale';
/** Build size, shown in development only. */
export type Effort = 'S' | 'M' | 'L';
export type GiftStatus = 'placeholder' | 'ready';

export interface Gift {
  /** kebab-case, stable; used as a localStorage value – never rename. */
  id: string;
  /** 1–25 */
  number: number;
  realm: RealmId;
  title: string;
  /** One gentle line shown on the star card. */
  tagline: string;
  kind: GiftKind;
  effort: Effort;
  status: GiftStatus;
  /** The owner must supply the words; never invent them. */
  needsPersonalContent?: boolean;
}

export interface Realm {
  id: RealmId;
  name: string;
  /** Working colour mood: a main colour and a soft companion, matched to theme.css. */
  colour: string;
  soft: string;
}

export const REALMS: readonly Realm[] = [
  { id: 'castle', name: 'The Royal Castle', colour: '#f2c66d', soft: '#fff4dc' },
  { id: 'patisserie', name: 'The Little Royal Patisserie', colour: '#f4a6c0', soft: '#fbe9dc' },
  { id: 'world', name: 'The World Awaits', colour: '#5fd3c6', soft: '#ead8b0' },
  { id: 'dragons', name: 'The Dragon Sanctuary', colour: '#ff8f57', soft: '#8a5cc9' },
  { id: 'starlight', name: 'The Starlight Memories', colour: '#d8e4f2', soft: '#a8dfff' },
];

const g = (
  number: number,
  id: string,
  realm: RealmId,
  title: string,
  kind: GiftKind,
  effort: Effort,
  tagline: string,
  needsPersonalContent = false,
  status: GiftStatus = 'placeholder',
): Gift => ({ id, number, realm, title, tagline, kind, effort, status, ...(needsPersonalContent ? { needsPersonalContent } : {}) });

export const GIFTS: readonly Gift[] = [
  // The Royal Castle
  g(1, 'royal-cake', 'castle', 'The Royal Birthday Cake', 'moment', 'S', 'Twenty-five candles, one wish, and a breath to blow them out.', false, 'ready'),
  g(2, 'royal-letter', 'castle', 'The Royal Love Letter', 'keepsake', 'S', 'A sealed letter, waiting for the royal seal to be broken.', true, 'ready'),
  g(3, 'royal-atelier', 'castle', 'The Royal Atelier', 'centrepiece', 'L', 'Your princess, your dress, your crown – designed by you.', false, 'ready'),
  g(4, 'royal-portrait', 'castle', 'The Royal Portrait', 'keepsake', 'M', 'A framed portrait of your princess, yours to keep.', false, 'ready'),
  g(5, 'legend-begins', 'castle', 'The Legend Begins', 'keepsake', 'S', 'A storybook page: the legend of Princess Prism.', false, 'ready'),
  // The Little Royal Patisserie
  g(6, 'patisserie-door', 'patisserie', 'The Little Royal Patisserie', 'moment', 'S', 'The doors open, a little bell rings, and the warm light says welcome.', false, 'ready'),
  g(7, 'dessert-atelier', 'patisserie', 'The Dessert Atelier', 'centrepiece', 'L', 'Layer by layer, build a dessert – then give it a name.', false, 'ready'),
  g(8, 'grimoire', 'patisserie', 'The Grimoire of Sweets', 'keepsake', 'M', 'A spellbook that remembers every dessert you create.', false, 'ready'),
  g(9, 'afternoon-tea', 'patisserie', 'A Royal Afternoon Tea', 'moment', 'S', 'Choose a teacup, watch the tea pour, and find a little note.', false, 'ready'),
  g(10, 'sweetest-surprise', 'patisserie', 'The Sweetest Surprise', 'keepsake', 'S', 'A ribboned box with something hidden inside.', true, 'ready'),
  // The World Awaits
  g(11, 'future-passport', 'world', 'The Future Passport', 'centrepiece', 'L', 'Choose the countries you dream of, and collect a stamp for each.', false, 'ready'),
  g(12, 'thailand-chapter', 'world', 'The Thailand Chapter', 'keepsake', 'M', 'An illustrated page for two journeys already taken.', false, 'ready'),
  g(13, 'dream-experiences', 'world', 'The Dream Experience Collection', 'keepsake', 'M', 'Pick the experiences you dream of and add them to your passport.', false, 'ready'),
  g(14, 'travel-journal', 'world', 'The Royal Travel Journal', 'keepsake', 'M', 'Pages to write in, kept safe on your own device.', false, 'ready'),
  g(15, 'next-chapter', 'world', 'The Next Chapter', 'keepsake', 'S', 'A map with one glowing pin: somewhere next.', true, 'ready'),
  // The Dragon Sanctuary
  g(16, 'dragon-egg', 'dragons', 'The Dragon Egg', 'moment', 'M', 'Choose an egg, and feel it warm and wobble.', false, 'ready'),
  g(17, 'design-dragon', 'dragons', 'Design Your Dragon', 'centrepiece', 'L', 'The egg hatches – shape and colour the dragon inside.', false, 'ready'),
  g(18, 'dracarys', 'dragons', 'DRACARYS!', 'moment', 'S', 'Say the word, and your dragon lights the sky lanterns.', false, 'ready'),
  g(19, 'dragon-companion', 'dragons', 'The Dragon Companion', 'keepsake', 'M', 'Give your dragon a name, and it will rest beside your stars.', false, 'ready'),
  g(20, 'starlit-flight', 'dragons', 'A Flight Beneath the Stars', 'moment', 'M', 'A gentle flight over all five realms.', false, 'ready'),
  // The Starlight Memories
  g(21, 'listening-lounge', 'starlight', 'The One Direction Listening Lounge', 'centrepiece', 'L', 'A cosy lounge to settle into and play their songs.', false, 'ready'),
  g(22, 'midnight-mixtape', 'starlight', 'The Midnight Mixtape', 'keepsake', 'M', 'Choose the tracks, name the tape, decorate the cover.', false, 'ready'),
  g(23, 'bracelet-studio', 'starlight', 'The Friendship Bracelet Studio', 'keepsake', 'M', 'Thread letter beads into a bracelet, and keep it as an image.', false, 'ready'),
  g(24, 'time-capsule', 'starlight', 'The Time Capsule', 'keepsake', 'M', 'A note to yourself at 26, sealed on your device.', false, 'ready'),
  g(25, 'the-25th-star', 'starlight', 'THE 25th STAR', 'finale', 'M', 'The final star.', true, 'ready'),
];

export const FINALE_ID = 'the-25th-star';

export function giftById(id: string): Gift | undefined {
  return GIFTS.find((x) => x.id === id);
}

export function realmById(id: RealmId): Realm {
  return REALMS.find((r) => r.id === id) ?? REALMS[0];
}

export function giftsInRealm(realm: RealmId): Gift[] {
  return GIFTS.filter((x) => x.realm === realm);
}

/** "25 gifts · 5 L / 12 M / 8 S" – development overview only. */
export function effortSummary(gifts: readonly Gift[] = GIFTS): string {
  const n = (e: Effort) => gifts.filter((x) => x.effort === e).length;
  return `${gifts.length} gifts · ${n('L')} L / ${n('M')} M / ${n('S')} S`;
}

/** Placeholder bodies (the real gifts come later). Never a made-up personal message. */
export const giftCopy = {
  intro: 'Twenty-five stars, all yours. Open them in any order – there are no locks tonight.',
  indexTitle: 'The star chart',
  visited: 'Visited',
  notVisited: 'Not yet visited',
  close: 'Back to the stars',
  closeLabel: 'Close this gift and return to the constellation',
  loading: 'The stars are gathering…',
  ofTotal: 'of 25',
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
