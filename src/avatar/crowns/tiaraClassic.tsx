import { Gem } from '../gems';
import { GOLD, GOLD_DEEP, type CrownArt } from '../parts';

/** A delicate classic tiara with three gems. */
export const tiaraClassic: CrownArt = {
  id: 'tiara-classic',
  name: 'Classic tiara',
  defaultGem: 'sapphire',
  Art: ({ gem }) => (
    <g>
      <path d="M74 46 L80 33 L89 41 L100 22 L111 41 L120 33 L126 46 Q100 38 74 46 Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="1" strokeLinejoin="round" />
      <path d="M70 47 Q100 37 130 47 L129 51 Q100 42 71 51 Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="0.9" />
      <Gem cx={100} cy={33} r={4} gem={gem} edge />
      <Gem cx={80} cy={38} r={2.6} gem={gem} />
      <Gem cx={120} cy={38} r={2.6} gem={gem} />
    </g>
  ),
};
