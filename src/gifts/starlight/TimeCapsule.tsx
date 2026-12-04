import { useEffect, useRef, useState } from 'react';
import { Download, Lock, MailOpen } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { sparklePath } from '../../avatar/parts';
import { capsuleCopy as T } from '../../content/starlight';
import { now } from '../../utils/clock';
import type { GiftBodyProps } from '../registry';
import { PaperCard } from '../shared/PaperCard';
import { SavedToast } from '../shared/SavedToast';
import { saveText } from '../shared/download';
import { bool, createStore, isObj, str } from '../shared/store';
import '../shared/shared.css';
import './starlight.css';

export const NOTE_MAX = 4000;
/** 18 December 2027, 00:00 in Mauritius. */
export const OPENS_AT = Date.parse('2027-12-18T00:00:00+04:00');

export interface CapsuleState {
  draft: string;
  sealed: boolean;
  /** ISO time it was sealed */
  sealedAt: string;
}

export const capsuleStore = createStore<CapsuleState>(
  'prism:capsule:v1',
  (raw) => {
    if (!isObj(raw)) return { draft: '', sealed: false, sealedAt: '' };
    const at = str(raw.sealedAt, 40);
    const sealed = bool(raw.sealed) && !Number.isNaN(Date.parse(at));
    return { draft: str(raw.draft, NOTE_MAX), sealed, sealedAt: sealed ? at : '' };
  },
  () => ({ draft: '', sealed: false, sealedAt: '' }),
);

/** Whole days until it opens (0 once it may be opened). */
export function daysUntilOpen(t: number): number {
  return Math.max(0, Math.ceil((OPENS_AT - t) / 86_400_000));
}

const longDate = (iso: string) => {
  try {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Indian/Mauritius' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
};

/** #24 THE TIME CAPSULE – a note to herself at 26, autosaved; sealed until 18 December 2027 by the site clock. */
export default function TimeCapsule({ reduced }: GiftBodyProps) {
  const [state, setState] = useState<CapsuleState>(() => capsuleStore.load());
  const [ask, setAsk] = useState(false);
  const [toast, setToast] = useState(0);
  const [said, setSaid] = useState('');
  const [opened, setOpened] = useState(false);
  const [justSealed, setJustSealed] = useState(false);
  const first = useRef(true);
  const status = useRef<HTMLParagraphElement>(null);
  const t = now();
  const days = daysUntilOpen(t);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      capsuleStore.save(state);
      if (!state.sealed) setToast((n) => n + 1);
    }, 450);
    return () => clearTimeout(id);
  }, [state]);

  const seal = () => {
    const next = { ...state, sealed: true, sealedAt: new Date(t).toISOString() };
    setState(next);
    capsuleStore.save(next);
    setAsk(false);
    setJustSealed(true);
    audio.init();
    [1, 3, 5].forEach((n, i) => setTimeout(() => audio.chime(n), (reduced ? 0 : 700) + i * 200));
    setTimeout(() => status.current?.focus(), reduced ? 50 : 1200);
  };

  const download = async () => {
    setSaid('');
    try {
      const r = await saveText(`${T.txtTitle}\n\n${state.draft.trim()}\n`, T.filename, T.txtTitle);
      setSaid(r === 'cancelled' ? '' : T.downloaded);
    } catch {
      setSaid('');
    }
  };

  return (
    <div className={`gx tc ${reduced ? 'is-still' : ''}`}>
      <p className="gx__lead serif">{T.lead}</p>
      <div className={`gx__stage tc-stage ${state.sealed && !opened ? 'is-sealed' : ''} ${justSealed ? 'is-sealing' : ''}`}>
        <Capsule sealed={state.sealed && !opened} />
      </div>

      {!state.sealed ? (
        <>
          <div className="gx__field">
            <label htmlFor="tc-note">{T.writeLabel}</label>
            <textarea id="tc-note" className="gx__textarea tc-note serif" value={state.draft} maxLength={NOTE_MAX} placeholder={T.placeholder} onChange={(e) => setState((s) => ({ ...s, draft: e.target.value.slice(0, NOTE_MAX) }))} />
          </div>
          <SavedToast signal={toast} text={T.saved} />
          <p className="gx__note">{T.phoneOnly}</p>
          {ask ? (
            <div className="gx__actions" role="group" aria-label={T.sealAsk}>
              <p className="gx__note tc-ask">{T.sealAsk}</p>
              <button type="button" className="btn btn--gold btn--small" onClick={seal}>
                <Lock size={16} aria-hidden="true" /> {T.sealYes}
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => setAsk(false)}>
                {T.sealNo}
              </button>
            </div>
          ) : (
            <div className="gx__actions">
              <span className="export-btn">
                <button type="button" className="btn btn--ghost btn--small" onClick={download} disabled={!state.draft.trim()}>
                  <Download size={16} aria-hidden="true" /> {T.download}
                </button>
                <span className="export-btn__status" aria-live="polite">
                  {said}
                </span>
              </span>
              <button type="button" className="btn btn--gold btn--small" onClick={() => setAsk(true)} disabled={!state.draft.trim()}>
                <Lock size={16} aria-hidden="true" /> {T.seal}
              </button>
            </div>
          )}
          {!state.draft.trim() && <p className="gx__note">{T.sealEmpty}</p>}
        </>
      ) : opened ? (
        <PaperCard title={T.openedTitle} className="tc-letter">
          {state.draft.split(/\n{2,}/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </PaperCard>
      ) : (
        <div className="tc-sealed">
          <p ref={status} tabIndex={-1} className="tc-sealed__title serif" aria-live="polite">
            {days > 0 ? T.sealed : T.ready}
          </p>
          <p className="gx__note">
            {T.sealedOn(longDate(state.sealedAt))}
            {days > 0 ? ` · ${T.daysLeft(days)}` : ''}
          </p>
          {days === 0 && (
            <div className="gx__actions">
              <button
                type="button"
                className="btn btn--gold"
                onClick={() => {
                  setOpened(true);
                  audio.init();
                  audio.chime(5);
                }}
              >
                <MailOpen size={18} aria-hidden="true" /> {T.open}
              </button>
            </div>
          )}
          <p className="gx__note">{T.phoneOnly}</p>
        </div>
      )}
    </div>
  );
}

