import { SILVER, type OutfitArt } from '../parts';
import { GownPrint } from './gownDetails';

const JACKET = '#141317';
const JACKET_FOLD = '#25232B';
const TOP = '#2A2730';
const TROUSERS = '#22232C';
const SHOES = '#121216';

/** Her everyday look: black jacket with silver ring-pull and zip details over a dark top. */
export const casual: OutfitArt = {
  id: 'casual',
  name: 'Her own style',
  Body: ({ rim, print = false }) => (
    <g>
      {/* trousers + shoes */}
      <path d="M76 220 L98 220 L97 279 L81 279 Z" fill={TROUSERS} />
      <path d="M102 220 L124 220 L119 279 L103 279 Z" fill={TROUSERS} />
      <ellipse cx="88" cy="282" rx="13" ry="6" fill={SHOES} stroke={rim} strokeOpacity="0.3" strokeWidth="1" />
      <ellipse cx="112" cy="282" rx="13" ry="6" fill={SHOES} stroke={rim} strokeOpacity="0.3" strokeWidth="1" />
      {/* dark top inside the open jacket */}
      <path d="M84 162 L116 162 L112 224 L88 224 Z" fill={TOP} />
      <GownPrint on={print} shapes={['M84 162 L116 162 L112 224 L88 224 Z']} />
      {/* collar / hood behind the neck */}
      <path d="M78 162 Q100 148 122 162 Q120 170 112 167 L100 160 L88 167 Q80 170 78 162 Z" fill={JACKET_FOLD} />
      {/* jacket halves, with a warm rim so near-black reads on dark backgrounds */}
      <path
        d="M64 176 Q66 166 74 164 L88 162 L96 196 L94 228 L68 228 Q64 202 64 176 Z"
        fill={JACKET}
        stroke={rim}
        strokeOpacity="0.4"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M136 176 Q134 166 126 164 L112 162 L104 196 L106 228 L132 228 Q136 202 136 176 Z"
        fill={JACKET}
        stroke={rim}
        strokeOpacity="0.4"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* lapel folds */}
      <path d="M88 162 L96 196 L90 184 Z" fill={JACKET_FOLD} />
      <path d="M112 162 L104 196 L110 184 Z" fill={JACKET_FOLD} />
      {/* silver zip tracks along both front edges */}
      <path d="M95 198 L94 227" stroke={SILVER} strokeWidth="1.1" strokeDasharray="1.4 1.4" />
      <path d="M105 198 L106 227" stroke={SILVER} strokeWidth="1.1" strokeDasharray="1.4 1.4" />
      {/* the silver D-ring on the chest strap */}
      <path d="M72 196 L86 194" stroke={JACKET_FOLD} strokeWidth="4" strokeLinecap="round" />
      <path d="M80 191 Q86 195 80 200" fill="none" stroke={SILVER} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M80 191 L80 200" stroke={SILVER} strokeWidth="1.4" />
      {/* zip pull and a pocket zip */}
      <rect x="93" y="205" width="3" height="6" rx="1" fill={SILVER} />
      <path d="M114 210 L127 205" stroke={SILVER} strokeWidth="1.1" strokeLinecap="round" />
      {/* hem band */}
      <path d="M68 224 L94 224 M106 224 L132 224" stroke={JACKET_FOLD} strokeWidth="3" />
    </g>
  ),
  Sleeve: ({ rim }) => (
    <g>
      <path
        d="M-10 -3 Q-12 26 -6 52 L13 52 Q15 24 10 -3 Q0 -8 -10 -3 Z"
        fill={JACKET}
        stroke={rim}
        strokeOpacity="0.4"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M-6 48 L13 48" stroke={JACKET_FOLD} strokeWidth="3" />
      <path d="M2 30 L5 46" stroke={SILVER} strokeOpacity="0.7" strokeWidth="0.9" strokeDasharray="1.2 1.4" />
    </g>
  ),
};
