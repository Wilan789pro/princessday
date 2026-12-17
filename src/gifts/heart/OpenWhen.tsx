import { useEffect, useRef, useState } from 'react';
import { audio } from '../../audio/AudioEngine';
import { OPEN_WHEN_ENVELOPES, labelKey, openWhenCopy as T, shownLabel, toneFor, type EnvelopeTone } from '../../content/heart';
import { personal, type OpenWhenLetter } from '../../content/personal';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { openWhenStore } from './stores';
import { NameText } from '../../components/RoyalName/NameText';
import '../shared/shared.css';
import './heart.css';

/**
 * Her letters exactly in the order she wrote them (up to 25). A label that is one of
 * the ten named envelopes keeps its colour; any other takes the next colour of the
 * palette in turn (no stars or diamond), so a long row is never one plain gold.
 */
export function orderLetters(letters: readonly OpenWhenLetter[]): { letter: OpenWhenLetter; tone: EnvelopeTone }[] {
  let next = 0;
  return letters.map((letter) => {
    const named = OPEN_WHEN_ENVELOPES.find((e) => e.key === labelKey(letter.label));
    if (named) return { letter, tone: named };
    const t = OPEN_WHEN_ENVELOPES[next++ % OPEN_WHEN_ENVELOPES.length];
    return { letter, tone: { ...toneFor(letter.label), colour: t.colour, paper: t.paper, deep: t.deep } };
  });
}

/** #5 OPEN WHEN… (Star II) – a letter for every feeling, each in its own colour. No date locks. */
export default function OpenWhen({ reduced, onMoment }: GiftBodyProps) {
  const letters = orderLetters(personal.openWhen);
  const [opened, setOpened] = useState<string[]>(() => openWhenStore.load().opened);
  const [reading, setReading] = useState<string | null>(null);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (opened.length) onMoment?.();
  }, [opened.length, onMoment]);

  // Focus follows: the letter when it opens, its envelope again when she goes back.
  useEffect(() => {
    if (!moved.current) return;
    const el = reading ? wrap.current?.querySelector<HTMLElement>('.paper') : wrap.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(lastKey ?? '')}"]`);
    el?.focus({ preventScroll: false });
  }, [reading, lastKey]);

  const open = (key: string) => {
    audio.init();
    audio.clunk();
    window.setTimeout(() => audio.chime(3), 160);
    const next = opened.includes(key) ? opened : [...opened, key];
    openWhenStore.save({ opened: next });
    moved.current = true;
    setOpened(next);
    setLastKey(key);
    setReading(key);
  };

  const current = letters.find((x) => labelKey(x.letter.label) === reading);

  return (
    <div className="gx ow" ref={wrap}>
      <p className="gx__lead serif">{T.lead}</p>

      {current ? (
        <div className={`ow-read${reduced ? '' : ' ow-read--rise'}`} style={{ ['--ow-paper' as string]: current.tone.paper, ['--ow-deep' as string]: current.tone.deep }}>
          <PaperCard title={<NameText text={`${T.prefix} ${shownLabel(current.letter.label)}…`} />} labelledBy="ow-title" className="ow-paper">
            {current.letter.paragraphs.map((p, i) => (
              <p key={i}>
                <NameText text={p} />
              </p>
            ))}
          </PaperCard>
          <div className="gx__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                moved.current = true;
                setReading(null);
              }}
            >
              {T.back}
            </button>
          </div>
        </div>
      ) : (
        <>
          <ul className="ow-grid" role="list">
            {letters.map(({ letter, tone }) => {
              const key = labelKey(letter.label);
              const done = opened.includes(key);
              return (
                <li key={key}>
                  <button type="button" className={`ow-env${done ? ' is-opened' : ''}`} data-key={key} onClick={() => open(key)} aria-label={T.label(shownLabel(letter.label), done)}>
                    <EnvelopeArt tone={tone} opened={done} />
                    <span className="ow-tag" aria-hidden="true">
                      <span className="ow-tag__pre">{T.prefix}</span> <NameText text={`${shownLabel(letter.label)}…`} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="gx__note">{T.hint}</p>
        </>
      )}
    </div>
  );
}

/** One envelope in its colour: a ribbon across, a wax seal (a heart, or a diamond for achievements), stars for sleepless nights. */
export function EnvelopeArt({ tone, opened }: { tone: Pick<EnvelopeTone, 'paper' | 'deep' | 'stars' | 'diamond'>; opened: boolean }) {
  const { paper, deep, stars, diamond } = tone;
  return (
    <svg className="ow-env__art" viewBox="0 12 160 96" aria-hidden="true" focusable="false">
      {opened && <path d="M6 30 L80 -6 L154 30 Z" fill={paper} stroke={deep} strokeOpacity="0.5" />}
      {opened && <rect x="22" y="14" width="116" height="60" rx="2" fill="#fffaf0" stroke="#e3cfa6" />}
      <rect x="6" y="30" width="148" height="74" rx="5" fill={paper} stroke={deep} strokeOpacity="0.55" />
      <rect x="6" y="30" width="148" height="74" rx="5" fill="#ffffff" opacity="0.12" />
      {stars &&
        [
          [24, 88],
          [44, 50],
          [128, 92],
          [140, 52],
          [112, 72],
          [34, 70],
          [70, 94],
        ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 0.9 : 1.4} fill="#fff6d8" opacity="0.9" />)}
      <path d="M6 104 L80 60 L154 104" fill="none" stroke={deep} strokeOpacity="0.35" />
      {!opened && <path d="M6 30 L80 74 L154 30" fill={paper} stroke={deep} strokeOpacity="0.55" />}
      {/* the ribbon */}
      <rect x="70" y="30" width="20" height="74" fill={deep} opacity={opened ? 0.35 : 0.85} />
      {/* the seal */}
      {!opened && (
        <g>
          <circle cx="80" cy="70" r="13" fill={deep} stroke="#000" strokeOpacity="0.18" />
          <circle cx="80" cy="70" r="9.5" fill="none" stroke="#fff" strokeOpacity="0.3" />
          {diamond ? (
            <path d="M74 67 L77 63.5 L83 63.5 L86 67 L80 76 Z M74 67 L86 67 M77 63.5 L80 67 L83 63.5 M80 67 L80 76" fill="#eef2f8" fillOpacity="0.85" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.7" strokeLinejoin="round" />
          ) : (
            <path d="M80 76 C72 70 73 63.5 77 63.5 C78.6 63.5 79.5 64.6 80 65.6 C80.5 64.6 81.4 63.5 83 63.5 C87 63.5 88 70 80 76 Z" fill="#fff" fillOpacity="0.55" />
          )}
        </g>
      )}
      {opened && (
        <g opacity="0.75">
          <circle cx="66" cy="96" r="6" fill={deep} />
          <circle cx="92" cy="98" r="5" fill={deep} />
        </g>
      )}
    </svg>
  );
}
