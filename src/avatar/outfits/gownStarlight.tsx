import { SILVER, type OutfitArt } from '../parts';
import { GownBody, PuffSleeve } from './gownBase';

const STARS: [number, number, number][] = [
  [70, 250, 2.2],
  [92, 236, 1.6],
  [118, 244, 2],
  [134, 266, 1.8],
  [58, 274, 1.6],
  [104, 270, 2.4],
  [84, 280, 1.4],
  [146, 280, 1.4],
];

/** Midnight blue gown scattered with silver stars. */
export const gownStarlight: OutfitArt = {
  id: 'gown-starlight',
  name: 'Starlight gown',
  defaultColour: '#2B3F8F',
  Body: (p) => (
    <GownBody {...p}>
      <path d="M74 208 Q100 216 126 208 L125 214 Q100 222 75 214 Z" fill={SILVER} />
      <g fill={SILVER}>
        {STARS.map(([x, y, r], i) => (
          <path key={i} d={`M${x} ${y - r * 2} L${x + r * 0.5} ${y - r * 0.5} L${x + r * 2} ${y} L${x + r * 0.5} ${y + r * 0.5} L${x} ${y + r * 2} L${x - r * 0.5} ${y + r * 0.5} L${x - r * 2} ${y} L${x - r * 0.5} ${y - r * 0.5} Z`} />
        ))}
      </g>
    </GownBody>
  ),
  Sleeve: PuffSleeve,
};
