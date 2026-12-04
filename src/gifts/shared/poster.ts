import { useEffect, useState } from 'react';

/**
 * Her painting, if the build has one (scripts/poster.mjs writes it from
 * private/ or the PRISM_POSTER_B64 secret; it is never committed). A lazy URL
 * module: only the gifts that show it (the Lounge, the finale) load it, never
 * the main bundle.
 */
const POSTER_URL = import.meta.glob<string>('../../assets/generated/1D_poster.*', { query: '?url', import: 'default' });

export async function loadPosterUrl(): Promise<string | null> {
  const load = Object.values(POSTER_URL)[0];
  if (!load) return null;
  try {
    return await load();
  } catch {
    return null;
  }
}

/** The painting's URL once known (null: none, or not yet). */
export function usePoster(): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    loadPosterUrl().then((u) => live && setUrl(u));
    return () => {
      live = false;
    };
  }, []);
  return url;
}
