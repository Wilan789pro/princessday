import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import example from './personal.example.json';
import { OPEN_WHEN_ENVELOPES, labelKey as appLabelKey, toneFor } from './heart';
import { EXAMPLE_OPEN_WHEN, EXAMPLE_REASONS, PLACEHOLDER_MARK, REASONS_COUNT, readPersonal } from './personal';
import { LEGACY_SECTIONS, SECTIONS, labelKey, paragraphsOf, parseMessages, personalProblems, reasonsOf, withExampleGaps } from '../../scripts/personal.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const SCRIPT = fileURLToPath(new URL('../../scripts/personal.mjs', import.meta.url));
const GENERATED = fileURLToPath(new URL('./personal.generated.json', import.meta.url));
const TEMPLATE = fileURLToPath(new URL('../../private/messages.template.txt', import.meta.url));

const REASONS = Array.from({ length: 25 }, (_, i) => `Because ${i + 1}`);
const REAL = {
  royalLetter: { title: 'T', paragraphs: ['One.', 'Two.'], signature: 'S' },
  reasons: REASONS,
  openWhen: [{ label: 'you miss me', paragraphs: ['Close your eyes.'] }],
  finale: { message: 'F', signature: 'S' },
};

describe('personal words pipeline', () => {
  it('the committed example is complete and carries the placeholder marker', () => {
    expect((example as Record<string, unknown>)[PLACEHOLDER_MARK]).toBe(true);
    expect(personalProblems(example)).toEqual([]);
    const { words, isExample } = readPersonal(example);
    expect(isExample).toBe(true);
    expect(words.royalLetter.paragraphs.length).toBeGreaterThan(0);
    expect(words.reasons).toHaveLength(25);
    // the example set: all ten envelopes, in order
    expect(words.openWhen.map((l) => appLabelKey(l.label))).toEqual(OPEN_WHEN_ENVELOPES.map((e) => e.key));
    // obviously placeholders: every text is in [square brackets]
    for (const t of [words.royalLetter.title, ...words.royalLetter.paragraphs, ...words.reasons, ...words.openWhen.flatMap((l) => l.paragraphs), words.finale.message]) expect(t).toMatch(/^\[.*\]$/);
  });

  it('real words are read as they are; missing or broken fields never crash', () => {
    expect(readPersonal(REAL)).toEqual({ isExample: false, words: REAL });
    const { words, isExample } = readPersonal({ royalLetter: { paragraphs: [1, ''] }, reasons: ['only one'], openWhen: [{ label: '', paragraphs: ['x'] }, 7] });
    expect(words.royalLetter.paragraphs).toEqual(['…']);
    expect(words.reasons).toHaveLength(25);
    expect(words.reasons[0]).toBe('only one');
    expect(words.reasons[24]).toBe('[Reason 25]');
    expect(words.openWhen).toHaveLength(1);
    expect(isExample).toBe(true); // incomplete reasons / no letters count as placeholders
    expect(readPersonal(null).words.reasons).toHaveLength(25);
    // the script's marks count too
    expect(readPersonal({ ...REAL, [EXAMPLE_REASONS]: true }).isExample).toBe(true);
    expect(readPersonal({ ...REAL, [EXAMPLE_OPEN_WHEN]: true }).isExample).toBe(true);
  });

  it('the generated file is git-ignored and only ever imported by lazy gift chunks', () => {
    expect(readFileSync(new URL('../../.gitignore', import.meta.url), 'utf8')).toContain('src/content/personal.generated.json');
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    expect(app).not.toMatch(/personal/);
  });

  it('CI writes the file from the secret before type-check, never echoing it', () => {
    const wf = readFileSync(new URL('../../.github/workflows/deploy.yml', import.meta.url), 'utf8');
    const step = wf.indexOf('node scripts/personal.mjs --from-env');
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(wf.indexOf('npm run typecheck'));
    expect(wf).toContain('PRISM_PERSONAL_JSON: ${{ secrets.PRISM_PERSONAL_JSON }}');
    expect(wf).not.toMatch(/echo[^\n]*PRISM_PERSONAL_JSON/);
    expect(wf).toContain('PRISM_PERSONAL_TXT: ${{ secrets.PRISM_PERSONAL_TXT }}');
    expect(wf).not.toMatch(/echo[^\n]*PRISM_PERSONAL_TXT/);
  });

  it('the script validates by field name and count and never prints the secret', () => {
    expect(personalProblems({ ...REAL, finale: { message: '' } })).toEqual(['finale.message must be a non-empty string', 'finale.signature must be a non-empty string']);
    expect(personalProblems({ ...REAL, reasons: REASONS.slice(1) })).toEqual(['reasons has 24 non-empty – it needs exactly 25']);
    expect(personalProblems({ ...REAL, openWhen: [] })).toEqual(['openWhen must be an array of 1–25 letters']);
    // the Royal Letter's signature is optional (an empty one is simply not shown)
    expect(personalProblems({ ...REAL, royalLetter: { ...REAL.royalLetter, signature: '' } })).toEqual([]);
    expect(personalProblems({ ...REAL, royalLetter: { title: 'T', paragraphs: ['P'] } })).toEqual([]);
    const before = existsSync(GENERATED) ? readFileSync(GENERATED, 'utf8') : null;
    try {
      const secret = JSON.stringify({ ...REAL, finale: { message: 'TOP-SECRET-WORDS', signature: 'S' } });
      const ok = execFileSync('node', [SCRIPT, '--from-env'], { cwd: root, env: { ...process.env, PRISM_PERSONAL_TXT: '', PRISM_PERSONAL_JSON: secret } }).toString();
      expect(ok).not.toContain('TOP-SECRET-WORDS');
      expect(JSON.parse(readFileSync(GENERATED, 'utf8')).finale.message).toBe('TOP-SECRET-WORDS');
      let failed = '';
      try {
        execFileSync('node', [SCRIPT, '--from-env'], { cwd: root, env: { ...process.env, PRISM_PERSONAL_TXT: '', PRISM_PERSONAL_JSON: '{"finale": "TOP-SECRET-WORDS"' }, stdio: 'pipe' });
      } catch (e) {
        failed = String((e as { stderr?: Buffer }).stderr ?? '');
      }
      expect(failed).toMatch(/not valid JSON/);
      expect(failed).not.toContain('TOP-SECRET-WORDS');
      // no secret → the example
      execFileSync('node', [SCRIPT, '--from-env'], { cwd: root, env: { ...process.env, PRISM_PERSONAL_TXT: '', PRISM_PERSONAL_JSON: '' } });
      expect(JSON.parse(readFileSync(GENERATED, 'utf8'))[PLACEHOLDER_MARK]).toBe(true);
    } finally {
      if (before === null) rmSync(GENERATED, { force: true });
      else writeFileSync(GENERATED, before);
    }
  });
});

