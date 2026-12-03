/** REALM IV – THE DRAGON SANCTUARY: every line in gifts 16–20. Original chibi dragon; no franchise names or looks. */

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
  toDracarys: 'Light the sky with DRACARYS!',
  toName: 'Give your dragon a name',
} as const;

export const dracarysCopy = {
  lead: 'Twelve sky lanterns wait for a little dragon fire.',
  button: 'DRACARYS!',
  buttonLabel: 'Dracarys – breathe fire to light the lanterns',
  lit: (n: number, of: number) => `${n} of ${of} lanterns lit`,
  finale: 'Every lantern is lit – the whole sky is wishing you a happy birthday.',
  again: 'Light them again',
  defaultDragon: 'This is a friendly sanctuary dragon.',
  designOwn: 'Design your own dragon',
  stage: (n: number, of: number) => `A night sky with a little dragon and ${of} sky lanterns, ${n} lit`,
} as const;

export const companionCopy = {
  lead: 'Every princess needs a companion. What is your dragon called?',
  nameLabel: 'Your dragon’s name',
  namePlaceholder: 'A name…',
  certTitle: 'Certificate of Royal Companionship',
  certLine: 'Be it known throughout the realms that',
  certAnd: 'and her dragon',
  certFallbackName: 'her dragon',
  certSeal: 'Sealed in the Dragon Sanctuary',
  certFoot: 'Companions for ever and always',
  save: 'Save certificate',
  filename: 'royal-companionship.png',
  perched: 'Your dragon will now rest beside your stars.',
  noDragon: 'A sanctuary dragon stands in until yours hatches.',
  designOwn: 'Design your own dragon',
  certLabel: (name: string) => `Certificate of Royal Companionship: Princess Prism and ${name}, side by side`,
  perchLabel: (name: string) => `${name}, your dragon, resting by the Dragon Sanctuary`,
} as const;

export const flightCopy = {
  lead: 'Hold on tight – a gentle flight over all five realms.',
  pause: 'Pause',
  play: 'Fly on',
  replay: 'Fly again',
  start: 'Take off',
  landed: 'Home again, under your own stars.',
  stillLead: 'The five realms, side by side – slide to look around.',
  stage: 'Princess Prism riding her dragon over the five realms by night',
  realms: ['The Royal Castle', 'The Little Royal Patisserie', 'The World Awaits', 'The Dragon Sanctuary', 'The Starlight Memories'],
} as const;
