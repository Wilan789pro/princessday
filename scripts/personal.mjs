#!/usr/bin/env node
/**
 * Personal words pipeline. The repository is public, so her letter, reasons
 * and notes are never committed. The app imports
 * src/content/personal.generated.json (git-ignored), which this script writes:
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
 *   === LETTER TITLE ===   === LETTER ===   === LETTER SIGNATURE ===
 *   === REASONS ===                       exactly 25 lines, one reason per line
 *   === OPEN WHEN: you miss me ===        up to 25 of these; an empty one is skipped
 *   === FINALE ===         === FINALE SIGNATURE ===
 *
 * Each heading on its own line; the text below it, up to the next heading, is
 * that section. Blank lines separate paragraphs. Old sections (SWEETEST
 * SURPRISE, NEXT CHAPTER, NEXT CHAPTER PLACE) are ignored. A copy-ready
 * template is private/messages.template.txt (and in PROGRESS.md).
 *
 * While REASONS or every OPEN WHEN is still empty, the example's placeholders
 * stand in (marked, so the release guard blocks them from 16 December).
 *
 * The words are never printed – only which source was used, or which section
 * is missing (by name), a count, or a line number.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = join(root, 'src/content/personal.example.json');
const GENERATED = join(root, 'src/content/personal.generated.json');
const MESSAGES = join(root, 'private/messages.txt');

export const REASONS_COUNT = 25;
export const OPEN_WHEN_MAX = 25;
/** Set on the generated file when the example's reasons / envelopes stand in for hers. */
export const EXAMPLE_REASONS = '_exampleReasons';
export const EXAMPLE_OPEN_WHEN = '_exampleOpenWhen';

const isStr = (v) => typeof v === 'string' && !!v.trim();

/** Field problems, by name and count only (never values). Reasons and envelopes may be left out (the example stands in). */
export function personalProblems(data) {
  const problems = [];
  const str = (v, path) => (isStr(v) ? null : problems.push(`${path} must be a non-empty string`));
  if (!data || typeof data !== 'object' || Array.isArray(data)) return ['the JSON must be an object'];
  const { royalLetter: l, finale: f, reasons: r, openWhen: o } = data;
  if (!l || typeof l !== 'object') problems.push('royalLetter is missing');
  else {
    str(l.title, 'royalLetter.title');
    // the letter's signature is optional (an empty one is not shown)
    if (l.signature !== undefined && typeof l.signature !== 'string') problems.push('royalLetter.signature must be a string');
    if (!Array.isArray(l.paragraphs) || !l.paragraphs.length) problems.push('royalLetter.paragraphs must be a non-empty array');
    else l.paragraphs.forEach((p, i) => str(p, `royalLetter.paragraphs[${i}]`));
  }
  if (r !== undefined) {
    if (!Array.isArray(r)) problems.push(`reasons must be an array of ${REASONS_COUNT} strings`);
    else {
      const n = r.filter(isStr).length;
      if (r.length !== REASONS_COUNT || n !== REASONS_COUNT) problems.push(`reasons has ${n} non-empty – it needs exactly ${REASONS_COUNT}`);
    }
  }
  if (o !== undefined) {
    if (!Array.isArray(o) || !o.length || o.length > OPEN_WHEN_MAX) problems.push(`openWhen must be an array of 1–${OPEN_WHEN_MAX} letters`);
    else
      o.forEach((x, i) => {
        if (!x || typeof x !== 'object') return problems.push(`openWhen[${i}] must be an object`);
        str(x.label, `openWhen[${i}].label`);
        if (!Array.isArray(x.paragraphs) || !x.paragraphs.length || !x.paragraphs.every(isStr)) problems.push(`openWhen[${i}].paragraphs must be a non-empty array of strings`);
      });
  }
  if (!f || typeof f !== 'object') problems.push('finale is missing');
  else {
    str(f.message, 'finale.message');
    str(f.signature, 'finale.signature');
  }
  return problems;
}

/** The plain-text sections, in template order. "OPEN WHEN: …" sections are matched apart (see OPEN_WHEN). */
export const SECTIONS = [
  { heading: 'LETTER TITLE', required: true },
  { heading: 'LETTER', required: true },
  { heading: 'LETTER SIGNATURE', required: false },
  { heading: 'REASONS', required: false },
  { heading: 'FINALE', required: true },
  { heading: 'FINALE SIGNATURE', required: true },
];
/** Sections of earlier versions: accepted and ignored, so an old file still works. */
export const LEGACY_SECTIONS = ['SWEETEST SURPRISE', 'NEXT CHAPTER', 'NEXT CHAPTER PLACE'];

/** A heading line: "=== NAME ===" (3 or more "=", case and extra spaces ignored). */
const HEADING = /^[ \t]*={3,}[ \t]*(.*?)[ \t]*={3,}[ \t]*$/;
/** "OPEN WHEN: you miss me" (the colon is optional; the label keeps her spelling). */
const OPEN_WHEN = /^open[ \t]+when[ \t]*:?[ \t]*(.*)$/i;
const norm = (h) => h.replace(/\s+/g, ' ').trim().toUpperCase();
/** Labels compare without case, curly quotes, a trailing "…" or extra spaces. */
export const labelKey = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/(\.\.\.|…)\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim();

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

/** One line (a title, a signature): its lines joined by spaces. */
const oneLine = (body) =>
  body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join(' ');

