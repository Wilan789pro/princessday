import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import example from './personal.example.json';
import { PLACEHOLDER_MARK, readPersonal } from './personal';
import { personalProblems } from '../../scripts/personal.mjs';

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
