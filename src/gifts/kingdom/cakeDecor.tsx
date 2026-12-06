import { DIAMOND, DIAMOND_EDGE, HEART_RED, diamondPath, heartPath } from '../../avatar/gems';
import { sparklePath } from '../../avatar/parts';

/*
 * The cake's decorations (original SVG art, in the cake's own coordinates):
 *   – a gold glittered "25" topper on two little picks, on the top tier
 *   – "Princess Prism" piped in icing script across the bottom tier, a drawn
 *     heart and diamond on each side and a tiny ™ (❤️💎 Princess Prism 💎❤️™)
 *   – small sugar hearts and diamonds on the middle and top tiers
 * The script is drawn as single strokes (no font), so it looks the same on
 * every phone and reads as piped icing: a cream line over a soft pink shadow.
 */

type Seg = readonly [number, number, number, number, number, number];
interface Glyph {
  /** Advance: where the next letter starts (the pen ends at (w, -1)). */
  w: number;
  /** Cubic segments from (0, -1), in letter units: x-height 10, baseline 0. */
  segs: readonly Seg[];
  /** A dot above (the i). */
  dot?: readonly [number, number];
}

/** Lowercase script letters; each starts and ends on the joining line (y = -1). */
const LOWER: Record<string, Glyph> = {
  i: { w: 7, segs: [[1.6, -3.5, 3, -7, 3.6, -10], [3.1, -6, 3, -2.6, 3.7, -0.7], [4.4, 0.5, 6, 0, 7, -1]], dot: [4, -14.2] },
  r: { w: 9, segs: [[1.5, -3.5, 2.6, -7, 3, -10], [3.8, -8.6, 5, -8.8, 6, -10], [5.6, -7, 5.4, -3, 5.8, -0.6], [6.4, 0.4, 7.8, 0, 9, -1]] },
  n: { w: 11.5, segs: [[1.4, -3.5, 2.4, -7, 2.6, -10], [2.6, -6, 2.4, -3, 2.4, 0], [3, -6, 5, -10, 7, -10], [9, -10, 8.6, -4, 8.8, -1], [9.2, 0.4, 10.6, 0, 11.5, -1]] },
  // c: up the left side (no crossbar, so it never reads as an e), a little hook, then round and out
  c: { w: 8.2, segs: [[0.4, -3.5, 1, -7.5, 3.5, -9.8], [5, -10.8, 6.8, -10.2, 6.2, -8.6], [5.4, -10, 1.6, -9.8, 1.5, -5], [1.4, -1.2, 4.4, 0.4, 6.6, -0.7], [7.2, -1, 7.7, -1.1, 8.2, -1]] },
  e: { w: 8, segs: [[3, -1.5, 6, -3.5, 6, -6.5], [6, -9.5, 2, -10, 1.4, -6], [1, -2.5, 3, 0.3, 5.5, -0.4], [6.5, -0.7, 7.2, -1, 8, -1]] },
  s: { w: 8.5, segs: [[1.2, -3, 2.6, -7, 3.6, -10], [5.2, -7.6, 7, -4.6, 6.1, -2], [5.3, 0.1, 2.3, 0.1, 1.5, -1.3], [3.2, -1.3, 6.4, -0.6, 8.5, -1]] },
  m: {
    w: 15.3,
    segs: [[1.4, -3.5, 2.2, -7, 2.4, -10], [2.4, -6, 2.3, -3, 2.3, 0], [2.8, -6, 4.2, -10, 5.8, -10], [7.6, -10, 7.4, -4, 7.4, 0], [7.9, -6, 9.4, -10, 11, -10], [12.8, -10, 12.4, -4, 12.6, -1], [13, 0.4, 14.4, 0, 15.3, -1]],
  },
};

/** A script capital P: a slanted stem and a looping bowl. The lowercase starts at x = 13. */
const CAPITAL_P = 'M3 0 C3.5 -7 4.5 -14 6 -20 M1 -15 C4 -21.5 14 -22 14.5 -16 C15 -11 8 -9.5 4.6 -11.5';
const AFTER_P = 13;

const f = (n: number) => Math.round(n * 100) / 100;

