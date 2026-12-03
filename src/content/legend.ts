/**
 * THE LEGEND BEGINS (gift 5) – an original little fairytale, ~300 words.
 * Edit freely: each page is a title, a vignette id and its paragraphs.
 * No invented personal facts – only the princess, the star and the five realms.
 */
export type Vignette = 'sky' | 'castle' | 'realms' | 'star';

export interface LegendPage {
  title: string;
  vignette: Vignette;
  paragraphs: string[];
}

export const legendCopy = {
  lead: 'A storybook, opened for the first time.',
  prev: 'Previous page',
  next: 'Turn the page',
  again: 'Read it again',
  pageOf: (n: number, total: number) => `Page ${n} of ${total}`,
} as const;

export const LEGEND: LegendPage[] = [
  {
    title: 'Before the Star',
    vignette: 'sky',
    paragraphs: [
      'Long ago – or perhaps only last night – the sky above the sleeping kingdom held twenty-four bright stars, one for every year of a princess named Prism.',
      'Each had risen on her birthday, and each still glowed, steady and kind, keeping watch while the five realms below lay quietly dreaming.',
    ],
  },
  {
    title: 'The Twenty-Fifth',
    vignette: 'star',
    paragraphs: [
      'Then, as the clocks of the kingdom touched midnight on the eighteenth of December, a new light appeared – brighter than the rest, and shimmering with every colour at once.',
      'The night owls saw it first. "The twenty-fifth star," they whispered, and the whisper travelled on the wind, over rooftops and rivers, until it reached every corner of the land.',
    ],
  },
  {
    title: 'Five Realms Awake',
    vignette: 'realms',
    paragraphs: [
      'In The Royal Castle the candles lit themselves, one by one. In The Little Royal Patisserie the ovens warmed and the air turned sweet with sugar and spice.',
      'Maps unrolled in The World Awaits, pointing to places not yet visited. Deep in The Dragon Sanctuary an egg began to glow. And in The Starlight Memories the music started, soft as falling snow.',
    ],
  },
  {
    title: 'The Legend Begins',
    vignette: 'castle',
    paragraphs: [
      'Every realm had a gift to give, and every gift was hidden in a star. None had to be opened in order; none would ever fade.',
      'So the kingdom gathered beneath the new constellation and waited, smiling, for the princess to wake – because some legends are only beginning on their twenty-fifth page.',
    ],
  },
];
