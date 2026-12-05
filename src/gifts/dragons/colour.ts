/**
 * HER DRAGON IN ANY COLOUR – automatic shading.
 *
 * Every colour she can choose (a swatch or "Any colour ✨") becomes a set of
 * tones in OKLCH, so very light, very dark and fully saturated colours all
 * look finished at every stage and in every scene:
 *   base    – the colour itself
 *   light   – highlights (lighter, softer)
 *   deep    – the shadow side of a gradient (darker)
 *   shade   – outlines, bones and pattern. A darker ink line when the base
 *             already stands out against the night skies (contrast ≥ 3:1);
 *             otherwise a LIGHTER rim, so a black or navy dragon still has a
 *             clear silhouette on the dark scenes.
 * Belly, wing membrane and horn/crown accents are derived harmoniously from
 * the body until she picks them herself.
 */

/** The darkest scene sky the dragon is drawn on (finale, Flight at night, Lanterns). */
export const NIGHT = '#060c22';
/** A base must reach this contrast against NIGHT to keep a dark outline. */
export const SILHOUETTE_MIN = 3;

export interface Tones {
  base: string;
  light: string;
  deep: string;
  shade: string;
}

const HEX = /^#[0-9a-f]{6}$/;

/** "#ABCDEF" / "#abc" → "#abcdef"; anything else → null. */
export function normHex(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  let s = v.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(s)) s = '#' + [...s.slice(1)].map((c) => c + c).join('');
  return HEX.test(s) ? s : null;
}

/* ------------------------------------------------------------ sRGB ⇄ OKLab ⇄ OKLCH */

