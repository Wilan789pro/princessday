import { useId, type ReactElement, type ReactNode, type Ref } from 'react';
import { sparklePath } from '../../avatar/parts';
import { contrast, paletteOf, type DragonPalette, type Tones } from './colour';
import type { DragonLook, EyeId, HornId, PatternId } from './dragon';
import './dragonArt.css';

/*
 * HER GROWN DRAGON – original SVG art, the same creature she hatched and
 * raised: the chibi's big eyes (a little more almond), cheek blush, short
 * rounded snout, ear fins and her horns, on a graceful grown body.
 *   stand – viewBox 0 0 400 300: a long S-curved neck, lifted chest, a
 *           muscular hind thigh (knee, hock, foot), forelegs with elbows,
 *           a tail tapering into a spade or fin; `proud` raises the head and
 *           half-spreads the wings.
 *   fly   – viewBox 0 0 420 260: a strong curved body, legs tucked, the tail
 *           streaming in an S; both wings spread. When `live`, two wing
 *           positions (up / down) alternate in a gentle flap and the body bobs.
 * Wings follow real anatomy: an arm (shoulder → elbow → wrist) and four finger
 * bones with a scalloped, translucent membrane (classic); layered rows of
 * primaries, secondaries and coverts (feathered); or the rounded petals of
 * the fairy wing. Every colour comes from colour.ts, so any colour works.
 */

const INK = '#2a1d3a';
const CHEEK = '#ff8fa8';

type Pt = readonly [number, number];
type Seg = readonly [Pt, Pt, Pt, Pt];

const r1 = (v: number) => Math.round(v * 10) / 10;
const pt = (p: Pt) => `${r1(p[0])} ${r1(p[1])}`;

function useUid(): string {
  return useId().replace(/[^a-zA-Z0-9]/g, '');
}

/* ------------------------------------------------------------ curves → smooth tubes */

function bez(s: Seg, t: number): [number, number] {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]];
}

function bezD(s: Seg, t: number): [number, number] {
  const u = 1 - t;
  return [
    3 * u * u * (s[1][0] - s[0][0]) + 6 * u * t * (s[2][0] - s[1][0]) + 3 * t * t * (s[3][0] - s[2][0]),
    3 * u * u * (s[1][1] - s[0][1]) + 6 * u * t * (s[2][1] - s[1][1]) + 3 * t * t * (s[3][1] - s[2][1]),
  ];
}

interface Sample {
  p: [number, number];
  /** unit normal, to the right of the direction of travel */
  n: [number, number];
  /** 0 … 1 along the whole chain */
  t: number;
}

function samples(segs: readonly Seg[], per = 16): Sample[] {
  const out: Sample[] = [];
  segs.forEach((s, i) => {
    for (let k = i ? 1 : 0; k <= per; k++) {
      const t = k / per;
      const [dx, dy] = bezD(s, t);
      const len = Math.hypot(dx, dy) || 1;
      out.push({ p: bez(s, t), n: [-dy / len, dx / len], t: (i + t) / segs.length });
    }
  });
  return out;
}

