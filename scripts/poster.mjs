#!/usr/bin/env node
/**
 * The 1D poster pipeline (her painting, framed on the Lounge wall). The
 * repository is public, so the image is never committed. The Lounge loads
 * src/assets/generated/1D_poster.<ext> (git-ignored) lazily, if it exists;
 * otherwise it shows an empty frame. This script writes that file:
 *
 *   node scripts/poster.mjs            – local: copy private/1D_poster.(jpg|jpeg|png|webp)
 *                                        if present (private/ is git-ignored), else remove
 *                                        any stale generated copy
 *   node scripts/poster.mjs --from-env – CI: decode the PRISM_POSTER_B64 secret (base64 of
 *                                        the image) if set, else no poster
 *
 * The image is only checked (type from its first bytes, size) – never resized:
 * no image library is installed, so the owner resizes it before encoding
 * (PROGRESS.md → "Owner: the poster"). The secret is never printed.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PRIVATE = join(root, 'private');
const OUT_DIR = join(root, 'src/assets/generated');
const NAME = '1D_poster';
/** GitHub secrets are limited to 48 KB; base64 grows data by 4/3, so the image itself must stay under ~36 KB. */
export const SECRET_LIMIT = 48 * 1024;
export const IMAGE_LIMIT_FOR_SECRET = Math.floor((SECRET_LIMIT * 3) / 4) - 64;
/** Above this a local poster still works but would make the Lounge heavy: resize it. */
export const LOCAL_WARN = 250 * 1024;
/** Release guard: from this moment a missing poster is reported as a warning (never a failure). */
export const POSTER_WARN_FROM = Date.parse('2026-12-16T00:00:00+04:00');

/** The image type from its first bytes, or null. */
export function sniff(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

/** Decode the secret's text: plain base64 (line breaks allowed) or a data: URL. */
export function decodeSecret(text) {
  const body = String(text).trim().replace(/^data:image\/[a-z+]+;base64,/i, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(body)) return null;
  return Buffer.from(body, 'base64');
}

function clearGenerated() {
  if (!existsSync(OUT_DIR)) return;
  for (const f of readdirSync(OUT_DIR)) if (f.startsWith(NAME + '.')) rmSync(join(OUT_DIR, f));
}

function write(buf, type, source) {
  clearGenerated();
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, `${NAME}.${type}`), buf);
  console.log(`Poster: written from ${source} (${type}, ${Math.round(buf.length / 1024)} KB).`);
}

function missing(why) {
  clearGenerated();
  console.log(`Poster: none (${why}) – the Lounge shows an empty frame.`);
  if (process.env.PRISM_RELEASE === '1' && Date.now() >= POSTER_WARN_FROM) {
    // A GitHub Actions warning annotation: visible on the run, never fails it.
    console.log('::warning title=Poster missing::No PRISM_POSTER_B64 secret – the Lounge will show an empty frame (see PROGRESS.md → Owner: the poster).');
  }
}

function main() {
  const fromEnv = process.argv.includes('--from-env');
  const secret = process.env.PRISM_POSTER_B64;
  if (fromEnv && secret && secret.trim()) {
    const buf = decodeSecret(secret);
    const type = buf && sniff(buf);
    if (!type) {
      console.error('PRISM_POSTER_B64 is set but is not base64 of a JPEG, PNG or WebP image (contents not shown).');
      process.exit(1);
    }
    write(buf, type, 'the PRISM_POSTER_B64 secret');
    return;
  }
  if (fromEnv) return missing('no PRISM_POSTER_B64 secret');
  const file = ['webp', 'jpg', 'jpeg', 'png'].map((e) => join(PRIVATE, `${NAME}.${e}`)).find(existsSync);
  if (!file) return missing(`no private/${NAME}.(jpg|png|webp)`);
  const buf = readFileSync(file);
  const type = sniff(buf);
  if (!type) {
    console.error(`private/${NAME}: not a JPEG, PNG or WebP image – skipped.`);
    return missing('unreadable local file');
  }
  if (buf.length > LOCAL_WARN) console.warn(`Poster: the local file is ${Math.round(buf.length / 1024)} KB – resize it to about 600 px on the long side (PROGRESS.md → Owner: the poster).`);
  if (buf.length > IMAGE_LIMIT_FOR_SECRET) console.warn(`Poster: at ${Math.round(buf.length / 1024)} KB it is too big for a GitHub secret (image ≤ ${Math.round(IMAGE_LIMIT_FOR_SECRET / 1024)} KB).`);
  write(buf, type, `private/${NAME}.${type === 'jpg' && file.endsWith('jpeg') ? 'jpeg' : type}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
