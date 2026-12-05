import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { braceletCopy as T } from '../../content/lounge';
import type { GiftBodyProps } from '../registry';
import { ExportImageButton } from '../shared/ExportImageButton';
import { SavedToast } from '../shared/SavedToast';
import { SwatchRow } from '../shared/SwatchRow';
import { drawSvg, finish, newCanvas, smallCaps, svgMarkup } from '../shared/canvas';
import { BEADS_MAX, BEAD_COLOURS, BEAD_HEX, BRACELETS_MAX, CHARMS, CORDS, CORD_HEX, LETTERS, PRESETS, addBeads, blankBracelet, braceletStore, describeBracelet, fromPreset, moveBead, removeBead, wordToBeads, type Bead, type BraceletState, type Preset } from './bracelet';
import { paletteOf } from '../dragons/colour';
import { dragonStore } from '../dragons/dragon';
import type { CharmDragon } from './BraceletArt';
import { BeadArt, BraceletArt } from './BraceletArt';
import '../shared/shared.css';
import './lounge.css';

const NAMES = { colours: T.colours, charms: T.charms, cords: T.strings };
const beadName = (b: Bead) => (b.k === 'letter' ? T.letter(b.v) : b.k === 'colour' ? T.colour(T.colours[b.c]) : T.charms[b.id]);

type Tab = 'letters' | 'colours' | 'charms';

/** Her dragon's colours for the dragon charm, once it has hatched (else the default lilac). */
function charmDragon(): CharmDragon | undefined {
  const d = dragonStore.load();
  if (!d.hatched) return undefined;
  const p = paletteOf(d);
  return { base: p.body.base, shade: p.body.shade, belly: p.belly.base };
}

