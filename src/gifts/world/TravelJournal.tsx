import { useEffect, useRef, useState, type ReactElement } from 'react';
import { ChevronLeft, ChevronRight, FileText, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { journalCopy as T } from '../../content/world';
import type { GiftBodyProps } from '../registry';
import { ExportImageButton } from '../shared/ExportImageButton';
import { SavedToast } from '../shared/SavedToast';
import { SwatchRow, type Swatch } from '../shared/SwatchRow';
import { FONTS, drawSvg, finish, newCanvas, svgMarkup, smallCaps, wrapText } from '../shared/canvas';
import { saveText } from '../shared/download';
import { countryName } from './countries';
import { DECOR_MAX, PAGES_MAX, STICKERS, TEXT_MAX, blankPage, hasDecor, journalStore, journalText, toggleDecor, type Decor, type JournalState, type StickerId } from './journal';
import { passportStore } from './passport';
import { StampArt } from './StampArt';
import '../shared/shared.css';
import './world.css';

/** Bright little stickers (viewBox -16 -16 32 32). */
export function Sticker({ id }: { id: StickerId }): ReactElement {
  const art: Record<StickerId, ReactElement> = {
    heart: <path d="M0 12 C-18 0 -13 -14 -4 -10 Q-1 -9 0 -5 Q1 -9 4 -10 C13 -14 18 0 0 12 Z" fill="#e0475b" stroke="#fff" strokeWidth="2" />,
    star: <path d="M0 -14 L4 -4.6 L14 -4.4 L6 2 L9 12 L0 6.4 L-9 12 L-6 2 L-14 -4.4 L-4 -4.6 Z" fill="#f2c66d" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />,
    plane: (
      <g fill="#6f9be0" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M-6 -2 L2 -14 L6 -14 L3 -2 Z M-6 2 L2 14 L6 14 L3 2 Z M-13 -2 L-15 -8 L-11 -8 L-8 -2 Z" />
        <path d="M-15 0 Q-15 -3 -11 -3 L11 -3 Q16 0 11 3 L-11 3 Q-15 3 -15 0 Z" />
      </g>
    ),
    palm: (
      <g stroke="#fff" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M2 14 Q-1 2 2 -6" stroke="#8a5a2a" strokeWidth="3.4" fill="none" />
        <path d="M2 -6 Q-8 -13 -15 -5 Q-7 -9 2 -6 Q-4 -1 -10 6 Q-1 0 2 -6 Q9 -14 15 -6 Q8 -9 2 -6 Q7 -1 11 6 Q4 0 2 -6 Z" fill="#3fa85a" />
      </g>
    ),
    camera: (
      <g stroke="#fff" strokeWidth="1.6">
        <rect x="-14" y="-8" width="28" height="19" rx="4" fill="#5a4a7a" />
        <rect x="-6" y="-12" width="10" height="5" rx="1.5" fill="#5a4a7a" />
        <circle cy="1.5" r="6" fill="#cfe6ff" />
        <circle cx="9" cy="-4" r="1.6" fill="#f2c66d" stroke="none" />
      </g>
    ),
    suitcase: (
      <g stroke="#fff" strokeWidth="1.6">
        <path d="M-5 -9 V-13 H5 V-9" fill="none" stroke="#8a5a3a" strokeWidth="2.4" />
        <rect x="-14" y="-9" width="28" height="21" rx="3" fill="#d98a3a" />
        <path d="M-6 -9 V12 M6 -9 V12" stroke="#8a5a2a" strokeWidth="2" />
      </g>
    ),
    shell: (
      <g stroke="#fff" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M0 12 L-13 -2 Q-12 -13 0 -14 Q12 -13 13 -2 Z" fill="#f4a6c0" />
        <path d="M0 12 L-7 -12 M0 12 V-14 M0 12 L7 -12" stroke="#d06a8b" strokeWidth="1.4" fill="none" />
      </g>
    ),
    sun: (
      <g>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <path key={i} d={`M${(Math.cos(a) * 9).toFixed(1)} ${(Math.sin(a) * 9).toFixed(1)} L${(Math.cos(a) * 14).toFixed(1)} ${(Math.sin(a) * 14).toFixed(1)}`} stroke="#ffb347" strokeWidth="3" strokeLinecap="round" />;
        })}
        <circle r="7.5" fill="#ffd34a" stroke="#fff" strokeWidth="1.6" />
      </g>
    ),
  };
  return art[id];
}

const decorKey = (d: Decor) => (d.kind === 'stamp' ? `s-${d.code}` : `k-${d.id}`);
const decorName = (d: Decor) => (d.kind === 'stamp' ? `${countryName(d.code)} stamp` : `${T.stickers[d.id]} sticker`);

