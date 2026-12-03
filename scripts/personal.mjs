#!/usr/bin/env node
/**
 * Personal words pipeline. The repository is public, so her letter and notes
 * are never committed. The app imports src/content/personal.generated.json
 * (git-ignored), which this script writes:
 *
 *   node scripts/personal.mjs            – copy the example if the file is missing
 *   node scripts/personal.mjs --from-env – CI: write it from the PRISM_PERSONAL_JSON
 *                                          secret if set, otherwise from the example
 *
 * The secret's contents are never printed – only which source was used, or
 * which field is invalid.
 */
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = join(root, 'src/content/personal.example.json');
const GENERATED = join(root, 'src/content/personal.generated.json');

/** Field problems, by name only (never values). */
export function personalProblems(data) {
  const problems = [];
  const str = (v, path) => (typeof v === 'string' && v.trim() ? null : problems.push(`${path} must be a non-empty string`));
  if (!data || typeof data !== 'object' || Array.isArray(data)) return ['the JSON must be an object'];
  const { royalLetter: l, sweetestSurprise: s, nextChapter: n, finale: f } = data;
  if (!l || typeof l !== 'object') problems.push('royalLetter is missing');
  else {
    str(l.title, 'royalLetter.title');
    str(l.signature, 'royalLetter.signature');
    if (!Array.isArray(l.paragraphs) || !l.paragraphs.length) problems.push('royalLetter.paragraphs must be a non-empty array');
    else l.paragraphs.forEach((p, i) => str(p, `royalLetter.paragraphs[${i}]`));
  }
  if (!s || typeof s !== 'object') problems.push('sweetestSurprise is missing');
  else str(s.message, 'sweetestSurprise.message');
  if (!n || typeof n !== 'object') problems.push('nextChapter is missing');
  else {
    str(n.message, 'nextChapter.message');
    if (n.placeName !== undefined && typeof n.placeName !== 'string') problems.push('nextChapter.placeName must be a string (or left out)');
  }
  if (!f || typeof f !== 'object') problems.push('finale is missing');
  else {
    str(f.message, 'finale.message');
    str(f.signature, 'finale.signature');
  }
  return problems;
}

function main() {
  const fromEnv = process.argv.includes('--from-env');
  const secret = process.env.PRISM_PERSONAL_JSON;
  if (fromEnv && secret && secret.trim()) {
    let data;
    try {
      data = JSON.parse(secret);
    } catch {
      console.error('PRISM_PERSONAL_JSON is set but is not valid JSON (contents not shown).');
      process.exit(1);
    }
    const problems = personalProblems(data);
    if (problems.length) {
      console.error(`PRISM_PERSONAL_JSON is set but incomplete: ${problems.join('; ')}.`);
      process.exit(1);
    }
    delete data._placeholder;
    writeFileSync(GENERATED, JSON.stringify(data, null, 2));
    console.log('Personal words: written from the PRISM_PERSONAL_JSON secret.');
    return;
  }
  if (fromEnv || !existsSync(GENERATED)) {
    copyFileSync(EXAMPLE, GENERATED);
    console.log('Personal words: using the placeholder example (no PRISM_PERSONAL_JSON).');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
