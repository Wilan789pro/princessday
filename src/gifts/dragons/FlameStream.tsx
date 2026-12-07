import { useEffect, useRef, type ReactElement } from 'react';

/*
 * HER DRAGON'S FIRE – one cartoon flame stream, shared by the Flight (a tap in
 * the sky) and the 25 Lanterns (each DRACARYS).
 *
 * A tapered cone of layered flame leaves the mouth and travels to the target:
 * red-orange outside, orange in the middle, a yellow-white core, with a
 * flickering edge, embers and sparks along it, a burst where it lands and a
 * little smoke puff as it lets go. It follows the mouth every frame (the
 * dragon flies, bobs and nods while it breathes), and with several targets it
 * sweeps from one to the next, touching each in turn.
 *
 * Drawn imperatively (one rAF loop setting attributes on a fixed set of
 * elements), so a breath never re-renders the scene. Time is wall-clock, and
 * timers back up the touches, so a starved or hidden page still lights its
 * lanterns and lets go.
 */

export type Pt = readonly [number, number];
/** Where the flame leaves the mouth, and the way the snout points (a unit vector). */
export interface MouthPose {
  at: Pt;
  dir: Pt;
}

/** The timing of a breath, in ms after the flame leaves the mouth. */
export const FLAME = {
  /** from the mouth to the first target */
  reach: 200,
  /** from one target to the next (a short hold on each, then the sweep) */
  sweep: 280,
  /** full stream on the last target */
  hold: 260,
  /** it lets go: the tail leaves the mouth and the flame fades */
  fade: 220,
  /** the smoke puff and the last sparks after it has gone */
  after: 260,
} as const;

