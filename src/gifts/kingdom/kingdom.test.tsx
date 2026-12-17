import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { giftById, realmById } from '../../content/gifts';
import type { GiftBodyProps } from '../registry';
import { CALIBRATE_MS, HOLD_MS, MIN_THRESHOLD, createBlowDetector, rms } from './blow';
import { BALLOONS, BURSTS, FIREWORK_COLOURS } from './Celebration';
import RoyalCake, { CANDLES, CakeArt, LIGHT_MS, SONG_URL, candleAt } from './RoyalCake';
import { SCRIPT, SUGAR, TOPPER, royalScript } from './cakeDecor';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

/** A synthetic microphone buffer: noise of the given RMS level. */
function buffer(level: number, n = 1024, seed = 1): Float32Array {
  const b = new Float32Array(n);
  let s = seed;
  for (let i = 0; i < n; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    b[i] = (s / 2 ** 32) * 2 - 1; // uniform −1…1: RMS 1/√3
  }
  const k = level / rms(b);
  for (let i = 0; i < n; i++) b[i] *= k;
  return b;
}

/** Feeds frames (16 ms apart) of the given levels; returns the phase after each. */
function run(levels: number[], det = createBlowDetector()) {
  return levels.map((l, i) => det.push(rms(buffer(l, 1024, i + 1)), i * 16));
}
const frames = (ms: number) => Math.ceil(ms / 16);

describe('the breath detector (synthetic buffers, no microphone)', () => {
  it('measures RMS', () => {
    expect(rms(new Float32Array(0))).toBe(0);
    expect(rms(new Float32Array([0.5, -0.5, 0.5, -0.5]))).toBeCloseTo(0.5, 6);
    expect(rms(buffer(0.2))).toBeCloseTo(0.2, 6);
  });

  it('calibrates on the room first, then a sustained breath of ~400 ms blows the candles out', () => {
    const quiet = Array(frames(CALIBRATE_MS) + 2).fill(0.01);
    const phases = run([...quiet, ...Array(frames(HOLD_MS) + 2).fill(0.3)]);
    expect(phases[0]).toBe('calibrating');
    expect(phases[quiet.length - 1]).toBe('listening');
    const firstBlown = phases.indexOf('blown');
    expect(firstBlown).toBeGreaterThan(quiet.length);
    // not before HOLD_MS of breath…
    expect((firstBlown - quiet.length) * 16).toBeGreaterThanOrEqual(HOLD_MS);
    // …and not much after
    expect((firstBlown - quiet.length) * 16).toBeLessThan(HOLD_MS + 50);
  });

  it('a short puff, a word or a knock is not a blow', () => {
    const quiet = Array(frames(CALIBRATE_MS) + 2).fill(0.01);
    const puff = Array(frames(250)).fill(0.4);
    const phases = run([...quiet, ...puff, ...Array(30).fill(0.01), ...puff, ...Array(30).fill(0.01)]);
    expect(phases).not.toContain('blown');
  });

  it('a breath that flutters (short dips) still counts', () => {
    const quiet = Array(frames(CALIBRATE_MS) + 2).fill(0.01);
    const flutter = Array.from({ length: frames(700) }, (_, i) => (i % 6 === 5 ? 0.02 : 0.25));
    expect(run([...quiet, ...flutter])).toContain('blown');
  });

  it('a noisy room raises the bar; a silent room never goes below the minimum', () => {
    const noisy = createBlowDetector();
    run(Array(frames(CALIBRATE_MS) + 2).fill(0.08), noisy);
    expect(noisy.threshold).toBeCloseTo(0.08 * 3 + 0.02, 2);
    // the room's own level never blows them out
    expect(run(Array(80).fill(0.09), noisy)).not.toContain('blown');
    const silent = createBlowDetector();
    run(Array(frames(CALIBRATE_MS) + 2).fill(0), silent);
    expect(silent.threshold).toBe(MIN_THRESHOLD);
  });

  it('survives garbage levels', () => {
    const det = createBlowDetector();
    expect(() => [Number.NaN, -1, Infinity, 0.01].forEach((l, i) => det.push(l, i * 16))).not.toThrow();
  });

  it('the microphone is opened only from her tap, never recorded, and stopped right after', () => {
    const blow = read('./blow.ts');
    expect(blow).toContain('getUserMedia');
    expect(blow).toContain('stream.getTracks().forEach((t) => t.stop())');
    expect(blow).not.toMatch(/MediaRecorder|ctx\.destination\)|createMediaStreamDestination|localStorage|fetch\(/);
    const cake = read('./RoyalCake.tsx');
    expect(cake).not.toContain('getUserMedia'); // only via listenToBreath, from the button
    expect(cake).toMatch(/onClick=\{listen\}/);
  });
});

