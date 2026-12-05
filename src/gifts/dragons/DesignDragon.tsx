import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Cookie, PenLine, Shuffle, Undo2 } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { designCopy as T, dragonNames as N, eggCopy } from '../../content/dragons';
import type { GiftBodyProps } from '../registry';
import { SwatchRow } from '../shared/SwatchRow';
import { SavedToast } from '../shared/SavedToast';
import { ACCENT_SWATCHES, BELLY_SWATCHES, BODY_SWATCHES, MEMBRANE_SWATCHES, paletteOf, type ColourChoice, type ColourSwatch } from './colour';
import { ColourRow, colourName } from './ColourRow';
import { DEFAULT_DRAGON_NAME, EGGS, EYES, HORNS, NAME_MAX, PATTERNS, WINGS, chooseEgg, cleanName, dragonName, hatch, lookOf, surpriseDragon, type DragonLook, type EggId } from './dragon';
import { Dragon, Egg, Nest } from './DragonArt';
import { useDragon } from './useDragon';
import '../shared/shared.css';
import './dragons.css';

/** Two tabs: Look (wings, horns, eyes, pattern, name) and Colours (body, belly, wings, horns). */
const TABS = ['look', 'colours'] as const;
type Tab = (typeof TABS)[number];
type ColourTab = keyof ColourChoice;
type StyleTab = 'wings' | 'horns' | 'eyes' | 'pattern';
const ROWS: { look: readonly StyleTab[]; colours: readonly ColourTab[] } = { look: ['wings', 'horns', 'eyes', 'pattern'], colours: ['body', 'belly', 'membrane', 'accent'] };

/** Colour tabs: their swatches (and whether "Matches" is offered). */
const COLOURS: Record<ColourTab, { list: readonly ColourSwatch[]; auto: boolean }> = {
  body: { list: BODY_SWATCHES, auto: false },
  belly: { list: BELLY_SWATCHES, auto: true },
  membrane: { list: MEMBRANE_SWATCHES, auto: true },
  accent: { list: ACCENT_SWATCHES, auto: true },
};

const OPTIONS: { [K in StyleTab]: { list: readonly string[]; names: Record<string, string> } } = {
  wings: { list: WINGS, names: N.wings },
  horns: { list: HORNS, names: N.horns },
  eyes: { list: EYES, names: N.eyes },
  pattern: { list: PATTERNS, names: N.patterns },
};

const NOUN: Record<StyleTab, string> = { wings: 'wings', horns: '', eyes: 'eyes', pattern: 'pattern' };
const HATCH_MS = 1900;