function DecorArt({ d, at }: { d: Decor; at?: string }) {
  if (d.kind === 'stamp') return <StampArt code={d.code} name={countryName(d.code)} at={at ?? new Date(0).toISOString()} />;
  return (
    <svg viewBox="-16 -16 32 32" aria-hidden="true" focusable="false">
      <Sticker id={d.id} />
    </svg>
  );
}

/** #14 THE ROYAL TRAVEL JOURNAL – prompts, free writing (autosaved), stamps and stickers, PNG pages and a .txt of everything. */
export default function TravelJournal({ reduced }: GiftBodyProps) {
  const [state, setState] = useState<JournalState>(() => journalStore.load());
  const [stamps] = useState(() => passportStore.load().stamps);
  const [toast, setToast] = useState(0);
  const [ask, setAsk] = useState(false);
  const [txtSaid, setTxtSaid] = useState('');
  const [turn, setTurn] = useState(0);
  const pageRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  const latest = useRef(state);
  latest.current = state;

  // autosave shortly after each change; flush when the gift closes
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      journalStore.save(state);
      setToast((n) => n + 1);
    }, 450);
    return () => clearTimeout(id);
  }, [state]);
  useEffect(() => () => journalStore.save(latest.current), []);

  const at = Math.min(state.at, state.pages.length - 1);
  const page = state.pages[at];
  const stampAt = (code: string) => stamps.find((s) => s.code === code)?.at;

  const setPage = (fn: (p: typeof page) => typeof page) => setState((s) => ({ ...s, pages: s.pages.map((p, i) => (i === at ? fn(p) : p)) }));

  const go = (to: number) => {
    if (to < 0 || to >= state.pages.length || to === at) return;
    setTurn((n) => (to > at ? Math.abs(n) + 1 : -(Math.abs(n) + 1)));
    setState((s) => ({ ...s, at: to }));
    setAsk(false);
    audio.tick(0);
  };

  const addPage = () => {
    if (state.pages.length >= PAGES_MAX) return;
    const pages = [...state.pages, blankPage(page.prompt + 1)];
    setTurn((n) => Math.abs(n) + 1);
    setState({ pages, at: pages.length - 1 });
    setAsk(false);
    audio.init();
    audio.chime(3);
  };

  const removePage = () => {
    const pages = state.pages.filter((_, i) => i !== at);
    setState({ pages: pages.length ? pages : [blankPage(0)], at: Math.max(0, at - 1) });
    setAsk(false);
  };

  const decorate = (d: Decor) => {
    setPage((p) => ({ ...p, decor: toggleDecor(p.decor, d) }));
    audio.init();
    audio.tick(0);
  };

  const options: Swatch[] = [
    ...STICKERS.map((id) => ({ kind: 'sticker' as const, id })),
    ...stamps.map((s) => ({ kind: 'stamp' as const, code: s.code })),
  ].map((d) => {
    const on = hasDecor(page.decor, d);
    return {
      key: decorKey(d),
      name: decorName(d),
      caption: d.kind === 'stamp' ? countryName(d.code) : T.stickers[d.id],
      selected: on,
      disabled: !on && page.decor.length >= DECOR_MAX,
      thumb: <DecorArt d={d} at={d.kind === 'stamp' ? stampAt(d.code) : undefined} />,
    };
  });
  const byKey = new Map<string, Decor>([...STICKERS.map((id) => [`k-${id}`, { kind: 'sticker', id }] as const), ...stamps.map((s) => [`s-${s.code}`, { kind: 'stamp', code: s.code }] as const)]);

  const render = async (): Promise<Blob> => {
    const W = 1080;
    const H = 1440;
    const { canvas, ctx } = await newCanvas(W, H);
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fbf3e2');
    bg.addColorStop(1, '#f0dfbd');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#b8892f';
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1;
    for (let y = 330; y < H - 260; y += 56) {
      ctx.beginPath();
      ctx.moveTo(110, y + 14);
      ctx.lineTo(W - 110, y + 14);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    smallCaps(ctx, T.cardFoot, W / 2, 120, 24, '#8a6a3c');
    ctx.fillStyle = '#5a3b1c';
    ctx.font = `italic 600 58px ${FONTS.serif}`;
    wrapText(ctx, T.prompts[page.prompt], W / 2, 210, W - 220, 66);
    ctx.fillStyle = '#3b2a1e';
    ctx.font = `500 38px ${FONTS.serif}`;
    // as many lines as fit above the decorations
    const lines: string[] = [];
    for (const para of (page.text.trim() || '…').split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/)) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > W - 220 && line) {
          lines.push(line);
          line = word;
        } else line = test;
      }
      lines.push(line);
    }
    const max = Math.floor((H - 330 - 280) / 56);
    const shown = lines.length > max ? [...lines.slice(0, max - 1), `${lines[max - 1]} …`] : lines;
    ctx.textAlign = 'left';
    shown.forEach((l, i) => ctx.fillText(l, 110, 330 + i * 56));
    const decor = pageRef.current?.querySelectorAll<SVGSVGElement>('.tj-decor svg') ?? [];
    const n = decor.length;
    const size = 140;
    const gap = n > 1 ? Math.min(30, (W - 160 - n * size) / (n - 1)) : 0;
    let x = (W - (n * size + (n - 1) * gap)) / 2;
    for (const svg of decor) {
      await drawSvg(ctx, svgMarkup(svg, size * 2, size * 2), x, H - 230, size, size);
      x += size + gap;
    }
    return finish(canvas);
  };

  const downloadTxt = async () => {
    setTxtSaid('');
    try {
      const r = await saveText(journalText(state, T.txtTitle), `${T.filename}.txt`, T.txtTitle);
      setTxtSaid(r === 'cancelled' ? '' : T.txtDone);
    } catch {
      setTxtSaid('');
    }
  };

  return (
    <div className={`gx tj ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>

      <div className="lg-nav tj-nav">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => go(at - 1)} aria-disabled={at === 0} aria-label={T.prev}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <p className="gx__note tj-count" aria-live="polite">
          {T.count(at + 1, state.pages.length)}
        </p>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => go(at + 1)} aria-disabled={at === state.pages.length - 1} aria-label={T.next}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      <article ref={pageRef} key={page.id} className={`paper tj-page ${reduced ? '' : turn > 0 ? 'tj-page--fwd' : turn < 0 ? 'tj-page--back' : ''}`} aria-labelledby="tj-prompt">
        <h3 id="tj-prompt" className="serif tj-prompt">
          {T.prompts[page.prompt]}
        </h3>
        <button type="button" className="tj-swap" onClick={() => setPage((p) => ({ ...p, prompt: (p.prompt + 1) % T.prompts.length }))}>
          <RefreshCw size={14} aria-hidden="true" /> {T.newPrompt}
        </button>
        <label htmlFor="tj-text" className="sr-only">
          {T.writeLabel}
        </label>
        <textarea id="tj-text" className="tj-text serif" value={page.text} maxLength={TEXT_MAX} placeholder={T.placeholder} aria-describedby="tj-prompt" onChange={(e) => setPage((p) => ({ ...p, text: e.target.value.slice(0, TEXT_MAX) }))} />
        {page.decor.length > 0 && (
          <ul className="tj-decor" role="list">
            {page.decor.map((d, i) => (
              <li key={decorKey(d)} style={{ ['--r' as string]: `${[-8, 6, -3, 9, -6, 4][i]}deg` }}>
                <button type="button" className="tj-decor__btn" aria-label={T.removeDecor(decorName(d))} onClick={() => decorate(d)}>
                  <DecorArt d={d} at={d.kind === 'stamp' ? stampAt(d.code) : undefined} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </article>
      <SavedToast signal={toast} text={T.saved} />

      <SwatchRow id="tj-decor" label={T.decorLabel} options={options} note={stamps.length ? T.decorNote(page.decor.length, DECOR_MAX) : `${T.decorNote(page.decor.length, DECOR_MAX)} ${T.noStamps}`} onPick={(k) => byKey.has(k) && decorate(byKey.get(k)!)} />

      <div className="gx__actions">
        <button type="button" className="btn btn--gold btn--small" onClick={addPage} disabled={state.pages.length >= PAGES_MAX}>
          <Plus size={16} aria-hidden="true" /> {T.addPage}
        </button>
        <ExportImageButton label={T.savePng} filename={`${T.filename}-${at + 1}.png`} title={T.txtTitle} render={render} />
        <span className="export-btn">
          <button type="button" className="btn btn--ghost btn--small" onClick={downloadTxt}>
            <FileText size={16} aria-hidden="true" /> {T.saveTxt}
          </button>
          <span className="export-btn__status" aria-live="polite">
            {txtSaid}
          </span>
        </span>
      </div>
      {state.pages.length >= PAGES_MAX && <p className="gx__note">{T.full}</p>}

      {state.pages.length > 1 &&
        (ask ? (
          <div className="gx__actions" role="group" aria-label={T.deleteAsk}>
            <p className="gx__note tj-ask">{T.deleteAsk}</p>
            <button type="button" className="btn btn--ghost btn--small" onClick={removePage}>
              {T.deleteYes}
            </button>
            <button type="button" className="btn btn--gold btn--small" onClick={() => setAsk(false)}>
              {T.deleteNo}
            </button>
          </div>
        ) : (
          <button type="button" className="gx__link" onClick={() => setAsk(true)}>
            <Trash2 size={16} aria-hidden="true" /> {T.deletePage}
          </button>
        ))}
    </div>
  );
}
