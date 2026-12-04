import type { ReactElement } from 'react';
import { sparklePath } from '../../avatar/parts';
import type { ExperienceId } from './passport';

/** Sky gradient ids are per card (prefix) so several cards can share a page. */
function Sky({ id, top, bottom }: { id: string; top: string; bottom: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="120" height="90" fill={`url(#${id})`} />
    </>
  );
}

const stars = (pts: [number, number][], r = 1.6, fill = '#fff3c4') => pts.map(([x, y], i) => <path key={i} d={sparklePath(x, y, r)} fill={fill} />);

const SCENES: Record<ExperienceId, (p: string) => ReactElement> = {
  aurora: (p) => (
    <>
      <Sky id={`${p}s`} top="#061430" bottom="#12345a" />
      {stars([[14, 12], [40, 8], [100, 14], [70, 6]])}
      <path d="M-4 44 Q30 10 60 34 T124 22" fill="none" stroke="#5fe3b0" strokeWidth="10" opacity="0.5" strokeLinecap="round" />
      <path d="M-4 52 Q34 24 66 44 T124 34" fill="none" stroke="#7ad7ff" strokeWidth="6" opacity="0.45" strokeLinecap="round" />
      <path d="M0 90 V70 L16 58 L30 70 L46 54 L64 72 L84 56 L102 70 L120 60 V90 Z" fill="#0c1f38" />
      <path d="M0 90 V78 Q60 70 120 80 V90 Z" fill="#e9f2fc" />
    </>
  ),
  balloons: (p) => (
    <>
      <Sky id={`${p}s`} top="#ffcf9a" bottom="#ffe9c7" />
      <circle cx="60" cy="74" r="16" fill="#fff3c4" />
      <path d="M0 90 V72 Q30 62 60 72 T120 68 V90 Z" fill="#c98a5a" />
      {[[30, 30, 12, '#e0475b'], [74, 22, 15, '#f2c66d'], [100, 44, 8, '#6f9be0'], [50, 52, 6, '#b79cf0']].map(([x, y, r, c]) => (
        <g key={`${x}`}>
          <path d={`M${+x - +r} ${y} a${r} ${r} 0 1 1 ${+r * 2} 0 Q${+x + +r * 0.6} ${+y + +r * 1.1} ${+x + +r * 0.25} ${+y + +r * 1.4} H${+x - +r * 0.25} Q${+x - +r * 0.6} ${+y + +r * 1.1} ${+x - +r} ${y} Z`} fill={c as string} />
          <path d={`M${x} ${+y - +r} V${+y + +r * 1.4}`} stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" />
          <rect x={+x - +r * 0.22} y={+y + +r * 1.6} width={+r * 0.44} height={+r * 0.4} fill="#6a4426" />
        </g>
      ))}
    </>
  ),
  blossoms: (p) => (
    <>
      <Sky id={`${p}s`} top="#cfe6ff" bottom="#fdeef4" />
      <path d="M0 90 V74 H120 V90 Z" fill="#d8c3a8" />
      <path d="M0 76 H120" stroke="#c4ab8a" strokeWidth="1" />
      {[[20, 60], [98, 56]].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} 76 V${y} M${x} ${y + 6} L${x - 8} ${y - 4} M${x} ${y + 4} L${x + 9} ${y - 6}`} stroke="#6a4a3a" strokeWidth="3" strokeLinecap="round" />
          {[[-12, -12, 14], [6, -16, 15], [14, -6, 11], [-4, -2, 12], [-16, 0, 9]].map(([dx, dy, r], i) => (
            <circle key={i} cx={x + dx} cy={y + dy} r={r} fill={i % 2 ? '#f9c6d8' : '#f4a6c0'} />
          ))}
        </g>
      ))}
      {[[50, 30], [62, 50], [70, 22], [44, 62], [80, 40]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.4" ry="1.4" fill="#f4a6c0" transform={`rotate(${i * 40} ${x} ${y})`} />
      ))}
    </>
  ),
  gondola: (p) => (
    <>
      <Sky id={`${p}s`} top="#5a3f78" bottom="#f4a67a" />
      <rect x="0" y="22" width="22" height="46" fill="#8a5a5a" />
      <rect x="98" y="16" width="22" height="52" fill="#7a4a58" />
      {[4, 12, 102, 110].map((x) => (
        <rect key={x} x={x} y="30" width="5" height="8" rx="2.5" fill="#ffd89a" />
      ))}
      <path d="M0 68 H120 V90 H0 Z" fill="#2a4a6a" />
      <path d="M10 76 h14 M40 82 h20 M80 76 h18" stroke="#f4c08a" strokeWidth="1.4" opacity="0.6" />
      <path d="M30 70 Q60 80 92 66 L96 60 L92 64 Q60 74 30 66 Z" fill="#1a1420" />
      <path d="M76 66 L82 44" stroke="#1a1420" strokeWidth="1.6" />
      <circle cx="74" cy="56" r="3" fill="#1a1420" />
      <path d="M71 59 h6 v8 h-6 Z" fill="#1a1420" />
    </>
  ),
  safari: (p) => (
    <>
      <Sky id={`${p}s`} top="#f28a4a" bottom="#ffd08a" />
      <circle cx="60" cy="58" r="20" fill="#fff0b8" />
      <path d="M0 90 V66 Q60 60 120 66 V90 Z" fill="#8a5a2a" />
      <path d="M90 66 V40 M74 42 Q90 30 106 42 Q90 38 74 42 Z" stroke="#2a1a10" strokeWidth="2.4" fill="#2a1a10" />
      <g fill="#2a1a10" stroke="#2a1a10" strokeLinecap="round">
        <ellipse cx="28" cy="54" rx="9" ry="4.5" stroke="none" />
        <path d="M21 55 V66 M25 56 V66 M31 56 V66 M35 55 V66" strokeWidth="1.8" />
        <path d="M34 52 L42 34" strokeWidth="3.4" />
        <path d="M40 33 Q44 30 47 33 L46 35 Q43 35 41 36 Z" />
        <path d="M41 32 V29 M43 31 V28" strokeWidth="1" />
        <path d="M19 54 L16 60" strokeWidth="1" />
      </g>
    </>
  ),
  reef: (p) => (
    <>
      <Sky id={`${p}s`} top="#3fc6d6" bottom="#0e5a8a" />
      <path d="M0 18 Q30 12 60 18 T120 16" fill="none" stroke="#bff3ff" strokeWidth="1.4" opacity="0.6" />
      <path d="M0 90 V76 Q30 70 60 78 T120 74 V90 Z" fill="#e8d6a8" />
      <path d="M18 78 V60 M18 68 L10 58 M18 64 L26 52" stroke="#f47a8a" strokeWidth="4" strokeLinecap="round" />
      <path d="M90 78 Q86 62 96 56 Q100 66 94 78 Z" fill="#b79cf0" />
      <circle cx="104" cy="74" r="6" fill="#f2c66d" />
      {[[50, 40, '#ffb05a'], [72, 52, '#ffe066']].map(([x, y, c]) => (
        <g key={`${x}`} transform={`translate(${x} ${y})`}>
          <ellipse rx="7" ry="4" fill={c as string} />
          <path d="M6 0 L11 -4 V4 Z" fill={c as string} />
          <circle cx="-3.6" cy="-1" r="1" fill="#1a1a2a" />
        </g>
      ))}
      {[[40, 30], [44, 22], [38, 14]].map(([x, y]) => (
        <circle key={y} cx={x} cy={y} r="1.8" fill="none" stroke="#e9fbff" strokeWidth="0.8" />
      ))}
    </>
  ),
  desert: (p) => (
    <>
      <Sky id={`${p}s`} top="#0a1230" bottom="#3a2a5a" />
      {stars([[12, 10], [30, 24], [52, 8], [74, 18], [96, 8], [108, 28], [62, 34], [20, 40]], 1.5)}
      <path d="M0 90 V64 Q30 52 60 62 Q86 70 120 56 V90 Z" fill="#c98a4a" />
      <path d="M0 90 V74 Q40 66 80 76 Q100 80 120 72 V90 Z" fill="#a8683a" />
      <path d="M86 70 L92 58 L98 70 Z" fill="#f2e2c4" />
      <path d="M92 58 V70" stroke="#c9a87a" strokeWidth="0.8" />
      <circle cx="80" cy="72" r="2" fill="#ffb05a" />
    </>
  ),
  cabin: (p) => (
    <>
      <Sky id={`${p}s`} top="#1a2a4a" bottom="#5a6a8a" />
      {[[10, 14], [30, 30], [50, 10], [88, 22], [108, 8], [70, 34], [100, 40]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="#fff" />
      ))}
      <path d="M0 90 V70 Q60 62 120 70 V90 Z" fill="#eef4fb" />
      <path d="M14 70 L24 40 L34 70 Z M96 72 L106 46 L116 72 Z" fill="#2a4a3a" />
      <path d="M44 72 V52 H80 V72 Z" fill="#7a4a2a" />
      <path d="M40 54 L62 36 L84 54 Z" fill="#eef4fb" />
      <rect x="50" y="58" width="10" height="9" fill="#ffcf7a" />
      <rect x="66" y="58" width="8" height="14" fill="#4a2a1a" />
      <path d="M74 40 V30 h5 v12" fill="#5a3a2a" />
      <path d="M77 28 q-3 -5 1 -9 q3 -4 0 -8" stroke="#dfe6f0" strokeWidth="1.4" fill="none" opacity="0.7" />
    </>
  ),
  lavender: (p) => (
    <>
      <Sky id={`${p}s`} top="#ffd8b0" bottom="#fff3e0" />
      <circle cx="94" cy="30" r="10" fill="#fff8e0" />
      <path d="M0 50 Q60 42 120 50 V90 H0 Z" fill="#9a7ad0" />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${60 + (i - 3) * 4} 50 L${60 + (i - 3) * 26} 90`} stroke="#6a4aa8" strokeWidth={2 + i * 0.3} opacity="0.7" />
      ))}
      <path d="M14 50 a6 6 0 0 1 12 0 Z" fill="#4a6a3a" />
    </>
  ),
  villa: (p) => (
    <>
      <Sky id={`${p}s`} top="#7ad7ff" bottom="#dff6ff" />
      <path d="M0 52 H120 V90 H0 Z" fill="#2ec2c2" />
      <path d="M0 64 H120" stroke="#7fe6e0" strokeWidth="1.2" opacity="0.7" />
      <path d="M10 78 h18 M60 72 h22 M90 82 h16" stroke="#e9fbff" strokeWidth="1.2" opacity="0.7" />
      <path d="M30 56 V44 H64 V56 Z" fill="#f2e2c4" />
      <path d="M26 46 L47 32 L68 46 Z" fill="#b8864a" />
      <path d="M34 56 V64 M44 56 V64 M54 56 V64 M62 56 V64" stroke="#8a6a3c" strokeWidth="1.6" />
      <path d="M64 52 H100 V54 H64 Z" fill="#c9a87a" />
      <circle cx="100" cy="18" r="7" fill="#fff6c4" />
    </>
  ),
  train: (p) => (
    <>
      <Sky id={`${p}s`} top="#9ad0ff" bottom="#e6f4ff" />
      <path d="M0 60 L20 26 L36 46 L56 16 L80 50 L96 30 L120 58 V90 H0 Z" fill="#7a8ab0" />
      <path d="M50 26 L56 16 L62 26 Z M16 32 L20 26 L24 32 Z" fill="#fff" />
      <path d="M0 90 V64 Q60 56 120 64 V90 Z" fill="#5a9a5a" />
      <path d="M0 70 Q60 62 120 70" stroke="#6a4a3a" strokeWidth="2" fill="none" />
      {[16, 40, 64].map((x, i) => (
        <g key={x}>
          <rect x={x} y={58 - i} width="22" height="10" rx="2" fill={i === 0 ? '#c8283e' : '#2a4a8a'} />
          <rect x={x + 3} y={60 - i} width="5" height="4" fill="#fff3c4" />
          <rect x={x + 12} y={60 - i} width="5" height="4" fill="#fff3c4" />
        </g>
      ))}
    </>
  ),
  whales: (p) => (
    <>
      <Sky id={`${p}s`} top="#bfe4ff" bottom="#eaf6ff" />
      <path d="M0 58 H120 V90 H0 Z" fill="#2a6a9a" />
      <path d="M44 60 Q48 30 70 26 Q84 24 88 34 L96 26 L94 38 L104 40 L92 44 Q86 56 70 60 Z" fill="#30455e" />
      <path d="M62 40 Q72 44 84 40" stroke="#dfe8f0" strokeWidth="1.4" fill="none" />
      <circle cx="80" cy="32" r="1.4" fill="#fff" />
      <path d="M34 60 q6 -8 12 0 M98 60 q4 -6 8 0" stroke="#e9fbff" strokeWidth="1.6" fill="none" />
      <path d="M6 72 h20 M70 78 h24" stroke="#9fd0f0" strokeWidth="1.2" opacity="0.7" />
    </>
  ),
  summit: (p) => (
    <>
      <Sky id={`${p}s`} top="#ff9a7a" bottom="#ffe0b0" />
      <circle cx="60" cy="46" r="12" fill="#fff3c4" />
      <path d="M0 58 Q20 50 40 58 T80 56 T120 58 V90 H0 Z" fill="#fff" opacity="0.9" />
      <path d="M0 66 Q30 58 60 66 T120 64 V90 H0 Z" fill="#f4e8f4" />
      <path d="M24 90 L52 58 L62 66 L74 54 L104 90 Z" fill="#5a4a6a" />
      <path d="M74 54 L72 44 M72 44 h8 l-2 3 l2 3 h-8" stroke="#c8283e" strokeWidth="1.4" fill="#c8283e" />
    </>
  ),
  cafe: (p) => (
    <>
      <Sky id={`${p}s`} top="#ffe4c4" bottom="#fff6e8" />
      <rect x="0" y="6" width="56" height="62" fill="#e8b48a" />
      <rect x="64" y="0" width="56" height="68" fill="#d8a0a8" />
      {[8, 30, 72, 96].map((x) => (
        <rect key={x} x={x} y="16" width="14" height="18" rx="7" fill="#fff3c4" stroke="#8a5a3a" strokeWidth="1" />
      ))}
      <path d="M0 40 H56 L50 48 H6 Z" fill="#2a6a5a" />
      <path d="M0 68 H120 V90 H0 Z" fill="#a89a8a" />
      {[[10, 76], [30, 82], [50, 74], [70, 84], [92, 76], [110, 84]].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="8" ry="3" fill="#8a7a6a" />
      ))}
      <ellipse cx="88" cy="62" rx="14" ry="3" fill="#fff" />
      <path d="M88 62 V74" stroke="#3a2a2a" strokeWidth="1.6" />
      <path d="M82 58 h7 v4 h-7 Z" fill="#fff" stroke="#8a5a3a" strokeWidth="0.8" />
      <path d="M84 56 q-1 -3 1 -5" stroke="#fff" strokeWidth="0.8" fill="none" />
      <circle cx="96" cy="59" r="3" fill="#e0a04a" />
    </>
  ),
  waterfall: (p) => (
    <>
      <Sky id={`${p}s`} top="#a8e6c0" bottom="#e8fff0" />
      <path d="M0 0 H40 L46 60 H0 Z M80 0 H120 V60 H74 Z" fill="#4a7a5a" />
      <path d="M40 0 H80 L74 62 H46 Z" fill="#cfefff" />
      <path d="M50 4 V58 M60 2 V60 M70 4 V58" stroke="#fff" strokeWidth="2" opacity="0.8" />
      <path d="M0 60 Q60 54 120 60 V90 H0 Z" fill="#3fa8c8" />
      <path d="M44 62 q16 -6 32 0" stroke="#fff" strokeWidth="2" fill="none" />
      <path d="M10 20 q6 -6 12 0 q-6 4 -12 0 Z M96 30 q6 -6 12 0 q-6 4 -12 0 Z" fill="#7ac08a" />
    </>
  ),
  fireflies: (p) => (
    <>
      <Sky id={`${p}s`} top="#0a1a2a" bottom="#1a3a3a" />
      {[[8, 90, 30], [26, 90, 20], [96, 90, 26], [112, 90, 14]].map(([x, b, t]) => (
        <path key={x} d={`M${x - 10} ${b} L${x} ${t} L${x + 10} ${b} Z`} fill="#10281f" />
      ))}
      <path d="M0 90 V80 Q60 74 120 80 V90 Z" fill="#0c1f18" />
      {[[40, 40], [56, 56], [70, 30], [82, 60], [48, 70], [64, 46], [90, 44], [34, 58]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="4.5" fill="#e8ff8a" opacity="0.25" />
          <circle cx={x} cy={y} r="1.6" fill="#f4ffb0" />
        </g>
      ))}
    </>
  ),
};

/** A small original illustration of one dream experience (viewBox 0 0 120 90). */
export function ExperienceArt({ id, prefix = 'xp' }: { id: ExperienceId; prefix?: string }) {
  return (
    <svg viewBox="0 0 120 90" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      {SCENES[id](`${prefix}-${id}-`)}
    </svg>
  );
}
