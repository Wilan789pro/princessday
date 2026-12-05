import { ROYAL_NAME } from './royal';

/** STAR 5 – THE 25th STAR (the finale's words are personal: content/personal.ts). */

export const finaleCopy = {
  lead: 'The last star – and the brightest.',
  /** Followed by the royal name (rendered from ROYAL_NAME). */
  happy: 'Happy 25th Birthday,',
  skyLabel: (n: number) =>
    `Four stars join the brightest one in the middle${n ? `; ${n} of them glow warmer for the realms you visited` : ''}. Beneath it stands ${ROYAL_NAME}`,
  withDragon: (name: string) => (name ? `, with ${name} the dragon beside her` : ', with her dragon beside her'),
  lanterns: ', and lanterns rise softly into the night.',
  poster: ' Your painting rests on a little easel.',
  again: 'Light the sky again',
} as const;