/** A closed polygon drawn with rounded corners (quadratic curves through the edge midpoints). */
function smoothClosed(pts: [number, number][]): string {
  const m = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${pt(m(pts[pts.length - 1], pts[0]))}`;
  pts.forEach((p, i) => {
    d += ` Q${pt(p)} ${pt(m(p, pts[(i + 1) % pts.length]))}`;
  });
  return d + ' Z';
}

type Width = (t: number) => number;
const taper = (w0: number, w1: number, ease = 1): Width => (t) => w1 + (w0 - w1) * (1 - t) ** ease;

/** A smooth tube along a chain of cubic curves, `width(t)` wide. */
function tube(segs: readonly Seg[], width: Width): string {
  const s = samples(segs);
  const left = s.map(({ p, n, t }) => [p[0] - (n[0] * width(t)) / 2, p[1] - (n[1] * width(t)) / 2] as [number, number]);
  const right = s.map(({ p, n, t }) => [p[0] + (n[0] * width(t)) / 2, p[1] + (n[1] * width(t)) / 2] as [number, number]);
  return smoothClosed([...left, ...right.reverse()]);
}

/** The belly band along one side of a tube (side 1 = right of travel), and its plate lines across the curve. */
function band(segs: readonly Seg[], width: Width, side: 1 | -1, frac: number, from = 0, to = 1): { d: string; plates: string } {
  const s = samples(segs).filter((x) => x.t >= from && x.t <= to);
  const at = (x: Sample, k: number) => [x.p[0] + side * x.n[0] * width(x.t) * k, x.p[1] + side * x.n[1] * width(x.t) * k] as [number, number];
  const outer = s.map((x) => at(x, 0.5));
  const inner = s.map((x) => at(x, 0.5 - frac));
  const plates = s
    .filter((_, i) => i % 3 === 1)
    .map((x) => `M${pt(at(x, 0.48))} L${pt(at(x, 0.52 - frac))}`)
    .join(' ');
  return { d: smoothClosed([...outer, ...inner.reverse()]), plates };
}

/** Spikes along the back of a tube (side -1 = left of travel). */
function spikesAlong(segs: readonly Seg[], width: Width, side: 1 | -1, ts: number[], size: number): [number, number, number, number][] {
  const s = samples(segs, 40);
  return ts.map((t) => {
    const x = s.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a));
    const w = width(x.t) / 2 - 1;
    const ang = (Math.atan2(side * x.n[1], side * x.n[0]) * 180) / Math.PI + 90;
    return [x.p[0] + side * x.n[0] * w, x.p[1] + side * x.n[1] * w, ang, size * (1 - x.t * 0.45)];
  });
}

function Spikes({ list, t }: { list: [number, number, number, number][]; t: Tones }): ReactElement {
  return (
    <g fill={t.base} stroke={t.shade} strokeWidth="1.3" strokeLinejoin="round">
      {list.map(([x, y, a, s]) => (
        <path key={`${r1(x)},${r1(y)}`} d={`M${r1(-s * 0.75)} 1 Q${r1(-s * 0.2)} ${r1(-s * 0.6)} 0 ${r1(-s * 1.5)} Q${r1(s * 0.2)} ${r1(-s * 0.6)} ${r1(s * 0.75)} 1 Z`} transform={`translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})`} />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------ the head (her hatchling's face, grown up) */

/** Head frame: the back of the skull near 0,0, facing right; the snout tip is at about (86, 6). */
const HEAD = 'M-6 4 C-10 -20 8 -38 30 -38 C48 -38 58 -29 62 -19 C73 -17 85 -8 86 4 C87 16 79 24 66 25 L30 27 C10 27 -2 18 -6 4 Z';
const MOUTH_LOCAL: Pt = [82, 14];

function Horns({ kind, p, far = false }: { kind: HornId; p: DragonPalette; far?: boolean }): ReactElement {
  const t = far ? { ...p.horn, base: p.horn.deep } : p.horn;
  const horn = (d: string, at: string) => <path d={d} transform={at} fill={t.base} stroke={t.shade} strokeWidth="1.8" strokeLinejoin="round" />;
  const ridge = (d: string, at: string) => <path d={d} transform={at} fill="none" stroke={t.shade} strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />;
  switch (kind) {
    case 'unicorn':
      // one horn on her forehead (the far side has none)
      return far ? (
        <g />
      ) : (
        <g transform="translate(40 -30) rotate(18)">
          <path d="M-8 6 C-6 -14 -2 -32 2 -46 C6 -32 9 -14 9 6 Z" fill={t.base} stroke={t.shade} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M-6 -2 L7 -7 M-4 -14 L6 -19 M-2 -26 L4 -30 M-1 -36 L3 -38" stroke={t.shade} strokeWidth="1.3" strokeLinecap="round" opacity="0.65" />
        </g>
      );
    case 'crown': {
      const c = p.crown;
      return far ? (
        <g />
      ) : (
        <g transform="translate(26 -36) rotate(-6) scale(1.5)">
          <path d="M-15 6 L-17 -10 L-8 -3 L0 -15 L8 -3 L17 -10 L15 6 Z" fill={c.base} stroke={c.shade} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="0" cy="-1" r="2.6" fill="#f4a6c0" stroke="#fff" strokeWidth="0.5" />
          <circle cx="-17" cy="-11" r="1.8" fill={c.light} />
          <circle cx="17" cy="-11" r="1.8" fill={c.light} />
          <circle cx="0" cy="-16" r="2" fill={c.light} />
        </g>
      );
    }
    case 'swept':
      return (
        <g>
          {horn('M-4 6 C-10 -10 -26 -24 -50 -30 C-34 -16 -22 -4 -14 8 Z', far ? 'translate(34 -28) rotate(6) scale(0.92)' : 'translate(16 -26)')}
          {ridge('M-14 -6 L-9 -10 M-24 -14 L-19 -19 M-35 -21 L-31 -25', far ? 'translate(34 -28) rotate(6) scale(0.92)' : 'translate(16 -26)')}
        </g>
      );
    default: // nubs, grown into short rounded horns
      return (
        <g>
          {horn('M-8 4 C-9 -10 -4 -22 4 -28 C7 -18 9 -6 9 4 Z', far ? 'translate(34 -34) rotate(8) scale(0.85)' : 'translate(14 -32) rotate(-10)')}
          {ridge('M-5 -6 L5 -8 M-3 -14 L5 -16', far ? 'translate(34 -34) rotate(8) scale(0.85)' : 'translate(14 -32) rotate(-10)')}
        </g>
      );
  }
}

/** Her chosen eyes: big and expressive like the hatchling's, a little more almond and mature. */
function Eye({ kind, iris, ring, s = 1 }: { kind: EyeId; iris: string; ring?: string; s?: number }): ReactElement {
  if (kind === 'happy')
    return (
      <g transform={`scale(${s})`}>
        <path d="M-11 3 Q0 -10 11 3" fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M11 3 l4 -4" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  const almond = 'M-12 1 C-8 -11 8 -13 13 -2 C9 9 -6 11 -12 1 Z';
  return (
    <g transform={`scale(${s})`}>
      <path d={almond} fill={INK} stroke={ring} strokeWidth={ring ? 2.6 : undefined} />
      <ellipse cx="1" cy="3" rx="7.5" ry="6" fill={iris} opacity="0.55" />
      {kind === 'starry' ? (
        <>
          <path d={sparklePath(-1.5, -2, 5)} fill="#fff" />
          <circle cx="5" cy="4" r="1.5" fill="#fff" opacity="0.9" />
        </>
      ) : (
        <>
          <circle cx="-3.5" cy="-3.5" r="3.6" fill="#fff" />
          <circle cx="4.5" cy="3.6" r="1.7" fill="#fff" opacity="0.9" />
        </>
      )}
      {/* upper lid and a lash flick */}
      <path d="M-12.5 0.5 C-8 -12 8 -14 13.5 -2.5 L17 -5.5" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function HeadPattern({ kind, p }: { kind: PatternId; p: DragonPalette }): ReactElement | null {
  if (kind === 'none') return null;
  if (kind === 'spots') return <g fill={p.body.shade} opacity="0.38">{[[2, -22, 3.6], [14, -30, 2.6], [44, -26, 2.4], [-2, -6, 2.4]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} />)}</g>;
  if (kind === 'stars') return <g fill={p.sparkle} opacity="0.9">{[[2, -20, 4.2], [46, -26, 3], [-1, -4, 2.6]].map(([x, y, r]) => <path key={x} d={sparklePath(x, y, r)} />)}</g>;
  return <path d="M6 -36 Q10 -26 6 -16 M20 -38 Q24 -28 20 -18 M34 -36 Q37 -28 34 -20" fill="none" stroke={p.body.shade} strokeWidth="4" strokeLinecap="round" opacity="0.36" />;
}

function Head({ look, p, uid, live }: { look: DragonLook; p: DragonPalette; uid: string; live: boolean }): ReactElement {
  const iris = p.body.deep;
  // dark dragons: a soft light ring so her eyes still sparkle
  const ring = contrast(p.body.base, INK) < 2.2 ? p.body.shade : undefined;
  return (
    <g>
      {/* far ear fin and far horn, behind the head */}
      <path d="M8 -26 L-6 -44 L4 -40 L2 -52 L18 -34 Z" fill={p.belly.deep} stroke={p.body.shade} strokeWidth="1.6" strokeLinejoin="round" />
      <Horns kind={look.horns} p={p} far />
      {/* near ear fin, in her belly colour like the hatchling's */}
      <path d="M-2 -6 L-30 -18 L-22 -4 L-34 6 L-22 10 L-30 20 L-2 12 Z" fill={p.belly.base} stroke={p.body.shade} strokeWidth="1.8" strokeLinejoin="round" />
      <path d={HEAD} fill={`url(#${uid}g)`} stroke={p.body.shade} strokeWidth="2.4" strokeLinejoin="round" />
      <g clipPath={`url(#${uid}hc)`}>
        <HeadPattern kind={look.pattern} p={p} />
        {/* soft chin and jaw in her belly colour */}
        <path d="M18 16 C38 22 64 22 90 10 L90 32 L10 32 Z" fill={p.belly.base} />
      </g>
      <path d="M38 17 Q58 23 80 12" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M80 12 q3 -1 4 -4" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="78" cy="-3" rx="2.6" ry="1.7" fill={p.body.shade} transform="rotate(-20 78 -3)" />
      <ellipse cx="72" cy="-4" rx="1.6" ry="1.1" fill={p.body.shade} opacity="0.6" transform="rotate(-20 72 -4)" />
      <ellipse cx="30" cy="9" rx="9.5" ry="5" fill={CHEEK} opacity="0.42" />
      {/* the far eye, just visible past the brow; the near eye big and bright */}
      <g className={live ? 'gd-blink' : undefined}>
        <g transform="translate(55 -13) scale(0.62 0.8)">
          <Eye kind={look.eyes} iris={iris} ring={ring} />
        </g>
        <g transform="translate(25 -11)">
          <Eye kind={look.eyes} iris={iris} ring={ring} />
        </g>
      </g>
      <Horns kind={look.horns} p={p} />
    </g>
  );
}

