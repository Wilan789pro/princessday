import { ROYAL_NAME } from './royal';

/** STAR 3 – HER DRAGON: the egg, design (with naming) and the lanterns. Original chibi dragon; no franchise names or looks. */

export const dragonNames = {
  eggs: { ember: 'Ember', frost: 'Frost', moss: 'Moss', amethyst: 'Amethyst', gold: 'Gold' },
  bodies: { ember: 'Ember', rose: 'Rose', lilac: 'Lilac', sky: 'Sky', mint: 'Mint', teal: 'Lagoon', sunflower: 'Sunflower', midnight: 'Midnight' },
  bellies: { cream: 'Cream', blush: 'Blush', butter: 'Butter', lavender: 'Lavender', seafoam: 'Seafoam', pearl: 'Pearl' },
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
  tabs: { body: 'Colour', belly: 'Belly', wings: 'Wings', horns: 'Horns', eyes: 'Eyes', pattern: 'Pattern' },
  surprise: 'Surprise me',
  undo: 'Undo',
  saved: 'Saved',
  stage: (body: string, wings: string) => `Your dragon: ${body.toLowerCase()} scales, ${wings.toLowerCase()} wings`,
  toLanterns: 'Light the lanterns together',
  nameAsk: 'What will you call your dragon?',
  nameLabel: 'Your dragon’s name',
  nameHint: (max: number) => `Up to ${max} letters – you can change it any time.`,
  nameSave: 'That’s the one',
  nameLater: 'Decide later',
  rename: 'Rename',
  nameSaved: 'Name saved',
  nameTag: (name: string) => `Your dragon, ${name}`,
} as const;

export const lanternCopy = {
  lead: 'A still lake at night. Your dragon is ready to light the lanterns.',
  button: 'DRACARYS!',
  buttonLabel: 'Dracarys – a soft flame to light the next lanterns',
  lit: (n: number, of: number) => `${n} of ${of} lanterns lit`,
  finale: 'Every lantern is lit, and the whole sky is wishing you a happy birthday.',
  again: 'Light them again',
  defaultDragon: 'A friendly sanctuary dragon keeps you company.',
  designOwn: 'Design your own dragon',
  stage: (n: number, of: number, name: string, all: boolean) =>
    `Night over still water: ${ROYAL_NAME} in a little rowing boat, ${name} the dragon perched beside her, ${all ? 'and hundreds of lanterns drifting up into the sky, reflected in the lake' : `${n} of ${of} lanterns lit and floating up, reflected in the lake`}`,
} as const;
