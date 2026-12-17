import { ROYAL_NAME } from './royal';

/** STAR 3 – HER DRAGON: the egg, design (with naming) and the lanterns. Original chibi dragon; no franchise names or looks. */

export const dragonNames = {
  eggs: { ember: 'Ember', frost: 'Frost', moss: 'Moss', amethyst: 'Amethyst', gold: 'Gold' },
  /** Every colour swatch (body, belly, wings, horns share these names). */
  colours: {
    ruby: 'Ruby',
    'heart-rose': 'Heart-rose',
    rose: 'Rose',
    ember: 'Ember',
    sunflower: 'Sunflower',
    mint: 'Mint',
    emerald: 'Emerald',
    teal: 'Lagoon',
    sky: 'Sky',
    midnight: 'Midnight',
    lilac: 'Lilac',
    plum: 'Plum',
    onyx: 'Onyx',
    snow: 'Snow',
    gold: 'Gold',
    silver: 'Silver',
    diamond: 'Diamond',
    cream: 'Cream',
    blush: 'Blush',
    butter: 'Butter',
    peach: 'Peach',
    seafoam: 'Seafoam',
    lavender: 'Lavender',
    pearl: 'Pearl',
    ivory: 'Ivory',
    'rose-gold': 'Rose gold',
    'pearl-pink': 'Pearl pink',
    sapphire: 'Sapphire',
  } as Record<string, string>,
  wings: { classic: 'Classic', feathered: 'Feathered', fairy: 'Fairy' },
  horns: { nubs: 'Little nubs', swept: 'Swept back', unicorn: 'One horn', crown: 'Tiny crown' },
  eyes: { sparkle: 'Sparkle', starry: 'Starry', happy: 'Happy' },
  patterns: { none: 'Plain', spots: 'Spots', stripes: 'Stripes', stars: 'Stars' },
} as const;

export const eggCopy = {
  lead: 'Five eggs rest in the sanctuary nest. Which one is yours?',
  chooseLabel: 'Choose an egg',
  another: 'Choose another egg',
  eggName: (egg: string) => `${egg} egg`,
  warm: 'Warm the egg',
  warmHint: 'Tap the egg to keep it warm.',
  warmth: (n: number, of: number) => `Warmth ${n} of ${of}`,
  ready: 'It’s ready to hatch!',
  hatchThere: 'Hatch it in Design Your Dragon',
  hatched: 'Your dragon has already hatched from this egg.',
  visit: 'Visit your dragon',
  stage: (egg: string, n: number, of: number) => `The ${egg.toLowerCase()} egg in a woven nest, warmth ${n} of ${of}`,
  empty: 'An empty woven nest',
} as const;

export const designCopy = {
  pickLead: 'First, choose the egg your dragon will hatch from.',
  hatchLead: 'Something is stirring inside…',
  hatch: 'Hatch the egg',
  hatching: 'Crack… crack…',
  hello: 'Hello, little one!',
  intro: 'Shape your dragon – every change is kept as you go.',
  /** Two tabs (one row each on a phone): her dragon's look, and its colours. */
  groups: { look: 'Look', colours: 'Colours' },
  /** Row labels: Look → wings, horns, eyes, pattern, name; Colours → body, belly, wings, horns. */
  tabs: { body: 'Body', belly: 'Belly', wings: 'Wings', membrane: 'Wings', horns: 'Horns', accent: 'Horns', eyes: 'Eyes', pattern: 'Pattern' },
  nameRow: 'Name',
  /** What each colour tab colours (for accessible names). */
  colourOf: { body: 'scales', belly: 'belly', membrane: 'wings', accent: 'horns and crown' } as Record<string, string>,
  auto: 'Matches',
  autoName: (what: string) => `${what[0].toUpperCase()}${what.slice(1)} that match her scales`,
  any: 'Any colour ✨',
  anyName: (what: string) => `Any colour for the ${what}`,
  own: 'your own colour',
  surprise: 'Surprise me',
  undo: 'Undo',
  saved: 'Saved',
  stage: (body: string, wings: string) => `Your dragon: ${body.toLowerCase()} scales, ${wings.toLowerCase()} wings`,
  toFeed: (name: string) => `Feed ${name}`,
  nameAsk: 'What will you call your dragon?',
  nameLabel: 'Your dragon’s name',
  nameHint: (max: number) => `Up to ${max} letters – you can change it any time.`,
  nameSave: 'That’s the one',
  nameLater: 'Decide later',
  rename: 'Rename',
  nameSaved: 'Name saved',
  nameTag: (name: string) => `Your dragon, ${name}`,
} as const;

