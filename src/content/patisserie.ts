/** REALM II – THE LITTLE ROYAL PATISSERIE: every line in gifts 6–10 (gift 10's note is personal: content/personal.ts). */

export const dessertNames = {
  bases: { layer: 'Layer cake', cupcake: 'Cupcake', macarons: 'Macaron tower', tart: 'Tart', millefeuille: 'Mille-feuille' },
  flavours: { strawberry: 'Strawberry', pistachio: 'Pistachio', vanilla: 'Vanilla', chocolate: 'Chocolate', lavender: 'Lavender', lemon: 'Lemon', raspberry: 'Raspberry', caramel: 'Salted caramel' },
  frostings: { swirl: 'Piped swirls', smooth: 'Smooth glaze', drip: 'Drip', ruffle: 'Ruffles' },
  toppings: { berries: 'Berries', cherry: 'Cherry', gold: 'Gold leaf', sprinkles: 'Sprinkles', pearls: 'Sugar pearls', macarons: 'Mini macarons', flowers: 'Sugar flowers', shards: 'Chocolate shards', citrus: 'Candied lemon', stars: 'Golden stars' },
  finishes: { none: 'None', drizzle: 'Drizzle', dusting: 'Sugar dusting' },
} as const;

export const doorCopy = {
  lead: 'A little shop with a striped awning, glowing on a quiet street.',
  open: 'Open the doors',
  welcome: 'Welcome, Your Highness – everything here is made for you.',
  caseLabel: 'The display case',
  shopLabel: (open: boolean) => (open ? 'The patisserie doors stand open, warm light spilling out' : 'The Little Royal Patisserie, its doors closed, a bell above them'),
  sign: 'Patisserie',
  links: { atelier: 'Create a dessert', tea: 'Take afternoon tea', grimoire: 'Open the Grimoire' },
  case: ['Strawberry layer cake', 'Pistachio macaron tower', 'Lemon tart'],
} as const;

export const atelierCopy = {
  intro: 'Build a dessert layer by layer – every change is kept as you go.',
  tabs: { base: 'Base', flavour: 'Flavour', frosting: 'Frosting', toppings: 'Toppings', finish: 'Finish' },
  toppingsNote: (n: number, max: number) => (n >= max ? `Three chosen – tap one to take it off.` : `Choose up to ${max} (${n} chosen).`),
  nameLabel: 'Name your dessert',
  namePlaceholder: 'The Midnight Rose…',
  add: 'Add to my Grimoire',
  added: (name: string) => `“${name}” is in your Grimoire.`,
  full: 'Your Grimoire is full – fifty desserts! Remove one there to add another.',
  untitled: 'A nameless delight',
  surprise: 'Surprise me',
  undo: 'Undo',
  saved: 'Saved',
  openGrimoire: 'Open the Grimoire',
  stage: (desc: string) => `Your dessert: ${desc}`,
} as const;

export const grimoireCopy = {
  emptyTitle: 'The pages are waiting',
  empty: 'Every dessert you create in the Dessert Atelier is written in here, with its own little spell.',
  toAtelier: 'Go to the Dessert Atelier',
  count: (i: number, n: number) => `Dessert ${i} of ${n}`,
  created: (date: string) => `Conjured on ${date}`,
  prev: 'Previous page',
  next: 'Next page',
  save: 'Save recipe card',
  remove: 'Remove',
  removeAsk: 'Remove this dessert from the Grimoire?',
  removeYes: 'Remove it',
  removeNo: 'Keep it',
  spellTitle: 'The spell',
  filename: (name: string) => `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dessert'}-recipe-card.png`,
  cardFoot: 'From the Grimoire of Sweets · Princess Prism',
} as const;

/** Whimsical "spell" lines – generic, never real recipes. {f} flavour, {t} topping, {b} base, {x} finish. */
export const spellLines = {
  open: [
    'Whisk {f} cream beneath a waxing moon until it sighs.',
    'Warm the oven with one wish and two giggles.',
    'Stir {f} clockwise seven times, then once the other way for luck.',
    'Sift a cup of starlight and a pinch of midnight blue.',
    'Melt {f} slowly, humming the softest song you know.',
  ],
  middle: [
    'Fold in {t}, gathered from the palace gardens at dawn.',
    'Shape the {b} with gentle hands and a very good mood.',
    'Scatter {t} like confetti at a royal ball.',
    'Let the {b} rise while the stars come out to watch.',
    'Add {t} – exactly as many as feels right.',
  ],
  close: [
    'Finish with {x}, then rest it under a glass dome of moonlight.',
    'Serve with a twirl, and share it with someone you adore.',
    'Crown it with {x} and a little bow.',
    'Let it cool until the first star twinkles twice.',
    'Taste once, smile twice, and save the last bite for later.',
  ],
  noTopping: 'a whisper of sugar',
  noFinish: 'a sprinkle of happiness',
} as const;

export const teaCopy = {
  lead: 'A tea table, laid just for you. Which cup will you choose?',
  cupsLabel: 'Choose a teacup',
  cups: { rose: 'Rose porcelain', gilded: 'Gold-rimmed', cornflower: 'Cornflower', mint: 'Mint stripes', lilac: 'Lilac dots' },
  pour: 'Pour the tea',
  again: 'Pour again',
  pouring: 'Pouring…',
  stage: (cup: string, poured: boolean) => (poured ? `A ${cup.toLowerCase()} teacup full of steaming tea beside a tiered stand of little treats` : `A tea table with a teapot and a ${cup.toLowerCase()} teacup`),
  blessingLabel: 'A tea-time blessing',
} as const;

export const teaBlessings = [
  'May your cup always be warm and your company even warmer.',
  'Here’s to slow afternoons and the people who make them golden.',
  'Steep in kindness, sweeten with laughter.',
  'May every sip remind you how loved you are.',
  'A little pause, a little sweetness – exactly what a princess deserves.',
  'May your days be as gentle as the steam from this cup.',
  'Pour generously: today is all yours.',
  'To quiet moments that turn into favourite memories.',
  'May your teapot never run dry and your heart always feel at home.',
  'Sip slowly – the best things are worth savouring.',
] as const;

export const surpriseCopy = {
  lead: 'A pâtisserie box, tied with a satin ribbon. Something is inside.',
  pull: 'Pull the ribbon',
  pullHint: 'Tap the bow, or pull the ribbon down.',
  tieAgain: 'Tie the ribbon again',
  boxLabel: (open: boolean) => (open ? 'The open pâtisserie box, a little truffle inside beside a folded note' : 'A pink pâtisserie box tied with a satin bow'),
} as const;