/** A complete messages.txt; `nl` picks the line ending. */
function messages(nl = '\n', drop: string[] = [], extra: [string, string][] = []): string {
  const parts: [string, string][] = [
    ['LETTER TITLE', 'For my "Princess" 👑'],
    ['LETTER', 'First paragraph – it’s here,\nstill the first paragraph.\n\n\nSecond: "quotes", \'single\', apostrophes’ and emojis 💖💎✨.\n\nThird & last <b>not html</b> \\ backslash ${not a template}.'],
    ['LETTER SIGNATURE', 'Always yours ❤️'],
    ['REASONS', REASONS.map((r, i) => (i === 2 ? `3. ${r}` : i === 3 ? `- ${r}` : r)).join('\n') + '\n\n'],
    ['OPEN WHEN: you miss me', 'Close your eyes.\n\nI am right there.'],
    ['OPEN WHEN: you’re feeling sad', ''],
    ['OPEN WHEN: Something only we know…', 'Pancakes.'],
    ['FINALE', 'Happy birthday.\n\nAll my love.'],
    ['FINALE SIGNATURE', '— me'],
    ...extra,
  ];
  return parts
    .filter(([h]) => !drop.includes(h))
    .map(([h, body]) => `=== ${h} ===\n${body}\n`)
    .join('\n')
    .replace(/\n/g, nl);
}

