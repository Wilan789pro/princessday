import { useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Trash2 } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { atelierCopy, grimoireCopy as T } from '../../content/patisserie';
import type { GiftBodyProps } from '../registry';
import { ExportImageButton } from '../shared/ExportImageButton';
import { FONTS, drawSvg, finish, newCanvas, svgMarkup, wrapText, smallCaps } from '../shared/canvas';
import { grimoireStore, type SavedDessert } from './dessert';
import { Dessert } from './DessertArt';
import { describeDessert, longDate, spellFor } from './words';
import '../shared/shared.css';
import './patisserie.css';

/** #8 THE GRIMOIRE OF SWEETS – a spellbook of every dessert she kept, each with a generated "spell" and a PNG recipe card. */
export default function Grimoire({ reduced, onOpenGift }: GiftBodyProps) {
  const [list, setList] = useState<SavedDessert[]>(() => grimoireStore.load());
  const [i, setI] = useState(0);
  const [turn, setTurn] = useState(0);
  const [ask, setAsk] = useState(false);
  const artRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  if (!list.length) {
    return (
      <div className="gx gr">
        <div className="gr-book gr-book--empty">
          <div className="paper gr-page">
            <h3 className="paper__title serif">{T.emptyTitle}</h3>
            <p className="gr-empty serif">{T.empty}</p>
          </div>
        </div>
        <div className="gx__actions">
          <button type="button" className="btn btn--gold" onClick={() => onOpenGift('dessert-atelier')}>
            <Sparkles size={18} aria-hidden="true" /> {T.toAtelier}
          </button>
        </div>
      </div>
    );
  }

  const at = Math.min(i, list.length - 1);
  const d = list[at];
  const name = d.name || atelierCopy.untitled;
  const spell = spellFor(d);

  const go = (to: number) => {
    if (to < 0 || to >= list.length || to === at) return;
    setI(to);
    setTurn((n) => (to > at ? Math.abs(n) + 1 : -(Math.abs(n) + 1)));
    setAsk(false);
    audio.tick(0);
  };

  const remove = () => {
    const next = list.filter((x) => x.id !== d.id);
    grimoireStore.save(next);
    setList(next);
    setI(Math.max(0, Math.min(at, next.length - 1)));
    setAsk(false);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') go(at + 1);
    else if (e.key === 'ArrowLeft') go(at - 1);
  };

  const render = async (): Promise<Blob> => {
    const svg = artRef.current?.querySelector('svg');
    if (!svg) throw new Error('No dessert');
    const W = 1080;
    const H = 1500;
    const { canvas, ctx } = await newCanvas(W, H);
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fbf3e2');
    bg.addColorStop(1, '#f0dfbd');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#b8892f';
    ctx.lineWidth = 6;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.strokeRect(60, 60, W - 120, H - 120);
    ctx.globalAlpha = 1;
    smallCaps(ctx, 'The Grimoire of Sweets', W / 2, 140, 26, '#8a6a3c');
    await drawSvg(ctx, svgMarkup(svg as SVGSVGElement, 640, 640), (W - 640) / 2, 170, 640, 640);
    ctx.fillStyle = '#5a3b1c';
    ctx.textAlign = 'center';
    ctx.font = `600 76px ${FONTS.serif}`;
    ctx.fillText(name, W / 2, 900, W - 200);
    ctx.font = `italic 500 34px ${FONTS.serif}`;
    ctx.fillStyle = '#8a5a20';
    ctx.fillText(T.created(longDate(d.created)), W / 2, 956, W - 200);
    smallCaps(ctx, T.spellTitle, W / 2, 1050, 24, '#8a6a3c');
    ctx.font = `500 40px ${FONTS.serif}`;
    ctx.fillStyle = '#3b2a1e';
    let y = 1112;
    for (const line of spell) y = wrapText(ctx, `✦ ${line}`, W / 2, y, W - 240, 52) + 14;
    smallCaps(ctx, T.cardFoot, W / 2, H - 100, 22, '#8a6a3c');
    return finish(canvas);
  };

  return (
    <div className="gx gr">
      <div
        ref={bookRef}
        className="gr-book"
        onKeyDown={onKey}
        onPointerDown={(e) => {
          touch.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (touch.current === null) return;
          const dx = e.clientX - touch.current;
          touch.current = null;
          if (Math.abs(dx) > 50) go(dx < 0 ? at + 1 : at - 1);
        }}
      >
        <article key={d.id + turn} className={`paper gr-page ${reduced ? '' : turn > 0 ? 'gr-page--fwd' : turn < 0 ? 'gr-page--back' : ''}`} aria-labelledby="gr-name">
          <div ref={artRef} className="gr-art">
            <Dessert look={d} label={describeDessert(d)} />
          </div>
          <h3 id="gr-name" className="paper__title serif gr-name">
            {name}
          </h3>
          <p className="gr-date serif">{T.created(longDate(d.created))}</p>
          <p className="gr-spell-title mono">{T.spellTitle}</p>
          <ul className="gr-spell serif">
            {spell.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </article>
      </div>

      <div className="lg-nav gr-nav">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => go(at - 1)} aria-disabled={at === 0} aria-label={T.prev}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p className="gx__note gr-count" aria-live="polite">
          {T.count(at + 1, list.length)}
        </p>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => go(at + 1)} aria-disabled={at === list.length - 1} aria-label={T.next}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      {ask ? (
        <div className="gx__actions" role="group" aria-label={T.removeAsk}>
          <p className="gx__note gr-ask">{T.removeAsk}</p>
          <button type="button" className="btn btn--ghost btn--small" onClick={remove}>
            {T.removeYes}
          </button>
          <button type="button" className="btn btn--gold btn--small" onClick={() => setAsk(false)}>
            {T.removeNo}
          </button>
        </div>
      ) : (
        <div className="gx__actions">
          <ExportImageButton label={T.save} filename={T.filename(name)} title={name} render={render} className="btn btn--gold btn--small" />
          <button type="button" className="btn btn--ghost btn--small" onClick={() => setAsk(true)}>
            <Trash2 size={16} aria-hidden="true" /> {T.remove}
          </button>
        </div>
      )}

      <button type="button" className="gx__link" onClick={() => onOpenGift('dessert-atelier')}>
        <Sparkles size={16} aria-hidden="true" /> {T.toAtelier}
      </button>
    </div>
  );
}