/* ------------------------------------------------------------ wings */

interface Skeleton {
  /** elbow, wrist (shoulder at 0,0) */
  e: Pt;
  w: Pt;
  /** the four finger tips, leading to trailing */
  tips: readonly [Pt, Pt, Pt, Pt];
  /** where the trailing edge meets the body */
  root: Pt;
}

const SK = {
  /** folded along her back, at rest (a rider can sit in front of it) */
  fold: { e: [-42, -8], w: [-8, -58], tips: [[-60, -68], [-108, -54], [-140, -30], [-130, -4]], root: [-92, 8] },
  stand: { e: [-34, -52], w: [-6, -124], tips: [[-66, -142], [-120, -106], [-142, -48], [-124, 6]], root: [-74, 26] },
  proud: { e: [-46, -42], w: [-40, -116], tips: [[-110, -142], [-166, -94], [-182, -32], [-150, 20]], root: [-80, 26] },
  up: { e: [-22, -52], w: [6, -120], tips: [[-46, -152], [-104, -144], [-148, -104], [-160, -52]], root: [-92, 4] },
  down: { e: [-14, 38], w: [14, 98], tips: [[-24, 138], [-82, 134], [-128, 98], [-144, 44]], root: [-92, 8] },
} satisfies Record<string, Skeleton>;
type WingPos = keyof typeof SK;

const FAIRY_AT: Record<WingPos, string> = { fold: 'rotate(34) scale(0.72 0.6)', stand: '', proud: 'rotate(-16) scale(1.06)', up: 'rotate(10)', down: '' };

