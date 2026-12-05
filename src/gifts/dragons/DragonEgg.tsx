import { useEffect, useState, type CSSProperties } from 'react';
import { Sparkles } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { dragonNames as N, eggCopy as T } from '../../content/dragons';
import type { GiftBodyProps } from '../registry';
import { SwatchRow } from '../shared/SwatchRow';
import { EGGS, WARM_READY, chooseEgg, dragonName, shownLook, warm, type EggId } from './dragon';
import { Dragon, Egg, Nest } from './DragonArt';
import { useDragon } from './useDragon';
import '../shared/shared.css';
import './dragons.css';

/** #16 THE DRAGON EGG – choose one of five eggs and warm it with gentle taps until it is ready to hatch (in #17). */
export default function DragonEgg({ reduced, onOpenGift, onMoment }: GiftBodyProps) {
  const [d, update] = useDragon();
  const [taps, setTaps] = useState(0);
  const ready = d.warmth >= WARM_READY;

  // Its moment: the egg is warm enough to hatch (or already has).
  useEffect(() => {
    if (ready || d.hatched) onMoment?.();
  }, [ready, d.hatched, onMoment]);

  const pick = (egg: EggId) => {
    update(chooseEgg(d, egg));
    setTaps(0);
  };

  const onWarm = () => {
    if (!d.egg) return;
    audio.init();
    audio.chime(Math.min(d.warmth, 6));
    update(warm(d));
    setTaps((n) => n + 1);
  };

  const eggOpts = EGGS.map((e) => ({
    key: e,
    name: T.eggName(N.eggs[e]),
    caption: N.eggs[e],
    selected: d.egg === e,
    thumb: <Egg id={e} />,
  }));

  const eggName = d.egg ? N.eggs[d.egg] : '';
  return (
    <div className="gx de">
      <p className="gx__lead serif">{d.hatched ? T.hatched : T.lead}</p>

      <div className="gx__stage de-stage" style={{ ['--w' as string]: d.warmth / WARM_READY } as CSSProperties} role="group" aria-label={d.egg ? T.stage(eggName, d.warmth, WARM_READY) : T.empty}>
        <div className="de-glow" aria-hidden="true" />
        <div className="de-nest">
          {d.hatched && d.egg ? (
            <div className="de-hatched">
              <Egg id={d.egg} cracks={3} className="de-shell" />
              <Dragon look={shownLook(d)} live={!reduced} className="de-baby" />
            </div>
          ) : d.egg ? (
            <button type="button" className={`de-egg ${ready && !reduced ? 'is-ready' : ''}`} onClick={onWarm} aria-label={T.warm} aria-describedby="de-warmth">
              <span key={taps} className={taps && !reduced ? 'de-wobble' : undefined}>
                <Egg id={d.egg} />
              </span>
            </button>
          ) : (
            <div className="de-five" role="group" aria-label={T.chooseLabel}>
              {EGGS.map((e, i) => (
                <button key={e} type="button" className="de-pick" style={{ ['--i' as string]: i } as CSSProperties} aria-label={T.eggName(N.eggs[e])} onClick={() => pick(e)}>
                  <Egg id={e} />
                </button>
              ))}
            </div>
          )}
          <Nest />
        </div>
      </div>
      {d.hatched && (
        <p className="dr-name serif">{dragonName(d)}</p>
      )}

      {d.egg && !d.hatched && (
        <div className="de-meter">
          <span className="de-flames" aria-hidden="true">
            {Array.from({ length: WARM_READY }, (_, i) => (
              <span key={i} className={i < d.warmth ? 'is-on' : undefined} />
            ))}
          </span>
          <span id="de-warmth" className="gx__note" aria-live="polite">
            {ready ? T.ready : `${T.warmth(d.warmth, WARM_READY)} · ${T.warmHint}`}
          </span>
        </div>
      )}

      {d.egg && !d.hatched && <SwatchRow id="de-eggs" label={T.another} options={eggOpts} onPick={(k) => pick(k as EggId)} />}

      {(ready || d.hatched) && (
        <div className="gx__actions">
          <button type="button" className="btn btn--gold" onClick={() => onOpenGift('design-dragon')}>
            <Sparkles size={18} aria-hidden="true" /> {d.hatched ? T.visit : T.hatchThere}
          </button>
        </div>
      )}
    </div>
  );
}