/** #6 DESIGN YOUR DRAGON – the egg hatches, she names the dragon, then colours and shapes it. Autosaved, like the Atelier. */
export default function DesignDragon({ reduced, onOpenGift, onMoment }: GiftBodyProps) {
  const [d, update] = useDragon();
  const [tab, setTab] = useState<Tab>('look');
  const [prev, setPrev] = useState<DragonLook | null>(null);
  const [saved, setSaved] = useState(0);
  const [cracks, setCracks] = useState(-1); // -1: not hatching
  const [hello, setHello] = useState(false);
  /** The naming step: right after hatching, and whenever she taps "Rename". */
  const [naming, setNaming] = useState(false);
  const [draft, setDraft] = useState(d.name);
  const nameInput = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Its moment: her dragon has a name (hers, or the default when she decides later).
  useEffect(() => {
    if (d.hatched && d.name.trim()) onMoment?.();
  }, [d.hatched, d.name, onMoment]);

  const startHatch = () => {
    audio.init();
    if (reduced) {
      update(hatch(d));
      setHello(true);
      openNaming();
      audio.chime(4);
      return;
    }
    setCracks(0);
    [1, 2, 3].forEach((n) =>
      timers.current.push(
        window.setTimeout(() => {
          setCracks(n);
          audio.tick(0);
        }, n * 420),
      ),
    );
    timers.current.push(
      window.setTimeout(() => {
        setCracks(-1);
        update(hatch(d));
        setHello(true);
        openNaming();
        [2, 4, 6].forEach((n, i) => setTimeout(() => audio.chime(n), i * 160));
      }, HATCH_MS),
    );
  };

  function openNaming() {
    setDraft(d.name);
    setNaming(true);
    requestAnimationFrame(() => nameInput.current?.focus({ preventScroll: true }));
  }

  const saveName = (e?: FormEvent) => {
    e?.preventDefault();
    update({ ...d, hatched: true, egg: d.egg ?? 'amethyst', name: cleanName(draft).trim() });
    setNaming(false);
    setSaved((n) => n + 1);
    audio.chime(5);
    requestAnimationFrame(() => stageRef.current?.focus({ preventScroll: true }));
  };

  const later = () => {
    if (!d.name.trim()) update({ ...d, hatched: true, egg: d.egg ?? 'amethyst', name: DEFAULT_DRAGON_NAME });
    setNaming(false);
    requestAnimationFrame(() => stageRef.current?.focus({ preventScroll: true }));
  };

  const change = (next: DragonLook) => {
    if (JSON.stringify(next) === JSON.stringify(lookOf(d))) return;
    setPrev(lookOf(d));
    update({ ...d, ...next });
    setSaved((n) => n + 1);
    setHello(false);
  };

  const undo = () => {
    if (!prev) return;
    update({ ...d, ...prev });
    setPrev(null);
    setSaved((n) => n + 1);
  };

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.indexOf(tab);
    const to = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i - 1 + TABS.length) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setTab(TABS[to]);
    tabRefs.current[TABS[to]]?.focus();
  };

  /* ---------------------------------------------------------------- before hatching */
  if (!d.hatched) {
    const eggOpts = EGGS.map((e) => ({ key: e, name: eggCopy.eggName(N.eggs[e]), caption: N.eggs[e], selected: d.egg === e, thumb: <Egg id={e} /> }));
    const hatching = cracks >= 0;
    return (
      <div className="gx dd">
        <p className="gx__lead serif" aria-live="polite">
          {hatching ? T.hatching : d.egg ? T.hatchLead : T.pickLead}
        </p>
        <div className="gx__stage de-stage dd-egg-stage" style={{ ['--w' as string]: d.egg ? 1 : 0 }}>
          <div className="de-glow" aria-hidden="true" />
          <div className="de-nest">
            {d.egg && (
              <div className={`dd-egg ${hatching ? 'is-hatching' : ''}`}>
                <Egg id={d.egg} cracks={Math.max(0, cracks)} label={eggCopy.stage(N.eggs[d.egg], 5, 5)} />
              </div>
            )}
            <Nest />
          </div>
        </div>
        {!hatching && <SwatchRow id="dd-eggs" label={eggCopy.chooseLabel} options={eggOpts} onPick={(k) => update(chooseEgg(d, k as EggId))} />}
        {d.egg && (
          <div className="gx__actions">
            <button type="button" className="btn btn--gold" onClick={startHatch} disabled={hatching}>
              {T.hatch}
            </button>
          </div>
        )}
      </div>
    );
  }

  /* ---------------------------------------------------------------- the designer */
  const look = lookOf(d);
  const pal = paletteOf(look);
  const colourRow = (ct: ColourTab) => {
    const c = COLOURS[ct];
    const shown = { body: pal.body.base, belly: pal.belly.base, membrane: pal.membrane.base, accent: look.horns === 'crown' ? pal.crown.base : pal.horn.base }[ct];
    return <ColourRow key={ct} id={`dd-${ct}`} label={T.tabs[ct]} what={T.colourOf[ct]} value={look[ct]} shown={shown} list={c.list} auto={c.auto} onPick={(hex) => change({ ...look, [ct]: ct === 'body' ? hex ?? look.body : hex })} />;
  };
  const styleRow = (st: StyleTab) => {
    const o = OPTIONS[st];
    const options = o.list.map((k) => {
      const next = { ...look, [st]: k } as DragonLook;
      const name = o.names[k];
      return {
        key: k,
        name: NOUN[st] ? `${name} ${NOUN[st]}` : name,
        caption: name,
        selected: look[st] === k,
        thumb: <Dragon look={next} viewBox="22 26 156 156" />,
      };
    });
    return <SwatchRow key={st} id={`dd-${st}`} label={T.tabs[st]} options={options} onPick={(k) => change({ ...look, [st]: k } as DragonLook)} />;
  };
  const panel =
    tab === 'look' ? (
      <>
        {ROWS.look.map(styleRow)}
        {!naming && (
          <div className="atl__row dd-name-row">
            <p className="atl__row-label mono">{T.nameRow}</p>
            <button type="button" className="gx__link" onClick={openNaming}>
              <PenLine size={16} aria-hidden="true" /> {T.rename}
            </button>
          </div>
        )}
      </>
    ) : (
      <>{ROWS.colours.map(colourRow)}</>
    );

  return (
    <div className="gx dd">
      <div ref={stageRef} tabIndex={-1} className={`gx__stage dd-stage ${hello && !reduced ? 'is-new' : ''}`} role="img" aria-label={T.stage(colourName(look.body, BODY_SWATCHES), N.wings[look.wings])}>
        <Dragon look={look} live={!reduced} className="dd-dragon" />
      </div>
      <p className="dr-name serif" aria-label={T.nameTag(dragonName(d))}>
        {dragonName(d)}
      </p>
      <p className="dd-said serif" aria-live="polite">
        {hello ? T.hello : ''}
      </p>

      {naming ? (
        <form className="dd-name" onSubmit={saveName}>
          <label className="dd-name__ask serif" htmlFor="dd-name-input">
            {T.nameAsk}
          </label>
          <input
            ref={nameInput}
            id="dd-name-input"
            className="dd-name__input"
            value={draft}
            maxLength={NAME_MAX}
            placeholder={DEFAULT_DRAGON_NAME}
            autoComplete="off"
            enterKeyHint="done"
            aria-describedby="dd-name-hint"
            onChange={(e) => setDraft(cleanName(e.target.value))}
          />
          <p id="dd-name-hint" className="gx__note">
            {T.nameHint(NAME_MAX)}
          </p>
          <div className="gx__actions">
            <button type="submit" className="btn btn--gold btn--small">
              {T.nameSave}
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={later}>
              {T.nameLater}
            </button>
          </div>
        </form>
      ) : (
        <p className="gx__note">{T.intro}</p>
      )}

      <div className="gx__tabs" role="tablist" aria-label="Design your dragon" onKeyDown={onTabKey}>
        {TABS.map((id) => (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[id] = el;
            }}
            type="button"
            role="tab"
            id={`dd-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="dd-panel"
            tabIndex={tab === id ? 0 : -1}
            className="gx__tab"
            onClick={() => setTab(id)}
          >
            {T.groups[id]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="dd-panel" aria-labelledby={`dd-tab-${tab}`} className="dd-panel">
        {panel}
      </div>

      <div className="gx__actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => change(surpriseDragon(look))}>
          <Shuffle size={18} aria-hidden="true" /> {T.surprise}
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={undo} disabled={!prev}>
          <Undo2 size={18} aria-hidden="true" /> {T.undo}
        </button>
      </div>
      <SavedToast signal={saved} text={T.saved} />

      <div className="dd-links">
        <button type="button" className="gx__link" onClick={() => onOpenGift('feed-grow')}>
          <Cookie size={16} aria-hidden="true" /> {T.toFeed(dragonName(d))}
        </button>
      </div>
    </div>
  );
}
