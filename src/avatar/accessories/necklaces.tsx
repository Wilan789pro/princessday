import type { ReactElement } from 'react';
import type { NecklaceId } from '../config';
import { GOLD, GOLD_DEEP } from '../parts';

type NecklaceArt = { name: string; Art: (p: { gem: string }) => ReactElement };

/**
 * Necklaces sit at the base of her neck (y ≈ 150–172), inside every neckline
 * (sweetheart, scoop, V and the casual collar).
 */
export const NECKLACES: Record<Exclude<NecklaceId, 'none'>, NecklaceArt> = {
  pendant: {
    name: 'Gem pendant',
    Art: ({ gem }) => (
      <g>
        <path d="M90.5 150 Q100 166 109.5 150" fill="none" stroke={GOLD} strokeWidth="1" />
        <path d="M100 162 L103.4 166.6 L100 171.4 L96.6 166.6 Z" fill={gem} stroke={GOLD_DEEP} strokeWidth="0.7" strokeLinejoin="round" />
        <circle cx="99" cy="165.6" r="0.7" fill="#fff" fillOpacity="0.9" />
      </g>
    ),
  },
  pearls: {
    name: 'Pearls',
    Art: () => (
      <g fill="#FBF3E6" stroke="#D9CBB4" strokeWidth="0.4">
        {Array.from({ length: 11 }, (_, i) => {
          const t = i / 10;
          // along the curve from (90.5, 152) dipping to (100, 161) and back
          const x = 90.5 + 19 * t;
          const y = 152 + 9 * Math.sin(Math.PI * t);
          return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.7" />;
        })}
      </g>
    ),
  },
};