type RGB = [number, number, number];
type LCH = [number, number, number];

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbOf(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function hexOf([r, g, b]: RGB): string {
  return '#' + [r, g, b].map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');
}

export function oklch(hex: string): LCH {
  const [r, g, b] = rgbOf(hex).map(toLin) as RGB;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  return [L, C, C < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function linFromLch([L, C, h]: LCH): RGB {
  const A = C * Math.cos((h * Math.PI) / 180);
  const B = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

const inGamut = (c: RGB) => c.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** OKLCH → hex, keeping lightness and hue and reducing chroma until it fits sRGB. */
export function fromOklch(L: number, C: number, h: number): string {
  const l = Math.min(1, Math.max(0, L));
  let c = Math.max(0, C);
  if (!inGamut(linFromLch([l, c, h]))) {
    let lo = 0;
    let hi = c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(linFromLch([l, mid, h]))) lo = mid;
      else hi = mid;
    }
    c = lo;
  }
  return hexOf(linFromLch([l, c, h]).map(toGam) as RGB);
}

/* ------------------------------------------------------------ contrast (WCAG) */

export function luminance(hex: string): number {
  const [r, g, b] = rgbOf(hex).map(toLin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/* ------------------------------------------------------------ tones */

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Any colour → base, light, deep and an outline that keeps her silhouette clear on the night skies. */
export function tonesOf(hex: string): Tones {
  const base = normHex(hex) ?? '#b79cf0';
  const [L, C, h] = oklch(base);
  const light = fromOklch(L + (1 - L) * 0.45, C * 0.7, h);
  const deep = fromOklch(L * 0.8, C * 1.05, h);
  let shade: string;
  if (contrast(base, NIGHT) >= SILHOUETTE_MIN) {
    // an ink line: darker, a touch richer; very light colours get a deeper line so details still read
    shade = fromOklch(Math.max(0.2, L - 0.2 - Math.max(0, L - 0.8) * 0.6), Math.min(C * 1.1 + 0.01, 0.3), h);
  } else {
    // a rim: the first lighter tone that stands clear of the night
    let l = Math.min(0.9, L + 0.22);
    shade = fromOklch(l, C * 0.8, h);
    while (contrast(shade, NIGHT) < SILHOUETTE_MIN + 0.3 && l < 0.92) {
      l += 0.02;
      shade = fromOklch(l, C * 0.8, h);
    }
  }
  return { base, light, deep, shade };
}

/* ------------------------------------------------------------ swatches */

/** The pale iridescent "Diamond" body: drawn with a shifting pastel sheen. */
export const DIAMOND = '#e8f4ff';
/** Pastel sheen stops for the diamond dragon (pink → ice → mint → lilac). */
export const DIAMOND_SHEEN = ['#ffe6f4', '#e4f2ff', '#e2fff3', '#efe6ff'] as const;

export interface ColourSwatch {
  id: string;
  hex: string;
}

const sw = (id: string, hex: string): ColourSwatch => ({ id, hex });

/** Body: the full rainbow, pastel and deep tones, black, white, gold, silver, diamond and heart-rose. */
export const BODY_SWATCHES: readonly ColourSwatch[] = [
  sw('ruby', '#d8344f'),
  sw('heart-rose', '#ef5b8c'),
  sw('rose', '#f29bb8'),
  sw('ember', '#f27a4e'),
  sw('sunflower', '#f5c84f'),
  sw('mint', '#86d9a8'),
  sw('emerald', '#1f9d6b'),
  sw('teal', '#4fc0b8'),
  sw('sky', '#7fc3f2'),
  sw('midnight', '#4b5bb0'),
  sw('lilac', '#b79cf0'),
  sw('plum', '#6c3a9e'),
  sw('onyx', '#26222e'),
  sw('snow', '#f6f4fa'),
  sw('gold', '#d8a93b'),
  sw('silver', '#b9c2cf'),
  sw('diamond', DIAMOND),
];

export const BELLY_SWATCHES: readonly ColourSwatch[] = [
  sw('cream', '#fff1d6'),
  sw('blush', '#ffd6e0'),
  sw('butter', '#ffeaa0'),
  sw('peach', '#ffd2b8'),
  sw('seafoam', '#d2f5e6'),
  sw('lavender', '#e6dcff'),
  sw('pearl', '#eef4fb'),
  sw('gold', '#f2d27a'),
  sw('silver', '#dfe5ee'),
  sw('onyx', '#3a3442'),
];

export const MEMBRANE_SWATCHES: readonly ColourSwatch[] = [
  sw('heart-rose', '#ef5b8c'),
  sw('rose', '#f29bb8'),
  sw('ember', '#f27a4e'),
  sw('sunflower', '#f5c84f'),
  sw('mint', '#86d9a8'),
  sw('sky', '#7fc3f2'),
  sw('lilac', '#b79cf0'),
  sw('midnight', '#4b5bb0'),
  sw('snow', '#f6f4fa'),
  sw('gold', '#d8a93b'),
  sw('diamond', DIAMOND),
];

export const ACCENT_SWATCHES: readonly ColourSwatch[] = [
  sw('ivory', '#fbe7c6'),
  sw('gold', '#f2c66d'),
  sw('silver', '#dfe6ef'),
  sw('rose-gold', '#f0b8a0'),
  sw('pearl-pink', '#ffd6e6'),
  sw('ruby', '#d8344f'),
  sw('sapphire', '#3c6fd8'),
  sw('onyx', '#2e2a36'),
];

/* ------------------------------------------------------------ the derived palette */

export interface ColourChoice {
  body: string;
  /** null = derived from the body. */
  belly: string | null;
  membrane: string | null;
  accent: string | null;
}

export interface DragonPalette {
  body: Tones;
  belly: Tones;
  membrane: Tones;
  /** Horns, claws, spikes' tips. */
  horn: Tones;
  /** The tiny crown (gold unless she chose an accent). */
  crown: Tones;
  /** The "stars" pattern (white, or gold on very light dragons). */
  sparkle: string;
  /** Diamond only: gradient stops for the iridescent sheen. */
  sheen: readonly string[] | null;
}

const IVORY = '#fbe7c6';
const GOLD = '#f2c66d';

/** A belly that suits the body: lighter, softer, its hue nudged warm. */
export function derivedBelly(body: string): string {
  const [L, C, h] = oklch(body);
  // greys (black, white, silver) get a warm cream rather than a random hue
  const hue = C < 0.02 ? 80 : (h + 15) % 360;
  if (L > 0.88) return fromOklch(0.86, clamp(C * 0.6, 0.035, 0.09), hue);
  return fromOklch(clamp(L + 0.22, 0.84, 0.96), Math.min(C * 0.45, 0.07), hue);
}

/** A wing membrane that suits the body: a neighbouring hue, a little lighter. */
export function derivedMembrane(body: string): string {
  const [L, C, h] = oklch(body);
  return fromOklch(clamp(L + 0.08, 0.36, 0.92), C * 0.9, (h + 340) % 360);
}

const cache = new Map<string, DragonPalette>();

export function paletteOf(c: ColourChoice): DragonPalette {
  const key = `${c.body}|${c.belly}|${c.membrane}|${c.accent}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const body = normHex(c.body) ?? '#b79cf0';
  const diamond = body === DIAMOND;
  const p: DragonPalette = {
    body: tonesOf(body),
    belly: tonesOf(normHex(c.belly) ?? derivedBelly(body)),
    membrane: tonesOf(normHex(c.membrane) ?? (diamond ? '#f3e9ff' : derivedMembrane(body))),
    horn: tonesOf(normHex(c.accent) ?? IVORY),
    crown: tonesOf(normHex(c.accent) ?? GOLD),
    sparkle: oklch(body)[0] > 0.86 ? '#e8b64c' : '#ffffff',
    sheen: diamond ? DIAMOND_SHEEN : null,
  };
  if (cache.size > 200) cache.clear();
  cache.set(key, p);
  return p;
}
