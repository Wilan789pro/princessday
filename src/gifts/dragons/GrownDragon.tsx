import { useId, type ReactElement, type ReactNode } from 'react';
import { sparklePath } from '../../avatar/parts';
import { BELLY_COLOURS, BODY_COLOURS, type DragonLook, type EyeId, type HornId, type PatternId } from './dragon';
import './dragonArt.css';

/*
 * HER GROWN DRAGON – an original, majestic design, drawn in SVG from her
 * choices (scale colour, belly, horns, eyes, pattern; her wing style shows in
 * the membrane and its trim). Side view, facing right. Two poses:
 *   stand – seated tall, wings raised (viewBox 0 0 400 300)
 *   fly   – wings spread, a saddle on the back for her (viewBox 0 0 420 260);
 *           SEAT is where a rider sits.
 * No franchise look: a long-necked, round-cheeked, gem-eyed dragon with a
 * pearl-plated chest and a fan tail.
 */

const INK = '#22172f';
const GOLD = '#f2c66d';
const GOLD_DEEP = '#a7761f';
const HORN = '#fbe7c6';
const HORN_SHADE = '#c9a27a';

function useUid(): string {
  return useId().replace(/[^a-zA-Z0-9]/g, '');
}

/* ------------------------------------------------------------ the head (own frame: skull at 0,0, snout to the right) */

function Horns({ kind, shade }: { kind: HornId; shade: string }): ReactElement {
  const horn = (d: string, key: string, fill = HORN) => <path key={key} d={d} fill={fill} stroke={HORN_SHADE} strokeWidth="1.8" strokeLinejoin="round" />;
  const ridges = (d: string) => <path d={d} fill="none" stroke={HORN_SHADE} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />;
  switch (kind) {
    case 'unicorn':
      return (
        <g>
          {horn('M-14 -22 C-24 -32 -36 -36 -46 -34 C-36 -28 -28 -22 -22 -12 Z', 'b', '#f3dcb8')}
          {horn('M8 -26 C14 -44 24 -62 36 -76 C30 -58 26 -42 22 -22 Z', 'u')}
          {ridges('M12 -34 L22 -37 M16 -46 L26 -49 M21 -57 L29 -60 M26 -67 L32 -69')}
        </g>
      );
    case 'crown':
      return (
        <g>
          {horn('M-10 -22 C-28 -36 -50 -42 -66 -38 C-50 -32 -34 -22 -20 -8 Z', 'l', '#f3dcb8')}
          <path d="M-14 -24 L-18 -48 L-6 -36 L4 -56 L13 -36 L26 -46 L22 -22 Z" fill={GOLD} stroke={GOLD_DEEP} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="4" cy="-31" r="3.4" fill="#f4a6c0" stroke="#fff" strokeWidth="0.8" />
          {[
            [-18, -49],
            [4, -57],
            [26, -47],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.4" fill="#fff3c4" />
          ))}
        </g>
      );
    case 'nubs':
      return (
        <g>
          {horn('M-14 -22 C-26 -36 -40 -42 -50 -38 C-40 -32 -30 -24 -24 -12 Z', 'b', '#f3dcb8')}
          {horn('M-2 -26 C-12 -42 -28 -50 -40 -46 C-28 -40 -18 -30 -12 -14 Z', 'f')}
          {ridges('M-16 -36 L-12 -30 M-26 -42 L-22 -38')}
        </g>
      );
    default: // swept
      return (
        <g>
          {horn('M-16 -20 C-36 -36 -62 -44 -84 -40 C-62 -32 -42 -22 -26 -8 Z', 'b', '#f3dcb8')}
          {horn('M-4 -26 C-24 -46 -52 -58 -80 -56 C-56 -46 -36 -32 -18 -12 Z', 'f')}
          {ridges('M-24 -40 L-20 -34 M-38 -48 L-34 -43 M-54 -53 L-50 -49')}
          <path d="M-4 -26 C-24 -46 -52 -58 -80 -56" fill="none" stroke={shade} strokeOpacity="0.15" strokeWidth="1" />
        </g>
      );
  }
}

