/** STAR 4 – THE HEART: the letter, the sweetest surprise, the next chapter (their words are personal: content/personal.ts). */

export const letterCopy = {
  lead: 'A letter, sealed for Your Highness alone.',
  sealLabel: 'Break the seal',
  sealHint: 'Tap the seal to open.',
  fold: 'Fold the letter away',
  envelopeLabel: 'A cream envelope closed with a sapphire wax seal',
} as const;

export const surpriseCopy = {
  lead: 'A pâtisserie box, tied with a satin ribbon. Something is inside.',
  pull: 'Pull the ribbon',
  pullHint: 'Tap the bow, or pull the ribbon down.',
  tieAgain: 'Tie the ribbon again',
  boxLabel: (open: boolean) => (open ? 'The open pâtisserie box, a little truffle inside beside a folded note' : 'A pink pâtisserie box tied with a satin bow'),
} as const;

export const nextChapterCopy = {
  lead: 'A map of everywhere, and one little light.',
  mapLabel: (place: string) => `A softly lit map of the world with one glowing pin: ${place}`,
  somewhere: 'somewhere next',
  pin: 'Touch the pin',
  destination: 'Destination',
} as const;