/** #4 THE BRACELET STUDIO – letter beads, colours and themed charms, or a preset to start from; reorder by dragging or with buttons; several bracelets, each a PNG. */
export default function BraceletStudio({ reduced, onMoment }: GiftBodyProps) {
  const [state, setState] = useState<BraceletState>(() => braceletStore.load());
  const [dragon] = useState(charmDragon);
  const [tab, setTab] = useState<Tab>('letters');
  const [sel, setSel] = useState(-1);
  const [word, setWord] = useState('');
  const [ask, setAsk] = useState<'clear' | 'delete' | null>(null);
  const [toast, setToast] = useState(0);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const first = useRef(true);
  const artRef = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const press = useRef<{ i: number; x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      braceletStore.save(state);
      setToast((n) => n + 1);
      // its moment: a bracelet with beads on it is saved
      if (state.list.some((x) => x.beads.length)) onMoment?.();
    }, 400);
    return () => clearTimeout(id);
  }, [state, onMoment]);

  const at = Math.min(state.at, state.list.length - 1);
  const b = state.list[at];
  const full = b.beads.length >= BEADS_MAX;
  const update = (fn: (x: typeof b) => typeof b) => setState((s) => ({ ...s, list: s.list.map((x, i) => (i === at ? fn(x) : x)) }));

  const add = (beads: Bead[]) => {
    if (full || !beads.length) return;
    update((x) => addBeads(x, beads));
    setSel(-1);
    audio.init();
    audio.tick(0);
  };
  const move = (from: number, to: number) => {
    update((x) => moveBead(x, from, to));
    setSel(Math.max(0, Math.min(b.beads.length - 1, to)));
  };

  // drag to reorder (finger, mouse or pen); a press without movement selects
  const nearest = (x: number, y: number) => {
    const items = [...(strip.current?.querySelectorAll<HTMLElement>('[data-i]') ?? [])];
    let best = -1;
    let d = Infinity;
    for (const el of items) {
      const r = el.getBoundingClientRect();
      const dd = (r.left + r.width / 2 - x) ** 2 + (r.top + r.height / 2 - y) ** 2;
      if (dd < d) {
        d = dd;
        best = Number(el.dataset.i);
      }
    }
    return best;
  };
  const down = (i: number) => (e: RPointerEvent<HTMLButtonElement>) => {
    press.current = { i, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const over = (e: RPointerEvent<HTMLButtonElement>) => {
    const p = press.current;
    if (!p) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10) return;
    p.moved = true;
    setDrag({ from: p.i, to: nearest(e.clientX, e.clientY) });
  };
  const up = () => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    if (p.moved && drag && drag.to >= 0) move(drag.from, drag.to);
    else setSel((s) => (s === p.i ? -1 : p.i));
    setDrag(null);
  };

  const newBracelet = () => {
    if (state.list.length >= BRACELETS_MAX) return;
    setState((s) => ({ list: [...s.list, blankBracelet()], at: s.list.length }));
    setSel(-1);
    setAsk(null);
  };
  /** A preset becomes her own bracelet: it fills the current one if it is empty, else starts a new one. */
  const usePreset = (p: Preset) => {
    if (!b.beads.length) {
      update((x) => ({ ...fromPreset(p, x.id) }));
    } else {
      if (state.list.length >= BRACELETS_MAX) return;
      setState((s) => ({ list: [...s.list, fromPreset(p)], at: s.list.length }));
    }
    setSel(-1);
    setAsk(null);
    audio.init();
    audio.chime(3);
    requestAnimationFrame(() => artRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }));
  };
  const deleteBracelet = () => {
    setState((s) => {
      const list = s.list.filter((_, i) => i !== at);
      return list.length ? { list, at: Math.max(0, at - 1) } : { list: [blankBracelet()], at: 0 };
    });
    setSel(-1);
    setAsk(null);
  };

  const render = async (): Promise<Blob> => {
    const svg = artRef.current?.querySelector('svg');
    if (!svg) throw new Error('No bracelet');
    const W = 1200;
    const H = 1000;
    const { canvas, ctx } = await newCanvas(W, H);
    const bg = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 800);
    bg.addColorStop(0, '#3a2a5a');
    bg.addColorStop(1, '#15123a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll('circle[stroke-dasharray]').forEach((n) => n.remove());
    await drawSvg(ctx, svgMarkup(clone, 1050, 700), 75, 120, 1050, 700);
    smallCaps(ctx, 'The Friendship Bracelet Studio', W / 2, 80, 24, 'rgba(255,243,196,0.7)');
    smallCaps(ctx, 'made with love', W / 2, H - 60, 20, 'rgba(255,243,196,0.5)');
    return finish(canvas);
  };

  const shown = drag ? moveBead(b, drag.from, drag.to) : b;
  const selBead = sel >= 0 ? b.beads[sel] : undefined;
  return (
    <div className={`gx br ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <div ref={artRef} className="gx__stage br-stage">
        <BraceletArt bracelet={shown} selected={drag ? drag.to : sel} label={T.label(describeBracelet(b, NAMES))} dragon={dragon} />
        {!b.beads.length && <p className="br-empty gx__note">{T.empty}</p>}
      </div>
      <SavedToast signal={toast} text={T.saved} />

      {b.beads.length > 0 && (
        <>
          <ul ref={strip} className="br-strip" role="list">
            {shown.beads.map((bead, i) => (
              <li key={i} data-i={i}>
                <button
                  type="button"
                  className={`br-bead ${(drag ? drag.to : sel) === i ? 'is-sel' : ''}`}
                  aria-pressed={sel === i}
                  aria-label={beadName(bead)}
                  onPointerDown={down(i)}
                  onPointerMove={over}
                  onPointerUp={up}
                  onPointerCancel={() => {
                    press.current = null;
                    setDrag(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSel((s) => (s === i ? -1 : i));
                    }
                  }}
                >
                  <svg viewBox="-13 -13 26 26" aria-hidden="true" focusable="false">
                    <BeadArt bead={bead} r={8.5} dragon={dragon} />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
          <p className="gx__note" aria-live="polite">
            {selBead ? T.selected(beadName(selBead)) : T.beadsNote(b.beads.length, BEADS_MAX)}
          </p>
          {selBead && (
            <div className="gx__actions br-sel">
              <button type="button" className="btn btn--ghost btn--small" onClick={() => move(sel, sel - 1)} aria-disabled={sel === 0}>
                <ChevronLeft size={16} aria-hidden="true" /> {T.left}
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => move(sel, sel + 1)} aria-disabled={sel === b.beads.length - 1}>
                {T.right} <ChevronRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => {
                  update((x) => removeBead(x, sel));
                  setSel(-1);
                }}
              >
                <X size={16} aria-hidden="true" /> {T.remove}
              </button>
            </div>
          )}
        </>
      )}

      <div className="gx__tabs" role="tablist" aria-label={T.tabs.letters}>
        {(['letters', 'colours', 'charms'] as const).map((k) => (
          <button key={k} type="button" role="tab" id={`br-tab-${k}`} aria-controls="br-panel" aria-selected={tab === k} className="gx__tab" onClick={() => setTab(k)}>
            {T.tabs[k]}
          </button>
        ))}
      </div>
      <div id="br-panel" role="tabpanel" aria-labelledby={`br-tab-${tab}`} className="br-panel">
        {tab === 'letters' && (
          <>
            <form
              className="br-word"
              onSubmit={(e) => {
                e.preventDefault();
                add(wordToBeads(word));
                setWord('');
              }}
            >
              <label htmlFor="br-word" className="gx__label">
                {T.wordLabel}
              </label>
              <div className="br-word__row">
                <input id="br-word" className="gx__input" type="text" value={word} maxLength={BEADS_MAX} placeholder={T.wordPlaceholder} autoComplete="off" autoCapitalize="characters" enterKeyHint="done" onChange={(e) => setWord(e.target.value)} />
                <button type="submit" className="btn btn--gold btn--small" disabled={full || !wordToBeads(word).length}>
                  <Plus size={16} aria-hidden="true" /> {T.addWord}
                </button>
              </div>
            </form>
            <div className="br-keys" role="group" aria-label={T.tabs.letters}>
              {LETTERS.map((v) => (
                <button key={v} type="button" className="br-key" disabled={full} aria-label={T.letter(v)} onClick={() => add([{ k: 'letter', v }])}>
                  {v}
                </button>
              ))}
            </div>
          </>
        )}
        {tab === 'colours' && (
          <div className="br-keys br-keys--round" role="group" aria-label={T.tabs.colours}>
            {BEAD_COLOURS.map((c) => (
              <button key={c} type="button" className="br-key br-key--colour" disabled={full} aria-label={T.colour(T.colours[c])} title={T.colours[c]} onClick={() => add([{ k: 'colour', c }])}>
                <span style={{ background: BEAD_HEX[c] }} />
              </button>
            ))}
          </div>
        )}
        {tab === 'charms' && (
          <div className="br-keys br-keys--charms" role="group" aria-label={T.tabs.charms}>
            {CHARMS.map((id) => (
              <button key={id} type="button" className="br-key" disabled={full} aria-label={T.charms[id]} title={T.charms[id]} onClick={() => add([{ k: 'charm', id }])}>
                <svg viewBox="-13 -13 26 26" aria-hidden="true" focusable="false">
                  <BeadArt bead={{ k: 'charm', id }} r={8} dragon={dragon} />
                </svg>
              </button>
            ))}
          </div>
        )}
        <SwatchRow
          id="br-cord"
          label={T.stringLabel}
          options={CORDS.map((c) => ({
            key: c,
            name: T.strings[c],
            caption: T.strings[c].replace(' cord', ''),
            selected: b.cord === c,
            thumb: (
              <svg viewBox="0 0 40 24" aria-hidden="true" focusable="false">
                <path d="M2 16 Q20 2 38 16" fill="none" stroke={CORD_HEX[c]} strokeWidth="3.4" strokeLinecap="round" />
              </svg>
            ),
          }))}
          onPick={(k) => update((x) => ({ ...x, cord: k as typeof b.cord }))}
        />
      </div>

      <div className="gx__actions">
        <ExportImageButton label={T.save} filename={T.filename(at + 1)} title={T.braceletN(at + 1)} render={render} className="btn btn--gold btn--small" disabled={!b.beads.length} />
        {b.beads.length > 0 && ask !== 'clear' && (
          <button type="button" className="btn btn--ghost btn--small" onClick={() => setAsk('clear')}>
            {T.clear}
          </button>
        )}
      </div>
      {ask === 'clear' && (
        <div className="gx__actions" role="group" aria-label={T.clearAsk}>
          <p className="gx__note br-ask">{T.clearAsk}</p>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={() => {
              update((x) => ({ ...x, beads: [] }));
              setSel(-1);
              setAsk(null);
            }}
          >
            {T.clearYes}
          </button>
          <button type="button" className="btn btn--gold btn--small" onClick={() => setAsk(null)}>
            {T.clearNo}
          </button>
        </div>
      )}

      <section className="br-mine" aria-labelledby="br-presets-title">
        <h3 id="br-presets-title" className="gx__label">
          {T.presetsTitle}
        </h3>
        <ul className="br-list br-list--presets" role="list">
          {PRESETS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="br-thumb br-thumb--preset"
                aria-label={T.presetUse(T.presets[p.id as keyof typeof T.presets])}
                disabled={b.beads.length > 0 && state.list.length >= BRACELETS_MAX}
                onClick={() => usePreset(p)}
              >
                <BraceletArt bracelet={fromPreset(p, p.id)} dragon={dragon} />
                <span className="br-thumb__name">{T.presets[p.id as keyof typeof T.presets]}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="br-mine" aria-labelledby="br-mine-title">
        <h3 id="br-mine-title" className="gx__label">
          {T.mine}
        </h3>
        <ul className="br-list" role="list">
          {state.list.map((x, i) => (
            <li key={x.id}>
              <button
                type="button"
                className="br-thumb"
                aria-pressed={i === at}
                aria-label={`${T.braceletN(i + 1)}: ${describeBracelet(x, NAMES)}`}
                onClick={() => {
                  setState((s) => ({ ...s, at: i }));
                  setSel(-1);
                  setAsk(null);
                }}
              >
                <BraceletArt bracelet={x} dragon={dragon} />
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="br-thumb br-thumb--new" onClick={newBracelet} disabled={state.list.length >= BRACELETS_MAX}>
              <Plus size={20} aria-hidden="true" /> <span>{T.newOne}</span>
            </button>
          </li>
        </ul>
        {state.list.length >= BRACELETS_MAX && <p className="gx__note">{T.full}</p>}
        {state.list.length > 1 &&
          (ask === 'delete' ? (
            <div className="gx__actions" role="group" aria-label={T.deleteAsk}>
              <p className="gx__note br-ask">{T.deleteAsk}</p>
              <button type="button" className="btn btn--ghost btn--small" onClick={deleteBracelet}>
                {T.deleteYes}
              </button>
              <button type="button" className="btn btn--gold btn--small" onClick={() => setAsk(null)}>
                {T.deleteNo}
              </button>
            </div>
          ) : (
            <button type="button" className="gx__link" onClick={() => setAsk('delete')}>
              <Trash2 size={16} aria-hidden="true" /> {T.deleteOne}
            </button>
          ))}
      </section>
    </div>
  );
}
