import type { ReactElement } from 'react';
import type { OutfitId } from './config';
import { shade, sparklePath, type GownStyle } from './parts';

/**
 * Her seated pose (the Lounge sofa). Same 200 × 300 viewBox as standing: the
 * outfit's torso is clipped at its waist (SEATED_WAIST) and this lower half is
 * drawn instead – knees forward, shins hanging over the seat edge, so the
 * shins can swing from the knee. Gowns drape over the knees and fall over the
 * sofa edge, the shoes peeking out below the hem.
 */
export const SEATED_WAIST: Record<OutfitId, number> = {
  casual: 226,
  'ball-gown': 213,
  'a-line': 209,
  flowing: 194,
};

/** Knee pivots (x, y): the shins swing around these. */
export const KNEES: [number, number][] = [
  [87, 248],
  [113, 248],
];

const TROUSERS = '#22232C';
const TROUSER_FOLD = '#2E2F3A';
const SHOES = '#121216';

interface Props {
  outfit: OutfitId;
  gown: GownStyle;
  skin: string;
  rim: string;
  sparkleHem: boolean;
  /** Shins swing (music playing, motion allowed). */
  swinging: boolean;
}

function Shin({ i, swinging, children }: { i: number; swinging: boolean; children: ReactElement }) {
  const [x, y] = KNEES[i];
  return (
    <g className={swinging ? `pa-shin pa-shin--${i}` : undefined} style={swinging ? { transformOrigin: `${x}px ${y}px` } : undefined} data-shin={i}>
      {children}
    </g>
  );
}

export function SeatedLower({ outfit, gown, skin, rim, sparkleHem, swinging }: Props): ReactElement {
  if (outfit === 'casual') {
    return (
      <g data-pose="seated">
        {KNEES.map(([x], i) => (
          <Shin key={i} i={i} swinging={swinging}>
            <g>
              <path d={`M${x - 8} 246 L${x + 8} 246 L${x + 7} 280 L${x - 7} 280 Z`} fill={TROUSERS} />
              <ellipse cx={x + (i ? 2 : -2)} cy="283" rx="11" ry="5.6" fill={SHOES} stroke={rim} strokeOpacity="0.3" strokeWidth="1" />
            </g>
          </Shin>
        ))}
        {/* thighs, foreshortened towards us, knees a little apart */}
        <path d="M70 222 Q70 218 76 218 L99 218 L99 247 Q99 254 91 254 L80 254 Q71 254 71 247 Z" fill={TROUSERS} stroke={rim} strokeOpacity="0.25" strokeWidth="1" />
        <path d="M130 222 Q130 218 124 218 L101 218 L101 247 Q101 254 109 254 L120 254 Q129 254 129 247 Z" fill={TROUSERS} stroke={rim} strokeOpacity="0.25" strokeWidth="1" />
        <path d="M76 246 Q85 251 94 246 M106 246 Q115 251 124 246" stroke={TROUSER_FOLD} strokeWidth="1.4" fill="none" />
        {/* the jacket hem, resting on her lap */}
        <path d="M66 222 L96 222 L95 229 L68 229 Z M104 222 L134 222 L132 229 L105 229 Z" fill="#141317" stroke={rim} strokeOpacity="0.35" strokeWidth="1" />
      </g>
    );
  }

  const w = SEATED_WAIST[outfit];
  const deep = shade(gown.base, -0.28);
  const light = shade(gown.base, 0.3);
  // per gown: hem half-width and length over the sofa edge
  const shape = outfit === 'ball-gown' ? { top: 30, hem: 48, y: 266, fold: 5 } : outfit === 'a-line' ? { top: 27, hem: 40, y: 262, fold: 3 } : { top: 26, hem: 42, y: 270, fold: 4 };
  const skirt = `M${100 - shape.top} ${w} Q${100 - shape.hem - 6} ${w + 30} ${100 - shape.hem} ${shape.y} Q100 ${shape.y + 9} ${100 + shape.hem} ${shape.y} Q${100 + shape.hem + 6} ${w + 30} ${100 + shape.top} ${w} Z`;
  return (
    <g data-pose="seated">
      {/* shins + slippers, under the skirt */}
      {KNEES.map(([x], i) => (
        <Shin key={i} i={i} swinging={swinging}>
          <g>
            <path d={`M${x - 5} 250 L${x + 5} 250 L${x + 4.5} 281 L${x - 4.5} 281 Z`} fill={skin} />
            <ellipse cx={x + (i ? 2 : -2)} cy="283.5" rx="9.5" ry="5" fill={gown.trim} stroke={deep} strokeWidth="1" />
          </g>
        </Shin>
      ))}
      {/* the skirt over her knees, falling over the seat edge */}
      <path d={skirt} fill={gown.base} stroke={rim} strokeOpacity="0.3" strokeWidth="1.2" strokeLinejoin="round" />
      {/* knees under the fabric */}
      <path d={`M${100 - shape.top + 4} ${w + 26} Q87 ${w + 20} 98 ${w + 27} M${100 + shape.top - 4} ${w + 26} Q113 ${w + 20} 102 ${w + 27}`} stroke={light} strokeOpacity="0.55" strokeWidth="1.4" fill="none" />
      {Array.from({ length: shape.fold }, (_, k) => {
        const t = (k + 1) / (shape.fold + 1);
        const x0 = 100 - shape.top + t * shape.top * 2;
        const x1 = 100 - shape.hem + t * shape.hem * 2;
        return <path key={k} d={`M${x0} ${w + 30} Q${(x0 + x1) / 2} ${(w + 30 + shape.y) / 2 + 2} ${x1} ${shape.y + 2}`} stroke={deep} strokeOpacity="0.35" strokeWidth="1.3" fill="none" />;
      })}
      {/* hem band */}
      <path d={`M${100 - shape.hem} ${shape.y - 1} Q100 ${shape.y + 8} ${100 + shape.hem} ${shape.y - 1}`} stroke={gown.trim} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {gown.stars &&
        [[-30, 22], [-8, 36], [16, 26], [32, 44], [-24, 50], [6, 52]].map(([dx, dy], k) => <path key={k} d={sparklePath(100 + dx, w + dy, 2)} fill="#fff3c4" opacity="0.8" />)}
      {sparkleHem &&
        [-0.75, -0.35, 0.05, 0.45, 0.8].map((t, k) => <path key={k} d={sparklePath(100 + t * shape.hem, shape.y + 3 - Math.abs(t) * 3, 2.2)} fill="#fffdf4" opacity="0.9" />)}
      {/* waist band over the skirt top */}
      <path d={`M${100 - shape.top} ${w - 1} Q100 ${w + 5} ${100 + shape.top} ${w - 1} L${100 + shape.top} ${w + 4} Q100 ${w + 10} ${100 - shape.top} ${w + 4} Z`} fill={gown.trim} />
    </g>
  );
}