describe('the Royal Birthday Cake', () => {
  const props = (reduced = false): GiftBodyProps => {
    const gift = giftById('royal-cake')!;
    return { gift, realm: realmById(gift.realm), reduced, onOpenGift: () => {} };
  };

  it('25 candles light one by one, evenly, within 10 seconds', () => {
    expect(CANDLES).toHaveLength(25);
    expect(LIGHT_MS).toBe(10_000);
    const at = CANDLES.map((_, i) => candleAt(i));
    expect(at[0]).toBeGreaterThan(0);
    expect(at[24]).toBeLessThan(LIGHT_MS);
    const gaps = at.slice(1).map((t, i) => t - at[i]);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1);
  });

  it('decorations: a gold "25" topper clear of every candle, her name piped in script, sugar hearts and diamonds', () => {
    /** A candle's box, flame included (x ± 5.5, from the flame tip to its foot). */
    const box = (c: { x: number; y: number }) => ({ x0: c.x - 5.5, x1: c.x + 5.5, y0: c.y - 37, y1: c.y });
    const hits = (a: { x0: number; x1: number; y0: number; y1: number }, b: typeof a) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    expect(CANDLES).toHaveLength(25);
    for (const c of CANDLES) {
      expect(hits(box(c), TOPPER), `candle at ${c.x},${c.y}`).toBe(false);
      // and the picks stand between candles, never through one
      for (const p of TOPPER.picks) expect(Math.abs(p - c.x) > 6 || c.y > TOPPER.base, `pick ${p} / candle ${c.x}`).toBe(true);
    }
    expect(TOPPER.y0).toBeGreaterThanOrEqual(64); // inside the cake's picture (it starts at y = 58)
    // the sugar never hides behind a candle
    for (const p of SUGAR) for (const c of CANDLES) expect(hits({ x0: p.x - 4, x1: p.x + 4, y0: p.y - 4, y1: p.y + 4 }, { x0: c.x - 2.6, x1: c.x + 2.6, y0: c.y - 22, y1: c.y }), `sugar ${p.x},${p.y}`).toBe(false);
    // the script: drawn strokes (no font), centred on the bottom tier, inside its width
    const { d, dots, w } = royalScript();
    expect(d).toMatch(/^M[0-9. -]+C/);
    expect(dots).toHaveLength(2); // the two i's
    const half = (w * SCRIPT.scale) / 2 + 8 + 13 + 6 + 12; // diamond, heart and the little ™ on the right
    expect(SCRIPT.cx - half).toBeGreaterThan(40);
    expect(SCRIPT.cx + half).toBeLessThan(280);
    for (const state of ['unlit', 'lit', 'out'] as const) {
      const svg = renderToStaticMarkup(<CakeArt state={state} lit={state === 'unlit' ? 0 : 25} puff={0} reduced={false} />);
      expect(svg).toContain('data-cake="topper"');
      expect(svg).toContain('data-cake="name"');
      expect(svg).toContain('data-cake="sugar"');
      expect(svg).not.toMatch(/<text|❤|💎/); // original drawn hearts and diamonds, not emoji or a font
    }
    // reduced motion: the topper's sparkles stay still
    expect(renderToStaticMarkup(<CakeArt state="lit" lit={25} puff={0} reduced />)).not.toContain('ck-glint');
  });

  it('her song comes from public/audio via the base URL, loaded only when the cake opens', () => {
    expect(SONG_URL).toMatch(/audio\/happy-birthday-princess\.mp3$/);
    expect(SONG_URL.startsWith(import.meta.env.BASE_URL)).toBe(true);
    const cake = read('./RoyalCake.tsx');
    expect(cake).toContain('const sng = createSong(SONG_URL,');
    // played through the site's Web Audio output (like every chime), started inside her tap; a media element only as fallback
    const song = read('./song.ts');
    expect(song).toContain('const o = audio.output();');
    expect(song).toContain('s.start();');
    expect(song).toContain('g.connect(out);');
    expect(song).toContain('return playElement();');
    expect(cake).toContain('import.meta.env.BASE_URL');
    // nowhere else in the app
    expect(read('../../App.tsx')).not.toContain('happy-birthday-princess');
  });

  it('renders in both motion modes; the sound prompt, mic note and hold fallback are in its copy', () => {
    for (const reduced of [false, true]) expect(renderToStaticMarkup(<RoyalCake {...props(reduced)} />)).not.toMatch(/NaN|undefined/);
    const copy = read('../../content/kingdom.ts');
    expect(copy).toContain('🎵 Turn on sound for your song?');
    expect(copy).toContain('Your microphone only listens for your breath; nothing is recorded.');
    expect(copy).toContain('🎤 Blow into your phone');
    expect(copy).toContain('Hold to blow');
  });

  it('fireworks: 6–10 bursts in gold, rose and sapphire with hearts and diamonds; balloons rise, some heart-shaped', () => {
    expect(BURSTS.length).toBeGreaterThanOrEqual(6);
    expect(BURSTS.length).toBeLessThanOrEqual(10);
    expect(FIREWORK_COLOURS).toEqual(expect.arrayContaining(['#f2c66d', '#f4a6c0', '#6fa8ff']));
    const cel = read('./Celebration.tsx');
    expect(cel).toMatch(/'heart' : roll < 0\.3 \? 'diamond'/);
    expect(BALLOONS.some((b) => b.heart)).toBe(true);
    expect(BALLOONS.some((b) => !b.heart)).toBe(true);
    // reduced motion: still confetti instead of fireworks; balloons simply appear
    expect(read('./RoyalCake.tsx')).toContain('reduced ? <Confetti /> : <Fireworks />');
    expect(read('./kingdom.css')).toMatch(/\.ck-balloons\.is-still \.ck-balloon \{\s*animation: none;/);
  });
});