/** One script word, e.g. "Princess": its path, dots and width, in letter units. */
export function scriptWord(word: string): { d: string; dots: [number, number][]; w: number } {
  const [first, ...rest] = word;
  if (first !== 'P') throw new Error('script capitals: P only');
  let d = CAPITAL_P;
  const dots: [number, number][] = [];
  let x = AFTER_P;
  d += ` M${x} -1`;
  for (const ch of rest) {
    const g = LOWER[ch];
    if (!g) throw new Error(`no script letter "${ch}"`);
    for (const [a, b, c, e, p, q] of g.segs) d += ` C${f(x + a)} ${f(b)} ${f(x + c)} ${f(e)} ${f(x + p)} ${f(q)}`;
    if (g.dot) dots.push([f(x + g.dot[0]), g.dot[1]]);
    x += g.w;
  }
  return { d, dots, w: x };
}

const WORD_GAP = 7;

/** "Princess Prism" as one set of strokes, its width in letter units. */
export function royalScript(): { d: string; dots: [number, number][]; w: number } {
  const a = scriptWord('Princess');
  const b = scriptWord('Prism');
  const dx = a.w + WORD_GAP;
  const shift = (d: string) => d.replace(/([MC])([^MC]+)/g, (_, cmd: string, nums: string) => cmd + nums.trim().split(/\s+/).map((v, i) => (i % 2 ? v : String(f(+v + dx)))).join(' ') + ' ');
  return { d: `${a.d} ${shift(b.d).trim()}`, dots: [...a.dots, ...b.dots.map(([x, y]) => [f(x + dx), y] as [number, number])], w: dx + b.w };
}

/* ------------------------------------------------------------ layout (cake units) */

/** The script on the bottom tier: baseline and scale. */
export const SCRIPT = { cx: 160, baseline: 273, scale: 1.08 } as const;
/** The topper's box: two digits on picks, between the top tier's candles. */
export const TOPPER = { x0: 143, x1: 177, y0: 67, y1: 93, picks: [151.5, 168.5] as const, base: 124 } as const;

const ICING = '#fffaf3';
const ICING_SHADOW = '#e48fae';

/** A piped line: a soft pink shadow, the cream icing, then a fine highlight. */
function Piped({ d, w }: { d: string; w: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={ICING_SHADOW} strokeWidth={w + 1.2} transform="translate(0.5 0.8)" />
      <path d={d} stroke={ICING} strokeWidth={w} />
      <path d={d} stroke="#ffffff" strokeOpacity="0.75" strokeWidth={w * 0.3} transform="translate(-0.3 -0.35)" />
    </g>
  );
}

function SugarHeart({ x, y, s }: { x: number; y: number; s: number }) {
  return <path d={heartPath(x, y, s)} fill={HEART_RED} stroke="#a8173c" strokeWidth={s * 0.16} strokeLinejoin="round" />;
}

function SugarDiamond({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g>
      <path d={diamondPath(x, y, s)} fill={DIAMOND} stroke={DIAMOND_EDGE} strokeWidth={s * 0.16} strokeLinejoin="round" />
      <path d={`M${f(x - s * 0.72)} ${y} H${f(x + s * 0.72)} M${x} ${f(y - s)} L${f(x - s * 0.25)} ${y} L${x} ${f(y + s)}`} fill="none" stroke={DIAMOND_EDGE} strokeOpacity="0.7" strokeWidth={s * 0.08} />
      <circle cx={f(x - s * 0.22)} cy={f(y - s * 0.4)} r={f(s * 0.16)} fill="#fff" />
    </g>
  );
}

/** ❤️💎 Princess Prism 💎❤️™ piped across the front of the bottom tier. */
export function CakeName() {
  const { d, dots, w } = royalScript();
  const k = SCRIPT.scale;
  const x0 = SCRIPT.cx - (w * k) / 2;
  const y = SCRIPT.baseline;
  const left = x0 - 8;
  const right = x0 + w * k + 8;
  return (
    <g data-cake="name" aria-hidden="true">
      <g transform={`translate(${f(x0)} ${y}) scale(${k})`}>
        <Piped d={d} w={1.9} />
        {dots.map(([dx, dy], i) => (
          <Piped key={i} d={`M${dx} ${dy} l0.01 0`} w={2.3} />
        ))}
      </g>
      <SugarDiamond x={f(left)} y={y - 9} s={6} />
      <SugarHeart x={f(left - 13)} y={y - 9.5} s={5.4} />
      <SugarDiamond x={f(right)} y={y - 9} s={6} />
      <SugarHeart x={f(right + 13)} y={y - 9.5} s={5.4} />
      {/* a tiny piped ™ */}
      <g transform={`translate(${f(right + 21)} ${y - 18})`}>
        <Piped d="M0 0 H3.6 M1.8 0 V4.6 M5 4.6 V0 L6.7 2.6 L8.4 0 V4.6" w={0.75} />
      </g>
    </g>
  );
}

