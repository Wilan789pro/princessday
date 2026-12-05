import type { ReactElement } from 'react';
import { Glow } from '../../components/Glow';

/*
 * THE FLIGHT – eight landmarks, drawn here as original silhouettes (no photos,
 * no traced art). Each is drawn round x = 0 with the ground at y = 0, rising
 * into negative y. Silhouettes use the class fl-sil (its colour follows the
 * sky); the Thai temple stays golden. Mount Rushmore is a rock massif only –
 * no faces.
 */

export interface Landmark {
  id: string;
  caption: string;
  /** Half-width, for spacing and the panorama. */
  half: number;
  draw: () => ReactElement;
}

const rim = { style: { fill: 'none', stroke: 'var(--fl-rim)', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const } };

function Eiffel(): ReactElement {
  return (
    <g>
      <path className="fl-sil" d="M-62 0 C-42 -40 -24 -92 -15 -150 L-9 -200 L-4 -230 L-1 -246 L1 -246 L4 -230 L9 -200 L15 -150 C24 -92 42 -40 62 0 L40 0 C28 -24 14 -38 0 -42 C-14 -38 -28 -24 -40 0 Z" />
      <rect className="fl-sil" x="-34" y="-86" width="68" height="7" rx="1" />
      <rect className="fl-sil" x="-19" y="-156" width="38" height="6" rx="1" />
      <rect className="fl-sil" x="-1" y="-262" width="2" height="18" />
      <path {...rim} d="M-48 -30 L-22 -80 M48 -30 L22 -80 M-34 -79 L-14 -150 M34 -79 L14 -150 M-24 -60 L24 -60 M-12 -120 L12 -120 M-8 -190 L8 -190" opacity="0.5" />
      <path {...rim} d="M-40 0 C-28 -24 -14 -38 0 -42 C14 -38 28 -24 40 0" opacity="0.6" />
    </g>
  );
}

function Pisa(): ReactElement {
  const rings = [-28, -52, -76, -100, -124, -148];
  return (
    <g>
      <rect className="fl-sil" x="-34" y="-10" width="68" height="10" rx="2" />
      <g transform="rotate(5)">
        <rect className="fl-sil" x="-24" y="-176" width="48" height="168" rx="4" />
        <rect className="fl-sil" x="-17" y="-200" width="34" height="26" rx="4" />
        <path className="fl-sil" d="M-17 -200 Q0 -210 17 -200 Z" />
        {rings.map((y) => (
          <path key={y} {...rim} d={`M-24 ${y} H24`} opacity="0.55" />
        ))}
        {rings.map((y) => (
          <path key={`a${y}`} {...rim} d={`M-18 ${y - 3} v-14 a4 4 0 0 1 8 0 v14 M-4 ${y - 3} v-14 a4 4 0 0 1 8 0 v14 M10 ${y - 3} v-14 a4 4 0 0 1 8 0 v14`} opacity="0.35" />
        ))}
      </g>
    </g>
  );
}

function GreatWall(): ReactElement {
  const ridge = 'M-250 0 C-200 -40 -170 -90 -120 -96 C-80 -100 -60 -60 -20 -70 C20 -80 40 -130 90 -132 C140 -134 170 -70 210 -50 C230 -40 240 -20 250 0';
  return (
    <g>
      <path className="fl-sil fl-sil--far" d={`${ridge} Z`} />
      <path d={ridge} style={{ fill: 'none', stroke: 'var(--fl-sil)', strokeWidth: 12, strokeLinejoin: 'round' }} transform="translate(0 -6)" />
      <path d={ridge} style={{ fill: 'none', stroke: 'var(--fl-rim)', strokeWidth: 1.4, strokeDasharray: '4 5' }} transform="translate(0 -13)" opacity="0.7" />
      {[
        [-120, -102],
        [-20, -76],
        [90, -138],
        [205, -58],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <rect className="fl-sil" x="-11" y="-22" width="22" height="22" />
          <path className="fl-sil" d="M-13 -22 L-13 -27 L-8 -27 L-8 -24 L-3 -24 L-3 -27 L3 -27 L3 -24 L8 -24 L8 -27 L13 -27 L13 -22 Z" />
          <rect x="-3" y="-15" width="6" height="7" rx="3" style={{ fill: 'var(--fl-rim)' }} opacity="0.6" />
        </g>
      ))}
    </g>
  );
}

/** A golden Thai temple: tiered roofs with upswept finials and a tall golden spire. */
function ThaiTemple(): ReactElement {
  const roof = (y: number, w: number, h: number, key: string) => (
    <g key={key}>
      <path d={`M${-w} ${y} L0 ${y - h} L${w} ${y} Z`} fill="#b8455f" stroke="#e9b93a" strokeWidth="2.2" strokeLinejoin="round" />
      <path d={`M${-w} ${y} q-8 -2 -10 -12 M${w} ${y} q8 -2 10 -12`} fill="none" stroke="#f2c66d" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      <ellipse cx="0" cy="-90" rx="120" ry="100" fill="url(#fl-temple-glow)" />
      <rect x="-104" y="-14" width="208" height="14" fill="#d9a440" />
      <rect x="-90" y="-24" width="180" height="10" fill="#f2c66d" />
      <rect x="-70" y="-74" width="140" height="50" fill="#f6dc94" stroke="#d9a440" strokeWidth="1.5" />
      {[-48, -24, 0, 24, 48].map((x) => (
        <rect key={x} x={x - 5} y="-70" width="10" height="46" fill="#e9c46a" stroke="#c48d2a" strokeWidth="1" />
      ))}
      <path d="M-10 -24 v-26 a10 10 0 0 1 20 0 v26 Z" fill="#7b2d4a" />
      {roof(-74, 92, 40, 'r1')}
      {roof(-104, 66, 34, 'r2')}
      {roof(-130, 42, 28, 'r3')}
      <path d="M0 -158 L0 -186" stroke="#f2c66d" strokeWidth="3" strokeLinecap="round" />
      {/* the golden spire (chedi) beside it */}
      <g transform="translate(120 0)">
        <path d="M-34 0 L-28 -26 L28 -26 L34 0 Z" fill="#d9a440" />
        <path d="M-26 -26 C-26 -60 -12 -76 0 -80 C12 -76 26 -60 26 -26 Z" fill="#f2c66d" stroke="#c48d2a" strokeWidth="1.5" />
        {[-88, -100, -110, -118].map((y, i) => (
          <ellipse key={y} cx="0" cy={y} rx={9 - i * 1.8} ry="3.4" fill="#f6dc94" stroke="#c48d2a" strokeWidth="1" />
        ))}
        <path d="M-3 -120 L0 -168 L3 -120 Z" fill="#f2c66d" stroke="#c48d2a" strokeWidth="1" />
      </g>
    </g>
  );
}

