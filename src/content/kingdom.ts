import { ROYAL_NAME } from './royal';

/** STAR 1 – HER KINGDOM: every line of the cake and the Atelier's portrait panel. */

export const cakeCopy = {
  lead: 'Twenty-five candles, and a song just for you.',
  wishLead: 'Make a wish…',
  light: 'Light the candles',
  lighting: 'The candles are catching, one by one…',
  soundAsk: '🎵 Turn on sound for your song?',
  soundYes: 'Turn on sound',
  soundNo: 'Not now',
  wishLabel: 'Your wish (only you will see it)',
  wishPlaceholder: 'I wish…',
  blowTitle: 'Blow out the candles',
  mic: '🎤 Blow into your phone',
  micListening: 'Listening for your breath…',
  micPrivacy: 'Your microphone only listens for your breath; nothing is recorded.',
  micCalibrating: 'Hush for a second… now blow!',
  micNow: 'Now blow – a long, steady breath.',
  micUnavailable: 'No microphone here – hold the button to blow instead.',
  micTimeout: 'Still there? Try again, or hold the button to blow.',
  hold: 'Hold to blow',
  holdHint: 'Or press and hold the button to blow them out.',
  holding: 'Keep holding…',
  happy: 'Happy Birthday,',
  blown: 'Your wish is on its way to the stars.',
  relight: 'Light them again',
  stageLabel: (state: 'unlit' | 'lighting' | 'lit' | 'out', lit: number) =>
    state === 'unlit'
      ? 'A three-tier royal birthday cake with 25 unlit candles'
      : state === 'lighting'
        ? `The candles are lighting one by one: ${lit} of 25`
        : state === 'lit'
          ? 'The cake with all 25 candles glowing'
          : 'The cake, candles just blown out, with fireworks and balloons rising',
} as const;

export const portraitCopy = {
  title: 'Save portrait',
  open: 'Save portrait',
  openNote: 'Frame your look and keep it as a picture.',
  done: 'Done – back to the Atelier',
  lead: 'Her Royal Highness, framed for the gallery.',
  rows: { frame: 'Frame', backdrop: 'Backdrop' },
  frames: { gilded: 'Gilded', floral: 'Floral', starlit: 'Starlit', minimal: 'Minimal' },
  backdrops: { velvet: 'Velvet', garden: 'Garden', night: 'Night sky', ivory: 'Ivory' },
  nameplate: 'Nameplate',
  nameplateOn: 'Show the royal nameplate',
  save: 'Save portrait',
  portraitLabel: (frame: string, backdrop: string) => `Portrait of ${ROYAL_NAME} in a ${frame.toLowerCase()} frame before a ${backdrop.toLowerCase()} backdrop`,
  filename: 'princess-prism-portrait.png',
} as const;