/** The digits, drawn as single strokes (about 11 × 26 each). */
const TWO = 'M-4.8 -7.5 C-4.8 -12 -2.2 -13.5 0.2 -13.5 C3.4 -13.5 5 -11 5 -8.4 C5 -4.2 -0.4 1.2 -5 12 H5.4';
const FIVE = 'M4.8 -13.5 H-3.4 L-4.6 -1.4 C-2.4 -3.2 0.4 -3.6 2.6 -2.6 C5.4 -1.2 5.8 3.6 4.6 7 C3.2 11.6 -2.6 13.4 -5.2 9.4';

/** The gold "25" topper: glittered numbers on two little picks, standing on the top tier. */
export function CakeTopper({ reduced }: { reduced: boolean }) {
  const cy = (TOPPER.y0 + TOPPER.y1) / 2;
  const [a, b] = TOPPER.picks;
  const digit = (d: string, x: number) => <path d={d} transform={`translate(${x} ${cy})`} />;
  return (
    <g data-cake="topper" aria-hidden="true">
      <defs>
        <linearGradient id="ck-gold" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="0.45" stopColor="#f2c66d" />
          <stop offset="1" stopColor="#c08a2c" />
        </linearGradient>
      </defs>
      {/* the picks */}
      <path d={`M${a} ${TOPPER.y1 - 2} L${a} ${TOPPER.base} M${b} ${TOPPER.y1 - 2} L${b} ${TOPPER.base}`} stroke="#b8892f" strokeWidth="1.3" strokeLinecap="round" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* a deep gold edge, the gold, then the glitter: a dotted line of light along each stroke */}
        <g stroke="#8a6420" strokeWidth="5.6">
          {digit(TWO, a)}
          {digit(FIVE, b)}
        </g>
        <g stroke="url(#ck-gold)" strokeWidth="4.2">
          {digit(TWO, a)}
          {digit(FIVE, b)}
        </g>
        <g stroke="#fffbe6" strokeWidth="1.05" strokeDasharray="0 2.4" strokeOpacity="0.9">
          {digit(TWO, a)}
          {digit(FIVE, b)}
        </g>
      </g>
      {/* a few sparkles around it */}
      <g fill="#fff6d8" className={reduced ? undefined : 'ck-glint'}>
        <path d={sparklePath(TOPPER.x0 - 1, TOPPER.y0 + 3, 4.2)} />
        <path d={sparklePath(TOPPER.x1 + 2, TOPPER.y0 + 9, 3.2)} style={{ animationDelay: '-0.8s' }} />
        <path d={sparklePath(TOPPER.x1 - 2, TOPPER.y1 + 2, 2.6)} style={{ animationDelay: '-1.6s' }} />
      </g>
    </g>
  );
}

/** Small sugar hearts and diamonds around the middle and top tiers. */
/** Each sits exactly halfway between two candles, so none hides behind one. */
export const SUGAR: readonly { x: number; y: number; kind: 'heart' | 'diamond'; s: number }[] = [
  // middle tier, between the bottom ledge's candles (x = 50 + 20i)
  ...[80, 120, 160, 200, 240].map((x, i) => ({ x, y: 219, kind: (i % 2 ? 'diamond' : 'heart') as 'heart' | 'diamond', s: i % 2 ? 3.6 : 3.2 })),
  // top tier, between the middle ledge's candles (x = 86 + 18.5i)
  ...[132.25, 150.75, 169.25, 187.75].map((x, i) => ({ x, y: 161, kind: (i === 0 || i === 3 ? 'diamond' : 'heart') as 'heart' | 'diamond', s: i === 0 || i === 3 ? 3 : 2.6 })),
];

export function CakeSugar() {
  return (
    <g data-cake="sugar" aria-hidden="true">
      {SUGAR.map((p, i) => (p.kind === 'heart' ? <SugarHeart key={i} {...p} /> : <SugarDiamond key={i} {...p} />))}
    </g>
  );
}