/** A granite massif in the Black Hills: rock only, no faces. */
function Rushmore(): ReactElement {
  return (
    <g>
      <path className="fl-sil fl-sil--far" d="M-200 0 L-170 -70 L-140 -104 L-108 -98 L-80 -140 L-46 -150 L-14 -138 L16 -166 L54 -158 L88 -170 L118 -132 L150 -110 L172 -60 L200 0 Z" />
      <path {...rim} d="M-80 -140 L-74 -100 M-46 -150 L-42 -110 M16 -166 L12 -120 M54 -158 L58 -112 M88 -170 L84 -128" opacity="0.45" />
      {Array.from({ length: 12 }, (_, i) => -190 + i * 34).map((x, i) => (
        <path key={x} className="fl-sil" d={`M${x} 0 L${x + 8} ${-26 - (i % 3) * 8} L${x + 16} 0 Z`} />
      ))}
    </g>
  );
}

function Fuji(): ReactElement {
  return (
    <g>
      <path className="fl-sil fl-sil--far" d="M-230 0 C-130 -70 -56 -152 -28 -178 L28 -178 C56 -152 130 -70 230 0 Z" />
      <path d="M-28 -178 L28 -178 C42 -165 58 -148 72 -132 L54 -138 L42 -122 L28 -140 L12 -124 L-4 -142 L-20 -126 L-36 -140 L-54 -128 L-72 -132 C-58 -148 -42 -165 -28 -178 Z" style={{ fill: 'var(--fl-snow)' }} />
    </g>
  );
}

function Pyramids(): ReactElement {
  const pyr = (x: number, half: number, h: number, key: string) => (
    <g key={key} transform={`translate(${x} 0)`}>
      <path className="fl-sil" d={`M${-half} 0 L0 ${-h} L${half} 0 Z`} />
      <path d={`M0 ${-h} L${half} 0 L${half * 0.25} 0 Z`} style={{ fill: 'var(--fl-rim)' }} opacity="0.22" />
    </g>
  );
  return (
    <g>
      {pyr(-170, 80, 100, 'a')}
      {pyr(150, 52, 64, 'c')}
      {pyr(0, 122, 152, 'b')}
      <path className="fl-sil fl-sil--far" d="M-260 0 Q-180 -12 -100 -4 Q0 -14 120 -6 Q200 -12 260 0 Z" />
    </g>
  );
}

function Liberty(): ReactElement {
  return (
    <g>
      <path className="fl-sil" d="M-70 0 L-58 -18 L58 -18 L70 0 Z" />
      <path className="fl-sil" d="M-28 -18 L-22 -86 L22 -86 L28 -18 Z" />
      <rect className="fl-sil" x="-26" y="-92" width="52" height="7" />
      <path className="fl-sil" d="M-15 -92 C-17 -132 -13 -158 -9 -176 L9 -176 C13 -158 17 -132 15 -92 Z" />
      <circle className="fl-sil" cx="0" cy="-184" r="7.5" />
      <path className="fl-sil" d="M-9 -189 L-15 -199 L-5 -191 L-3 -203 L0 -191 L3 -203 L5 -191 L15 -199 L9 -189 Z" />
      <path className="fl-sil" d="M5 -172 L15 -222 L22 -220 L13 -170 Z" />
      <rect className="fl-sil" x="-20" y="-150" width="9" height="15" rx="1" transform="rotate(-12 -15 -142)" />
      <path d="M18 -224 C12 -232 16 -240 19 -246 C22 -240 27 -233 20 -224 Z" fill="#ffbf5c" />
      <Glow cx={19} cy={-234} r={16} colour="#ffcf7a" strength={0.6} />
      <path {...rim} d="M-22 -60 H22 M-22 -40 H22" opacity="0.4" />
    </g>
  );
}

export const LANDMARKS: readonly Landmark[] = [
  { id: 'eiffel', caption: 'Paris – the Eiffel Tower', half: 70, draw: Eiffel },
  { id: 'pisa', caption: 'Pisa – the Leaning Tower', half: 40, draw: Pisa },
  { id: 'great-wall', caption: 'China – the Great Wall', half: 250, draw: GreatWall },
  { id: 'thai-temple', caption: 'Thailand: twice already 💛', half: 160, draw: ThaiTemple },
  { id: 'rushmore', caption: 'South Dakota – Mount Rushmore', half: 200, draw: Rushmore },
  { id: 'fuji', caption: 'Japan – Mount Fuji', half: 230, draw: Fuji },
  { id: 'pyramids', caption: 'Egypt – the Pyramids of Giza', half: 260, draw: Pyramids },
  { id: 'liberty', caption: 'New York – the Statue of Liberty', half: 70, draw: Liberty },
];
