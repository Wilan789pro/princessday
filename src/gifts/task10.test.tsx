import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FLAME, FLAME_LAYERS, FlameStream, flameAt, flameBody, flameCurve, flameTimeline } from './dragons/FlameStream';
import { FIRE_SIZE } from './dragons/Flight';
import { GrownDragon } from './dragons/GrownDragon';
import Lanterns, { AIM, BREATH_GAP_MS, LANTERNS, LIGHT_ORDER, PER_BREATH, RANK, REDUCED_STEP_MS, lanternTarget } from './dragons/Lanterns';
import { DEFAULT_LOOK } from './dragons/dragon';
import { giftById, realmById } from '../content/gifts';

/*
 * Task 10 – her dragon's fire: a real cartoon flame stream from the mouth, in
 * the Flight (to the point she taps) and in the 25 Lanterns (sweeping from
 * lantern to lantern, each lighting only when the flame touches it); and a
 * feathered wing without the ladder-like stick.
 */

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
/** Render with her dragon raised to full size (the Lanterns show only the dragon she raised). */
function grownDragon(fn: () => string): string {
  const data: Record<string, string> = { 'prism:dragon:v1': JSON.stringify({ egg: 'ember', warmth: 5, hatched: true, name: 'Pip', treats: 14, stage: 2 }) };
  const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v), removeItem: (k: string) => void delete data[k] };
  vi.stubGlobal('window', { localStorage: storage, sessionStorage: storage, location: { search: '' } });
  try {
    return fn();
  } finally {
    vi.unstubAllGlobals();
  }
}
const nums = (d: string) => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const pairs = (d: string) => {
  const n = nums(d);
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]] as const);
};
const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe('the flame stream', () => {
  it('one breath lasts about 0.6–0.8 s: out to the point, a hold, then it lets go and fades', () => {
    const one = flameTimeline(1);
    expect(one.touch).toEqual([FLAME.reach]);
    expect(one.gone).toBeGreaterThanOrEqual(600);
    expect(one.gone).toBeLessThanOrEqual(800);
    expect(flameAt(0, 1).front).toBe(0);
    expect(flameAt(FLAME.reach / 2, 1).front).toBeGreaterThan(0.5); // it travels out from the mouth
    expect(flameAt(FLAME.reach, 1).front).toBe(1); // …and reaches the point
    expect(flameAt(one.release - 1, 1)).toMatchObject({ back: 0, alpha: 1 }); // still attached to the mouth
    const letting = flameAt(one.release + FLAME.fade / 2, 1);
    expect(letting.back).toBeGreaterThan(0); // the tail leaves the mouth
    expect(letting.alpha).toBeLessThan(1);
    expect(flameAt(one.gone, 1).alpha).toBe(0);
  });

  it('with several lanterns it touches each in turn, sweeping from one to the next', () => {
    const three = flameTimeline(3);
    expect(three.touch).toEqual([FLAME.reach, FLAME.reach + FLAME.sweep, FLAME.reach + 2 * FLAME.sweep]);
    expect(flameAt(three.touch[0] + 10, 3)).toMatchObject({ on: 0, mix: 0 }); // a short hold on the first
    const mid = flameAt(three.touch[0] + FLAME.sweep * 0.7, 3);
    expect(mid.on).toBe(0);
    expect(mid.mix).toBeGreaterThan(0); // on its way to the second
    expect(mid.mix).toBeLessThan(1);
    expect(flameAt(three.touch[1], 3)).toMatchObject({ on: 1, mix: 0 });
    expect(flameAt(three.touch[2] + 5, 3)).toMatchObject({ on: 2 });
  });

  it('leaves the mouth along the snout and curves to the target', () => {
    const c = flameCurve({ at: [100, 100], dir: [1, 0] }, [200, 180]);
    expect(c[0]).toEqual([100, 100]);
    expect(c[2]).toEqual([200, 180]);
    const out = [c[1][0] - 100, c[1][1] - 100];
    expect(out[0] / Math.hypot(out[0], out[1])).toBeGreaterThan(0.8); // mostly the snout's way
  });

  it('a tapered cone of layered flame: red-orange outside, orange, a yellow-white core', () => {
    expect(FLAME_LAYERS.map((l) => l.name)).toEqual(['glow', 'outer', 'mid', 'core']);
    const [, outer, mid, core] = FLAME_LAYERS;
    expect(outer.colour).toBe('#ea4a1c');
    expect(mid.colour).toBe('#ff9424');
    expect(core.colour).toBe('#fff3c2');
    expect(outer.width).toBeGreaterThan(mid.width);
    expect(mid.width).toBeGreaterThan(core.width);
    const c = flameCurve({ at: [0, 0], dir: [1, 0] }, [200, 0]);
    const d = flameBody(c, 0, 1, 10, 1, 0);
    expect(d).toMatch(/^M[\d.-]+ [\d.-]+ C/);
    expect(d.endsWith('Z')).toBe(true);
    const pts = pairs(d.slice(1));
    // narrow at the mouth, a wide round head at the target
    expect(dist(pts[0], [0, 0])).toBeLessThan(3);
    const nearHead = pts.filter((q) => q[0] > 180);
    expect(Math.max(...nearHead.map((q) => Math.abs(q[1])))).toBeGreaterThan(6);
    // its edge flickers: the same flame a moment later has another outline
    expect(flameBody(c, 0, 1, 10, 1, 120)).not.toBe(d);
  });

  it('renders its layers, embers, a burst per target and a smoke puff (drawn every frame, no CSS animation)', () => {
    const html = renderToStaticMarkup(
      <svg>
        <FlameStream mouth={() => null} targets={[[1, 1], [2, 2], [3, 3]]} />
      </svg>,
    );
    expect(html.match(/class="flm-layer /g)).toHaveLength(4);
    expect(html.match(/class="flm-ember"/g)).toHaveLength(12);
    expect(html.match(/class="flm-burst"/g)).toHaveLength(3);
    expect(html.match(/class="flm-puff"/g)).toHaveLength(3);
    const src = read('./dragons/FlameStream.tsx');
    // a starved or hidden page still lights its lanterns and lets go
    expect(src).toContain('window.setTimeout(() => fire(i), lead + ms + 150)');
    expect(src).toContain('window.setTimeout(finish, lead + end + 250)');
  });
});

describe('fire in the Flight', () => {
  it('the stream follows her mouth every frame (the marker in her head), keeping the rate limit and the reduced-motion glow', () => {
    const src = read('./dragons/Flight.tsx');
    expect(src).toContain('mouthRef={mouthG}');
    expect(src).toContain('const m = mouthOf(svg.current, mouthG.current);');
    expect(src).toContain('<FlameStream key={f.id} mouth={mouthNow} targets={[f.to]} size={FIRE_SIZE}');
    expect(src).toContain('nowMs - lastFire.current < FIRE_GAP_MS');
    expect(src).toMatch(/className="fl-warm"/);
    expect(FIRE_SIZE).toBeGreaterThan(8);
    // the dragon marks its mouth (x axis along the snout) and can turn its head
    const html = renderToStaticMarkup(<GrownDragon look={DEFAULT_LOOK} pose="fly" mouthRef={() => {}} headRef={() => {}} />);
    expect(html).toContain('class="gd-mouth" transform="translate(82 14)"');
  });
});

describe('fire in the Lanterns', () => {
  it('each DRACARYS: her head aims, the flame sweeps across the next unlit lanterns, each lights only when touched', () => {
    const src = read('./dragons/Lanterns.tsx');
    expect(src).toContain('onAim={aimAt}');
    expect(src).toContain('onTouch={(i) => touched(stream, i)}');
    expect(src).toContain('targets: Array.from({ length: next - from }, (_, k) => lanternTarget(from + k))');
    // not lit at the press: only in touched() (reduced motion lights them one after another, with the still glow)
    const press = src.slice(src.indexOf('const breathe = () => {'), src.indexOf('// reduced motion: a still warm glow'));
    expect(press).not.toMatch(/setLit\((?!0\))/); // only the reset after all 25 (setLit(0))
    expect(src).toContain('setLit((v) => Math.max(v, n));');
    // one press runs every breath until all 25 are lit; it cannot be pressed again mid-run
    expect(src).toContain('if (run.current || busy.current) return; // one press runs them all; no second press mid-run');
    expect(src).toContain('later(() => run.current && startBreath(litRef.current), BREATH_GAP_MS);');
    expect(src).toContain('disabled={running}');
    // a natural pace: about 0.4–0.7 s a lantern
    const perLantern = (FLAME.reach + (PER_BREATH - 1) * FLAME.sweep + FLAME.hold + FLAME.fade + BREATH_GAP_MS) / PER_BREATH;
    expect(perLantern).toBeGreaterThanOrEqual(400);
    expect(perLantern).toBeLessThanOrEqual(700);
    expect(REDUCED_STEP_MS).toBeGreaterThanOrEqual(400);
    expect(REDUCED_STEP_MS).toBeLessThanOrEqual(700);
    // lit across the lake from left to right, so a sweep moves between neighbours
    expect([...LIGHT_ORDER].sort((a, b) => a - b)).toEqual(LANTERNS.map((_, i) => i));
    for (let n = 1; n < LANTERNS.length; n++) expect(LANTERNS[LIGHT_ORDER[n]].wx).toBeGreaterThanOrEqual(LANTERNS[LIGHT_ORDER[n - 1]].wx);
    expect(RANK[LIGHT_ORDER[7]]).toBe(7);
    expect(lanternTarget(4)).toEqual([LANTERNS[LIGHT_ORDER[4]].wx, LANTERNS[LIGHT_ORDER[4]].wy - 2]);
    expect(src).toContain('const on = RANK[i] < lit;');
    expect(AIM.min).toBeLessThan(0);
    expect(AIM.max).toBeGreaterThan(30);
  });

  it('unlit lanterns are soft cream paper; touched ones flash and their glow blooms', () => {
    const html = grownDragon(() => renderToStaticMarkup(<Lanterns gift={giftById('dracarys')!} realm={realmById(giftById('dracarys')!.realm)} reduced={false} onOpenGift={() => {}} />));
    expect(html).toContain('id="ln-paper-off"');
    expect(html).toContain('stop-color="#fffaf0"');
    expect(html.match(/class="ln-lantern__flash"/g)).toHaveLength(25);
    const css = read('./dragons/dragons.css').replace(/\r\n/g, '\n');
    expect(css).toMatch(/\.ln-lantern__paper \{\s*fill: url\(#ln-paper-off\);/);
    expect(css).toMatch(/\.ln-lantern\.is-lit \.ln-lantern__flash \{\s*animation: ln-flash/);
    expect(css).toMatch(/\.ln-lantern\.is-lit \.ln-lantern__halo \{[^}]*animation: ln-bloom/);
    const reducedBlock = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce) {\n  .de-wobble'));
    expect(reducedBlock.slice(0, 600)).toContain('.ln-lantern.is-lit .ln-lantern__flash');
    expect(css).not.toContain('#6a5a6e'); // the old grey-purple unlit paper
  });
});

describe('the feathered wing', () => {
  it('no ladder-like stick: one slim, smooth feathered edge (no bone joints), the far wing a soft silhouette', () => {
    const feathered = renderToStaticMarkup(<GrownDragon look={{ ...DEFAULT_LOOK, wings: 'feathered' }} />);
    expect(feathered.match(/class="gd-wing-edge"/g)).toHaveLength(2);
    expect(feathered).not.toContain('r="4.6"'); // the membrane wing's elbow joint
    expect(feathered).not.toContain('r="3.2"'); // …and its wrist
    // the membrane wing keeps its arm bone
    const classic = renderToStaticMarkup(<GrownDragon look={{ ...DEFAULT_LOOK, wings: 'classic' }} />);
    expect(classic).toContain('r="4.6"');
    expect(classic).not.toContain('gd-wing-edge');
  });
});
