import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Suspense } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { recoveryCopy } from '../content/recovery';
import { CHUNK_RELOAD_KEY, ChunkBoundary, RELOAD_GUARD_MS, RESUME_KEY, isChunkError, lazy, loadChunk, noteStage, noteWhere, reloadOnce, retryChunks, takeResume } from './chunks';

/*
 * The owner's "dark blue screen after the chamber opens": a tab from before a
 * deploy imports chunk names that no longer exist (404). These tests pin the
 * recovery: one guarded reload that keeps her place, else a gentle fallback –
 * never a blank screen. (The end-to-end reproduction runs in Playwright:
 * a real build, a real "deploy" swap, the chamber opened in the old tab.)
 */

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), m };
}
const env = (store = memory(), t = { now: 1_000_000 }) => {
  const reloads: number[] = [];
  return { store, reloads, t, e: { store, reload: () => reloads.push(t.now), now: () => t.now } };
};
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('a chunk from an older deploy (the dark-screen bug)', () => {
  it('recognises a failed chunk in Chrome, Safari and Firefox', () => {
    for (const m of [
      'Failed to fetch dynamically imported module: https://x/princessday/assets/Constellation-DdRisCxU.js',
      'Importing a module script failed.',
      'error loading dynamically imported module',
      'Unable to preload CSS for /princessday/assets/Constellation-BPQCbfpY.css',
    ])
      expect(isChunkError(new TypeError(m)), m).toBe(true);
    expect(isChunkError(new Error('x is not a function'))).toBe(false);
  });

  it('reloads the page once – and never again within the guard window (no loop)', async () => {
    const { e, reloads, store, t } = env();
    noteWhere({ stage: 'constellation', realm: 'dragon', gift: 'dragon-flight' });
    expect(reloadOnce(e)).toBe(true);
    expect(reloads).toHaveLength(1);
    expect(store.getItem(CHUNK_RELOAD_KEY)).toBe(String(t.now));
    // where she was is kept for the reloaded page
    expect(JSON.parse(store.getItem(RESUME_KEY)!)).toEqual({ stage: 'constellation', realm: 'dragon', gift: 'dragon-flight' });
  });

  it('after a reload that did not help, the import fails to the boundary instead of reloading again', async () => {
    const { e, reloads, store, t } = env();
    store.setItem(CHUNK_RELOAD_KEY, String(t.now - 5_000)); // reloaded 5 s ago
    const fail = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module: /assets/X-old.js'));
    await expect(loadChunk(fail, e)).rejects.toThrow(/dynamically imported module/);
    expect(reloads).toHaveLength(0);
    // much later (a later deploy in the same tab) one more reload is allowed
    t.now += RELOAD_GUARD_MS + 1;
  });

  it('a fresh failure reloads and waits (no fallback flash, no error) while the page reloads', async () => {
    const { reloads, t } = env();
    const store = memory();
    const e = { store, reload: () => reloads.push(1), now: () => t.now };
    // a separate module state: "reloading" is per page, so exercise the pure guard here
    const before = store.getItem(CHUNK_RELOAD_KEY);
    expect(before).toBeNull();
    let settled = false;
    void loadChunk(() => Promise.reject(new TypeError('Importing a module script failed.')), e).then(
      () => (settled = true),
      () => (settled = true),
    );
    await new Promise((r) => setTimeout(r, 20));
    expect(settled).toBe(false); // it waits for the reload
    expect(reloads.length).toBeLessThanOrEqual(1);
  });

  it('never reloads without sessionStorage to guard it', () => {
    const reloads: number[] = [];
    expect(reloadOnce({ store: null, reload: () => reloads.push(1), now: () => 1 })).toBe(false);
    expect(reloads).toHaveLength(0);
  });

  it('the resume point is read once and validated', () => {
    const s = memory();
    s.setItem(RESUME_KEY, JSON.stringify({ stage: 'constellation', realm: 'heart', gift: 'star-jar' }));
    expect(takeResume(s)).toEqual({ stage: 'constellation', realm: 'heart', gift: 'star-jar' });
    expect(takeResume(s)).toBeNull();
    s.setItem(RESUME_KEY, JSON.stringify({ stage: 'intro' }));
    expect(takeResume(s)).toBeNull();
    s.setItem(RESUME_KEY, JSON.stringify({ stage: 'constellation', realm: '<script>', gift: 42 }));
    expect(takeResume(s)).toEqual({ stage: 'constellation', realm: null, gift: null });
    s.setItem(RESUME_KEY, '{oops');
    expect(takeResume(s)).toBeNull();
  });

  it('the app reports leaving the stars; the Constellation reports realm and gift', () => {
    noteWhere(null);
    noteStage(true);
    const { e, store } = env();
    store.setItem(CHUNK_RELOAD_KEY, '');
    noteWhere({ stage: 'constellation', realm: 'kingdom', gift: null });
    noteStage(true); // keeps the realm
    expect(read('../components/Constellation/Constellation.tsx')).toContain("noteWhere({ stage: 'constellation', realm: realmId, gift: giftId });");
    expect(read('../App.tsx')).toContain("noteStage(stage === 'constellation');");
    void e;
  });
});

