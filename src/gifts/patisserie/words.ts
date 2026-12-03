import { dessertNames as N, spellLines as S } from '../../content/patisserie';
import { dessertSeed, type DessertLook } from './dessert';

const lower = (s: string) => s.toLowerCase();

/** "strawberry layer cake with piped swirls, berries and gold leaf, and a drizzle" */
export function describeDessert(d: DessertLook): string {
  const tops = d.toppings.map((t) => lower(N.toppings[t]));
  const list = tops.length > 1 ? `${tops.slice(0, -1).join(', ')} and ${tops[tops.length - 1]}` : tops[0];
  let out = `${lower(N.flavours[d.flavour])} ${lower(N.bases[d.base])} with ${lower(N.frostings[d.frosting])}`;
  if (list) out += `, ${list}`;
  if (d.finish !== 'none') out += `, and a ${lower(N.finishes[d.finish])}`;
  return out;
}

/** Three whimsical, generic "spell" lines – the same every time for the same dessert. Never a real recipe. */
export function spellFor(d: DessertLook & { name?: string }): string[] {
  const seed = dessertSeed(d);
  const fill = (line: string) =>
    line
      .replace('{f}', lower(N.flavours[d.flavour]))
      .replace('{b}', lower(N.bases[d.base]))
      .replace('{t}', d.toppings.length ? lower(N.toppings[d.toppings[seed % d.toppings.length]]) : S.noTopping)
      .replace('{x}', d.finish !== 'none' ? `a ${lower(N.finishes[d.finish])}` : S.noFinish);
  return [fill(S.open[seed % S.open.length]), fill(S.middle[(seed >>> 3) % S.middle.length]), fill(S.close[(seed >>> 6) % S.close.length])];
}

/** "18 December 2026" */
export function longDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Indian/Mauritius' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}
