import type { OutfitArt } from '../parts';
import { GownBody, PuffSleeve, shade } from './gownBase';

/** Rose-pink gown with ruffled tiers and a rose at the waist. */
export const gownRose: OutfitArt = {
  id: 'gown-rose',
  name: 'Rose gown',
  defaultColour: '#E58FB2',
  Body: (p) => {
    const deep = shade(p.colour, -0.3);
    const light = shade(p.colour, 0.35);
    return (
      <GownBody {...p}>
        {/* ruffle tiers */}
        <path d="M60 244 Q70 250 80 244 Q90 250 100 244 Q110 250 120 244 Q130 250 140 244" stroke={light} strokeWidth="2" fill="none" />
        <path d="M50 268 Q62 275 75 268 Q88 275 100 268 Q112 275 125 268 Q138 275 150 268" stroke={light} strokeWidth="2" fill="none" />
        {/* the rose */}
        <circle cx="114" cy="210" r="7" fill={deep} />
        <path d="M108 210 Q114 202 120 210 Q114 216 108 210 Z" fill={light} />
        <path d="M111 211 Q114 206 117 211" stroke={deep} strokeWidth="1" fill="none" />
        <path d="M104 214 Q100 220 106 220 Z M123 215 Q128 220 122 221 Z" fill="#5E8C5A" />
      </GownBody>
    );
  },
  Sleeve: PuffSleeve,
};
