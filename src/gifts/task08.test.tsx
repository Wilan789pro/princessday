import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FIRE_GAP_MS, TAKEOFF, flameArc, flightPlace, takeoffPlace } from './dragons/Flight';
import { GrownDragon, RIDER, STAND_SEAT, riderHand } from './dragons/GrownDragon';
import { Rider } from './dragons/Rider';
import { DEFAULT_LOOK } from './dragons/dragon';
import { DEFAULT_AVATAR } from '../avatar/config';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('Task 08 – the Flight', () => {
  it('waits standing on the hill, crouches, then lifts off – never floating before take-off', () => {
    const ground = takeoffPlace(0);
    const crouched = takeoffPlace(TAKEOFF.spread - 1);
    const lifted = takeoffPlace(TAKEOFF.airborne);
    // standing: the dragon's feet (y 282 in its frame) are on the hill top (404)
    expect(ground.y + 282 * ground.k).toBeCloseTo(404, 0);
    expect(crouched.y).toBeGreaterThan(ground.y); // the crouch
    expect(lifted.y).toBeLessThan(ground.y - 40); // airborne
    expect(TAKEOFF.crouch).toBeLessThan(TAKEOFF.spread);
    expect(TAKEOFF.spread).toBeLessThan(TAKEOFF.flap);
    expect(TAKEOFF.flap).toBeLessThan(TAKEOFF.lift);
  });

  it('glides down to the shore at the end (it never ends hovering)', () => {
    const cruise = flightPlace(0.5, 30_000);
    const end = flightPlace(1, 70_000);
    expect(end.y).toBeGreaterThan(cruise.y + 100);
    const src = read('./dragons/Flight.tsx');
    expect(src).toMatch(/setStanceOnce\('landed'\)/);
    expect(src).toMatch(/setStanceOnce\('folded'\)/);
  });

  it('tap to breathe fire: an arc from the mouth to the point, at most one every 0.6 s, a one-time hint', () => {
    const { d, len } = flameArc([300, 120], [380, 60]);
    expect(d).toMatch(/^M300\.0 120\.0 Q[\d.]+ [\d.]+ 380\.0 60\.0$/);
    expect(len).toBeGreaterThan(Math.hypot(80, 60));
    expect(FIRE_GAP_MS).toBe(600);
    const src = read('./dragons/Flight.tsx');
    expect(src).toContain('nowMs - lastFire.current < FIRE_GAP_MS');
    expect(src).toContain('fireHintShown');
    expect(src).toMatch(/className="fl-warm"/); // reduced motion: a warm glow instead
  });

  it('the moon is a crescent only (no disc behind it); ripples are soft arcs, not stacked lines', () => {
    const fl = read('./dragons/Flight.tsx');
    expect(fl).not.toMatch(/<circle cx="322" cy="70"/);
    expect(fl).not.toMatch(/<rect key=\{k\}[^>]*height="1\.6"/);
    const ln = read('./dragons/Lanterns.tsx');
    expect(ln).not.toMatch(/ln-glints/);
    expect(ln).toContain('<Ripples');
  });

  it('the rider is bigger (×1.5), leaning forward, her hand on the handle', () => {
    expect(RIDER.scale / 0.3).toBeGreaterThanOrEqual(1.5);
    expect(RIDER.lean).toBeGreaterThan(0);
    const [hx, hy] = riderHand();
    expect(hx).toBeGreaterThan(20); // reaching forward, towards the neck
    expect(hy).toBeLessThan(0);
    const html = renderToStaticMarkup(
      <GrownDragon look={DEFAULT_LOOK} wings="fold" saddle>
        <Rider look={DEFAULT_AVATAR} at={STAND_SEAT} />
      </GrownDragon>,
    );
    expect(html).toContain('data-rider');
  });
});

describe('Task 08 – the Lanterns', () => {
  it('the dragon is drawn after (in front of) every lantern, and without a saddle', () => {
    const src = read('./dragons/Lanterns.tsx');
    expect(src.indexOf('className="ln-dragon"')).toBeGreaterThan(src.indexOf('the 25 lanterns: resting on the water'));
    expect(src).toMatch(/<GrownDragon[^>]*saddle=\{false\}/);
    const noSaddle = renderToStaticMarkup(<GrownDragon look={DEFAULT_LOOK} pose="fly" saddle={false} />);
    const withSaddle = renderToStaticMarkup(<GrownDragon look={DEFAULT_LOOK} pose="fly" />);
    expect(withSaddle).toContain('#7b2d4a');
    expect(noSaddle).not.toContain('#7b2d4a');
  });
});

describe('Task 08 – glows render the same everywhere', () => {
  it('no glow is a flat semi-transparent disc: every soft glow fades to a transparent edge', () => {
    const offenders: string[] = [];
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const p = join(d, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx$/.test(n) && !/\.test\./.test(n)) {
          for (const m of readFileSync(p, 'utf8').matchAll(/<circle[^>]*>/g)) {
            const tag = m[0];
            const r = Number(tag.match(/\sr=(?:"|\{)([\d.]+)/)?.[1] ?? 0);
            const op = Number(tag.match(/\s(?:fill)?[oO]pacity=(?:"|\{)(0?\.[\d]+)/)?.[1] ?? 1);
            // a large circle, faint, flat-filled with a colour: that is a "glow" drawn as a disc
            if (r >= 6 && op <= 0.35 && !/url\(#/.test(tag) && !/stroke=/.test(tag)) offenders.push(`${p}: ${tag}`);
          }
        }
      }
    };
    walk(join(__dirname, '..'));
    expect(offenders).toEqual([]);
  });

  it('the finale stars and lanterns use gradient glows', () => {
    const src = read('./finale/The25thStar.tsx');
    expect(src).toMatch(/<Glow cx=\{p\.x\}/);
    expect(src).toContain('fs-lantern-glow');
  });
});
