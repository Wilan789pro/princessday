/** REALM I – THE ROYAL CASTLE: every line in gifts 1, 2 and 4 (gift 3 is content/atelier.ts, gift 5 content/legend.ts). */

export const cakeCopy = {
  lead: 'Twenty-five candles, waiting for you.',
  light: 'Light the candles',
  wishLabel: 'Make a wish (only you will see it)',
  wishPlaceholder: 'I wish…',
  hold: 'Hold to blow',
  holdHint: 'Press and hold to blow them out.',
  holding: 'Keep holding…',
  blown: 'Your wish is on its way to the stars.',
  relight: 'Light them again',
  stageLabel: (state: 'unlit' | 'lit' | 'out') =>
    state === 'unlit' ? 'A three-tier royal birthday cake with 25 unlit candles' : state === 'lit' ? 'The cake with all 25 candles glowing' : 'The cake, candles just blown out, with a puff of sparkles',
} as const;

export const letterCopy = {
  lead: 'A letter, sealed for Your Highness alone.',
  sealLabel: 'Break the seal',
  sealHint: 'Tap the seal to open.',
  fold: 'Fold the letter away',
  envelopeLabel: 'A cream envelope closed with a sapphire wax seal',
} as const;

export const portraitCopy = {
  lead: 'Her Royal Highness, framed for the gallery.',
  rows: { frame: 'Frame', backdrop: 'Backdrop' },
  frames: { gilded: 'Gilded', floral: 'Floral', starlit: 'Starlit', minimal: 'Minimal' },
  backdrops: { velvet: 'Velvet', garden: 'Garden', night: 'Night sky', ivory: 'Ivory' },
  nameplate: 'Nameplate',
  nameplateOn: 'Show the royal nameplate',
  save: 'Save portrait',
  changeLook: 'Change her look in the Royal Atelier',
  portraitLabel: (frame: string, backdrop: string) => `Portrait of Princess Prism in a ${frame.toLowerCase()} frame before a ${backdrop.toLowerCase()} backdrop`,
  filename: 'princess-prism-portrait.png',
} as const;
