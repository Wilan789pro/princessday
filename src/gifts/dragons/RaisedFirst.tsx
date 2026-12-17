import { useState, type ReactNode } from 'react';
import { Cookie } from 'lucide-react';
import { raiseFirstCopy as T } from '../../content/dragons';
import { Dragon } from './DragonArt';
import { GROWN_AT, dragonName, dragonStore, shownLook } from './dragon';
import '../shared/shared.css';
import './dragons.css';

/** True once her dragon has been fed to full size in Feed & Grow. */
export function dragonGrown(): boolean {
  return dragonStore.load().stage >= 2;
}

/**
 * The Flight and the 25 Lanterns show only the dragon she raised. Until it is fully
 * grown (also on the owner's "unlock all", or an old saved journey), they show her
 * little dragon and the way back to Feed & Grow – never a grown default.
 */
export function RaisedFirst({ onOpenGift, children }: { onOpenGift: (id: string) => void; children: ReactNode }) {
  const [d] = useState(() => dragonStore.load());
  if (d.stage >= 2) return <>{children}</>;
  const name = dragonName(d);
  return (
    <div className="gx rf" data-raise-first>
      <p className="gx__lead serif">{T.lead(name)}</p>
      <div className="gx__stage rf-stage">
        <Dragon look={shownLook(d)} live={false} grow={d.stage === 1 ? 1 : 0} />
      </div>
      <p className="gx__note">{T.note(d.treats, GROWN_AT)}</p>
      <div className="gx__actions">
        <button type="button" className="btn btn--gold" onClick={() => onOpenGift('feed-grow')}>
          <Cookie size={18} aria-hidden="true" /> {T.button(name)}
        </button>
      </div>
    </div>
  );
}