const lerp = (a: Pt, b: Pt, t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const angle = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;

/** The control point of a scallop between two finger tips: pulled in towards the wrist. */
const scallop = (a: Pt, b: Pt, w: Pt, k = 0.3) => lerp(lerp(a, b, 0.5), w, k);

function ClassicWing({ sk, p, far, gid }: { sk: Skeleton; p: DragonPalette; far: boolean; gid: string }): ReactElement {
  const { e, w, tips, root } = sk;
  const bone = far ? p.body.deep : p.body.base;
  let d = `M0 0 L${pt(e)} L${pt(w)} L${pt(tips[0])}`;
  for (let i = 1; i < tips.length; i++) d += ` Q${pt(scallop(tips[i - 1], tips[i], w))} ${pt(tips[i])}`;
  d += ` Q${pt(scallop(tips[3], root, w, 0.22))} ${pt(root)} Z`;
  return (
    <g>
      <defs>
        <radialGradient id={gid} gradientUnits="userSpaceOnUse" cx={w[0]} cy={w[1]} r={dist(w, tips[2]) * 1.15}>
          <stop offset="0" stopColor={p.membrane.deep} />
          <stop offset="0.55" stopColor={far ? p.membrane.deep : p.membrane.base} />
          <stop offset="1" stopColor={far ? p.membrane.base : p.membrane.light} />
        </radialGradient>
      </defs>
      <path d={d} fill={`url(#${gid})`} fillOpacity={far ? 0.95 : 0.88} stroke={p.membrane.shade} strokeWidth="2" strokeLinejoin="round" />
      {/* faint folds in the membrane, from the body out towards each scallop */}
      <path d={tips.map((t, i) => `M${pt(lerp(w, root, 0.35 + i * 0.12))} L${pt(scallop(i ? tips[i - 1] : tips[0], t, w, 0.5))}`).join(' ')} stroke={p.membrane.shade} strokeWidth="1" opacity="0.25" strokeLinecap="round" />
      {/* finger bones */}
      {tips.map((t) => (
        <g key={t.join()}>
          <path d={`M${pt(w)} L${pt(t)}`} stroke={p.body.shade} strokeWidth="4.4" strokeLinecap="round" />
          <path d={`M${pt(w)} L${pt(lerp(w, t, 0.96))}`} stroke={bone} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ))}
      {/* the arm: one slim bone, thick at the shoulder, thinner to the wrist, with a joint at the elbow */}
      <ArmBone sk={sk} p={p} far={far} />
      {/* the thumb claw at the wrist */}
      <path d="M0 0 C4 -6 10 -8 14 -6 C10 -4 6 0 4 4 Z" transform={`translate(${pt(w)}) rotate(${r1(angle(e, w) + 90)})`} fill={p.horn.base} stroke={p.horn.shade} strokeWidth="1" />
    </g>
  );
}

/** The arm's two bones (shoulder → elbow → wrist), each with a gentle bow so it reads as an arm, not a plank. */
function armSegs(sk: Skeleton): { segs: Seg[]; a1: Pt; a2: Pt } {
  const { e, w } = sk;
  const O: Pt = [0, 0];
  const bow = (a: Pt, b: Pt, k: number): [Pt, Pt] => {
    const n: Pt = [-(b[1] - a[1]) * k, (b[0] - a[0]) * k];
    const c1 = lerp(a, b, 0.33);
    const c2 = lerp(a, b, 0.66);
    return [[c1[0] + n[0], c1[1] + n[1]], [c2[0] + n[0], c2[1] + n[1]]];
  };
  const [a1, a2] = bow(O, e, 0.06);
  const [b1, b2] = bow(e, w, -0.05);
  return {
    segs: [
      [O, a1, a2, e],
      [e, b1, b2, w],
    ],
    a1,
    a2,
  };
}

/** The membrane wing's arm: a slim, tapering bone (shoulder → elbow → wrist) with a joint bump at the elbow. */
function ArmBone({ sk, p, far }: { sk: Skeleton; p: DragonPalette; far: boolean }): ReactElement {
  const { e, w } = sk;
  const O: Pt = [0, 0];
  const { segs, a1, a2 } = armSegs(sk);
  const width: Width = (t) => (t < 0.5 ? 10.5 - t * 2 * 3.5 : 7 - (t - 0.5) * 2 * 2.8);
  const bone = far ? p.body.deep : p.body.base;
  return (
    <g>
      <path d={tube(segs, width)} fill={bone} stroke={p.body.shade} strokeWidth="1.8" strokeLinejoin="round" />
      {!far && <path d={`M${pt(lerp(O, e, 0.15))} C${pt(a1)} ${pt(a2)} ${pt(lerp(O, e, 0.92))}`} fill="none" stroke={p.body.light} strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />}
      <circle cx={e[0]} cy={e[1]} r="4.6" fill={bone} stroke={p.body.shade} strokeWidth="1.5" />
      <circle cx={w[0]} cy={w[1]} r="3.2" fill={bone} stroke={p.body.shade} strokeWidth="1.4" />
    </g>
  );
}

/** One feather in its own frame: base at 0,0, pointing along +x. */
const featherPath = (L: number, w: number) =>
  `M0 ${r1(-w * 0.32)} C${r1(L * 0.35)} ${r1(-w * 0.72)} ${r1(L * 0.82)} ${r1(-w * 0.62)} ${r1(L)} ${r1(-w * 0.05)} C${r1(L * 0.86)} ${r1(w * 0.5)} ${r1(L * 0.35)} ${r1(w * 0.6)} 0 ${r1(w * 0.32)} Z`;

function Feather({ at, a, L, w, fill, line }: { at: Pt; a: number; L: number; w: number; fill: string; line: string }): ReactElement {
  return (
    <g transform={`translate(${pt(at)}) rotate(${r1(a)})`}>
      <path d={featherPath(L, w)} fill={fill} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />
      <path d={`M2 0 Q${r1(L * 0.5)} ${r1(-w * 0.06)} ${r1(L * 0.9)} ${r1(-w * 0.04)}`} fill="none" stroke={line} strokeWidth="1" opacity="0.5" />
    </g>
  );
}

/** A point along the trailing edge (tips[1] → tips[2] → tips[3] → root), k in 0 … 1. */
function trailing(sk: Skeleton, k: number): [number, number] {
  const pts: Pt[] = [sk.tips[1], sk.tips[2], sk.tips[3], sk.root];
  const lens = pts.slice(1).map((q, i) => dist(pts[i], q));
  let d = k * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) return lerp(pts[i], pts[i + 1], Math.min(1, d / lens[i]));
    d -= lens[i];
  }
  return [sk.root[0], sk.root[1]];
}

/**
 * Layered feathers on the same arm: primaries from the hand fanning gently to
 * the wingtip, secondaries hanging from the forearm to a scalloped trailing
 * edge, then two overlapping rows of coverts along the arm.
 */
function FeatheredWing({ sk, p, far }: { sk: Skeleton; p: DragonPalette; far: boolean }): ReactElement {
  const { e, w, tips } = sk;
  const m = p.membrane;
  // the far wing is one soft, darker silhouette: no outlines between its feathers (they would stack into rungs)
  const line = far ? m.deep : m.shade;
  const along = (k: number): [number, number] => (k < 0.5 ? lerp([0, 0], e, k * 2) : lerp(e, w, (k - 0.5) * 2));
  // row 1 – five long primaries from the hand to the wingtip
  const primaries = Array.from({ length: 4 }, (_, i) => {
    const k = i / 3;
    const at = lerp(w, tips[0], 0.1 * (1 - k));
    const target = lerp(tips[0], tips[1], k);
    return { at, a: angle(at, target), L: dist(at, target) + 10, w: 24 };
  });
  // row 2 – six secondaries from the forearm to a gently scalloped trailing edge
  const secondaries = Array.from({ length: 5 }, (_, i) => {
    const k = (i + 0.5) / 5;
    const at = along(1 - k * 0.9);
    const target = trailing(sk, k);
    return { at, a: angle(at, target), L: dist(at, target) + 8, w: 28 };
  });
  // row 3 – a row of soft, overlapping coverts all along the arm (it is feathered right to the shoulder)
  const coverts = Array.from({ length: 7 }, (_, i) => {
    const k = (i + 0.5) / 7;
    const at = along(1 - k * 0.96);
    const target = trailing(sk, Math.min(1, k * 1.05));
    return { at, a: angle(at, target), L: Math.max(22, dist(at, target) * 0.4), w: 24 };
  });
  const fills = far ? [m.deep, m.deep, p.body.deep] : [m.deep, m.base, p.body.light];
  // behind the far wing's feathers: a soft backing, so no sky shows through between them
  const backing = far ? `M0 0 L${pt(e)} L${pt(w)} ${[tips[0], tips[1], tips[2], tips[3], sk.root].map((t) => `L${pt(lerp(w, t, 0.86))}`).join(' ')} Z` : null;
  return (
    <g>
      {backing && <path d={backing} fill={m.deep} stroke={m.deep} strokeWidth="6" strokeLinejoin="round" />}
      {primaries.reverse().map((f, i) => (
        <Feather key={`p${i}`} {...f} fill={fills[0]} line={line} />
      ))}
      {secondaries.map((f, i) => (
        <Feather key={`s${i}`} {...f} fill={fills[1]} line={line} />
      ))}
      {/* the far wing shows no coverts (behind the body they would stack into stripes) */}
      {!far && coverts.map((f, i) => <Feather key={`c${i}`} {...f} fill={fills[2]} line={line} />)}
      {/* the arm, fully feathered: one slim, smooth leading edge over the feather bases (no bone, no joints) */}
      <path className="gd-wing-edge" d={tube(armSegs(sk).segs, (t) => 7.5 - t * 4.5)} fill={fills[2]} stroke={line} strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  );
}

