import { Gem } from '../gems';
import { GOLD, GOLD_DEEP, shade, sparklePath, type CrownArt } from '../parts';

/** A grand coronet: gold arches over a velvet cap in the gem's colour, topped with a star-lit orb. */
export const royalCoronet: CrownArt = {
  id: 'royal-coronet',
  name: 'Royal coronet',
  defaultGem: 'ruby',
  Art: ({ gem }) => (
    <g>
      {/* velvet cap */}
      <path d="M77 42 Q80 20 100 17 Q120 20 123 42 Q100 36 77 42 Z" fill={shade(gem, -0.35)} />
      {/* arches */}
      <path d="M76 42 Q79 16 100 14 Q121 16 124 42" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <path d="M100 14 L100 40" stroke={GOLD} strokeWidth="2.6" />
      <g fill="#FFF7E8">
        {[
          [84, 24],
          [91, 18],
          [109, 18],
          [116, 24],
          [100, 24],
          [100, 32],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" />
        ))}
      </g>
      {/* orb */}
      <circle cx="100" cy="9" r="4.4" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="0.8" />
      <path d={sparklePath(100, 1, 3.6)} fill={GOLD} />
      {/* band */}
      <path d="M72 51 L72 41 Q100 34 128 41 L128 51 Q100 44 72 51 Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="1" strokeLinejoin="round" />
      <Gem cx={86} cy={45.2} r={2.4} gem={gem} />
      <path d="M100 39 L103 43 L100 47 L97 43 Z" fill={gem} stroke={GOLD_DEEP} strokeWidth="0.6" />
      <Gem cx={114} cy={45.2} r={2.4} gem={gem} />
      <circle cx="77" cy="47" r="1.2" fill="#FFF7E8" />
      <circle cx="123" cy="47" r="1.2" fill="#FFF7E8" />
    </g>
  ),
};