/** When each target is touched, when it lets go, when it is gone (ms after the flame leaves the mouth). */
export function flameTimeline(n: number): { touch: number[]; release: number; gone: number; end: number } {
  const count = Math.max(1, n);
  const touch = Array.from({ length: count }, (_, i) => FLAME.reach + i * FLAME.sweep);
  const release = touch[count - 1] + FLAME.hold;
  const gone = release + FLAME.fade;
  return { touch, release, gone, end: gone + FLAME.after };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (v: number) => 1 - (1 - v) * (1 - v);
const smooth = (v: number) => v * v * (3 - 2 * v);

/** Where the stream is at time t: how far its front and back are along the arc (0 mouth … 1 target), which target it is on (and how far to the next), and its opacity. */
export function flameAt(t: number, n: number): { front: number; back: number; on: number; mix: number; alpha: number } {
  const { touch, release, gone } = flameTimeline(n);
  const front = t <= 0 ? 0 : easeOut(clamp01(t / FLAME.reach));
  let on = 0;
  let mix = 0;
  for (let i = 0; i < touch.length - 1; i++) {
    if (t >= touch[i]) {
      on = i;
      // a short hold on this target, then the sweep to the next
      mix = smooth(clamp01((t - touch[i] - FLAME.sweep * 0.35) / (FLAME.sweep * 0.65)));
      if (mix >= 1) {
        on = i + 1;
        mix = 0;
      }
    }
  }
  const out = clamp01((t - release) / FLAME.fade);
  const back = t > release ? 0.92 * out * out : 0;
  const alpha = t >= gone ? 0 : 1 - out * out * 0.85;
  return { front, back, on, mix, alpha };
}

/** The arc from the mouth: it leaves along the snout, then curves to the target. */
export function flameCurve(m: MouthPose, b: Pt): [Pt, Pt, Pt] {
  const a = m.at;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const u: Pt = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  // mostly the snout's way, a little straight at the target (never doubling back)
  let d: [number, number] = [m.dir[0] + u[0] * 0.5, m.dir[1] + u[1] * 0.5];
  const dl = Math.hypot(d[0], d[1]) || 1;
  d = [d[0] / dl, d[1] / dl];
  return [a, [a[0] + d[0] * L * 0.42, a[1] + d[1] * L * 0.42], b];
}

const at = (c: [Pt, Pt, Pt], s: number): Pt => {
  const u = 1 - s;
  return [u * u * c[0][0] + 2 * u * s * c[1][0] + s * s * c[2][0], u * u * c[0][1] + 2 * u * s * c[1][1] + s * s * c[2][1]];
};
const tangent = (c: [Pt, Pt, Pt], s: number): Pt => {
  const x = 2 * (1 - s) * (c[1][0] - c[0][0]) + 2 * s * (c[2][0] - c[1][0]);
  const y = 2 * (1 - s) * (c[1][1] - c[0][1]) + 2 * s * (c[2][1] - c[1][1]);
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};

/** A closed, smooth path through the points (Catmull-Rom as cubic Béziers). */
function closedPath(p: Pt[]): string {
  const n = p.length;
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[(i + 2) % n];
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d} Z`;
}

/** The flame layers, outside in: a soft glow, red-orange, orange, the yellow-white core (width relative to the stream). */
export const FLAME_LAYERS = [
  { name: 'glow', colour: '#ff5a1e', width: 1.5, flick: 0.14, opacity: 0.24 },
  { name: 'outer', colour: '#ea4a1c', width: 1, flick: 0.3, opacity: 0.96 },
  { name: 'mid', colour: '#ff9424', width: 0.7, flick: 0.2, opacity: 1 },
  { name: 'core', colour: '#fff3c2', width: 0.36, flick: 0.12, opacity: 1 },
] as const;

/**
 * One layer of the flame body between `back` and `front` along the arc: a cone
 * that is narrow at the mouth and widens to a round, licking head, its edges
 * flickering with time. `w` is the half-width at the head.
 */
export function flameBody(c: [Pt, Pt, Pt], back: number, front: number, w: number, layer: number, t: number): string {
  const { width, flick } = FLAME_LAYERS[layer];
  const N = 14;
  const span = Math.max(0.001, front - back);
  // the core sits a little inside the front and starts a little after the mouth
  const lead = layer === 3 ? 0.06 : layer === 2 ? 0.03 : 0;
  const b0 = back + span * (layer >= 2 ? 0.05 : 0);
  const f0 = front - span * lead;
  // the front grows as it travels (a small tongue at first, a full stream at the target)
  const W = w * width * (0.35 + 0.65 * front);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const r = i / N;
    const s = b0 + (f0 - b0) * r;
    const q = at(c, s);
    const tg = tangent(c, s);
    const nx = -tg[1];
    const ny = tg[0];
    // a cone: a thin jet at the mouth, opening out towards the head
    const base = W * (0.1 + 0.9 * Math.pow(r, 1.15));
    // the edge flickers, with little tongues of flame licking out and running along it
    const wob = (side: number) => {
      const lick = Math.max(0, Math.sin(r * 17 - t * 0.06 + side * 2.1 + layer));
      return 1 + flick * Math.min(1, r * 2.5) * (Math.sin(r * 11 + t * 0.035 + side * 1.3 + layer) + 0.5 * Math.sin(r * 23 - t * 0.047 + side * 0.7 + layer * 2) + 1.2 * lick * lick * lick);
    };
    left.push([q[0] + nx * base * wob(1), q[1] + ny * base * wob(1)]);
    right.push([q[0] - nx * base * wob(-1), q[1] - ny * base * wob(-1)]);
  }
  // a round head with a licking point in front
  const tip = at(c, f0);
  const tg = tangent(c, f0);
  const R = W * (1.08 + flick * 0.5 * Math.sin(t * 0.06 + layer));
  const cap: Pt[] = [];
  for (const [a, k] of [
    [60, 0.95],
    [28, 1.02],
    [0, 1.3 + flick * Math.sin(t * 0.05 + layer * 1.7)],
    [-28, 1.02],
    [-60, 0.95],
  ] as const) {
    const rad = (a * Math.PI) / 180;
    const dx = tg[0] * Math.cos(rad) - tg[1] * Math.sin(rad);
    const dy = tg[0] * Math.sin(rad) + tg[1] * Math.cos(rad);
    cap.push([tip[0] + dx * R * k * 0.62, tip[1] + dy * R * k * 0.62]);
  }
  return closedPath([...left, ...cap,...right.reverse()]);
}

/** Read where the mouth is (and the way it points) in the scene svg's own units, from the dragon's mouth marker. */
export function mouthOf(scene: SVGSVGElement | null, marker: SVGGraphicsElement | null): MouthPose | null {
  const s = scene?.getScreenCTM();
  const m = marker?.getScreenCTM();
  if (!s || !m) return null;
  const k = s.inverse().multiply(m);
  const l = Math.hypot(k.a, k.b) || 1;
  return { at: [k.e, k.f], dir: [k.a / l, k.b / l] };
}

export interface FlameStreamProps {
  /** Where the mouth is now (read every frame); null keeps the last place. */
  mouth: () => MouthPose | null;
  /** One target (the Flight), or the lanterns to sweep across in turn. */
  targets: readonly Pt[];
  /** Half-width of the stream at its head, in scene units. */
  size?: number;
  /** ms before the flame leaves the mouth (her head turns to aim first). */
  lead?: number;
  /** Every frame, the point the stream is heading for (to aim her head). */
  onAim?: (to: Pt) => void;
  /** The flame touches target i (the lantern lights now). */
  onTouch?: (i: number) => void;
  /** It has gone (smoke and sparks too). */
  onDone?: () => void;
}

const EMBERS = 12;
const SPARKS = 7;
const PUFFS = 3;

/** One breath of fire. Mount it to breathe; it calls onDone when it has gone. */
export function FlameStream({ mouth, targets, size = 10, lead = 0, onAim, onTouch, onDone }: FlameStreamProps): ReactElement {
  const root = useRef<SVGGElement>(null);
  // the latest callbacks, without restarting the breath
  const cb = useRef({ mouth, onAim, onTouch, onDone });
  cb.current = { mouth, onAim, onTouch, onDone };
  const n = Math.max(1, targets.length);

  useEffect(() => {
    const g = root.current;
    if (!g) return;
    const { touch, release, gone, end } = flameTimeline(n);
    const layers = Array.from(g.querySelectorAll<SVGPathElement>('.flm-layer'));
    const embers = Array.from(g.querySelectorAll<SVGCircleElement>('.flm-ember'));
    const bursts = Array.from(g.querySelectorAll<SVGGElement>('.flm-burst'));
    const puffs = Array.from(g.querySelectorAll<SVGCircleElement>('.flm-puff'));
    const sz = size / 10;
    const fired = new Set<number>();
    let last: MouthPose | null = null;
    let tipAtRelease: Pt | null = null;
    let raf = 0;
    let finished = false;
    const t0 = performance.now();
    const fire = (i: number) => {
      if (fired.has(i)) return;
      fired.add(i);
      cb.current.onTouch?.(i);
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      for (let i = 0; i < n; i++) fire(i);
      cb.current.onDone?.();
    };

    const frame = () => {
      const t = performance.now() - t0 - lead;
      const m = cb.current.mouth() ?? last;
      if (m) last = m;
      const st = flameAt(t, n);
      const b = targets[Math.min(st.on, n - 1)];
      const nb = targets[Math.min(st.on + 1, n - 1)];
      const to: Pt = [b[0] + (nb[0] - b[0]) * st.mix, b[1] + (nb[1] - b[1]) * st.mix];
      if (t < release) cb.current.onAim?.(to);
      for (let i = 0; i < n; i++) if (t >= touch[i]) fire(i);
      if (m && t > 0 && t < gone) {
        const c = flameCurve(m, to);
        g.setAttribute('opacity', st.alpha.toFixed(2));
        layers.forEach((el, li) => el.setAttribute('d', flameBody(c, st.back, st.front, size, li, t)));
        if (t >= release && !tipAtRelease) tipAtRelease = at(c, st.front);
        // embers: little sparks shed along the stream, drifting up and out
        embers.forEach((el, k) => {
          const birth = 40 + (k / EMBERS) * (release - 40 + 80);
          const age = t - birth;
          const life = 420;
          if (age < 0 || age > life) return el.setAttribute('r', '0');
          const s = st.back + (st.front - st.back) * (0.25 + 0.75 * ((k * 0.618) % 1));
          const q = at(c, s);
          const tg = tangent(c, s);
          const side = Math.sin(k * 2.3) * size * 0.9;
          el.setAttribute('cx', (q[0] - tg[1] * side + tg[0] * age * 0.03 * sz).toFixed(1));
          el.setAttribute('cy', (q[1] + tg[0] * side - age * 0.05 * sz).toFixed(1));
          el.setAttribute('r', ((1.1 + ((k * 0.37) % 1) * 1.5) * sz * (1 - (age / life) * 0.6)).toFixed(2));
          el.setAttribute('opacity', (1 - age / life).toFixed(2));
        });
      } else {
        layers.forEach((el) => el.setAttribute('d', ''));
        embers.forEach((el) => el.setAttribute('r', '0'));
      }
      // a burst where the flame lands on each target
      bursts.forEach((el, i) => {
        const age = t - touch[i];
        const life = 460;
        if (age < 0 || age > life) return el.setAttribute('opacity', '0');
        const k = age / life;
        el.setAttribute('opacity', (1 - k * k).toFixed(2));
        el.setAttribute('transform', `translate(${targets[i][0].toFixed(1)} ${targets[i][1].toFixed(1)})`);
        const flash = el.firstElementChild as SVGCircleElement;
        flash.setAttribute('r', ((3 + age * 0.026) * sz).toFixed(1));
        flash.setAttribute('opacity', (0.85 * Math.pow(1 - k, 2.2)).toFixed(2));
        Array.from(el.querySelectorAll('line')).forEach((ln, j) => {
          const a = ((j * 360) / SPARKS + i * 23) * (Math.PI / 180);
          const r0 = (4 + age * 0.05) * sz;
          const r1 = r0 + 6 * sz * (1 - k);
          ln.setAttribute('x1', (Math.cos(a) * r0).toFixed(1));
          ln.setAttribute('y1', (Math.sin(a) * r0).toFixed(1));
          ln.setAttribute('x2', (Math.cos(a) * r1).toFixed(1));
          ln.setAttribute('y2', (Math.sin(a) * r1).toFixed(1));
        });
      });
      // a little smoke puff as it lets go, rising from where the flame ended
      puffs.forEach((el, j) => {
        const age = t - release - j * 50;
        const life = FLAME.fade + FLAME.after;
        if (!tipAtRelease || age < 0 || age > life) return el.setAttribute('r', '0');
        const k = age / life;
        el.setAttribute('cx', (tipAtRelease[0] + (j - 1) * 4 * sz).toFixed(1));
        el.setAttribute('cy', (tipAtRelease[1] - age * 0.035 * sz - j * 2 * sz).toFixed(1));
        el.setAttribute('r', ((3 + age * 0.022) * sz).toFixed(1));
        el.setAttribute('opacity', (0.42 * (1 - k)).toFixed(2));
      });
      if (t >= end) return finish();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // a starved or hidden page: the touches and the end still happen
    const backups = touch.map((ms, i) => window.setTimeout(() => fire(i), lead + ms + 150));
    const backup = window.setTimeout(finish, lead + end + 250);
    return () => {
      finished = true;
      cancelAnimationFrame(raf);
      backups.forEach(clearTimeout);
      clearTimeout(backup);
    };
    // one breath per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <g ref={root} className="flm" aria-hidden="true" pointerEvents="none">
      {FLAME_LAYERS.map((l) => (
        <path key={l.name} className={`flm-layer flm-layer--${l.name}`} d="" fill={l.colour} opacity={l.opacity} />
      ))}
      {Array.from({ length: EMBERS }, (_, k) => (
        <circle key={k} className="flm-ember" r="0" fill={k % 3 === 0 ? '#ff8a3d' : '#ffd36b'} />
      ))}
      {Array.from({ length: n }, (_, i) => (
        <g key={i} className="flm-burst" opacity="0">
          <circle r="0" fill="#ffd77a" />
          {Array.from({ length: SPARKS }, (_, j) => (
            <line key={j} stroke="#ffe7a0" strokeWidth="1.6" strokeLinecap="round" />
          ))}
        </g>
      ))}
      {Array.from({ length: PUFFS }, (_, j) => (
        <circle key={j} className="flm-puff" r="0" fill="#6f6670" />
      ))}
    </g>
  );
}