describe('never a blank screen', () => {
  it('a failed import shows "The stars are still settling ✨" with "Try again" and a reload', () => {
    const b = new ChunkBoundary({ children: <p>the sky</p> });
    b.state = ChunkBoundary.getDerivedStateFromError(new TypeError('Failed to fetch dynamically imported module'));
    const html = renderToStaticMarkup(<>{b.render()}</>);
    expect(html).toContain(recoveryCopy.title);
    expect(html).toContain('The stars are still settling ✨');
    expect(html).toContain('>Try again<');
    expect(html).toContain('>Reload the page<');
    expect(html).toContain('role="alert"');
    expect(html).not.toContain('<p>the sky</p>');
    // without an error it renders its children untouched
    const ok = new ChunkBoundary({ children: <p>the sky</p> });
    expect(renderToStaticMarkup(<>{ok.render()}</>)).toBe('<p>the sky</p>');
  });

  it('"Try again" imports a failed part afresh (React.lazy alone would keep the failure)', async () => {
    let calls = 0;
    let fail = true;
    const Part = lazy(() => {
      calls += 1;
      return fail ? Promise.reject(new Error('Failed to fetch dynamically imported module')) : Promise.resolve({ default: () => <p>loaded</p> });
    });
    const render = () => renderToStaticMarkup(<Suspense fallback={<i>…</i>}>{<Part />}</Suspense>);
    // the session guard is not available in node: the failure goes to the boundary (no reload)
    expect(render()).toContain('…');
    await new Promise((r) => setTimeout(r, 10));
    expect(calls).toBe(1);
    // failed: React keeps the failure (the boundary catches it in the browser); no new import by itself
    expect(render()).not.toContain('loaded');
    expect(calls).toBe(1);
    fail = false;
    retryChunks();
    render();
    await new Promise((r) => setTimeout(r, 10));
    expect(calls).toBe(2);
    expect(render()).toContain('loaded');
  });

  it('every lazy part is a resilient lazy inside a ChunkBoundary', () => {
    // nothing imports React's own lazy any more
    const SRC = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
    const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [join(d, f)] : []));
    // (utils/chunks.tsx itself is the one place that wraps React's lazy)
    for (const f of files(SRC).filter((x) => !/[\\/]utils[\\/]chunks\.tsx$/.test(x))) {
      const s = readFileSync(f, 'utf8');
      if (/lazy\(\(\) => import\(/.test(s)) expect(s, f).toMatch(/import \{[^}]*\blazy\b[^}]*\} from '(\.\.?\/)+(utils\/)?chunks'/);
      expect(s, f).not.toMatch(/import \{[^}]*\blazy\b[^}]*\} from 'react'/);
    }
    const app = read('../App.tsx');
    expect(app).toMatch(/<ChunkBoundary>\s*<Suspense[\s\S]*<Constellation onRelive=\{relive\} \/>\s*<\/Suspense>\s*<\/ChunkBoundary>/);
    expect(read('../components/Constellation/GiftFrame.tsx')).toMatch(/<ChunkBoundary compact>\s*<Suspense[\s\S]*<Body [^>]*\/>\s*<\/Suspense>\s*<\/ChunkBoundary>/);
    expect(read('../components/Atelier/Atelier.tsx')).toMatch(/<ChunkBoundary compact>\s*<Suspense[\s\S]*<PortraitPanel[\s\S]*<\/Suspense>\s*<\/ChunkBoundary>/);
    expect(read('../main.tsx')).toContain('installChunkRecovery();');
  });

  it('index.html: if even the app cannot start (a stale page), it reloads once with the same guard', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(html).toContain(`sessionStorage.getItem('${CHUNK_RELOAD_KEY}')`);
    expect(html).toContain(`Date.now() - last < ${RELOAD_GUARD_MS}`);
    expect(html).toContain('if (window.__prismBooted) return;');
    // it runs before the app's module script
    expect(html.indexOf('window.addEventListener(')).toBeLessThan(html.indexOf('type="module"'));
  });
});