function FairyWing({ p, far, down = false }: { p: DragonPalette; far: boolean; down?: boolean }): ReactElement {
  const m = p.membrane;
  if (down)
    // the down-stroke: both petals swept down and back, the upper one foreshortened, the lower one hanging
    return (
      <g opacity={far ? 0.8 : 0.92}>
        <path d="M0 0 C-36 -16 -112 -12 -142 16 C-162 40 -78 42 0 0 Z" fill={far ? m.base : m.light} stroke={m.shade} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M0 6 C-18 34 -54 96 -86 112 C-112 122 -98 60 0 6 Z" fill={far ? m.deep : m.base} fillOpacity="0.85" stroke={m.shade} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M-8 2 C-48 -4 -104 0 -134 16 M-6 10 C-30 44 -56 84 -82 104" fill="none" stroke={m.shade} strokeWidth="1.4" opacity="0.6" />
        <circle cx="-110" cy="14" r="6" fill={p.body.base} opacity="0.6" />
        <circle cx="-76" cy="92" r="5" fill={p.body.base} opacity="0.55" />
        <path d={sparklePath(-70, 6, 6)} fill="#fff" opacity="0.8" />
      </g>
    );
  return (
    <g opacity={far ? 0.8 : 0.92}>
      <path d="M0 0 C-10 -70 -70 -140 -124 -112 C-160 -92 -100 -30 0 0 Z" fill={far ? m.base : m.light} stroke={m.shade} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M0 6 C-50 -6 -128 -8 -138 28 C-146 58 -60 50 0 6 Z" fill={far ? m.deep : m.base} fillOpacity="0.85" stroke={m.shade} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M-8 -6 C-30 -50 -70 -96 -112 -110 M-10 4 C-50 0 -100 8 -130 26" fill="none" stroke={m.shade} strokeWidth="1.4" opacity="0.6" />
      <circle cx="-96" cy="-84" r="6" fill={p.body.base} opacity="0.6" />
      <circle cx="-108" cy="24" r="5" fill={p.body.base} opacity="0.55" />
      <path d={sparklePath(-64, -70, 6)} fill="#fff" opacity="0.8" />
    </g>
  );
}

function Wing({ look, p, pos, far = false, gid }: { look: DragonLook; p: DragonPalette; pos: WingPos; far?: boolean; gid: string }): ReactElement {
  if (look.wings === 'fairy')
    return (
      <g transform={FAIRY_AT[pos] || undefined}>
        <FairyWing p={p} far={far} down={pos === 'down'} />
      </g>
    );
  if (look.wings === 'feathered') return <FeatheredWing sk={SK[pos]} p={p} far={far} />;
  return <ClassicWing sk={SK[pos]} p={p} far={far} gid={gid} />;
}

/* ------------------------------------------------------------ tail tip, pattern */

/** The end of her tail, matching her pattern: a fin for stripes, a spade otherwise (with a star or spot on it). */
function TailTip({ at, a, p, pattern }: { at: Pt; a: number; p: DragonPalette; pattern: PatternId }): ReactElement {
  const m = p.membrane;
  return (
    <g transform={`translate(${pt(at)}) rotate(${r1(a)})`}>
      {pattern === 'stripes' ? (
        <>
          <path d="M-4 0 C4 -20 18 -26 30 -22 C24 -12 24 -4 34 2 C24 6 22 16 28 24 C14 26 2 16 -4 0 Z" fill={m.base} stroke={p.body.shade} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M4 -6 L22 -16 M6 0 L28 1 M4 6 L22 16" stroke={m.shade} strokeWidth="1.4" opacity="0.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M-4 -3 C4 -4 8 -12 8 -21 C18 -14 32 -6 48 0 C32 6 18 14 8 21 C8 12 4 4 -4 3 Z" fill={m.base} stroke={p.body.shade} strokeWidth="1.8" strokeLinejoin="round" />
          {pattern === 'stars' && <path d={sparklePath(20, 0, 6)} fill={p.sparkle} />}
          {pattern === 'spots' && <circle cx="20" cy="0" r="4.2" fill={p.body.shade} opacity="0.45" />}
          {pattern === 'none' && <path d="M4 0 L40 0" stroke={m.shade} strokeWidth="1.2" opacity="0.5" />}
        </>
      )}
    </g>
  );
}

type Dot = readonly [number, number, number];

function BodyPattern({ kind, p, spots, stars, stripes }: { kind: PatternId; p: DragonPalette; spots: readonly Dot[]; stars: readonly Dot[]; stripes: string }): ReactElement | null {
  if (kind === 'none') return null;
  if (kind === 'spots') return <g fill={p.body.shade} opacity="0.36">{spots.map(([x, y, r]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} />)}</g>;
  if (kind === 'stars') return <g fill={p.sparkle} opacity="0.9">{stars.map(([x, y, r]) => <path key={`${x},${y}`} d={sparklePath(x, y, r)} />)}</g>;
  return <path d={stripes} fill="none" stroke={p.body.shade} strokeWidth="5" strokeLinecap="round" opacity="0.34" />;
}