describe('personal words as plain text (private/messages.txt or PRISM_PERSONAL_TXT)', () => {
  it('turns the sections into the JSON shape: 25 reasons, the written envelopes (empty ones skipped)', () => {
    const { data, problems } = parseMessages(messages());
    expect(problems).toEqual([]);
    expect(data).toEqual({
      royalLetter: {
        title: 'For my "Princess" 👑',
        paragraphs: [
          'First paragraph – it’s here,\nstill the first paragraph.',
          'Second: "quotes", \'single\', apostrophes’ and emojis 💖💎✨.',
          'Third & last <b>not html</b> \\ backslash ${not a template}.',
        ],
        signature: 'Always yours ❤️',
      },
      reasons: REASONS, // a leading "3." or "-" is dropped
      openWhen: [
        { label: 'you miss me', paragraphs: ['Close your eyes.', 'I am right there.'] },
        { label: 'Something only we know…', paragraphs: ['Pancakes.'] },
      ],
      finale: { message: 'Happy birthday.\n\nAll my love.', signature: '— me' },
    });
    // and the app reads it like any secret
    const read = readPersonal(data);
    expect(read.isExample).toBe(false);
    expect(read.words.reasons).toHaveLength(REASONS_COUNT);
  });

  it('an envelope label maps to its colour (case, curly quotes and "…" forgiven); unknown labels are neutral gold', () => {
    expect(labelKey('You’re Feeling  SAD…')).toBe("you're feeling sad");
    expect(appLabelKey('You’re Feeling  SAD…')).toBe(labelKey('You’re Feeling  SAD…'));
    expect(toneFor('You’re feeling sad').colour).toBe('dusty powder blue');
    expect(toneFor("you can't sleep")).toMatchObject({ colour: 'midnight indigo with stars', stars: true });
    expect(toneFor('you’ve achieved something big')).toMatchObject({ diamond: true });
    expect(toneFor('Something only we know').colour).toBe('gold');
    expect(OPEN_WHEN_ENVELOPES.map((e) => e.colour)).toEqual([
      'rose pink',
      'dusty powder blue',
      'sage green',
      'sunshine yellow',
      'midnight indigo with stars',
      'coral',
      'royal purple',
      'diamond silver',
      'warm apricot',
      'fresh teal',
    ]);
  });

  it('REASONS must hold exactly 25 lines – the error gives the count, never the words', () => {
    const short = parseMessages(messages().replace('Because 25\n', '').replace('Because 1\n', 'SECRET-REASON\nSECRET-TWO\nSECRET-3\n'));
    expect(short.data).toBeNull();
    expect(short.problems).toEqual(['section "REASONS" has 26 lines – it needs exactly 25 (one reason per line)']);
    expect(short.problems.join(' ')).not.toMatch(/SECRET/);
    expect(reasonsOf('1. a\n 2) b \n\n• c\n* d\n-e')).toEqual(['a', 'b', 'c', 'd', '-e']);
  });

  it('up to 25 envelopes; more is an error by count; a repeated label or a missing label is named by line', () => {
    const extra = (n: number) => Array.from({ length: n }, (_, i): [string, string] => [`OPEN WHEN: extra ${i}`, 'words']);
    const ok = parseMessages(messages('\n', [], extra(23)));
    expect(ok.problems).toEqual([]);
    expect(ok.data?.openWhen).toHaveLength(25);
    const r = parseMessages(messages('\n', [], extra(24)));
    expect(r.problems).toEqual(['26 OPEN WHEN sections have words – at most 25']);
    const dup = parseMessages(messages('\n', [], [['OPEN WHEN: You Miss Me', 'again']]));
    expect(dup.problems.join(' ')).toMatch(/line \d+: this OPEN WHEN label already appears on line \d+/);
    const bare = parseMessages(messages('\n', [], [['OPEN WHEN:', 'words']]));
    expect(bare.problems.join(' ')).toMatch(/an OPEN WHEN heading needs its label/);
  });

  it('REASONS and OPEN WHEN may still be empty: the example stands in, marked for the release guard', () => {
    const empty = messages()
      .replace(/=== REASONS ===\n[\s\S]*?\n\n\n/, '=== REASONS ===\n\n')
      .replace(/=== OPEN WHEN: you miss me ===\n[\s\S]*?(?==== FINALE ===)/, '');
    const { data, problems } = parseMessages(empty.replace('Pancakes.', ''));
    expect(problems).toEqual([]);
    expect(data).not.toHaveProperty('reasons');
    expect(data).not.toHaveProperty('openWhen');
    const filled = withExampleGaps(data, example);
    expect(filled.data[EXAMPLE_REASONS]).toBe(true);
    expect(filled.data[EXAMPLE_OPEN_WHEN]).toBe(true);
    expect(filled.notes).toHaveLength(2);
    expect(readPersonal(filled.data).isExample).toBe(true);
    // her real words: no marks
    expect(withExampleGaps(parseMessages(messages()).data, example).notes).toEqual([]);
  });

  it('older files still work: SWEETEST SURPRISE / NEXT CHAPTER sections are ignored', () => {
    const old = messages('\n', [], [
      ['SWEETEST SURPRISE', 'SECRET-OLD'],
      ['NEXT CHAPTER', 'x'],
      ['NEXT CHAPTER PLACE', 'y'],
    ]);
    const r = parseMessages(old);
    expect(r.problems).toEqual([]);
    expect(JSON.stringify(r.data)).not.toContain('SECRET-OLD');
    expect(LEGACY_SECTIONS).toEqual(['SWEETEST SURPRISE', 'NEXT CHAPTER', 'NEXT CHAPTER PLACE']);
    const json = withExampleGaps({ ...REAL, sweetestSurprise: { message: 'm' }, nextChapter: { message: 'n' } }, example).data;
    expect(json).not.toHaveProperty('sweetestSurprise');
    expect(json).not.toHaveProperty('nextChapter');
  });

  it('blank lines separate paragraphs; extra blank lines and trailing spaces are ignored', () => {
    expect(paragraphsOf('\n\n  a  \nb   \n\n\n   \n\nc\n\n')).toEqual(['a\nb', 'c']);
    expect(paragraphsOf('   \n\n')).toEqual([]);
  });

  it('Windows (CRLF) and old Mac (CR) line endings and a byte-order mark give the same result', () => {
    const unix = parseMessages(messages()).data;
    expect(parseMessages(messages('\r\n')).data).toEqual(unix);
    expect(parseMessages(messages('\r')).data).toEqual(unix);
    expect(parseMessages('﻿' + messages('\r\n')).data).toEqual(unix);
    expect(JSON.stringify(parseMessages(messages('\r\n')).data)).not.toContain('\\r');
  });

  it('headings forgive case, spacing and longer bars', () => {
    const loose = messages().replace('=== LETTER SIGNATURE ===', '  =====   letter   signature =====  ').replace('=== OPEN WHEN: you miss me ===', '==== open when you miss me ====');
    expect(parseMessages(loose).problems).toEqual([]);
  });

  it('the letter and finale sections are required and named when missing or empty – never the words', () => {
    for (const s of SECTIONS.filter((x) => x.required)) {
      const r = parseMessages(messages('\n', [s.heading]));
      expect(r.data, s.heading).toBeNull();
      expect(r.problems, s.heading).toEqual([`section "${s.heading}" is missing`]);
    }
    expect(SECTIONS.find((s) => s.heading === 'REASONS')?.required).toBe(false);
    // the Royal Letter may be unsigned: an empty LETTER SIGNATURE is fine (nothing is shown)
    expect(SECTIONS.find((s) => s.heading === 'LETTER SIGNATURE')?.required).toBe(false);
    const unsigned = parseMessages(messages().replace('Always yours ❤️', '   '));
    expect(unsigned.problems).toEqual([]);
    expect(unsigned.data?.royalLetter.signature).toBe('');
    // the finale's signature is still required
    expect(SECTIONS.find((s) => s.heading === 'FINALE SIGNATURE')?.required).toBe(true);
    const all = parseMessages('');
    expect(all.problems).toHaveLength(SECTIONS.filter((x) => x.required).length);
  });

  it('stray text, unknown and repeated headings are reported by line number only', () => {
    const r = parseMessages('SECRET-BEFORE\n' + messages() + '\n=== LETER ===\nSECRET-AFTER\n=== FINALE ===\nagain');
    expect(r.data).toBeNull();
    expect(r.problems.join(' ')).toMatch(/line 1: text before the first section heading/);
    expect(r.problems.join(' ')).toMatch(/unknown section heading/);
    expect(r.problems.join(' ')).toMatch(/section "FINALE" appears more than once/);
    expect(r.problems.join(' ')).not.toMatch(/SECRET/);
  });

  it('CI: PRISM_PERSONAL_TXT is used (over PRISM_PERSONAL_JSON), a gap names the section, the words are never printed', () => {
    const before = existsSync(GENERATED) ? readFileSync(GENERATED, 'utf8') : null;
    const run = (env: Record<string, string>) => {
      try {
        return { out: execFileSync('node', [SCRIPT, '--from-env'], { cwd: root, env: { ...process.env, ...env }, stdio: 'pipe' }).toString(), ok: true };
      } catch (e) {
        const x = e as { stdout?: Buffer; stderr?: Buffer };
        return { out: String(x.stdout ?? '') + String(x.stderr ?? ''), ok: false };
      }
    };
    try {
      const secret = messages('\r\n').replace('Because 7', 'TOP-SECRET-TXT');
      const ok = run({ PRISM_PERSONAL_TXT: secret, PRISM_PERSONAL_JSON: JSON.stringify(REAL) });
      expect(ok.ok).toBe(true);
      expect(ok.out).toMatch(/using PRISM_PERSONAL_TXT/);
      expect(ok.out).not.toMatch(/TOP-SECRET|Pancakes|Always yours/);
      const written = JSON.parse(readFileSync(GENERATED, 'utf8'));
      expect(written.reasons[6]).toBe('TOP-SECRET-TXT');
      expect(written).not.toHaveProperty(EXAMPLE_REASONS);
      const bad = run({ PRISM_PERSONAL_TXT: messages('\n', ['FINALE SIGNATURE']).replace('Because 7', 'TOP-SECRET-TXT'), PRISM_PERSONAL_JSON: '' });
      expect(bad.ok).toBe(false);
      expect(bad.out).toMatch(/section "FINALE SIGNATURE" is missing/);
      expect(bad.out).not.toMatch(/TOP-SECRET|Pancakes|Always yours/);
      // an old-format secret (no REASONS, no OPEN WHEN) still deploys before the deadline, with placeholders and a note
      const old = run({ PRISM_PERSONAL_TXT: messages('\n', ['REASONS', 'OPEN WHEN: you miss me', 'OPEN WHEN: you’re feeling sad', 'OPEN WHEN: Something only we know…'], [['SWEETEST SURPRISE', 'TOP-SECRET-OLD']]), PRISM_PERSONAL_JSON: '' });
      expect(old.ok).toBe(true);
      expect(old.out).toMatch(/REASONS not written yet/);
      expect(old.out).not.toMatch(/TOP-SECRET/);
      expect(readPersonal(JSON.parse(readFileSync(GENERATED, 'utf8'))).isExample).toBe(true);
      // the JSON secret alone still works
      const json = run({ PRISM_PERSONAL_TXT: '', PRISM_PERSONAL_JSON: JSON.stringify(REAL) });
      expect(json.ok).toBe(true);
      expect(json.out).toMatch(/PRISM_PERSONAL_JSON secret/);
    } finally {
      if (before === null) rmSync(GENERATED, { force: true });
      else writeFileSync(GENERATED, before);
    }
  });

  it('private/ (messages.txt, the template) is git-ignored', () => {
    expect(readFileSync(new URL('../../.gitignore', import.meta.url), 'utf8')).toMatch(/^private\/$/m);
  });

  it.skipIf(!existsSync(TEMPLATE))('the template: three instruction lines, every section, the ten envelopes, empty bodies', () => {
    const t = readFileSync(TEMPLATE, 'utf8').replace(/\r\n?/g, '\n');
    const lines = t.split('\n');
    expect(lines.findIndex((l) => l.startsWith('==='))).toBe(3);
    const headings = lines.filter((l) => l.startsWith('==='));
    expect(headings).toEqual([
      '=== LETTER TITLE ===',
      '=== LETTER ===',
      '=== LETTER SIGNATURE ===',
      '=== REASONS ===',
      ...OPEN_WHEN_ENVELOPES.map((e) => `=== OPEN WHEN: ${e.label} ===`),
      '=== FINALE ===',
      '=== FINALE SIGNATURE ===',
    ]);
    expect(lines.slice(3).filter((l) => l.trim() && !l.startsWith('==='))).toEqual([]);
    // as-is (instructions removed) it is only placeholders-to-come: required sections are named empty
    expect(parseMessages(lines.slice(3).join('\n')).problems.every((p: string) => /is empty/.test(p))).toBe(true);
  });
});
