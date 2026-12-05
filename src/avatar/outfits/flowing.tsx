import { shade, type OutfitArt } from '../parts';
import { GownPrint, HemSparkles, JewelBand, SkirtStars, along } from './gownDetails';

const STARS = [
  [78, 230, 0.8],
  [118, 222, 0.7],
  [96, 252, 1],
  [130, 262, 0.8],
  [66, 272, 0.8],
  [108, 282, 0.7],
] as const;

const HEM = [
  [44, 292],
  [56, 289],
  [68, 293.5],
  [84, 288.5],
  [100, 295],
  [116, 288.5],
  [132, 293.5],
  [146, 287],
  [157, 292],
] as const;

/** The jewelled band: along both sides of the V neckline and the empire band. */
const NECK = [...along([80.5, 166], [90, 177.5], [99, 187], 4, 0.06, 0.82), ...along([101, 187], [110, 177.5], [119.5, 166], 4, 0.18, 0.94)];
const WAIST = along([70, 191], [100, 197], [130, 191], 11, 0.03, 0.97);

/**
 * Flowing: an empire waist just under the bust and a long, light skirt with a
 * sheer overlay that sways gently while she is idle (CSS: .pa-flow).
 */
export const flowing: OutfitArt = {
  id: 'flowing',
  name: 'Flowing gown',
  Body: ({ gown, skin, rim, sparkleHem, diamondHem = false, print = false, moving }) => {
    const deep = shade(gown.base, -0.3);
    const light = shade(gown.base, 0.4);
    return (
      <g data-silhouette="flowing">
        {/* skin above the soft V neckline */}
        <path d="M80 158 L120 158 L128 168 L100 188 L72 168 Z" fill={skin} />
        {/* long light skirt + sheer overlay, swaying from the empire waist */}
        <g className={moving ? 'pa-flow' : undefined}>
          <path
            d="M70 190 Q100 196 130 190 Q142 240 150 290 Q100 298 50 290 Q58 240 70 190 Z"
            fill={gown.base}
            stroke={rim}
            strokeOpacity="0.3"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path d="M86 196 Q82 244 74 292 M100 197 Q102 246 100 296 M114 196 Q120 244 128 292" stroke={deep} strokeOpacity="0.35" strokeWidth="1.4" fill="none" />
          <path
            d="M72 192 Q100 198 128 192 Q146 240 158 292 Q146 286 132 294 Q116 287 100 295 Q84 287 68 294 Q54 286 42 292 Q54 240 72 192 Z"
            fill={light}
            fillOpacity="0.32"
          />
          <path d="M80 200 Q72 246 58 288 M120 200 Q130 246 142 288" stroke={light} strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
          <SkirtStars gown={gown} points={STARS} />
          <GownPrint on={print} bottom={11} shapes={['M72 192 Q100 198 128 192 Q146 240 158 292 Q146 286 132 294 Q116 287 100 295 Q84 287 68 294 Q54 286 42 292 Q54 240 72 192 Z']} />
          <HemSparkles on={sparkleHem} points={HEM} />
        </g>
        {/* short bodice with the V neckline */}
        <path
          d="M66 170 Q70 165 80 165 L100 188 L120 165 Q130 165 134 170 L130 192 Q100 198 70 192 Z"
          fill={gown.base}
          stroke={rim}
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <GownPrint on={print} top={5} bottom={3} shapes={['M66 170 Q70 165 80 165 L100 188 L120 165 Q130 165 134 170 L130 192 Q100 198 70 192 Z']} />
        <path d="M80 165 L100 188 L120 165" stroke={light} strokeOpacity="0.55" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
        {/* empire band */}
        <path d="M70 188 Q100 194 130 188 L130 194 Q100 200 70 194 Z" fill={gown.trim} />
        <JewelBand on={diamondHem} neck={NECK} waist={WAIST} />
      </g>
    );
  },
  Sleeve: ({ gown, rim }) => (
    <g>
      {/* sheer flutter sleeve */}
      <path
        d="M-11 -4 Q-21 14 -15 27 Q-4 22 0 27 Q6 22 15 26 Q21 12 11 -4 Q0 -9 -11 -4 Z"
        fill={shade(gown.base, 0.35)}
        fillOpacity="0.72"
        stroke={rim}
        strokeOpacity="0.3"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M-10 -3 Q0 -7 10 -3" stroke={gown.trim} strokeOpacity="0.8" strokeWidth="1.4" fill="none" />
    </g>
  ),
};
