import { useState } from 'react';
import { BookOpen, Check } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { dreamsCopy as T } from '../../content/world';
import type { GiftBodyProps } from '../registry';
import { ExperienceArt } from './ExperienceArt';
import { EXPERIENCES, dreamsStore, toggleDream, type ExperienceId } from './passport';
import '../shared/shared.css';
import './world.css';

/** #13 THE DREAM EXPERIENCE COLLECTION – sixteen illustrated cards; the ones she collects appear in her passport. */
export default function DreamExperiences({ reduced, onOpenGift }: GiftBodyProps) {
  const [ids, setIds] = useState<ExperienceId[]>(() => dreamsStore.load().ids);
  const [said, setSaid] = useState('');
  const [fresh, setFresh] = useState<ExperienceId | null>(null);

  const toggle = (id: ExperienceId) => {
    const next = toggleDream(ids, id);
    const added = next.includes(id);
    setIds(next);
    dreamsStore.save({ ids: next });
    setSaid(added ? T.added(T.experiences[id]) : T.removed(T.experiences[id]));
    setFresh(added ? id : null);
    audio.init();
    if (added) audio.chime(4);
    else audio.tick(0);
  };

  return (
    <div className={`gx dx ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <p className="gx__note dx-count" aria-live="polite">
        {T.collected(ids.length, EXPERIENCES.length)}
      </p>
      <ul className="dx-grid" role="list">
        {EXPERIENCES.map((id) => {
          const on = ids.includes(id);
          return (
            <li key={id}>
              <button type="button" className={`dx-card ${on ? 'is-on' : ''} ${fresh === id ? 'is-new' : ''}`} aria-pressed={on} onClick={() => toggle(id)}>
                <span className="dx-card__art">
                  <ExperienceArt id={id} prefix="dx" />
                </span>
                <span className="dx-card__title serif">{T.experiences[id]}</span>
                {on && (
                  <span className="dx-card__badge mono" aria-hidden="true">
                    <Check size={12} /> {T.inPassport}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="fp-said" aria-live="polite">
        {said}
      </p>
      <div className="gx__actions">
        <button type="button" className="btn btn--gold btn--small" onClick={() => onOpenGift('future-passport')}>
          <BookOpen size={16} aria-hidden="true" /> {T.toPassport}
        </button>
      </div>
    </div>
  );
}