/** REASONS: one per non-empty line; a leading "12." / "12)" / "-" / "•" is dropped. */
export function reasonsOf(body) {
  return body
    .split('\n')
    .map((l) => l.trim().replace(/^(\d{1,2}[.)]|[-•*])\s+/, '').trim())
    .filter(Boolean);
}

/**
 * Plain text → the personal JSON shape. Problems name sections, counts and
 * line numbers only – never the words. Windows (CRLF) and old Mac (CR) line
 * endings and a byte-order mark are accepted.
 */
export function parseMessages(text) {
  const problems = [];
  const lines = String(text)
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n');
  const known = new Set(SECTIONS.map((s) => s.heading));
  const legacy = new Set(LEGACY_SECTIONS);
  const found = new Map();
  const letters = []; // { label, line, body: [] } in file order
  let current = null; // an array the following lines go into, or null (ignored)
  let stray = 0;
  let seen = false; // a heading has been met
  lines.forEach((line, i) => {
    const m = line.match(HEADING);
    if (!m) {
      if (current) current.push(line);
      else if (line.trim() && !stray && !seen) stray = i + 1;
      return;
    }
    seen = true;
    const ow = m[1].trim().match(OPEN_WHEN);
    if (ow) {
      const label = ow[1].replace(/\s+/g, ' ').trim();
      if (!label) problems.push(`line ${i + 1}: an OPEN WHEN heading needs its label, like "=== OPEN WHEN: you miss me ==="`);
      const dup = letters.find((x) => label && labelKey(x.label) === labelKey(label));
      if (dup) problems.push(`line ${i + 1}: this OPEN WHEN label already appears on line ${dup.line}`);
      const entry = { label, line: i + 1, body: [] };
      letters.push(entry);
      current = entry.body;
      return;
    }
    const name = norm(m[1]);
    if (legacy.has(name)) {
      current = null; // an older section: ignored
      return;
    }
    if (!known.has(name)) {
      problems.push(`line ${i + 1}: unknown section heading (expected one of: ${[...SECTIONS.map((s) => s.heading), 'OPEN WHEN: <label>'].join(', ')})`);
      current = null;
      return;
    }
    if (found.has(name)) problems.push(`section "${name}" appears more than once (line ${i + 1})`);
    current = [];
    found.set(name, current);
  });
  if (stray) problems.push(`line ${stray}: text before the first section heading – delete the template's instruction lines, or put the text under a "=== … ===" heading`);
  const body = (h) => (found.get(h) ?? []).join('\n');
  for (const s of SECTIONS) {
    if (!found.has(s.heading)) {
      if (s.required) problems.push(`section "${s.heading}" is missing`);
    } else if (s.required && !paragraphsOf(body(s.heading)).length) problems.push(`section "${s.heading}" is empty`);
  }
  const reasons = reasonsOf(body('REASONS'));
  if (reasons.length && reasons.length !== REASONS_COUNT) problems.push(`section "REASONS" has ${reasons.length} lines – it needs exactly ${REASONS_COUNT} (one reason per line)`);
  const openWhen = letters
    .filter((x) => x.label)
    .map((x) => ({ label: x.label, paragraphs: paragraphsOf(x.body.join('\n')) }))
    .filter((x) => x.paragraphs.length); // an empty envelope is skipped
  if (openWhen.length > OPEN_WHEN_MAX) problems.push(`${openWhen.length} OPEN WHEN sections have words – at most ${OPEN_WHEN_MAX}`);
  if (problems.length) return { data: null, problems };
  const data = {
    royalLetter: { title: oneLine(body('LETTER TITLE')), paragraphs: paragraphsOf(body('LETTER')), signature: oneLine(body('LETTER SIGNATURE')) },
    ...(reasons.length ? { reasons } : {}),
    ...(openWhen.length ? { openWhen } : {}),
    finale: { message: paragraphsOf(body('FINALE')).join('\n\n'), signature: oneLine(body('FINALE SIGNATURE')) },
  };
  return { data, problems: personalProblems(data) };
}

/** Fill what is not written yet from the example – marked, so the release guard sees it. */
export function withExampleGaps(data, example) {
  const out = { ...data };
  const notes = [];
  if (out.reasons === undefined) {
    out.reasons = example.reasons;
    out[EXAMPLE_REASONS] = true;
    notes.push('REASONS not written yet – the 25 placeholders stand in');
  }
  if (out.openWhen === undefined) {
    out.openWhen = example.openWhen;
    out[EXAMPLE_OPEN_WHEN] = true;
    notes.push('no OPEN WHEN letter written yet – the placeholder envelopes stand in');
  }
  for (const k of ['sweetestSurprise', 'nextChapter']) delete out[k]; // older JSON: ignored
  return { data: out, notes };
}

/** Write the generated file, or stop with the problems (names and counts only, never the words). */
function writeFrom(data, problems, source) {
  if (problems.length) {
    console.error(`Personal words: ${source} is incomplete (the words are not shown):\n  - ${problems.join('\n  - ')}`);
    process.exit(1);
  }
  const { data: full, notes } = withExampleGaps(data, JSON.parse(readFileSync(EXAMPLE, 'utf8')));
  delete full._placeholder;
  writeFileSync(GENERATED, JSON.stringify(full, null, 2));
  console.log(`Personal words: written from ${source}.`);
  for (const n of notes) console.log(`Personal words: ${n} (a release is blocked from 16 December until it is).`);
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
