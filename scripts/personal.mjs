#!/usr/bin/env node
/**
 * Personal words pipeline. The repository is public, so her letter and notes
 * are never committed. The app imports src/content/personal.generated.json
 * (git-ignored), which this script writes:
 *
 *   node scripts/personal.mjs            – local: from private/messages.txt if it exists
 *                                          (private/ is git-ignored); otherwise keep the
 *                                          generated file, or copy the example if there is none
 *   node scripts/personal.mjs --from-env – CI: from the PRISM_PERSONAL_TXT secret (the same
 *                                          plain text) if set, else PRISM_PERSONAL_JSON,
 *                                          else the example
 *
 * The plain-text format (no JSON, no escaping – any characters are fine):
 *
 *   === LETTER TITLE ===          === LETTER ===          === LETTER SIGNATURE ===
 *   === SWEETEST SURPRISE ===     === NEXT CHAPTER ===    === NEXT CHAPTER PLACE ===  (optional)
 *   === FINALE ===                === FINALE SIGNATURE ===
 *
 * Each heading on its own line; the text below it, up to the next heading, is
 * that section. Blank lines separate paragraphs. A copy-ready template is
 * private/messages.template.txt (and in PROGRESS.md).
 *
 * The words are never printed – only which source was used, or which section
 * or field is missing (by name), or a line number.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = join(root, 'src/content/personal.example.json');
const GENERATED = join(root, 'src/content/personal.generated.json');
const MESSAGES = join(root, 'private/messages.txt');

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

/** The plain-text sections, in template order. All are required except the place. */
export const SECTIONS = [
  { heading: 'LETTER TITLE', required: true },
  { heading: 'LETTER', required: true },
  { heading: 'LETTER SIGNATURE', required: true },
  { heading: 'SWEETEST SURPRISE', required: true },
  { heading: 'NEXT CHAPTER', required: true },
  { heading: 'NEXT CHAPTER PLACE', required: false },
  { heading: 'FINALE', required: true },
  { heading: 'FINALE SIGNATURE', required: true },
];

/** A heading line: "=== NAME ===" (3 or more "=", case and extra spaces ignored). */
const HEADING = /^[ \t]*={3,}[ \t]*(.*?)[ \t]*={3,}[ \t]*$/;
const norm = (h) => h.replace(/\s+/g, ' ').trim().toUpperCase();

/** Paragraphs: split on blank lines; each trimmed; line breaks inside a paragraph kept. */
export function paragraphsOf(body) {
  return body
    .split(/\n[ \t]*\n/)
    .map((p) =>
      p
        .split('\n')
        .map((l) => l.trimEnd())
        .join('\n')
        .trim(),
    )
    .filter(Boolean);
}

/** One line (a title, a signature, a place): its lines joined by spaces. */
const oneLine = (body) =>
  body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' ');

/**
 * Plain text → the personal JSON shape. Problems name sections and line
 * numbers only – never the words. Windows (CRLF) and old Mac (CR) line endings
 * and a byte-order mark are accepted.
 */
export function parseMessages(text) {
  const problems = [];
  const lines = String(text)
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n');
  const known = new Set(SECTIONS.map((s) => s.heading));
  const found = new Map();
  let current = null;
  let stray = 0;
  lines.forEach((line, i) => {
    const m = line.match(HEADING);
    if (m) {
      const name = norm(m[1]);
      if (!known.has(name)) {
        problems.push(`line ${i + 1}: unknown section heading (expected one of: ${SECTIONS.map((s) => s.heading).join(', ')})`);
        current = null;
        return;
      }
      if (found.has(name)) problems.push(`section "${name}" appears more than once (line ${i + 1})`);
      current = name;
      found.set(name, []);
      return;
    }
    if (current) found.get(current).push(line);
    else if (line.trim() && !stray) stray = i + 1;
  });
  if (stray) problems.push(`line ${stray}: text before the first section heading – delete the template's instruction lines, or put the text under a "=== … ===" heading`);
  const body = (h) => (found.get(h) ?? []).join('\n');
  for (const s of SECTIONS) {
    if (!found.has(s.heading)) {
      if (s.required) problems.push(`section "${s.heading}" is missing`);
    } else if (s.required && !paragraphsOf(body(s.heading)).length) problems.push(`section "${s.heading}" is empty`);
  }
  if (problems.length) return { data: null, problems };
  const place = oneLine(body('NEXT CHAPTER PLACE'));
  const data = {
    royalLetter: { title: oneLine(body('LETTER TITLE')), paragraphs: paragraphsOf(body('LETTER')), signature: oneLine(body('LETTER SIGNATURE')) },
    sweetestSurprise: { message: paragraphsOf(body('SWEETEST SURPRISE')).join('\n\n') },
    nextChapter: { message: paragraphsOf(body('NEXT CHAPTER')).join('\n\n'), ...(place ? { placeName: place } : {}) },
    finale: { message: paragraphsOf(body('FINALE')).join('\n\n'), signature: oneLine(body('FINALE SIGNATURE')) },
  };
  return { data, problems: personalProblems(data) };
}

/** Write the generated file, or stop with the problems (names only, never the words). */
function writeFrom(data, problems, source) {
  if (problems.length) {
    console.error(`Personal words: ${source} is incomplete (the words are not shown):\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  delete data._placeholder;
  writeFileSync(GENERATED, JSON.stringify(data, null, 2));
  console.log(`Personal words: written from ${source}.`);
}

function main() {
  const fromEnv = process.argv.includes('--from-env');
  const txt = process.env.PRISM_PERSONAL_TXT;
  const json = process.env.PRISM_PERSONAL_JSON;
  if (fromEnv && txt && txt.trim()) {
    if (json && json.trim()) console.log('Personal words: both PRISM_PERSONAL_TXT and PRISM_PERSONAL_JSON are set – using PRISM_PERSONAL_TXT.');
    const { data, problems } = parseMessages(txt);
    return writeFrom(data, problems, 'the PRISM_PERSONAL_TXT secret');
  }
  if (fromEnv && json && json.trim()) {
    let data;
    try {
      data = JSON.parse(json);
    } catch {
      console.error('PRISM_PERSONAL_JSON is set but is not valid JSON (contents not shown).');
      process.exit(1);
    }
    return writeFrom(data, personalProblems(data), 'the PRISM_PERSONAL_JSON secret');
  }
  if (!fromEnv && existsSync(MESSAGES)) {
    const { data, problems } = parseMessages(readFileSync(MESSAGES, 'utf8'));
    return writeFrom(data, problems, 'private/messages.txt');
  }
  if (fromEnv || !existsSync(GENERATED)) {
    copyFileSync(EXAMPLE, GENERATED);
    console.log('Personal words: using the placeholder example (no PRISM_PERSONAL_TXT / PRISM_PERSONAL_JSON secret, no private/messages.txt).');
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
