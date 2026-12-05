import { Brilliant, DIAMOND, DIAMOND_EDGE, HEART_RED, diamondPath, heartPath } from '../../avatar/gems';
import type { ReactElement } from 'react';
import { EARRINGS } from '../../avatar/accessories/earrings';
import { NECKLACES } from '../../avatar/accessories/necklaces';
import type { CrownId, EarringId, NecklaceId, OutfitId } from '../../avatar/config';
import { CROWNS } from '../../avatar/crowns';
import { LIKENESS, RIM_LIGHT } from '../../avatar/likeness';
import { LINER } from '../../avatar/liner';
import { OUTFITS } from '../../avatar/outfits';
import { sparklePath, type GownStyle } from '../../avatar/parts';

/**
 * Small rendered previews for the atelier's option swatches: each one draws
 * the real item (or its colour), never just text. All decorative – the
 * button around it carries the accessible name.
 */

const Svg = ({ box, children }: { box: string; children: ReactElement | (ReactElement | null | false)[] }) => (
  <svg viewBox={box} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** A disc of her skin tone, for makeup and jewellery swatches. */
const SkinDisc = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => <circle cx={cx} cy={cy} r={r} fill={LIKENESS.skin} />;

export function OutfitThumb({ id, gown }: { id: OutfitId; gown: GownStyle }) {
  const { Body } = OUTFITS[id];
  return (
    <Svg box="28 146 144 158">
      <Body gown={gown} skin={LIKENESS.skin} rim={RIM_LIGHT} sparkleHem={false} moving={false} />
    </Svg>
  );
}

export function ColourThumb({ gown }: { gown: GownStyle }) {
  return (
    <Svg box="0 0 40 40">
      <circle cx="20" cy="20" r="16" fill={gown.base} />
      <path d="M8 26 Q20 33 32 26" stroke={gown.trim} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {gown.stars ? <path d={sparklePath(23, 15, 4)} fill={gown.trim} /> : <ellipse cx="14" cy="13" rx="5" ry="3" fill="#fff" fillOpacity="0.25" />}
    </Svg>
  );
}

export function CrownThumb({ id, gem }: { id: Exclude<CrownId, 'none'>; gem: string }) {
  const { Art } = CROWNS[id];
  return (
    <Svg box="62 -2 76 60">
      <Art gem={gem} />
    </Svg>
  );
}

export function NoneThumb() {
  return (
    <Svg box="0 0 40 40">
      <circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeDasharray="3 3" />
      <path d="M12 28 L28 12" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.6" strokeLinecap="round" />
    </Svg>
  );
}

export function GemThumb({ colour }: { colour: string }) {
  // Diamond reads as a clear brilliant-cut sparkle, not a pale stone
  if (colour.toUpperCase() === DIAMOND.toUpperCase())
    return (
      <Svg box="0 0 40 40">
        <Brilliant x={20} y={20} r={13} />
      </Svg>
    );
  return (
    <Svg box="0 0 40 40">
      <path d="M12 14 L20 7 L28 14 L20 33 Z" fill={colour} />
      <path d="M12 14 L28 14 L20 33 Z" fill="#000" fillOpacity="0.14" />
      <path d="M16 14 L20 7 L24 14" fill="#fff" fillOpacity="0.35" />
    </Svg>
  );
}

export function LipsThumb({ colour, gloss }: { colour: string; gloss?: boolean }) {
  return (
    <Svg box="0 0 40 40">
      <SkinDisc cx={20} cy={20} r={17} />
      <path d="M8 19 Q14 13 20 17 Q26 13 32 19 Q26 30 20 30 Q14 30 8 19 Z" fill={colour} />
      <path d="M8 19 Q20 23 32 19" stroke={LIKENESS.liner} strokeOpacity="0.4" strokeWidth="0.9" fill="none" />
      {gloss ? <path d="M16 25 Q20 27 24 25" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.4" strokeLinecap="round" fill="none" /> : null}
    </Svg>
  );
}

export function BlushThumb({ colour }: { colour: string }) {
  return (
    <Svg box="0 0 40 40">
      <SkinDisc cx={20} cy={20} r={17} />
      <ellipse cx="20" cy="21" rx="11" ry="7" fill={LIKENESS.blush} fillOpacity="0.5" />
      <ellipse cx="20" cy="21" rx="12" ry="7.5" fill={colour} fillOpacity="0.6" />
    </Svg>
  );
}

export function ShadowThumb({ colour }: { colour: string }) {
  return (
    <Svg box="0 0 40 40">
      <SkinDisc cx={20} cy={20} r={17} />
      <ellipse cx="20" cy="17" rx="13" ry="8" fill={colour} fillOpacity="0.8" />
      <path d="M8 23 Q20 13 32 23 Q20 29 8 23 Z" fill="#fff" fillOpacity="0.9" />
      <circle cx="20" cy="22.5" r="4.6" fill={LIKENESS.eyes} />
      <path d="M8 23 Q20 13 32 23" stroke={LIKENESS.liner} strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** The real liner style, drawn over her left eye and cropped to it. */
export function LinerThumb({ id }: { id: keyof typeof LINER }) {
  const l = LINER[id];
  return (
    <Svg box="60 92 36 24">
      <rect x="60" y="92" width="36" height="24" fill={LIKENESS.skin} />
      <ellipse cx="82" cy="106" rx="6.2" ry="7.2" fill={LIKENESS.eyes} />
      <ellipse cx="82.4" cy="107" rx="3" ry="3.6" fill="#120A07" />
      <circle cx="84.6" cy="103" r="1.6" fill="#fff" />
      <g stroke={LIKENESS.liner} strokeLinecap="round" fill="none" opacity={l.opacity}>
        <path d="M72.5 103.5 Q82 96 91.5 101.5" strokeWidth={l.width} />
        {l.tail ? <path d={`M72.5 103.5 L${l.tail}`} strokeWidth={l.tailWidth} /> : null}
      </g>
      {l.wing ? <path d={l.wing} fill={LIKENESS.liner} /> : null}
    </Svg>
  );
}

export function SparkleThumb({ on }: { on: boolean }) {
  return (
    <Svg box="0 0 40 40">
      <SkinDisc cx={20} cy={20} r={17} />
      {on ? <path d={sparklePath(21, 18, 8)} fill="#FFFDF4" /> : <ellipse cx="20" cy="22" rx="10" ry="6" fill={LIKENESS.blush} fillOpacity="0.4" />}
    </Svg>
  );
}

export function SunglassesThumb({ on }: { on: boolean }) {
  return (
    <Svg box="0 0 40 40">
      <g opacity={on ? 1 : 0.35}>
        <ellipse cx="12" cy="21" rx="8" ry="5.4" fill="#1A1920" stroke="#3A3946" strokeWidth="1.4" />
        <ellipse cx="28" cy="21" rx="8" ry="5.4" fill="#1A1920" stroke="#3A3946" strokeWidth="1.4" />
        <path d="M19 19 Q20 17.6 21 19" stroke="#3A3946" strokeWidth="1.4" fill="none" />
        <path d="M7 19 Q10 17 14 17.6" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" fill="none" />
      </g>
    </Svg>
  );
}

export function EarringThumb({ id, gem }: { id: Exclude<EarringId, 'none'>; gem: string }) {
  const { Art } = EARRINGS[id];
  return (
    <Svg box="44 100 28 28">
      <ellipse cx="58" cy="107" rx="5" ry="8" fill={LIKENESS.skin} />
      <Art x={57.5} y={114} gem={gem} />
    </Svg>
  );
}

export function NecklaceThumb({ id, gem }: { id: Exclude<NecklaceId, 'none'>; gem: string }) {
  const { Art } = NECKLACES[id];
  return (
    <Svg box="84 142 32 32">
      <path d="M91 140 L91 160 Q100 170 109 160 L109 140 Z M80 158 L120 158 L126 176 L74 176 Z" fill={LIKENESS.skin} />
      <Art gem={gem} />
    </Svg>
  );
}

/** The hearts & diamonds print on a swatch of the gown's colour. */
export function PrintThumb({ base }: { base: string }) {
  return (
    <Svg box="0 0 40 40">
      <circle cx="20" cy="20" r="17" fill={base} />
      <path d={heartPath(13, 14, 3.4)} fill={HEART_RED} />
      <path d={diamondPath(26, 15, 4)} fill={DIAMOND} stroke={DIAMOND_EDGE} strokeWidth="0.6" />
      <path d={diamondPath(14, 27, 3.4)} fill={DIAMOND} stroke={DIAMOND_EDGE} strokeWidth="0.6" />
      <path d={heartPath(27, 27, 3.2)} fill={HEART_RED} />
    </Svg>
  );
}

/** A row of brilliants along a hem. */
export function DiamondHemThumb() {
  return (
    <Svg box="0 0 40 40">
      <path d="M4 22 Q20 30 36 22 L36 34 L4 34 Z" fill="currentColor" fillOpacity="0.18" />
      <Brilliant x={10} y={25} r={4} glint={false} />
      <Brilliant x={20} y={27.5} r={4.6} />
      <Brilliant x={30} y={25} r={4} glint={false} />
    </Svg>
  );
}

/** The cheek gem / heart beauty mark on a little disc of her skin. */
export function CheekThumb({ id }: { id: 'diamond-gem' | 'heart-mark' }) {
  return (
    <Svg box="0 0 40 40">
      <SkinDisc cx={20} cy={20} r={17} />
      {id === 'diamond-gem' ? <Brilliant x={22} y={18} r={6} /> : <path d={heartPath(21, 19, 5)} fill="#7A2238" />}
    </Svg>
  );
}