function GrownEye({ kind, shade }: { kind: EyeId; shade: string }): ReactElement {
  if (kind === 'happy')
    return (
      <g>
        <path d="M-8 1 Q0 -8 8 1" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-9 -9 Q0 -14 10 -9" fill="none" stroke={shade} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      </g>
    );
  return (
    <g>
      <ellipse cx="0" cy="0" rx="8.5" ry="8" fill="#fffaf0" stroke={shade} strokeWidth="1.4" />
      <circle cx="1.5" cy="0.5" r="6.4" fill={GOLD} />
      <ellipse cx="1.5" cy="0.5" rx="2.2" ry="5.4" fill={INK} />
      {kind === 'starry' ? <path d={sparklePath(-1, -2.5, 3.6)} fill="#fff" /> : <circle cx="-1" cy="-2.6" r="2.3" fill="#fff" />}
      <circle cx="4" cy="3.4" r="1.1" fill="#fff" opacity="0.9" />
      <path d="M-10 -9 Q0 -15 11 -8" fill="none" stroke={shade} strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

function Head({ look, uid }: { look: DragonLook; uid: string }): ReactElement {
  const c = BODY_COLOURS[look.body];
  const belly = BELLY_COLOURS[look.belly];
  return (
    <g>
      {/* frill behind the cheek, in her belly colour */}
      <path d="M-14 4 L-44 -8 L-34 6 L-50 14 L-34 18 L-44 30 L-12 22 Z" fill={belly} stroke={c.shade} strokeWidth="1.8" strokeLinejoin="round" />
      <Horns kind={look.horns} shade={c.shade} />
      <path d="M-24 -10 C-18 -32 12 -38 32 -24 C44 -16 58 -6 66 6 C69 14 64 22 54 24 L18 30 C0 32 -18 24 -24 10 Z" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.2" strokeLinejoin="round" />
      {/* jaw and chin in her belly colour */}
      <path d="M2 22 C16 22 36 20 56 18 C60 22 56 26 50 26 L18 31 C10 31 4 28 2 22 Z" fill={belly} opacity="0.95" />
      <path d="M8 22 C24 21 42 20 60 16" fill="none" stroke={c.shade} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M30 21 L32 26 L35 21" fill="#fffaf0" stroke={c.shade} strokeWidth="0.8" strokeLinejoin="round" />
      <ellipse cx="58" cy="5" rx="2.6" ry="1.6" fill={c.shade} transform="rotate(-20 58 5)" />
      <ellipse cx="6" cy="10" rx="9" ry="4.6" fill="#ff8fa8" opacity="0.35" />
      <Pattern kind={look.pattern} shade={c.shade} spots={[[-6, -18, 2.8], [8, -24, 2.2], [40, -6, 2]]} stars={[[-8, -16, 3.4], [44, -4, 2.6]]} stripes="M-10 -24 Q-6 -16 -10 -8 M2 -30 Q6 -22 2 -14" />
      <g transform="translate(20 -6)">
        <GrownEye kind={look.eyes} shade={c.shade} />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------ pattern, spikes, wings */

type Dot = [number, number, number];

function Pattern({ kind, shade, spots, stars, stripes }: { kind: PatternId; shade: string; spots: Dot[]; stars: Dot[]; stripes: string }): ReactElement | null {
  if (kind === 'none') return null;
  if (kind === 'spots') return <g fill={shade} opacity="0.38">{spots.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} />)}</g>;
  if (kind === 'stars') return <g fill="#fff" opacity="0.85">{stars.map(([x, y, r]) => <path key={`${x},${y}`} d={sparklePath(x, y, r)} />)}</g>;
  return <path d={stripes} fill="none" stroke={shade} strokeWidth="4.5" strokeLinecap="round" opacity="0.38" />;
}

/** Little dorsal spikes: [x, y, angle°, size]. */
function Spikes({ list, fill, stroke }: { list: [number, number, number, number][]; fill: string; stroke: string }): ReactElement {
  return (
    <g fill={fill} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round">
      {list.map(([x, y, a, s]) => (
        <path key={`${x},${y}`} d={`M${-s * 0.7} 0 L0 ${-s * 1.5} L${s * 0.7} 0 Z`} transform={`translate(${x} ${y}) rotate(${a})`} />
      ))}
    </g>
  );
}

/**
 * A great wing in its own frame: shoulder at 0,0, raised up and back (to the
 * left). Her wing choice: classic = bat-like membrane, feathered = layered
 * feather tips, fairy = rounded translucent petals.
 */
function GreatWing({ kind, base, shade, light, belly, far = false }: { kind: DragonLook['wings']; base: string; shade: string; light: string; belly: string; far?: boolean }): ReactElement {
  const bone = far ? shade : shade;
  if (kind === 'feathered') {
    const feathers = [
      'M-6 -4 C-30 -40 -70 -96 -96 -120 C-92 -108 -88 -96 -88 -84 Z',
      'M-6 -2 C-40 -30 -96 -70 -128 -84 C-120 -74 -114 -64 -112 -52 Z',
      'M-6 0 C-46 -16 -108 -36 -140 -40 C-130 -32 -124 -24 -122 -12 Z',
      'M-4 2 C-44 -2 -104 0 -134 6 C-124 12 -116 18 -112 28 Z',
      'M-2 4 C-38 12 -90 30 -114 44 C-102 46 -92 50 -86 58 Z',
    ];
    return (
      <g>
        {feathers.map((d, i) => (
          <path key={i} d={d} fill={i % 2 ? light : base} stroke={shade} strokeWidth="2" strokeLinejoin="round" opacity={far ? 0.9 : 1} />
        ))}
        <path d="M-4 0 C-30 -40 -64 -90 -96 -120" fill="none" stroke={bone} strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'fairy') {
    return (
      <g opacity={far ? 0.75 : 0.92}>
        <path d="M0 0 C-10 -70 -70 -140 -124 -112 C-160 -92 -100 -30 0 0 Z" fill={belly} stroke={shade} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M0 6 C-50 -6 -128 -8 -138 28 C-146 58 -60 50 0 6 Z" fill={light} stroke={shade} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M-8 -6 C-30 -50 -70 -96 -112 -110 M-10 4 C-50 0 -100 8 -130 26" fill="none" stroke={shade} strokeWidth="1.4" opacity="0.6" />
        <circle cx="-96" cy="-84" r="6" fill={base} opacity="0.6" />
        <circle cx="-108" cy="24" r="5" fill={base} opacity="0.55" />
        <path d={sparklePath(-64, -70, 6)} fill="#fff" opacity="0.8" />
      </g>
    );
  }
  // classic: arm bone up to a wrist, four finger bones, scalloped membrane
  const wrist: [number, number] = [-56, -118];
  const tips: [number, number][] = [
    [-150, -128],
    [-170, -64],
    [-150, -8],
    [-104, 30],
  ];
  const scallops: [number, number][] = [
    [-140, -92],
    [-140, -36],
    [-118, 4],
    [-50, 22],
  ];
  const membrane = `M0 0 L${wrist.join(' ')} ${tips.map((t, i) => `L${t.join(' ')} Q${scallops[i].join(' ')} ${i + 1 < tips.length ? `${(tips[i][0] + tips[i + 1][0]) / 2 + 30} ${(tips[i][1] + tips[i + 1][1]) / 2 + 10}` : '0 8'}`).join(' ')} Z`;
  return (
    <g>
      <path d={membrane} fill={light} fillOpacity={far ? 0.8 : 0.92} stroke={shade} strokeWidth="2.2" strokeLinejoin="round" />
      <path d={`M0 0 L${wrist.join(' ')}`} fill="none" stroke={base} strokeWidth="9" strokeLinecap="round" />
      <path d={`M0 0 L${wrist.join(' ')}`} fill="none" stroke={bone} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      {tips.map((t) => (
        <path key={t.join()} d={`M${wrist.join(' ')} L${t.join(' ')}`} fill="none" stroke={bone} strokeWidth="3" strokeLinecap="round" />
      ))}
      <path d={`M${wrist[0] - 3} ${wrist[1] - 2} l-6 -10 l9 4 Z`} fill={HORN} stroke={HORN_SHADE} strokeWidth="1" />
    </g>
  );
}

/* ------------------------------------------------------------ the grown dragon */

export interface GrownDragonProps {
  look: DragonLook;
  pose?: 'stand' | 'fly';
  live?: boolean;
  className?: string;
  label?: string;
  /** Drawn in the dragon's own coordinates (e.g. a rider at SEAT, a flame at MOUTH). */
  children?: ReactNode;
  width?: number | string;
  /** Needed when nested inside another svg (otherwise it takes the parent's full height). */
  height?: number | string;
  x?: number;
  y?: number;
}

/** Where the mouth is, per pose (for flames), and where a rider sits when flying. */
export const MOUTH = { stand: [352, 86] as const, fly: [404, 92] as const };
export const SEAT = [262, 100] as const;

export function GrownDragon({ look, pose = 'stand', live = false, className, label, children, width, height, x, y }: GrownDragonProps) {
  const uid = useUid();
  const c = BODY_COLOURS[look.body];
  const belly = BELLY_COLOURS[look.belly];
  const fly = pose === 'fly';
  const grad = (
    <defs>
      <linearGradient id={`${uid}g`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={c.light} />
        <stop offset="0.45" stopColor={c.base} />
        <stop offset="1" stopColor={c.shade} stopOpacity="0.95" />
      </linearGradient>
      <linearGradient id={`${uid}p`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={belly} />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0.9" />
      </linearGradient>
    </defs>
  );
  const common = {
    className: `gd gd--${pose} ${live ? 'gd--live' : ''} ${className ?? ''}`,
    role: label ? 'img' : undefined,
    'aria-label': label,
    'aria-hidden': label ? undefined : true,
    focusable: 'false' as const,
    overflow: 'visible',
    width,
    height,
    x,
    y,
  };

  if (fly) {
    return (
      <svg viewBox="0 0 420 260" {...common}>
        {grad}
        {/* far wing, raised */}
        <g transform="translate(232 120) rotate(28)">
          <g className="gd-wing gd-wing--far">
            <GreatWing kind={look.wings} base={c.shade} shade={c.shade} light={c.base} belly={belly} far />
          </g>
        </g>
        {/* tail streaming back */}
        <g className="gd-tail">
          <path d="M140 140 C100 150 70 170 40 160 C20 154 12 140 2 146" fill="none" stroke={c.shade} strokeWidth="22" strokeLinecap="round" />
          <path d="M140 140 C100 150 70 170 40 160 C20 154 12 140 2 146" fill="none" stroke={c.base} strokeWidth="17" strokeLinecap="round" />
          <path d="M0 0 C-6 -20 6 -34 22 -34 C20 -20 14 -8 0 0 Z M0 0 C-18 -10 -32 -2 -34 12 C-20 14 -8 10 0 0 Z" fill={c.shade} stroke={c.shade} strokeWidth="1.5" strokeLinejoin="round" transform="translate(4 146) rotate(-100)" />
          <Spikes list={[[110, 141, -10, 6], [84, 150, -20, 5.5], [60, 157, 0, 5], [36, 156, 15, 4.5]]} fill={c.light} stroke={c.shade} />
        </g>
        {/* hind leg tucked */}
        <path d="M150 150 C140 166 146 182 162 184 C176 186 186 178 180 168 Z" fill={c.base} stroke={c.shade} strokeWidth="2" />
        <path d="M156 184 l-6 6 M164 186 l-3 7 M172 185 l1 7" stroke={HORN_SHADE} strokeWidth="2.4" strokeLinecap="round" />
        {/* body */}
        <path d="M128 132 C150 104 232 98 282 110 C312 118 318 140 296 152 C250 172 170 170 134 156 C122 150 120 140 128 132 Z" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.4" />
        <path d="M150 158 C200 172 260 168 296 150 C290 160 270 168 240 172 C200 176 166 170 150 158 Z" fill={`url(#${uid}p)`} />
        <path d="M180 166 l2 -8 M206 169 l1 -9 M232 169 l0 -9 M258 165 l-1 -9" stroke={c.shade} strokeWidth="1.4" opacity="0.35" strokeLinecap="round" />
        <Pattern kind={look.pattern} shade={c.shade} spots={[[170, 124, 6], [200, 136, 5], [250, 128, 5.5], [282, 136, 4]]} stars={[[172, 126, 6], [252, 128, 5], [210, 140, 4]]} stripes="M168 108 Q174 124 168 138 M196 104 Q202 120 196 136 M262 108 Q256 124 262 140" />
        <Spikes list={[[160, 112, -20, 6], [184, 104, -8, 6.5], [270, 106, 12, 6]]} fill={c.light} stroke={c.shade} />
        {/* front leg tucked */}
        <path d="M270 150 C266 168 276 182 292 180 C302 178 304 168 296 160 Z" fill={c.base} stroke={c.shade} strokeWidth="2" />
        {/* neck reaching forward */}
        <path d="M282 112 C312 100 338 84 360 82 L372 104 C352 110 330 126 300 150 Z" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M300 148 C326 128 348 112 370 104 L366 112 C346 120 326 136 306 152 Z" fill={`url(#${uid}p)`} />
        <Spikes list={[[296, 104, 20, 5.5], [318, 94, 30, 5], [340, 85, 40, 4.5]]} fill={c.light} stroke={c.shade} />
        <g className="gd-head" transform="translate(360 92) rotate(4)">
          <Head look={look} uid={uid} />
        </g>
        {/* saddle at the base of the neck, ahead of the wings: a gold-trimmed blanket */}
        <path d="M236 104 C252 94 280 94 292 102 L296 128 C276 138 250 138 232 128 Z" fill="#7b2d4a" stroke={GOLD} strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M238 124 C256 130 276 130 294 122" fill="none" stroke={GOLD} strokeWidth="1.6" strokeDasharray="2 4" />
        {children}
        {/* near wing, raised high behind her (it beats when live) */}
        <g transform="translate(214 118)">
          <g className="gd-wing gd-wing--near">
            <GreatWing kind={look.wings} base={c.base} shade={c.shade} light={c.light} belly={belly} />
          </g>
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 400 300" {...common}>
      {grad}
      {/* far wing */}
      <g transform="translate(222 140) rotate(6)">
        <g className="gd-wing gd-wing--far">
          <GreatWing kind={look.wings} base={c.shade} shade={c.shade} light={c.base} belly={belly} far />
        </g>
      </g>
      {/* tail curling round the front */}
      <g className="gd-tail">
        <path d="M150 236 C110 262 60 270 36 252 C20 240 24 222 40 220" fill="none" stroke={c.shade} strokeWidth="24" strokeLinecap="round" />
        <path d="M150 236 C110 262 60 270 36 252 C20 240 24 222 40 220" fill="none" stroke={c.base} strokeWidth="18" strokeLinecap="round" />
        <path d="M0 0 C-6 -20 6 -34 22 -34 C20 -20 14 -8 0 0 Z M0 0 C-18 -10 -32 -2 -34 12 C-20 14 -8 10 0 0 Z" fill={c.shade} stroke={c.shade} strokeWidth="1.5" strokeLinejoin="round" transform="translate(40 221) rotate(-10)" />
        <Spikes list={[[118, 250, 160, 6], [86, 260, 175, 5.5], [56, 260, 200, 5]]} fill={c.light} stroke={c.shade} />
      </g>
      {/* hind leg */}
      <ellipse cx="168" cy="222" rx="40" ry="32" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.4" />
      <path d="M160 248 C164 262 178 270 196 268 L198 278 L160 278 C150 270 150 256 160 248 Z" fill={c.base} stroke={c.shade} strokeWidth="2" />
      <path d="M166 278 l-4 6 M178 278 l-1 7 M190 278 l3 6" stroke={HORN_SHADE} strokeWidth="2.6" strokeLinecap="round" />
      {/* body */}
      <path d="M140 236 C118 204 138 152 188 140 C224 132 256 150 264 180 C270 212 252 248 208 254 C178 258 152 254 140 236 Z" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.4" />
      <Pattern kind={look.pattern} shade={c.shade} spots={[[160, 186, 6], [184, 164, 5], [150, 216, 5], [190, 214, 4.5]]} stars={[[166, 182, 6], [190, 210, 4.6], [150, 214, 4]]} stripes="M158 160 Q170 172 166 188 M146 190 Q160 200 156 214 M180 150 Q190 162 188 176" />
      {/* chest plates, pearl in her belly colour */}
      <path d="M232 150 C254 160 268 188 262 216 C256 240 236 252 214 254 C232 234 240 196 232 150 Z" fill={`url(#${uid}p)`} stroke={c.shade} strokeWidth="1.4" strokeOpacity="0.4" />
      <path d="M240 170 l18 -4 M244 190 l20 -2 M244 210 l19 1 M238 230 l16 4" stroke={c.shade} strokeWidth="1.4" opacity="0.35" strokeLinecap="round" />
      <Spikes list={[[150, 166, -40, 6], [168, 148, -24, 6.5], [192, 140, -8, 6.5]]} fill={c.light} stroke={c.shade} />
      {/* front leg */}
      <path d="M222 204 C216 232 220 256 228 270 L268 272 C268 260 258 254 250 252 C254 236 258 220 254 204 Z" fill={c.base} stroke={c.shade} strokeWidth="2" strokeLinejoin="round" />
      <path d="M236 272 l-2 6 M248 273 l0 7 M260 272 l3 6" stroke={HORN_SHADE} strokeWidth="2.6" strokeLinecap="round" />
      {/* neck rising in an S */}
      <path d="M206 150 C214 112 238 86 266 70 L298 92 C276 106 262 136 264 180 C254 162 236 150 206 150 Z" fill={`url(#${uid}g)`} stroke={c.shade} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M264 178 C260 140 274 110 296 94 L302 100 C284 116 274 142 270 186 Z" fill={`url(#${uid}p)`} />
      <path d="M268 160 l9 1 M270 140 l9 3 M276 122 l8 4 M284 106 l8 4" stroke={c.shade} strokeWidth="1.3" opacity="0.35" strokeLinecap="round" />
      <Spikes list={[[214, 124, -30, 6], [228, 102, -36, 5.5], [246, 84, -44, 5]]} fill={c.light} stroke={c.shade} />
      <g className="gd-head" transform="translate(286 76) rotate(6)">
        <Head look={look} uid={uid} />
      </g>
      {/* near wing, raised behind the shoulder */}
      <g transform="translate(206 150) rotate(-4)">
        <g className="gd-wing gd-wing--near">
          <GreatWing kind={look.wings} base={c.base} shade={c.shade} light={c.light} belly={belly} />
        </g>
      </g>
      {children}
    </svg>
  );
}
