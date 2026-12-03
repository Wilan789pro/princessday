import { useState } from 'react';
import { companionCopy as T } from '../../content/dragons';
import { CLUSTERS, toPercent } from '../../constellation/layout';
import { dragonStore, shownLook } from './dragon';
import { Dragon } from './DragonArt';
import './dragons.css';

/** Where she rests: just right of the Dragon Sanctuary's wing of stars, clear of every star. */
export const PERCH = { x: CLUSTERS.dragons.centre.x + 19, y: CLUSTERS.dragons.centre.y + 14 };

/**
 * #19's afterglow: once she has named her dragon, it rests beside the Dragon
 * cluster of the Constellation (small, idle motion). Lazy, loaded with the
 * Constellation; nothing is drawn until a name exists.
 */
export default function DragonPerch({ reduced }: { reduced: boolean }) {
  const [d] = useState(() => dragonStore.load());
  if (!d.name) return null;
  return (
    <div className="dr-perch" style={toPercent(PERCH)} role="img" aria-label={T.perchLabel(d.name)}>
      <Dragon look={shownLook(d)} live={!reduced} />
    </div>
  );
}