function Claws({ at, t, flip = false }: { at: readonly Pt[]; t: Tones; flip?: boolean }): ReactElement {
  return (
    <g fill={t.base} stroke={t.shade} strokeWidth="0.9" strokeLinejoin="round">
      {at.map((c) => (
        <path key={c.join()} d={flip ? 'M0 0 l-7 -3 l2 5 Z' : 'M0 0 l7 -3 l-2 5 Z'} transform={`translate(${pt(c)})`} />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------ geometry per pose */

const STAND = {
  torso: 'M98 208 C92 178 128 150 176 146 C206 143 230 140 250 148 C276 158 290 186 282 210 C274 236 240 250 196 251 C150 252 106 240 98 208 Z',
  belly: 'M266 154 C290 172 294 214 266 236 C240 254 192 256 150 248 C190 246 230 234 250 210 C264 192 268 172 266 154 Z',
  plates: 'M278 176 L262 180 M284 198 L265 198 M280 218 L260 214 M266 236 L250 228 M244 248 L234 238 M218 252 L212 241 M190 253 L188 243 M164 251 L166 242',
  neck: [[[252, 182], [278, 146], [224, 114], [250, 78]]] as Seg[],
  neckProud: [[[252, 182], [282, 142], [222, 100], [246, 58]]] as Seg[],
  neckW: taper(70, 30, 1.7),
  head: { at: [250, 78] as Pt, r: -6, k: 0.96 },
  headProud: { at: [246, 58] as Pt, r: -18, k: 0.96 },
  tail: [
    [[110, 222], [74, 238], [96, 280], [56, 278]],
    [[56, 278], [24, 276], [12, 250], [34, 236]],
  ] as Seg[],
  tailW: taper(34, 6, 0.9),
  muscle: 'M124 222 C122 194 146 178 172 182',
  thigh: 'M110 206 C108 174 148 158 178 172 C202 184 204 220 192 238 C182 252 154 258 134 250 C116 242 110 226 110 206 Z',
  shin: [[[188, 232], [186, 248], [174, 258], [160, 266]]] as Seg[],
  foot: 'M150 262 C148 274 156 282 170 282 L206 282 C213 282 214 275 207 271 C194 265 178 261 164 257 Z',
  footClaws: [[206, 281], [198, 282], [190, 282]] as Pt[],
  upperArm: [[[252, 190], [252, 206], [242, 216], [232, 228]]] as Seg[],
  foreArm: [[[232, 228], [234, 244], [240, 256], [246, 268]]] as Seg[],
  paw: 'M236 264 C234 276 242 282 254 282 L276 282 C283 282 284 275 277 272 C266 266 254 263 244 261 Z',
  pawClaws: [[276, 281], [268, 282], [260, 282]] as Pt[],
  wingNear: [214, 156] as Pt,
  wingFar: [234, 150] as Pt,
  spots: [[150, 186, 7], [178, 166, 6], [206, 172, 5], [130, 214, 5.5], [226, 160, 4.5], [70, 254, 4], [44, 262, 3]] as Dot[],
  stars: [[150, 184, 7], [196, 168, 5.5], [128, 214, 4.6], [230, 164, 4], [72, 252, 4]] as Dot[],
  stripes: 'M150 152 Q160 172 150 192 M176 148 Q186 168 178 188 M204 146 Q212 164 206 182 M232 150 Q238 166 232 180 M80 230 Q90 240 84 256',
  tailBase: [110, 222] as Pt,
};

const FLY = {
  torso: 'M146 128 C170 98 248 92 294 104 C322 112 332 138 312 154 C282 176 206 180 162 166 C138 158 132 142 146 128 Z',
  belly: 'M320 130 C326 148 308 162 282 170 C244 182 198 182 160 166 C192 172 246 168 278 156 C302 148 316 140 320 130 Z',
  plates: 'M312 150 L304 142 M294 162 L288 152 M272 170 L268 159 M248 175 L246 164 M222 177 L222 166 M196 176 L198 166 M174 171 L178 162',
  neck: [[[300, 126], [328, 110], [322, 86], [348, 74]]] as Seg[],
  neckProud: [[[300, 126], [330, 106], [320, 76], [344, 60]]] as Seg[],
  neckW: taper(62, 28, 1.7),
  head: { at: [348, 74] as Pt, r: 4, k: 0.9 },
  headProud: { at: [344, 60] as Pt, r: -10, k: 0.9 },
  tail: [
    [[150, 142], [112, 152], [100, 190], [64, 182]],
    [[64, 182], [32, 174], [30, 134], [4, 130]],
  ] as Seg[],
  tailW: taper(34, 5, 0.9),
  muscle: 'M162 156 C164 138 182 132 196 140',
  thigh: 'M152 150 C150 128 186 120 204 136 C216 150 210 172 192 178 C172 184 154 172 152 150 Z',
  shin: [[[192, 174], [178, 186], [160, 190], [144, 190]]] as Seg[],
  foot: 'M148 184 C138 182 124 186 116 194 C126 198 140 198 152 194 Z',
  footClaws: [[116, 194], [122, 197], [130, 198]] as Pt[],
  upperArm: [[[292, 148], [292, 164], [284, 172], [276, 178]]] as Seg[],
  foreArm: [[[276, 178], [288, 186], [300, 186], [310, 180]]] as Seg[],
  paw: 'M306 174 C314 170 322 172 324 178 C320 184 312 186 306 184 Z',
  pawClaws: [[324, 178], [322, 183], [318, 186]] as Pt[],
  wingNear: [226, 112] as Pt,
  wingFar: [246, 104] as Pt,
  spots: [[180, 118, 7], [214, 130, 6], [250, 112, 6], [280, 128, 4.5], [118, 160, 4], [76, 178, 3.5]] as Dot[],
  stars: [[182, 118, 6.5], [236, 128, 5], [276, 112, 4.4], [112, 162, 4]] as Dot[],
  stripes: 'M176 104 Q186 120 178 140 M204 98 Q214 116 206 136 M234 98 Q242 114 236 132 M120 150 Q126 162 118 172',
  tailBase: [150, 142] as Pt,
};

/** Where the mouth is (for flames), per pose. */
function mouthAt(g: { head: { at: Pt; r: number; k: number } }, proud: boolean, gp: typeof g & { headProud: { at: Pt; r: number; k: number } }): [number, number] {
  const h = proud ? gp.headProud : g.head;
  const rad = (h.r * Math.PI) / 180;
  const [lx, ly] = [(MOUTH_LOCAL[0] - 4) * h.k, (MOUTH_LOCAL[1] - 10) * h.k];
  return [r1(h.at[0] + lx * Math.cos(rad) - ly * Math.sin(rad)), r1(h.at[1] + lx * Math.sin(rad) + ly * Math.cos(rad))];
}

/** Where the mouth is, per pose (for flames); the proud flying head is raised. */
export const MOUTH = { stand: mouthAt(STAND, false, STAND), fly: mouthAt(FLY, false, FLY), flyProud: mouthAt(FLY, true, FLY), standProud: mouthAt(STAND, true, STAND) };
/** Where a rider's hips sit (on the saddle at the base of the neck): flying, and standing on the ground. */
export const SEAT = [268, 102] as const;
export const STAND_SEAT = [206, 146] as const;
/** How the saddle sits on the back (degrees). */
const SADDLE_TILT = { fly: -4, stand: -8 } as const;
/** ❤️💎 Princess Prism 💎❤️™ in the saddle: her size (avatar units → dragon units), a slight forward lean and her front arm reaching to the handle. */
export const RIDER = { scale: 0.46, lean: 9, reach: 54 } as const;

/** Where her front hand ends up (avatar shoulder 131,168, hand 135,227; hips 100,245), in dragon units from the seat. */
export function riderHand(): [number, number] {
  const rr = (-RIDER.reach * Math.PI) / 180;
  const hx = 131 + 4 * Math.cos(rr) - 59 * Math.sin(rr);
  const hy = 168 + 4 * Math.sin(rr) + 59 * Math.cos(rr);
  const l = (RIDER.lean * Math.PI) / 180;
  const [dx, dy] = [hx - 100, hy - 245];
  return [r1((dx * Math.cos(l) - dy * Math.sin(l)) * RIDER.scale), r1((dx * Math.sin(l) + dy * Math.cos(l)) * RIDER.scale)];
}

/** The saddle, drawn round the seat: the back part (behind her) and the front lip over her lap, with a handle under her hand. */
function Saddle({ at, tilt, p, part }: { at: Pt; tilt: number; p: DragonPalette; part: 'back' | 'front' }): ReactElement {
  const [hx, hy] = riderHand();
  return (
    <g transform={`translate(${pt(at)}) rotate(${tilt})`}>
      {part === 'back' ? (
        <>
          <path d="M-38 -2 C-20 -17 18 -17 40 -5 L42 16 C16 27 -16 27 -40 18 Z" fill="#7b2d4a" stroke={p.crown.base} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M-36 13 C-14 21 16 21 40 11" fill="none" stroke={p.crown.base} strokeWidth="1.5" strokeDasharray="2 4" />
          {/* the handle she holds, right under her hand */}
          <g transform={`translate(${hx} ${hy + 3})`}>
            <path d="M-4 10 C-6 0 -2 -6 4 -5 C8 -3 7 4 4 10 Z" fill={p.crown.base} stroke={p.crown.shade} strokeWidth="1.2" />
          </g>
        </>
      ) : (
        <path d="M-26 9 C-8 16 22 16 40 7 L41 17 C18 26 -12 26 -28 18 Z" fill="#7b2d4a" stroke={p.crown.base} strokeWidth="1.8" strokeLinejoin="round" />
      )}
    </g>
  );
}

/* ------------------------------------------------------------ the grown dragon */

export interface GrownDragonProps {
  look: DragonLook;
  pose?: 'stand' | 'fly';
  /** Head raised (and, standing, the wings half-spread) – the finale and the Lanterns. */
  proud?: boolean;
  /**
   * Standing only: the wings folded along the back (at rest, with a rider), spread wide, or
   * beating (take-off / landing; `live` needed). Default: the pose's own (half-spread when proud).
   */
  wings?: 'fold' | 'spread' | 'flap';
  /** Draw the saddle (default: when flying). Children drawn at SEAT / STAND_SEAT sit in it. */
  saddle?: boolean;
  live?: boolean;
  className?: string;
  label?: string;
  /** Drawn in the dragon's own coordinates, above everything (e.g. a rider at SEAT, a flame at MOUTH). */
  children?: ReactNode;
  width?: number | string;
  /** Needed when nested inside another svg (otherwise it takes the parent's full height). */
  height?: number | string;
  x?: number;
  y?: number;
  /** A group round the head that turns about the top of the neck (a scene can aim her head with its transform). */
  headRef?: Ref<SVGGElement>;
  /** An empty group exactly at the mouth, its x axis along the snout (where a flame leaves, followed every frame). */
  mouthRef?: Ref<SVGGElement>;
}

export function GrownDragon({ look, pose = 'stand', proud = false, wings, saddle, live = false, className, label, children, width, height, x, y, headRef, mouthRef }: GrownDragonProps) {
  const uid = useUid();
  const p = paletteOf(look);
  const fly = pose === 'fly';
  const g = fly ? FLY : STAND;
  const neck = proud ? g.neckProud : g.neck;
  const head = proud ? g.headProud : g.head;
  const neckD = tube(neck, g.neckW);
  const tailD = tube(g.tail, g.tailW);
  const neckBelly = band(neck, g.neckW, 1, 0.34, 0, 0.92);
  const tailEnd = samples(g.tail).slice(-2);
  const tipAngle = angle(tailEnd[0].p, tailEnd[1].p);
  const body = `url(#${uid}g)`;
  const bellyFill = `url(#${uid}p)`;
  const wingPos: WingPos = fly ? 'up' : wings === 'fold' ? 'fold' : wings === 'spread' || proud ? 'proud' : 'stand';
  const flapping = live && (fly || wings === 'flap');
  const withSaddle = saddle ?? fly;
  const seat: Pt = fly ? SEAT : STAND_SEAT;
  const tilt = fly ? SADDLE_TILT.fly : SADDLE_TILT.stand;
  const backSpikes = spikesAlong(neck, g.neckW, -1, [0.3, 0.5, 0.7, 0.86], 7);
  const tailSpikes = spikesAlong(g.tail, g.tailW, fly ? -1 : -1, [0.12, 0.3, 0.48, 0.64], 7);

  const tube2 = (segs: readonly Seg[], w: Width, fill: string, far = false) => <path d={tube(segs, w)} fill={far ? p.body.deep : fill} stroke={p.body.shade} strokeWidth="2.2" strokeLinejoin="round" />;
  const legs = (far: boolean) => (
    <g transform={far ? (fly ? 'translate(10 -6)' : 'translate(13 -5)') : undefined}>
      {tube2(g.upperArm, taper(fly ? 22 : 28, fly ? 16 : 18), body, far)}
      {tube2(g.foreArm, taper(fly ? 16 : 18, fly ? 12 : 14), body, far)}
      <path d={g.paw} fill={far ? p.body.deep : p.body.base} stroke={p.body.shade} strokeWidth="2" strokeLinejoin="round" />
      <Claws at={g.pawClaws} t={p.horn} />
    </g>
  );

  return (
    <svg
      viewBox={fly ? '0 0 420 260' : '0 0 400 300'}
      className={`gd gd--${pose} ${proud ? 'gd--proud' : ''} ${live ? 'gd--live' : ''} ${flapping ? 'gd--flapping' : ''} ${className ?? ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      overflow="visible"
      width={width}
      height={height}
      x={x}
      y={y}
    >
      <defs>
        {p.sheen ? (
          <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1">
            {p.sheen.map((c, i) => (
              <stop key={i} offset={i / (p.sheen!.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ) : (
          <linearGradient id={`${uid}g`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.body.light} />
            <stop offset="0.45" stopColor={p.body.base} />
            <stop offset="1" stopColor={p.body.deep} />
          </linearGradient>
        )}
        <linearGradient id={`${uid}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={p.belly.light} />
          <stop offset="1" stopColor={p.belly.base} />
        </linearGradient>
        <clipPath id={`${uid}c`}>
          <path d={g.torso} />
          <path d={tailD} />
          <path d={g.thigh} />
        </clipPath>
        <clipPath id={`${uid}hc`}>
          <path d={HEAD} />
        </clipPath>
      </defs>

      <g className="gd-bob">
        {/* the far wing: darker, partly hidden behind the body */}
        <g transform={`translate(${pt(g.wingFar)}) scale(0.9)`}>
          <g className="gd-wing gd-wing--far">
            {flapping ? (
              <>
                <g className="gd-flap gd-flap--up">
                  <Wing look={look} p={p} pos="up" far gid={`${uid}wf`} />
                </g>
                <g className="gd-flap gd-flap--down">
                  <Wing look={look} p={p} pos="down" far gid={`${uid}wfd`} />
                </g>
              </>
            ) : (
              <Wing look={look} p={p} pos={wingPos} far gid={`${uid}wf`} />
            )}
          </g>
        </g>

        {/* far legs */}
        {legs(true)}
        <path d={g.foot} transform={fly ? 'translate(16 -6)' : 'translate(34 -2)'} fill={p.body.deep} stroke={p.body.shade} strokeWidth="2" />

        {/* the tail, tapering into her spade or fin */}
        <g className="gd-tail" style={{ transformOrigin: `${g.tailBase[0]}px ${g.tailBase[1]}px` }}>
          <Spikes list={tailSpikes} t={p.horn} />
          <path d={tailD} fill={body} stroke={p.body.shade} strokeWidth="2.4" strokeLinejoin="round" />
          <TailTip at={tailEnd[1].p} a={tipAngle} p={p} pattern={look.pattern} />
        </g>

        {/* body and lifted chest (they breathe when live) */}
        <g className="gd-breathe" style={{ transformOrigin: fly ? '230px 170px' : '196px 250px' }}>
          <path d={g.torso} fill={body} stroke={p.body.shade} strokeWidth="2.4" strokeLinejoin="round" />
          <g clipPath={`url(#${uid}c)`}>
            <BodyPattern kind={look.pattern} p={p} spots={g.spots} stars={g.stars} stripes={g.stripes} />
          </g>
          <path d={g.belly} fill={bellyFill} stroke={p.body.shade} strokeWidth="1.4" strokeOpacity="0.45" />
          <path d={g.plates} stroke={p.belly.shade} strokeWidth="1.3" opacity="0.5" strokeLinecap="round" />
        </g>

        {/* the near hind leg: a rounded thigh, the knee, the hock and a foot */}
        <path d={g.thigh} fill={body} stroke={p.body.shade} strokeWidth="2.4" strokeLinejoin="round" />
        <path d={g.muscle} fill="none" stroke={p.body.light} strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
        {tube2(g.shin, taper(fly ? 18 : 24, fly ? 12 : 15), body)}
        <path d={g.foot} fill={p.body.base} stroke={p.body.shade} strokeWidth="2" strokeLinejoin="round" />
        <Claws at={g.footClaws} t={p.horn} flip={fly} />

        {/* near foreleg, elbow pointing back */}
        {legs(false)}

        {/* the S-curved neck, belly plates following the curve */}
        <Spikes list={backSpikes} t={p.horn} />
        <path d={neckD} fill={body} stroke={p.body.shade} strokeWidth="2.4" strokeLinejoin="round" />
        <path d={neckBelly.d} fill={bellyFill} />
        <path d={neckBelly.plates} stroke={p.belly.shade} strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />

        {/* her head */}
        <g transform={`translate(${pt(head.at)})`}>
          <g ref={headRef}>
            <g transform={`rotate(${head.r}) scale(${head.k}) translate(-4 -10)`}>
              <g className="gd-head">
                <Head look={look} p={p} uid={uid} live={live} />
                {mouthRef && <g ref={mouthRef} className="gd-mouth" transform={`translate(${MOUTH_LOCAL[0]} ${MOUTH_LOCAL[1]})`} />}
              </g>
            </g>
          </g>
        </g>

        {/* the saddle at the base of the neck, with a handle for her hand */}
        {withSaddle && <Saddle at={seat} tilt={tilt} p={p} part="back" />}

        {/* the near wing */}
        <g transform={`translate(${pt(g.wingNear)})`}>
          <g className="gd-wing gd-wing--near">
            {flapping ? (
              <>
                <g className="gd-flap gd-flap--up">
                  <Wing look={look} p={p} pos="up" gid={`${uid}wn`} />
                </g>
                <g className="gd-flap gd-flap--down">
                  <Wing look={look} p={p} pos="down" gid={`${uid}wnd`} />
                </g>
              </>
            ) : (
              <Wing look={look} p={p} pos={wingPos} gid={`${uid}wn`} />
            )}
          </g>
        </g>
        {children}
        {/* the front of the saddle over her lap, so she sits in it */}
        {withSaddle && <Saddle at={seat} tilt={tilt} p={p} part="front" />}
      </g>
    </svg>
  );
}
