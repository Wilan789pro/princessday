import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Frame, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import { Suspense, useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { EARRINGS } from '../../avatar/accessories/earrings';
import { NECKLACES } from '../../avatar/accessories/necklaces';
import {
  BLUSH_IDS,
  CHEEK_IDS,
  CROWN_IDS,
  DEFAULT_AVATAR,
  EARRING_IDS,
  GEM_IDS,
  GOWN_COLOUR_IDS,
  LINER_IDS,
  LIP_IDS,
  NECKLACE_IDS,
  OUTFIT_IDS,
  SHADOW_IDS,
  loadAvatar,
  saveAvatar,
  type AvatarAnimation,
  type AvatarConfig,
} from '../../avatar/config';
import { CROWNS } from '../../avatar/crowns';
import { LIKENESS } from '../../avatar/likeness';
import { LINER } from '../../avatar/liner';
import { OUTFITS } from '../../avatar/outfits';
import { BLUSHES, GEMS, GOWN_COLOURS, LIPS, SHADOWS } from '../../avatar/palette';
import { sparklePath } from '../../avatar/parts';
import { surpriseLook } from '../../avatar/surprise';
import { audio } from '../../audio/AudioEngine';
import { atelierCopy as T } from '../../content/atelier';
import { portraitCopy } from '../../content/kingdom';
import { SwatchRow } from '../../gifts/shared/SwatchRow';
import { PrincessAvatar } from '../Avatar/PrincessAvatar';
import { WithRoyalName } from '../RoyalName/RoyalName';
import {
  BlushThumb,
  CheekThumb,
  ColourThumb,
  CrownThumb,
  DiamondHemThumb,
  EarringThumb,
  GemThumb,
  LinerThumb,
  LipsThumb,
  NecklaceThumb,
  NoneThumb,
  OutfitThumb,
  PrintThumb,
  ShadowThumb,
  SparkleThumb,
  SunglassesThumb,
} from './Thumbs';
import type { GiftBodyProps } from '../../gifts/registry';
import { ChunkBoundary, lazy } from '../../utils/chunks';
import './Atelier.css';

/** "Save portrait": its own lazy chunk, loaded only when she opens it. */
const PortraitPanel = lazy(() => import('../../gifts/kingdom/PortraitPanel'));

export const ATELIER_TABS = ['gown', 'crown', 'glam', 'accessories'] as const;
type TabId = (typeof ATELIER_TABS)[number];

interface Option {
  key: string;
  /** Accessible name, e.g. "Rose ball gown". */
  name: string;
  /** Short visible caption. */
  caption: string;
  selected: boolean;
  thumb: ReactElement;
  next: (c: AvatarConfig) => AvatarConfig;
}

interface Row {
  id: string;
  label: string;
  options: Option[];
  note?: string;
}

/** 'Ball gown' → 'ball gown' (but 'A-line gown' stays as it is). */
const lower = (s: string) => (/^[A-Z]-/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

/** The rows of swatches for one tab, built from the current look. */
export function rowsFor(tab: TabId, c: AvatarConfig): Row[] {
  const gem = GEMS[c.gem].colour;
  const gown = GOWN_COLOURS[c.colour];
  switch (tab) {
    case 'gown': {
      const rows: Row[] = [
        {
          id: 'silhouette',
          label: T.rows.silhouette,
          options: OUTFIT_IDS.map((id) => ({
            key: id,
            // the style alone; the colour swatches below carry "Rose ball gown"
            name: OUTFITS[id].name,
            caption: id === 'casual' ? T.captions.casual : OUTFITS[id].name.replace(' gown', ''),
            selected: c.outfit === id,
            thumb: <OutfitThumb id={id} gown={gown} />,
            next: (x) => ({ ...x, outfit: id }),
          })),
        },
      ];
      const print: Option = {
        key: 'print',
        name: T.print,
        caption: T.captions.print,
        selected: c.print === 'hearts-diamonds',
        thumb: <PrintThumb base={c.outfit === 'casual' ? '#2A2730' : gown.base} />,
        next: (x) => ({ ...x, print: x.print === 'hearts-diamonds' ? 'none' : 'hearts-diamonds' }),
      };
      if (c.outfit === 'casual') return [{ ...rows[0], note: T.casualNote }, { id: 'details', label: T.rows.details, options: [print] }];
      const outfitName = lower(OUTFITS[c.outfit].name);
      rows.push(
        {
          id: 'colour',
          label: T.rows.colour,
          options: GOWN_COLOUR_IDS.map((id) => ({
            key: id,
            name: `${GOWN_COLOURS[id].name} ${outfitName}`,
            caption: GOWN_COLOURS[id].name.split(' ')[0],
            selected: c.colour === id,
            thumb: <ColourThumb gown={GOWN_COLOURS[id]} />,
            next: (x) => ({ ...x, colour: id }),
          })),
        },
        {
          id: 'details',
          label: T.rows.details,
          options: [
            {
              key: 'hem',
              name: T.sparkleHem,
              caption: T.sparkleHem,
              selected: c.sparkleHem,
              thumb: <SparkleThumb on />,
              next: (x) => ({ ...x, sparkleHem: !x.sparkleHem }),
            },
            {
              key: 'diamond-hem',
              name: T.diamondHem,
              caption: T.captions.diamondHem,
              selected: c.diamondHem,
              thumb: <DiamondHemThumb />,
              next: (x) => ({ ...x, diamondHem: !x.diamondHem }),
            },
            print,
          ],
        },
      );
      return rows;
    }
    case 'crown':
      return [
        {
          id: 'crown',
          label: T.rows.crown,
          options: CROWN_IDS.map((id) =>
            id === 'none'
              ? { key: id, name: 'No crown', caption: T.none, selected: c.crown === id, thumb: <NoneThumb />, next: (x) => ({ ...x, crown: id }) }
              : {
                  key: id,
                  name: CROWNS[id].name,
                  caption: CROWNS[id].name.split(' ').pop() ?? CROWNS[id].name,
                  selected: c.crown === id,
                  thumb: <CrownThumb id={id} gem={c.crown === id ? gem : GEMS[CROWNS[id].defaultGem].colour} />,
                  // a new crown arrives with the gem it was designed with, and the sunglasses
                  // are tucked away the first time a crown goes on (she can switch them back)
                  next: (x) => ({ ...x, crown: id, gem: x.crown === id ? x.gem : CROWNS[id].defaultGem, sunglasses: x.crown === 'none' ? false : x.sunglasses }),
                },
          ),
        },
        {
          id: 'gem',
          label: T.rows.gem,
          note: T.gemNote,
          options: GEM_IDS.map((id) => ({
            key: id,
            name: `${GEMS[id].name} gems`,
            caption: GEMS[id].name.split(' ')[0],
            selected: c.gem === id,
            thumb: <GemThumb colour={GEMS[id].colour} />,
            next: (x) => ({ ...x, gem: id }),
          })),
        },
      ];
    case 'glam':
      return [
        {
          id: 'lips',
          label: T.rows.lips,
          options: LIP_IDS.map((id) => ({
            key: id,
            name: id === 'natural' ? 'Natural lips' : `${LIPS[id].name} lips`,
            caption: LIPS[id].name,
            selected: c.lips === id,
            thumb: <LipsThumb colour={LIPS[id].colour ?? LIKENESS.lip} gloss={LIPS[id].gloss} />,
            next: (x) => ({ ...x, lips: id }),
          })),
        },
        {
          id: 'blush',
          label: T.rows.blush,
          options: BLUSH_IDS.map((id) => ({
            key: id,
            name: id === 'none' ? BLUSHES.none.name : `${BLUSHES[id].name} blush`,
            caption: id === 'none' ? T.none : BLUSHES[id].name,
            selected: c.blush === id,
            thumb: BLUSHES[id].colour ? <BlushThumb colour={BLUSHES[id].colour!} /> : <NoneThumb />,
            next: (x) => ({ ...x, blush: id }),
          })),
        },
        {
          id: 'shadow',
          label: T.rows.shadow,
          options: SHADOW_IDS.map((id) => ({
            key: id,
            name: id === 'none' ? SHADOWS.none.name : `${SHADOWS[id].name} eyeshadow`,
            caption: id === 'none' ? T.none : SHADOWS[id].name,
            selected: c.shadow === id,
            thumb: SHADOWS[id].colour ? <ShadowThumb colour={SHADOWS[id].colour!} /> : <NoneThumb />,
            next: (x) => ({ ...x, shadow: id }),
          })),
        },
        {
          id: 'liner',
          label: T.rows.liner,
          options: LINER_IDS.map((id) => ({
            key: id,
            name: id === 'none' ? LINER.none.name : `${LINER[id].name} eyeliner`,
            caption: id === 'none' ? T.none : LINER[id].name,
            selected: c.liner === id,
            thumb: <LinerThumb id={id} />,
            next: (x) => ({ ...x, liner: id }),
          })),
        },
        {
          id: 'sparkle',
          label: T.rows.sparkle,
          options: [false, true].map((on) => ({
            key: String(on),
            name: on ? T.sparkleOn : T.sparkleOff,
            caption: on ? T.captions.gleam : T.none,
            selected: c.sparkle === on,
            thumb: on ? <SparkleThumb on /> : <NoneThumb />,
            next: (x) => ({ ...x, sparkle: on }),
          })),
        },
        {
          id: 'cheek',
          label: T.rows.cheek,
          options: CHEEK_IDS.map((id) => ({
            key: id,
            name: T.cheek[id],
            caption: id === 'none' ? T.none : T.captions[id],
            selected: c.cheek === id,
            thumb: id === 'none' ? <NoneThumb /> : <CheekThumb id={id} />,
            next: (x) => ({ ...x, cheek: id }),
          })),
        },
      ];
    case 'accessories':
      return [
        {
          id: 'sunglasses',
          label: T.rows.sunglasses,
          options: [true, false].map((on) => ({
            key: String(on),
            name: `Sunglasses: ${lower(on ? (c.crown === 'none' ? T.sunglassesOn : T.sunglassesNeckline) : T.sunglassesOff)}`,
            caption: on ? T.captions.on : T.captions.off,
            selected: c.sunglasses === on,
            thumb: <SunglassesThumb on={on} />,
            next: (x) => ({ ...x, sunglasses: on }),
          })),
        },
        {
          id: 'earrings',
          label: T.rows.earrings,
          options: EARRING_IDS.map((id) => ({
            key: id,
            name: id === 'none' ? 'No earrings' : EARRINGS[id].name,
            caption: id === 'none' ? T.none : T.captions[id],
            selected: c.earrings === id,
            thumb: id === 'none' ? <NoneThumb /> : <EarringThumb id={id} gem={gem} />,
            next: (x) => ({ ...x, earrings: id }),
          })),
        },
        {
          id: 'necklace',
          label: T.rows.necklace,
          options: NECKLACE_IDS.map((id) => ({
            key: id,
            name: id === 'none' ? 'No necklace' : NECKLACES[id].name,
            caption: id === 'none' ? T.none : T.captions[id],
            selected: c.necklace === id,
            thumb: id === 'none' ? <NoneThumb /> : <NecklaceThumb id={id} gem={gem} />,
            next: (x) => ({ ...x, necklace: id }),
          })),
        },
      ];
  }
}

/**
 * THE ROYAL ATELIER (gift 2): she dresses ❤️💎 Princess Prism 💎❤️™ across four tabs.
 * Every change shows at once and is kept on her device as she goes; "This is
 * my look" is the celebratory moment, and the journey's next step. Her likeness is
 * never an option here. Loaded lazily from GiftFrame.
 */
export default function Atelier({ onMoment }: Partial<Pick<GiftBodyProps, 'onMoment'>> = {}) {
  const reduced = !!useReducedMotion();
  const [look, setLook] = useState<AvatarConfig>(() => loadAvatar());
  const [prev, setPrev] = useState<AvatarConfig | null>(null);
  const [tab, setTab] = useState<TabId>('gown');
  const [anim, setAnim] = useState<AvatarAnimation>('idle');
  const [replay, setReplay] = useState(0);
  const [message, setMessage] = useState('');
  const [askFresh, setAskFresh] = useState(false);
  const [portrait, setPortrait] = useState(false);
  const portraitBtn = useRef<HTMLButtonElement>(null);
  const waved = useRef(new Set<TabId>());
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({ gown: null, crown: null, glam: null, accessories: null });
  const freshBtn = useRef<HTMLButtonElement>(null);
  const freshYes = useRef<HTMLButtonElement>(null);
  const firstRender = useRef(true);

  // Autosave: leaving the atelier never loses her work.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    saveAvatar(look);
  }, [look]);

  useEffect(() => {
    if (askFresh) freshYes.current?.focus();
  }, [askFresh]);

  const play = (a: AvatarAnimation) => {
    setAnim(a);
    setReplay((n) => n + 1);
  };

  const change = (next: AvatarConfig, from: TabId | null) => {
    if (JSON.stringify(next) === JSON.stringify(look)) return;
    setPrev(look);
    setLook(next);
    setMessage('');
    // a little wave the first time she changes something in each tab
    if (from && !waved.current.has(from)) {
      waved.current.add(from);
      play('wave');
    }
  };

  const undo = () => {
    if (!prev) return;
    setLook(prev);
    setPrev(null);
    setMessage('');
  };

  const fresh = () => {
    setAskFresh(false);
    change({ ...DEFAULT_AVATAR }, null);
    requestAnimationFrame(() => freshBtn.current?.focus());
  };

  const keep = () => {
    setAskFresh(false);
    requestAnimationFrame(() => freshBtn.current?.focus());
  };

  const save = () => {
    saveAvatar(look);
    play('celebrate');
    setMessage(T.saved[Math.floor(Math.random() * T.saved.length)]);
    audio.init();
    audio.chime(4);
    onMoment?.();
  };

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = ATELIER_TABS.indexOf(tab);
    const to =
      e.key === 'ArrowRight' ? (i + 1) % ATELIER_TABS.length : e.key === 'ArrowLeft' ? (i - 1 + ATELIER_TABS.length) % ATELIER_TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? ATELIER_TABS.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    const id = ATELIER_TABS[to];
    setTab(id);
    tabRefs.current[id]?.focus();
  };

  const fade = reduced ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } } : { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 } };

  return (
    <div className="atl">
      <div className="atl__hero">
      <div className={`atl__stage${message ? ' is-celebrated' : ''}`} role="group" aria-label={T.stageLabel}>
        <PrincessAvatar config={look} animation={anim} replay={replay} onAnimationEnd={() => setAnim('idle')} size={360} glow className="atl__avatar" />
        {message && <SparkleFrame />}
      </div>
        <p className="atl__said serif" aria-live="polite">
          <AnimatePresence mode="wait">
            {message && (
              <motion.span key={message} {...fade} transition={{ duration: 0.35 }}>
                {message}
              </motion.span>
            )}
          </AnimatePresence>
        </p>
      </div>

      <div className="atl__controls">
        <p className="atl__intro">
          <WithRoyalName text={T.intro} /> <span className="atl__intro-note">{T.introNote}</span>
        </p>

        <div className="atl__tabs" role="tablist" aria-label="Royal Atelier" onKeyDown={onTabKey}>
          {ATELIER_TABS.map((id) => (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              type="button"
              role="tab"
              id={`atl-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`atl-panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              className="atl__tab"
              onClick={() => setTab(id)}
            >
              {T.tabs[id]}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} role="tabpanel" id={`atl-panel-${tab}`} aria-labelledby={`atl-tab-${tab}`} className="atl__panel" {...fade} transition={{ duration: reduced ? 0.15 : 0.22 }}>
            {rowsFor(tab, look).map((row) => (
              <SwatchRow
                key={row.id}
                id={row.id}
                label={row.label}
                note={row.note}
                options={row.options}
                onPick={(key) => {
                  const o = row.options.find((x) => x.key === key);
                  if (o) change(o.next(look), tab);
                }}
              />
            ))}
          </motion.div>
        </AnimatePresence>

        {askFresh ? (
          <div className="atl__confirm" role="group" aria-label={T.freshAsk}>
            <p className="atl__confirm-q">{T.freshAsk}</p>
            <div className="atl__actions">
              <button ref={freshYes} type="button" className="btn btn--gold btn--small" onClick={fresh}>
                {T.freshYes}
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={keep}>
                {T.freshNo}
              </button>
            </div>
          </div>
        ) : (
          <div className="atl__actions atl__actions--row">
            <button type="button" className="btn btn--ghost btn--small atl__act" onClick={() => change(surpriseLook(look), null)}>
              <Shuffle size={18} aria-hidden="true" /> <span>{T.surprise}</span>
            </button>
            <button type="button" className="btn btn--ghost btn--small atl__act" onClick={undo} disabled={!prev}>
              <Undo2 size={18} aria-hidden="true" /> <span>{T.undo}</span>
            </button>
            <button ref={freshBtn} type="button" className="btn btn--ghost btn--small atl__act" onClick={() => setAskFresh(true)}>
              <RotateCcw size={18} aria-hidden="true" /> <span>{T.fresh}</span>
            </button>
          </div>
        )}
        <button type="button" className="btn btn--gold atl__save" onClick={save}>
          {T.save}
        </button>
        <p className="atl__kept">{T.kept}</p>

        {portrait ? (
          <ChunkBoundary compact>
            <Suspense fallback={<p className="atl__kept">{T.loadingPortrait}</p>}>
              <PortraitPanel
                look={look}
                onClose={() => {
                  setPortrait(false);
                  requestAnimationFrame(() => portraitBtn.current?.focus());
                }}
              />
            </Suspense>
          </ChunkBoundary>
        ) : (
          <div className="atl__portrait">
            <button ref={portraitBtn} type="button" className="btn btn--ghost atl__portrait-btn" onClick={() => setPortrait(true)}>
              <Frame size={18} aria-hidden="true" /> {portraitCopy.open}
            </button>
            <p className="atl__kept">{portraitCopy.openNote}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** A still golden frame of sparkles around her after "This is my look" (static, so it also lands under reduced motion). */
function SparkleFrame() {
  const at = [
    [8, 10, 7],
    [92, 8, 9],
    [5, 52, 5],
    [95, 46, 6],
    [10, 90, 8],
    [90, 92, 7],
    [50, 4, 5],
  ];
  return (
    <svg className="atl__frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {at.map(([x, y, r], i) => (
        <path key={i} d={sparklePath(x, y, r)} fill="#F2C66D" />
      ))}
    </svg>
  );
}
