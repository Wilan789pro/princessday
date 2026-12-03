import { GOLD, type OutfitArt } from '../parts';
import { GownBody, PuffSleeve, shade } from './gownBase';

/** Ember-red gown with a flame-tipped hem and a gold belt – for the Dragon Sanctuary. */
export const gownEmber: OutfitArt = {
  id: 'gown-ember',
  name: 'Ember gown',
  defaultColour: '#C9452A',
  Body: (p) => {
    const glow = shade(p.colour, 0.45);
    return (
      <GownBody {...p}>
        <path
          d="M44 280 Q52 262 58 276 Q66 254 74 276 Q82 256 90 278 Q100 252 110 278 Q118 256 126 276 Q134 254 142 276 Q148 262 156 280 Q100 292 44 280 Z"
          fill={glow}
          fillOpacity="0.75"
        />
        <path d="M74 207 Q100 215 126 207 L125 213 Q100 221 75 213 Z" fill={GOLD} />
        <circle cx="100" cy="214" r="3" fill={GOLD} />
      </GownBody>
    );
  },
  Sleeve: PuffSleeve,
};
