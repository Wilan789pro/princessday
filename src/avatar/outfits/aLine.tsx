import { shade, type OutfitArt } from '../parts';
import { GownPrint, HemDiamonds, HemSparkles, SkirtStars } from './gownDetails';

const STARS = [
  [80, 236, 0.9],
  [114, 230, 0.8],
  [96, 256, 1.1],
  [126, 262, 0.9],
  [68, 268, 0.8],
  [110, 280, 0.7],
] as const;

const HEM = [
  [56, 283],
  [78, 287],
  [100, 289],
  [122, 287],
  [144, 283],
] as const;

/** A-line: a scoop neckline, a sash at the natural waist and a softer, mid-volume skirt. */
export const aLine: OutfitArt = {
  id: 'a-line',
  name: 'A-line gown',
  Body: ({ gown, skin, rim, sparkleHem, diamondHem = false, print = false }) => {
    const deep = shade(gown.base, -0.33);
    const light = shade(gown.base, 0.28);
    return (
      <g data-silhouette="a-line">
        {/* skin above the scoop neckline */}
        <path d="M80 158 L120 158 L126 170 Q100 190 74 170 Z" fill={skin} />
        {/* skirt: straight, gently flared */}
        <path
          d="M74 204 Q100 210 126 204 L148 284 Q100 294 52 284 Z"
          fill={gown.base}
          stroke={rim}
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M88 210 L76 288 M112 210 L124 288" stroke={deep} strokeOpacity="0.4" strokeWidth="1.6" fill="none" />
        <path d="M80 210 L64 284" stroke={light} strokeOpacity="0.35" strokeWidth="1.4" fill="none" />
        <path d="M52 284 Q100 294 148 284 L147 289 Q100 299 53 289 Z" fill={deep} />
        <SkirtStars gown={gown} points={STARS} />
        <GownPrint on={print} shapes={['M74 204 Q100 210 126 204 L148 284 Q100 294 52 284 Z']} />
        <HemSparkles on={sparkleHem} points={HEM} />
        <HemDiamonds on={diamondHem} points={HEM} />
        {/* bodice with a scoop neckline */}
        <path
          d="M66 172 Q70 166 78 165 Q100 192 122 165 Q130 166 134 172 L127 206 Q100 212 73 206 Z"
          fill={gown.base}
          stroke={rim}
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <GownPrint on={print} shapes={['M66 172 Q70 166 78 165 Q100 192 122 165 Q130 166 134 172 L127 206 Q100 212 73 206 Z']} />
        <path d="M78 165 Q100 192 122 165" stroke={gown.trim} strokeOpacity="0.85" strokeWidth="1.4" fill="none" />
        <path d="M84 186 Q90 194 88 204 M116 186 Q110 194 112 204" stroke={deep} strokeOpacity="0.3" strokeWidth="1.1" fill="none" />
        {/* sash with a small bow at her side */}
        <path d="M73 202 Q100 208 127 202 L127 209 Q100 215 73 209 Z" fill={gown.trim} />
        <path d="M118 206 L111 199 L111 213 Z M118 206 L125 199 L125 213 Z" fill={gown.trim} stroke={deep} strokeOpacity="0.4" strokeWidth="0.7" />
        <circle cx="118" cy="206" r="2" fill={shade(gown.trim, -0.15)} />
      </g>
    );
  },
  Sleeve: ({ gown, rim }) => (
    <g>
      <path
        d="M-10 -4 Q-14 7 -10 14 Q1 18 13 13 Q16 4 10 -4 Q0 -9 -10 -4 Z"
        fill={gown.base}
        stroke={rim}
        strokeOpacity="0.35"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M-10 14 Q1 18 13 13" stroke={gown.trim} strokeOpacity="0.85" strokeWidth="1.2" fill="none" />
    </g>
  ),
};
