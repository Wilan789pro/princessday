import { Component, lazy as reactLazy, type ComponentProps, type ComponentType, type ErrorInfo, type ReactElement, type ReactNode } from 'react';
import { recoveryCopy as T } from '../content/recovery';

/*
 * Lazy chunks that never leave a blank screen.
 *
 * The site is split into chunks with hashed names. A tab opened before a deploy
 * still asks for the OLD names, which no longer exist on GitHub Pages (404), so
 * the import fails. Without a boundary React unmounts everything: a dark,
 * empty screen (the owner's "dark blue screen after the chamber opens").
 *
 *  1. A failed chunk (or Vite's `vite:preloadError`) reloads the page ONCE: the
 *     fresh index.html names the new chunks. A sessionStorage stamp guards it –
 *     at most one automatic reload per RELOAD_GUARD_MS, so it can never loop.
 *     Where she was (the stars, a realm, a gift) is kept for the reloaded page.
 *  2. If it still fails, every lazy part sits in a ChunkBoundary: "The stars
 *     are still settling ✨" with "Try again" (re-imports) and a reload.
 */

export const CHUNK_RELOAD_KEY = 'prism:chunk-reload';
export const RESUME_KEY = 'prism:resume';
/** One automatic reload per tab in this window (a stuck chunk can never cause a loop). */
export const RELOAD_GUARD_MS = 10 * 60_000;

/** Where she is in the stars, so a reload can put her back. */
export interface ResumePoint {
  stage: 'constellation';
  realm?: string | null;
  gift?: string | null;
}

interface Env {
  store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  reload: () => void;
  now: () => number;
}

function session(): Env['store'] {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

const browser = (): Env => ({ store: session(), reload: () => window.location.reload(), now: () => Date.now() });

let here: ResumePoint | null = null;
let reloading = false;

/** The Constellation reports where she is in the stars (realm and gift). */
export function noteWhere(p: ResumePoint | null): void {
  here = p;
}

/** The app reports whether she is in the stars at all (keeps the realm/gift the Constellation reported). */
export function noteStage(inStars: boolean): void {
  if (!inStars) here = null;
  else if (!here) here = { stage: 'constellation' };
}

/** Messages of a chunk that could not be fetched, in every browser. */
export function isChunkError(e: unknown): boolean {
  const m = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError|Loading (CSS )?chunk|Failed to load module script/i.test(m);
}

/**
 * Reload the page once to pick up the new chunks. False when it may not:
 * already reloaded within RELOAD_GUARD_MS, or no sessionStorage to guard it.
 */
export function reloadOnce(given?: Env): boolean {
  // this page is already on its way to a reload: wait for it (tests pass their own env)
  if (!given && reloading) return true;
  const env = given ?? browser();
  const { store } = env;
  if (!store) return false;
  try {
    const last = Number(store.getItem(CHUNK_RELOAD_KEY));
    if (last && env.now() - last < RELOAD_GUARD_MS) return false;
    store.setItem(CHUNK_RELOAD_KEY, String(env.now()));
    if (here) store.setItem(RESUME_KEY, JSON.stringify(here));
  } catch {
    return false;
  }
  if (!given) reloading = true;
  env.reload();
  return true;
}

/** Read (once) where she was before an automatic reload. */
export function takeResume(store: Env['store'] = session()): ResumePoint | null {
  try {
    const raw = store?.getItem(RESUME_KEY);
    store?.removeItem(RESUME_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<ResumePoint>;
    if (v?.stage !== 'constellation') return null;
    const s = (x: unknown) => (typeof x === 'string' && /^[a-z0-9-]{1,40}$/.test(x) ? x : null);
    return { stage: 'constellation', realm: s(v.realm), gift: s(v.gift) };
  } catch {
    return null;
  }
}

let resumed: ResumePoint | null = null;
/** App: the resume point taken at boot, handed to the Constellation once. */
export function setResumeTarget(p: ResumePoint | null): void {
  resumed = p;
}
export function resumeTarget(): ResumePoint | null {
  const p = resumed;
  resumed = null;
  return p;
}

/** Import a chunk; on failure reload once (and wait), else let the boundary show its gentle fallback. */
export function loadChunk<T>(load: () => Promise<T>, env?: Env): Promise<T> {
  return load().catch((err: unknown) => {
    if (reloadOnce(env)) return new Promise<T>(() => {});
    throw err;
  });
}

const retries = new Set<() => void>();

/**
 * React.lazy that survives a failed import: same use (`lazy(() => import('./X'))`),
 * but after a failure "Try again" (retryChunks) makes it import afresh.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazy<C extends ComponentType<any>>(load: () => Promise<{ default: C }>): (props: ComponentProps<C>) => ReactElement {
  let failed = false;
  const make = () =>
    reactLazy(() =>
      loadChunk(load).catch((e: unknown) => {
        failed = true;
        throw e;
      }),
    );
  let Inner = make();
  retries.add(() => {
    if (!failed) return;
    failed = false;
    Inner = make();
  });
  function Resilient(props: ComponentProps<C>) {
    return <Inner {...props} />;
  }
  return Resilient;
}

/** "Try again": every lazy part that failed imports afresh on its next render. */
export function retryChunks(): void {
  for (const r of retries) r();
}

/** Vite: a chunk's preload (its CSS/JS deps) failed. Reload once instead of throwing. */
export function installChunkRecovery(win: Window = window): void {
  win.addEventListener('vite:preloadError', (e) => {
    if (reloadOnce()) e.preventDefault();
  });
}

interface BoundaryProps {
  children: ReactNode;
  /** Smaller, inside a gift's panel. */
  compact?: boolean;
}

/** Around every lazy part: never a blank screen. */
export class ChunkBoundary extends Component<BoundaryProps, { error: unknown }> {
  state = { error: null as unknown };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // eslint-disable-next-line no-console
    console.warn('A part of the sky could not be loaded:', error instanceof Error ? error.message : error, info.componentStack?.split('\n')[1]?.trim());
  }

  retry = () => {
    retryChunks();
    this.setState({ error: null });
  };

  reload = () => {
    try {
      window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className={`chunk-fallback${this.props.compact ? ' chunk-fallback--compact' : ''}`} role="alert" data-chunk-fallback="">
        <p className="chunk-fallback__title serif">{T.title}</p>
        <p className="chunk-fallback__note">{T.note}</p>
        <div className="chunk-fallback__actions">
          <button type="button" className="btn btn--gold" onClick={this.retry}>
            {T.retry}
          </button>
          <button type="button" className="btn btn--ghost" onClick={this.reload}>
            {T.reload}
          </button>
        </div>
      </div>
    );
  }
}
