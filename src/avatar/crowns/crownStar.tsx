import { Gem } from '../gems';
import { GOLD, GOLD_DEEP, type CrownArt } from '../parts';

/** A small royal crown topped with a star. */
export const crownStar: CrownArt = {
  id: 'crown-star',
  name: 'Star crown',
  defaultGem: 'ruby',
  Art: ({ gem }) => (
    <g>
      <path d="M76 48 L74 26 L87 36 L100 22 L113 36 L126 26 L124 48 Q100 42 76 48 Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="1" strokeLinejoin="round" />
      <path d="M75 44 Q100 38 125 44 L124 50 Q100 44 76 50 Z" fill={GOLD_DEEP} />
      <path d="M100 6 L103 13 L110 13 L104.5 17.5 L106.5 24.5 L100 20.5 L93.5 24.5 L95.5 17.5 L90 13 L97 13 Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="0.8" strokeLinejoin="round" />
      <Gem cx={88} cy={44} r={2.4} gem={gem} />
      <Gem cx={100} cy={42} r={3} gem={gem} />
      <Gem cx={112} cy={44} r={2.4} gem={gem} />
      <circle cx="74" cy="25" r="2" fill={GOLD} />
      <circle cx="126" cy="25" r="2" fill={GOLD} />
    </g>
  ),
};
