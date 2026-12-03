import { TEST_CLOCK_ENABLED } from './clock';

/**
 * The avatar likeness preview (`?avatar`) exists ONLY in development – the
 * same gate as the DevPanel and the test clock (`vite dev`, or
 * VITE_ENABLE_TEST_CLOCK=true). In a production build `enabled` is false, so
 * the page can never be reached, and its code is not even bundled.
 */
export function avatarPreviewRequested(search: string, enabled: boolean = TEST_CLOCK_ENABLED): boolean {
  return enabled && new URLSearchParams(search).has('avatar');
}
