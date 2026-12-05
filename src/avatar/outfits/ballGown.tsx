import { shade, type OutfitArt } from '../parts';
import { GownPrint, HemSparkles, JewelBand, SkirtStars, along } from './gownDetails';

const STARS = [
  [70, 250, 1.1],
  [92, 236, 0.8],
  [118, 244, 1],
  [134, 266, 0.9],
  [58, 274, 0.8],
  [104, 268, 1.2],
  [84, 280, 0.7],
  [146, 280, 0.7],
] as const;

const HEM = [
  [40, 284],
  [55, 288],
  [70, 291],
  [85, 292.5],
  [100, 293],
  [115, 292.5],
  [130, 291],
  [145, 288],
  [160, 284],
] as const;

/** The jewelled band: along the sweetheart neckline and the waist band. */
const NECK = [...along([71, 172], [86, 164], [99, 174], 4, 0.12, 0.88), ...along([101, 174], [114, 164], [129, 172], 4, 0.12, 0.88)];
const WAIST = along([75, 210], [100, 218.5], [125, 210], 9, 0.04, 0.96);

/** Ball gown: a fitted sweetheart bodice over a full, layered skirt. */
export const ballGown: OutfitArt = {
  id: 'ball-gown',
  name: 'Ball gown',
  Body: ({ gown, skin, rim, sparkleHem, diamondHem = false, print = false }) => {
    const deep = shade(gown.base, -0.35);
    const light = shade(gown.base, 0.25);
    return (
      <g data-silhouette="ball-gown">
        {/* skin above the neckline */}
        <path d="M80 158 L120 158 L128 170 Q100 182 72 170 Z" fill={skin} />
        {/* petticoat peeking below */}
        <path d="M34 282 Q100 300 166 282 L162 290 Q100 304 38 290 Z" fill={light} fillOpacity="0.7" />
        {/* full skirt */}
        <path
          d="M76 206 Q100 214 124 206 Q150 244 166 284 Q100 300 34 284 Q50 244 76 206 Z"
          fill={gown.base}
          stroke={rim}
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* gathered folds and a draped overskirt line */}
        <path d="M90 214 Q82 252 66 290 M110 214 Q118 252 134 290 M100 216 L100 296" stroke={deep} strokeOpacity="0.45" strokeWidth="2" fill="none" />
        <path d="M78 212 Q70 236 52 262 Q100 252 148 262 Q130 236 122 212" stroke={light} strokeOpacity="0.45" strokeWidth="1.6" fill="none" />
        <path d="M34 284 Q100 300 166 284 Q100 304 34 284 Z" fill={deep} />
        <SkirtStars gown={gown} points={STARS} />
        <GownPrint on={print} bottom={11} shapes={['M76 206 Q100 214 124 206 Q150 244 166 284 Q100 300 34 284 Q50 244 76 206 Z']} />
        <HemSparkles on={sparkleHem} points={HEM} />
        {/* fitted sweetheart bodice */}
        <path
          d="M70 170 Q86 162 100 172 Q114 162 130 170 L126 210 Q100 218 74 210 Z"
          fill={gown.base}
          stroke={rim}
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <GownPrint on={print} top={6} bottom={4} shapes={['M70 170 Q86 162 100 172 Q114 162 130 170 L126 210 Q100 218 74 210 Z']} />
        <path d="M78 176 Q88 172 96 178" stroke={light} strokeOpacity="0.6" strokeWidth="1.4" fill="none" />
        <path d="M100 180 L100 208" stroke={deep} strokeOpacity="0.35" strokeWidth="1.2" />
        {/* waist band */}
        <path d="M74 207 Q100 215 126 207 L125 213 Q100 221 75 213 Z" fill={gown.trim} />
        <JewelBand on={diamondHem} neck={NECK} waist={WAIST} />
      </g>
    );
  },
  Sleeve: ({ gown, rim }) => (
    <path
      d="M-11 -4 Q-16 10 -8 19 Q2 24 13 17 Q18 4 11 -4 Q0 -10 -11 -4 Z"
      fill={gown.base}
      stroke={rim}
      strokeOpacity="0.35"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
  ),
};