/** The Flight and the Lanterns, before her dragon is fully grown. */
export const raiseFirstCopy = {
  lead: (name: string) => `${name} is still too little to fly. Feed ${name} to full size first.`,
  note: (treats: number, of: number) => `${Math.min(treats, of)} of ${of} treats so far.`,
  button: (name: string) => `Back to feed ${name}`,
} as const;

export const lanternCopy = {
  lead: (name: string) => `A still lake at night. ${name} circles above, ready to light the lanterns.`,
  button: 'DRACARYS!',
  buttonLabel: 'Dracarys – one breath of fire lights all 25 lanterns, one after another',
  burning: 'Burning…',
  burningLabel: 'Dracarys is lighting the lanterns, one after another',
  lit: (n: number, of: number) => `${n} of ${of}`,
  litWord: 'lanterns lit',
  finale: 'Every lantern is lit, and the whole sky is wishing you a happy birthday.',
  again: 'Light them again',
  defaultDragon: 'A friendly sanctuary dragon keeps you company.',
  designOwn: 'Design your own dragon',
  stage: (n: number, of: number, name: string, all: boolean) =>
    `Night over still water: ${ROYAL_NAME} in a little rowing boat named ${name}, ${name} the grown dragon circling above, ${all ? 'and hundreds of lanterns drifting up into the sky, reflected in the lake' : `${n} of ${of} lanterns lit and floating up, reflected in the lake`}`,
} as const;

/** STAR III – Feed & Grow. */
export const treatNames = {
  'ember-pepper': 'ember peppers',
  starfruit: 'starfruit',
  'moon-berries': 'moon berries',
  'golden-fish': 'a golden fish',
  'honey-cake': 'honey cake',
  'diamond-candy': 'diamond candy 💎',
} as const;

export const feedCopy = {
  lead: (name: string) => `${name} is hungry – and growing. Every treat helps.`,
  hint: 'Drag a treat to your dragon, or tap it.',
  tray: 'Treats',
  give: (treat: string, name: string) => `Give ${name} ${treat}`,
  react: {
    'ember-pepper': (n: string) => `${n} crunches the ember peppers – and puffs a happy little smoke ring.`,
    starfruit: (n: string) => `${n} nibbles the starfruit; tiny sparkles drift from its nose.`,
    'moon-berries': (n: string) => `${n} gobbles the moon berries and glows softly.`,
    'golden-fish': (n: string) => `${n} catches the golden fish in mid-air. Show-off.`,
    'honey-cake': (n: string) => `${n} licks every last bit of honey from its claws.`,
    'diamond-candy': (n: string) => `${n} crunches the diamond candy and sparkles all over 💎`,
  },
  loves: (n: string, treat: string) => `${n} LOVES ${treat}! Its favourite – a joyful spin and a shower of hearts.`,
  pet: (n: string) => `Pet ${n}`,
  petReact: [(n: string) => `${n} nuzzles your hand.`, (n: string) => `${n} purrs like a tiny thunderstorm.`, (n: string) => `${n} rolls over for a tummy rub.`],
  stages: ['Hatchling', 'Young dragon', 'Grown dragon'],
  meter: (got: number, of: number) => `Growing: ${got} of ${of} treats`,
  meterLabel: 'Growth',
  grown: 'Fully grown – and still loves treats.',
  grew: (n: string) => `${n} grew!`,
  grewLine: (stage: string) => `Now a ${stage.toLowerCase()}.`,
  stageLabel: (n: string, stage: string) => `${n}, your ${stage.toLowerCase()}`,
  toFlight: (n: string) => `Fly with ${n}`,
} as const;

/** STAR III – The Flight. */
export const flightCopy = {
  lead: (n: string) => `Climb on. ${n} is ready – the whole world is waiting below.`,
  start: 'Take off',
  pause: 'Pause',
  play: 'Fly on',
  replay: 'Fly again',
  skip: 'Skip to landing',
  lake: 'Home – a moonlit lake',
  landed: (n: string) => `Home, by the moonlit lake. ${n} folds its great wings beside you.`,
  scene: (n: string) => `${ROYAL_NAME} riding ${n} over the world, from a grassy hill at dusk to a moonlit night`,
  fireHint: 'Tap the sky to breathe fire 🔥',
  panorama: 'Scroll sideways to fly over the world. Tap the sky for a little warm glow.',
  panoramaLabel: (n: string, places: string) => `A panorama of the flight with ${n}: ${places}, then home to a moonlit lake`,
} as const;
