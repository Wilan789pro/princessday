import type { ReactElement } from 'react';
import type { EarringId } from '../config';
import { Brilliant, Gem, HeartGem } from '../gems';
import { GOLD, GOLD_DEEP } from '../parts';

/** Her ear lobes (left ear, and the right ear behind her face-framing strand). */
export const LOBES = [
  [57.5, 114],
  [142.5, 114],
] as const;

type EarringArt = { name: string; Art: (p: { x: number; y: number; gem: string }) => ReactElement };

/** Earrings, drawn at both lobes on top of her hair. The gem matches her crown's gem. */
export const EARRINGS: Record<Exclude<EarringId, 'none'>, EarringArt> = {
  studs: {
    name: 'Gem studs',
    Art: ({ x, y, gem }) => (
      <g>
        <circle cx={x} cy={y + 1} r="3.1" fill={GOLD} />
        <Gem cx={x} cy={y + 1} r={2.4} gem={gem} />
      </g>
    ),
  },
  hoops: {
    name: 'Small hoops',
    Art: ({ x, y }) => <circle cx={x} cy={y + 5.5} r="5" fill="none" stroke={GOLD} strokeWidth="1.6" />,
  },
  drops: {
    name: 'Drop gems',
    Art: ({ x, y, gem }) => (
      <g>
        <circle cx={x} cy={y + 0.6} r="1.5" fill={GOLD} />
        <path d={`M${x} ${y + 2} L${x} ${y + 6}`} stroke={GOLD} strokeWidth="0.9" />
        <path d={`M${x} ${y + 5.5} Q${x + 3.6} ${y + 10} ${x} ${y + 13.2} Q${x - 3.6} ${y + 10} ${x} ${y + 5.5} Z`} fill={gem} stroke={GOLD_DEEP} strokeWidth="0.6" />
        <circle cx={x - 0.9} cy={y + 9} r="0.7" fill="#fff" fillOpacity="0.85" />
      </g>
    ),
  },
  'heart-studs': {
    name: 'Heart studs',
    Art: ({ x, y }) => <HeartGem x={x} y={y + 1.2} s={3} />,
  },
  'diamond-drops': {
    name: 'Diamond drops',
    Art: ({ x, y }) => (
      <g>
        <Brilliant x={x} y={y + 0.8} r={1.6} glint={false} />
        <path d={`M${x} ${y + 2.4} L${x} ${y + 5.2}`} stroke={GOLD} strokeWidth="0.8" />
        <path d={`M${x} ${y + 5} L${x + 3} ${y + 8.6} L${x} ${y + 14} L${x - 3} ${y + 8.6} Z`} fill="#EAF4FF" stroke="#8FB6DE" strokeWidth="0.6" strokeLinejoin="round" />
        <path d={`M${x - 3} ${y + 8.6} L${x + 3} ${y + 8.6} M${x} ${y + 5} L${x} ${y + 14}`} stroke="#8FB6DE" strokeOpacity="0.6" strokeWidth="0.4" />
        <path d={`M${x - 1.4} ${y + 7.4} L${x - 0.4} ${y + 6.2}`} stroke="#fff" strokeWidth="0.6" strokeLinecap="round" />
      </g>
    ),
  },
};
