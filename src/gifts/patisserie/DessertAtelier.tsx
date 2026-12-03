import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { BookOpen, Shuffle, Sparkles, Undo2 } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { atelierCopy as T, dessertNames as N } from '../../content/patisserie';
import { now } from '../../utils/clock';
import type { GiftBodyProps } from '../registry';
import { SwatchRow } from '../shared/SwatchRow';
import { SavedToast } from '../shared/SavedToast';
import { BASES, FINISHES, FLAVOURS, FROSTINGS, MAX_TOPPINGS, NAME_MAX, TOPPINGS, addToGrimoire, cleanText, draftStore, grimoireStore, lookOf, surpriseDessert, toggleTopping, type DessertDraft, type DessertLook, type ToppingId } from './dessert';
import { Dessert, Topping } from './DessertArt';
import { describeDessert } from './words';
import '../shared/shared.css';
import './patisserie.css';

const TABS = ['base', 'flavour', 'frosting', 'toppings', 'finish'] as const;
type Tab = (typeof TABS)[number];

/** #7 THE DESSERT ATELIER – build a dessert, name it, keep it in the Grimoire. Undo, Surprise me, autosaved draft. */
export default function DessertAtelier({ onOpenGift }: GiftBodyProps) {
  const [d, setD] = useState<DessertDraft>(() => draftStore.load());
  const [prev, setPrev] = useState<DessertLook | null>(null);
  const [tab, setTab] = useState<Tab>('base');
  const [saved, setSaved] = useState(0);
  const [message, setMessage] = useState('');
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const first = useRef(true);

  // autosave the dessert in progress
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    draftStore.save(d);
  }, [d]);

  const change = (next: DessertLook) => {
    if (JSON.stringify(next) === JSON.stringify(lookOf(d))) return;
    setPrev(lookOf(d));
    setD({ ...d, ...next });
    setSaved((n) => n + 1);
    setMessage('');
  };

  const undo = () => {
    if (!prev) return;
    setD({ ...d, ...prev });
    setPrev(null);
    setSaved((n) => n + 1);
  };

  const add = () => {
    const list = grimoireStore.load();
    const next = addToGrimoire(list, d, new Date(now()));
    audio.init();
    if (!next) {
      setMessage(T.full);
      return;
    }
    grimoireStore.save(next);
    audio.chime(3);
    setTimeout(() => audio.chime(5), 160);
    setMessage(T.added(next[0].name || T.untitled));
  };

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.indexOf(tab);
    const to = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i - 1 + TABS.length) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setTab(TABS[to]);
    tabRefs.current[TABS[to]]?.focus();
  };

  const look = lookOf(d);
  const row = (() => {
    switch (tab) {
      case 'base':
        return { list: BASES, names: N.bases as Record<string, string>, pick: (k: string) => ({ ...look, base: k }) as DessertLook };
      case 'flavour':
        return { list: FLAVOURS, names: N.flavours as Record<string, string>, pick: (k: string) => ({ ...look, flavour: k }) as DessertLook };
      case 'frosting':
        return { list: FROSTINGS, names: N.frostings as Record<string, string>, pick: (k: string) => ({ ...look, frosting: k }) as DessertLook };
      case 'finish':
        return { list: FINISHES, names: N.finishes as Record<string, string>, pick: (k: string) => ({ ...look, finish: k }) as DessertLook };
      default:
        return null;
    }
  })();

  const options = row
    ? row.list.map((k) => ({
        key: k,
        name: tab === 'finish' && k === 'none' ? 'No finish' : row.names[k],
        caption: row.names[k],
        selected: (look as unknown as Record<string, string>)[tab] === k,
        thumb: <Dessert look={row.pick(k)} />,
      }))
    : TOPPINGS.map((t) => {
        const on = look.toppings.includes(t);
        return {
          key: t,
          name: N.toppings[t],
          caption: N.toppings[t],
          selected: on,
          disabled: !on && look.toppings.length >= MAX_TOPPINGS,
          thumb: (
            <svg viewBox="-16 -18 32 32" aria-hidden="true" focusable="false">
              <Topping id={t} />
            </svg>
          ),
        };
      });

  return (
    <div className="gx da">
      <div className="gx__stage da-stage" role="img" aria-label={T.stage(describeDessert(look))}>
        <Dessert look={look} className="da-dessert" />
      </div>
      <p className="gx__note">{T.intro}</p>

      <div className="gx__tabs gx__tabs--grid" role="tablist" aria-label="Dessert Atelier" onKeyDown={onTabKey}>
        {TABS.map((id) => (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[id] = el;
            }}
            type="button"
            role="tab"
            id={`da-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="da-panel"
            tabIndex={tab === id ? 0 : -1}
            className="gx__tab"
            onClick={() => setTab(id)}
          >
            {T.tabs[id]}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="da-panel" aria-labelledby={`da-tab-${tab}`} className="da-panel">
        <SwatchRow
          id={`da-${tab}`}
          label={T.tabs[tab]}
          options={options}
          note={tab === 'toppings' ? T.toppingsNote(look.toppings.length, MAX_TOPPINGS) : undefined}
          onPick={(k) => change(row ? row.pick(k) : { ...look, toppings: toggleTopping(look, k as ToppingId) })}
        />
      </div>

      <div className="gx__actions">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => change(surpriseDessert(look))}>
          <Shuffle size={18} aria-hidden="true" /> {T.surprise}
        </button>
        <button type="button" className="btn btn--ghost btn--small" onClick={undo} disabled={!prev}>
          <Undo2 size={18} aria-hidden="true" /> {T.undo}
        </button>
      </div>
      <SavedToast signal={saved} text={T.saved} />

      <div className="gx__field">
        <label htmlFor="da-name">{T.nameLabel}</label>
        <input id="da-name" className="gx__input" type="text" value={d.name} maxLength={NAME_MAX} placeholder={T.namePlaceholder} autoComplete="off" enterKeyHint="done" onChange={(e) => setD({ ...d, name: cleanText(e.target.value, NAME_MAX) })} />
      </div>
      <div className="gx__actions">
        <button type="button" className="btn btn--gold" onClick={add}>
          <Sparkles size={18} aria-hidden="true" /> {T.add}
        </button>
      </div>
      <p className="da-said serif" aria-live="polite">
        {message}
      </p>
      {message && message !== T.full && (
        <button type="button" className="gx__link" onClick={() => onOpenGift('grimoire')}>
          <BookOpen size={16} aria-hidden="true" /> {T.openGrimoire}
        </button>
      )}
    </div>
  );
}
