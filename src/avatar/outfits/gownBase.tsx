import type { ReactElement } from 'react';
import type { OutfitBodyProps, SleeveProps } from '../parts';

/** Darken/lighten a #rrggbb colour by a factor (-1…1). */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => {
    const c = (n >> shift) & 255;
    const v = amount < 0 ? c * (1 + amount) : c + (255 - c) * amount;
    return Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

/** The shared ball-gown silhouette: sweetheart bodice and a full skirt; each gown adds its details on top. */
export function GownBody({ colour, skin, rim, children }: OutfitBodyProps & { children?: ReactElement | ReactElement[] }) {
  const deep = shade(colour, -0.35);
  const light = shade(colour, 0.25);
  return (
    <g>
      {/* skin above the neckline */}
      <path d="M80 158 L120 158 L128 170 Q100 182 72 170 Z" fill={skin} />
      {/* skirt */}
      <path
        d="M76 206 Q100 214 124 206 Q148 246 162 284 Q100 298 38 284 Q52 246 76 206 Z"
        fill={colour}
        stroke={rim}
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* skirt folds */}
      <path d="M90 214 Q84 252 70 288 M110 214 Q116 252 130 288 M100 216 L100 292" stroke={deep} strokeOpacity="0.45" strokeWidth="2" fill="none" />
      <path d="M38 284 Q100 298 162 284 Q100 302 38 284 Z" fill={deep} />
      {/* bodice */}
      <path
        d="M70 170 Q86 162 100 172 Q114 162 130 170 L126 210 Q100 218 74 210 Z"
        fill={colour}
        stroke={rim}
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M78 176 Q88 172 96 178" stroke={light} strokeOpacity="0.6" strokeWidth="1.4" fill="none" />
      {children}
    </g>
  );
}

/** A soft puffed sleeve at the shoulder; the arm below stays bare. */
export function PuffSleeve({ colour, rim }: SleeveProps) {
  return (
    <path
      d="M-11 -4 Q-16 10 -8 19 Q2 24 13 17 Q18 4 11 -4 Q0 -10 -11 -4 Z"
      fill={colour}
      stroke={rim}
      strokeOpacity="0.35"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
  );
}
