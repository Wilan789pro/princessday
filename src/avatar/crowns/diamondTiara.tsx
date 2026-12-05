import { Brilliant, Gem } from '../gems';
import { SILVER, SILVER_DEEP, type CrownArt } from '../parts';

/** A delicate platinum tiara set with brilliant-cut diamonds; the centre stone takes her gem colour (Diamond by default). */
export const diamondTiara: CrownArt = {
  id: 'diamond-tiara',
  name: 'Diamond tiara',
  defaultGem: 'diamond',
  Art: ({ gem }) => (
    <g>
      {/* filigree scrolls rising to a peak */}
      <path
        d="M72 47 Q78 38 84 40 Q86 32 92 33 Q94 24 100 20 Q106 24 108 33 Q114 32 116 40 Q122 38 128 47 Q100 39 72 47 Z"
        fill={SILVER}
        stroke={SILVER_DEEP}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path d="M84 41 Q90 36 94 40 M116 41 Q110 36 106 40 M92 34 Q100 28 108 34" fill="none" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="0.9" />
      <path d="M70 48 Q100 38 130 48 L129 52 Q100 43 71 52 Z" fill={SILVER} stroke={SILVER_DEEP} strokeWidth="0.8" />
      {/* a row of small brilliants, then the stones */}
      {[76, 83, 90, 110, 117, 124].map((x, i) => (
        <Brilliant key={x} x={x} y={i < 3 ? 47.6 - i * 0.9 : 45.8 + (i - 3) * 0.9} r={1.4} glint={false} />
      ))}
      <Brilliant x={86} y={38.5} r={2.2} glint={false} />
      <Brilliant x={114} y={38.5} r={2.2} glint={false} />
      <Gem cx={100} cy={29.5} r={4.2} gem={gem} edge />
    </g>
  ),
};
