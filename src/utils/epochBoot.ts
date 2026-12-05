/** Side effect, imported first by main.tsx: the release epoch is applied before any store is read. */
import { applyEpoch } from './epoch';
import { now } from './clock';

applyEpoch(now());