/** viewBox 0 0 300 220: a golden capsule; the lid swings shut and a wax star seals it. */
function Capsule({ sealed }: { sealed: boolean }) {
  return (
    <svg viewBox="0 0 300 220" role="img" aria-label={T.capsuleLabel(sealed)}>
      <defs>
        <linearGradient id="tc-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a7761f" />
          <stop offset="0.35" stopColor="#f2c66d" />
          <stop offset="0.6" stopColor="#ffe9a8" />
          <stop offset="1" stopColor="#b8892f" />
        </linearGradient>
        <radialGradient id="tc-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.7" />
          <stop offset="1" stopColor="#fff3c4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="tc-glow" cx="150" cy="120" rx="130" ry="90" fill="url(#tc-glow)" />
      {[[40, 40, 5], [262, 56, 4], [52, 170, 3], [250, 176, 5], [150, 22, 3]].map(([x, y, r], i) => (
        <path key={i} className="tc-twinkle" style={{ ['--i' as string]: i }} d={sparklePath(x, y, r)} fill="#fff3c4" />
      ))}
      <ellipse cx="150" cy="196" rx="70" ry="8" fill="#000" opacity="0.3" />
      {/* body */}
      <rect x="96" y="86" width="108" height="108" rx="14" fill="url(#tc-gold)" stroke="#8a6a2a" strokeWidth="2" />
      <path d="M96 118 H204 M96 162 H204" stroke="#8a6a2a" strokeOpacity="0.5" strokeWidth="2" />
      {/* the rolled note, visible while open */}
      <g className="tc-scroll">
        <rect x="128" y="62" width="44" height="40" rx="4" fill="#fbf3e2" stroke="#c9b48a" />
        <path d="M134 74 h32 M134 82 h26 M134 90 h30" stroke="#c9b48a" strokeWidth="1.4" />
      </g>
      {/* lid */}
      <g className="tc-lid">
        <rect x="90" y="70" width="120" height="20" rx="8" fill="url(#tc-gold)" stroke="#8a6a2a" strokeWidth="2" />
        <rect x="140" y="62" width="20" height="10" rx="3" fill="#b8892f" />
      </g>
      {/* wax star seal */}
      <g className="tc-seal">
        <circle cx="150" cy="140" r="17" fill="#a8274f" stroke="#7a1636" strokeWidth="2" />
        <path d={sparklePath(150, 140, 10)} fill="#f2c66d" />
      </g>
    </svg>
  );
}
