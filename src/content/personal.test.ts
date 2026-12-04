import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import example from './personal.example.json';
import { PLACEHOLDER_MARK, readPersonal } from './personal';
import { SECTIONS, paragraphsOf, parseMessages, personalProblems } from '../../scripts/personal.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const SCRIPT = fileURLToPath(new URL('../../scripts/personal.mjs', import.meta.url));
const GENERATED = fileURLToPath(new URL('./personal.generated.json', import.meta.url));

const REAL = {
  royalLetter: { title: 'T', paragraphs: ['One.', 'Two.'], signature: 'S' },
  sweetestSurprise: { message: 'M' },
  nextChapter: { message: 'N', placeName: 'Somewhere' },
  finale: { message: 'F', signature: 'S' },
};

describe('personal words pipeline', () => {
  it('the committed example is complete and carries the placeholder marker', () => {
    expect((example as Record<string, unknown>)[PLACEHOLDER_MARK]).toBe(true);
    expect(personalProblems(example)).toEqual([]);
    const { words, isExample } = readPersonal(example);
    expect(isExample).toBe(true);
    expect(words.royalLetter.paragraphs.length).toBeGreaterThan(0);
    // obviously placeholders: every text is in [square brackets]
    for (const t of [words.royalLetter.title, ...words.royalLetter.paragraphs, words.sweetestSurprise.message, words.nextChapter.message, words.finale.message]) expect(t).toMatch(/^\[.*\]$/);
  });

  it('real words are read as they are; missing or broken fields never crash', () => {
    expect(readPersonal(REAL)).toEqual({ isExample: false, words: REAL });
    const { words } = readPersonal({ royalLetter: { paragraphs: [1, ''] }, nextChapter: { placeName: '  ' } });
    expect(words.royalLetter.paragraphs).toEqual(['…']);
    expect(words.nextChapter).toEqual({ message: '…' });
    expect(readPersonal(null).isExample).toBe(false);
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

  it('the script validates by field name and never prints the secret', () => {
    expect(personalProblems({ ...REAL, finale: { message: '' } })).toEqual(['finale.message must be a non-empty string', 'finale.signature must be a non-empty string']);
    const before = existsSync(GENERATED) ? readFileSync(GENERATED, 'utf8') : null;
    try {
      const secret = JSON.stringify({ ...REAL, sweetestSurprise: { message: 'TOP-SECRET-WORDS' } });
      const ok = execFileSync('node', [SCRIPT, '--from-env'], { cwd: root, env: { ...process.env, PRISM_PERSONAL_JSON: secret } }).toString();
      expect(ok).not.toContain('TOP-SECRET-WORDS');
      expect(JSON.parse(readFileSync(GENERATED, 'utf8')).sweetestSurprise.message).toBe('TOP-SECRET-WORDS');
      let failed = '';
      try {
        execFileSync('node', [SCRIPT, '--from-env'], { cwd: root, env: { ...process.env, PRISM_PERSONAL_JSON: '{"finale": "TOP-SECRET-WORDS"' }, stdio: 'pipe' });
      } catch (e) {
        failed = String((e as { stderr?: Buffer }).stderr ?? '');
      }
      expect(failed).toMatch(/not valid JSON/);
      expect(failed).not.toContain('TOP-SECRET-WORDS');
      // no secret → the example
      execFileSync('node', [SCRIPT, '--from-env'], { cwd: root, env: { ...process.env, PRISM_PERSONAL_JSON: '' } });
      expect(JSON.parse(readFileSync(GENERATED, 'utf8'))[PLACEHOLDER_MARK]).toBe(true);
    } finally {
      if (before === null) rmSync(GENERATED, { force: true });
      else writeFileSync(GENERATED, before);
    }
  });
});

/** A complete messages.txt; `nl` picks the line ending. */
function messages(nl = '\n', drop: string[] = []): string {
  const parts: [string, string][] = [
    ['LETTER TITLE', 'For my "Princess" 👑'],
    ['LETTER', 'First paragraph – it’s here,\nstill the first paragraph.\n\n\nSecond: "quotes", \'single\', apostrophes’ and emojis 💖💎✨.\n\nThird & last <b>not html</b> \\ backslash ${not a template}.'],
    ['LETTER SIGNATURE', 'Always yours ❤️'],
    ['SWEETEST SURPRISE', 'One.\n\nTwo.'],
    ['NEXT CHAPTER', 'Somewhere warm.'],
    ['NEXT CHAPTER PLACE', 'Phuket 🌴'],
    ['FINALE', 'Happy birthday.\n\nAll my love.'],
    ['FINALE SIGNATURE', '— me'],
  ];
  return parts
    .filter(([h]) => !drop.includes(h))
    .map(([h, body]) => `=== ${h} ===\n${body}\n`)
    .join('\n')
    .replace(/\n/g, nl);
}

describe('personal words as plain text (private/messages.txt or PRISM_PERSONAL_TXT)', () => {
  it('turns the sections into the existing JSON shape', () => {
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
      sweetestSurprise: { message: 'One.\n\nTwo.' },
      nextChapter: { message: 'Somewhere warm.', placeName: 'Phuket 🌴' },
      finale: { message: 'Happy birthday.\n\nAll my love.', signature: '— me' },
    });
    // and the app reads it like any secret
    expect(readPersonal(data).words.royalLetter.paragraphs).toHaveLength(3);
    expect(readPersonal(data).isExample).toBe(false);
  });

  it('blank lines separate paragraphs; extra blank lines and trailing spaces are ignored', () => {
    expect(paragraphsOf('\n\n  a  \nb   \n\n\n   \n\nc\n\n')).toEqual(['a\nb', 'c']);
    expect(paragraphsOf('   \n\n')).toEqual([]);
  });

  it('Windows (CRLF) and old Mac (CR) line endings and a byte-order mark give the same result', () => {
    const unix = parseMessages(messages()).data;
    expect(parseMessages(messages('\r\n')).data).toEqual(unix);
    expect(parseMessages(messages('\r')).data).toEqual(unix);
    expect(parseMessages('\uFEFF' + messages('\r\n')).data).toEqual(unix);
    expect(JSON.stringify(parseMessages(messages('\r\n')).data)).not.toContain('\\r');
  });

  it('headings forgive case, spacing and longer bars', () => {
    const loose = messages().replace('=== LETTER SIGNATURE ===', '  =====   letter   signature =====  ');
    expect(parseMessages(loose).problems).toEqual([]);
  });

  it('the place is optional; every other section is required and named when missing or empty – never the words', () => {
    const noPlace = parseMessages(messages('\n', ['NEXT CHAPTER PLACE']));
    expect(noPlace.problems).toEqual([]);
    expect(noPlace.data?.nextChapter).toEqual({ message: 'Somewhere warm.' });
    for (const s of SECTIONS.filter((x) => x.required)) {
      const r = parseMessages(messages('\n', [s.heading]));
      expect(r.data, s.heading).toBeNull();
      expect(r.problems, s.heading).toEqual([`section "${s.heading}" is missing`]);
    }
    const empty = parseMessages(messages().replace('Always yours ❤️', '   '));
    expect(empty.problems).toEqual(['section "LETTER SIGNATURE" is empty']);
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
      const secret = messages('\r\n').replace('One.', 'TOP-SECRET-TXT');
      const ok = run({ PRISM_PERSONAL_TXT: secret, PRISM_PERSONAL_JSON: JSON.stringify(REAL) });
      expect(ok.ok).toBe(true);
      expect(ok.out).toMatch(/using PRISM_PERSONAL_TXT/);
      expect(ok.out).not.toMatch(/TOP-SECRET|Phuket|Always yours/);
      expect(JSON.parse(readFileSync(GENERATED, 'utf8')).sweetestSurprise.message).toBe('TOP-SECRET-TXT\n\nTwo.');
      const bad = run({ PRISM_PERSONAL_TXT: messages('\n', ['FINALE SIGNATURE']).replace('One.', 'TOP-SECRET-TXT'), PRISM_PERSONAL_JSON: '' });
      expect(bad.ok).toBe(false);
      expect(bad.out).toMatch(/section "FINALE SIGNATURE" is missing/);
      expect(bad.out).not.toMatch(/TOP-SECRET|Phuket|Always yours/);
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
});
