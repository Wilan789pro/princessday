import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Sparkles, X } from 'lucide-react';
import { audio } from '../../audio/AudioEngine';
import { loadAvatar } from '../../avatar/config';
import { sparklePath } from '../../avatar/parts';
import { PrincessAvatar } from '../../components/Avatar/PrincessAvatar';
import { ROYAL_NAME } from '../../content/royal';
import { dreamsCopy, passportCopy as T } from '../../content/world';
import { now } from '../../utils/clock';
import type { GiftBodyProps } from '../registry';
import { allCountries, countryName, flag, searchCountries } from './countries';
import { ExperienceArt } from './ExperienceArt';
import { addStamp, dreamsStore, hasStamp, passportStore, removeStamp, stampDate, type PassportState } from './passport';
import { StampArt } from './StampArt';
import '../shared/shared.css';
import './world.css';

/** #11 THE FUTURE PASSPORT – every country on Earth; each one she picks gets its own original stamp. */
export default function FuturePassport({ reduced, onOpenGift }: GiftBodyProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'stamps' | 'dreams'>('stamps');
  const [pass, setPass] = useState<PassportState>(() => passportStore.load());
  const [dreams] = useState(() => dreamsStore.load().ids);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const [look] = useState(loadAvatar);
  const page = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLHeadingElement>(null);

  const countries = useMemo(() => allCountries(), []);
  const results = useMemo(() => searchCountries(query, countries), [query, countries]);

  useEffect(() => {
    if (open) requestAnimationFrame(() => first.current?.focus({ preventScroll: true }));
  }, [open]);

  useEffect(() => {
    if (!fresh) return;
    const el = page.current?.querySelector(`[data-code="${fresh}"]`);
    el?.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [fresh, reduced]);

  const save = (next: PassportState) => {
    setPass(next);
    passportStore.save(next);
  };

  const choose = (code: string) => {
    const name = countryName(code);
    if (hasStamp(pass, code)) {
      setPicked(code);
      setFresh(null);
      requestAnimationFrame(() => page.current?.querySelector(`[data-code="${code}"]`)?.scrollIntoView?.({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }));
      return;
    }
    audio.init();
    save(addStamp(pass, code, new Date(now())));
    setFresh(code);
    setPicked(null);
    setSaid(T.justStamped(name));
    setTimeout(() => audio.clunk(), reduced ? 0 : 260);
  };

  const remove = (code: string) => {
    save(removeStamp(pass, code));
    setPicked(null);
    setFresh(null);
    setSaid(T.removed(countryName(code)));
  };

  if (!open) {
    return (
      <div className="gx fp">
        <p className="gx__lead serif">{T.lead}</p>
        <div className="gx__stage fp-cover-stage">
          <PassportCover />
        </div>
        <div className="gx__actions">
          <button
            type="button"
            className="btn btn--gold"
            onClick={() => {
              setOpen(true);
              audio.init();
              audio.chime(3);
            }}
          >
            <BookOpen size={18} aria-hidden="true" /> {T.open}
          </button>
        </div>
      </div>
    );
  }

  const pickedStamp = picked ? pass.stamps.find((s) => s.code === picked) : null;
  return (
    <div className={`gx fp ${reduced ? 'is-still' : ''}`}>
      <section className="paper fp-id" aria-labelledby="fp-id-title">
        <h3 id="fp-id-title" ref={first} tabIndex={-1} className="fp-id__title mono">
          {T.coverTitle} · {T.coverRealm}
        </h3>
        <div className="fp-id__row">
          <div className="fp-id__photo" aria-hidden="true">
            <PrincessAvatar config={look} size={96} animation="none" />
          </div>
          <dl className="fp-id__facts">
            <dt className="mono">{T.bearer}</dt>
            <dd className="serif">{ROYAL_NAME}</dd>
            <dt className="mono">{T.valid}</dt>
            <dd className="serif">{T.validValue}</dd>
          </dl>
        </div>
      </section>

      <div className="gx__tabs" role="tablist" aria-label={T.coverTitle}>
        <button type="button" role="tab" id="fp-tab-stamps" aria-controls="fp-panel" className="gx__tab" aria-selected={tab === 'stamps'} onClick={() => setTab('stamps')}>
          {T.tabs.stamps(pass.stamps.length)}
        </button>
        <button type="button" role="tab" id="fp-tab-dreams" aria-controls="fp-panel" className="gx__tab" aria-selected={tab === 'dreams'} onClick={() => setTab('dreams')}>
          {T.tabs.dreams(dreams.length)}
        </button>
      </div>

      <div id="fp-panel" role="tabpanel" aria-labelledby={`fp-tab-${tab}`} className="fp-panel">
        {tab === 'stamps' ? (
          <>
            <div ref={page} className="paper fp-page" aria-label={T.pageLabel} role="region">
              {pass.stamps.length === 0 ? (
                <p className="fp-empty serif">{T.empty}</p>
              ) : (
                <ul className="fp-stamps" role="list">
                  {pass.stamps.map((s) => {
                    const name = countryName(s.code);
                    return (
                      <li key={s.code} data-code={s.code} className={`fp-stamp ${s.code === fresh ? 'is-new' : ''}`}>
                        <button type="button" className="fp-stamp__btn" aria-pressed={picked === s.code} aria-label={T.stampLabel(name, stampDate(s.at))} onClick={() => setPicked(picked === s.code ? null : s.code)}>
                          <StampArt code={s.code} name={name} at={s.at} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            {pickedStamp && (
              <div className="fp-picked" role="group" aria-label={countryName(pickedStamp.code)}>
                <p className="fp-picked__name">
                  <span aria-hidden="true">{flag(pickedStamp.code)}</span> {countryName(pickedStamp.code)} <span className="gx__note">· {T.stampedOn(stampDate(pickedStamp.at))}</span>
                </p>
                <div className="gx__actions">
                  <button type="button" className="btn btn--ghost btn--small" onClick={() => remove(pickedStamp.code)}>
                    <X size={16} aria-hidden="true" /> {T.remove}
                  </button>
                  <button type="button" className="btn btn--ghost btn--small" onClick={() => setPicked(null)}>
                    {T.done}
                  </button>
                </div>
              </div>
            )}
            <p className="fp-said" aria-live="polite">
              {said}
            </p>

            <div className="gx__field fp-search">
              <label htmlFor="fp-q">{T.searchLabel}</label>
              <input id="fp-q" className="gx__input" type="search" value={query} placeholder={T.searchPlaceholder} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" onChange={(e) => setQuery(e.target.value.slice(0, 40))} aria-describedby="fp-count" />
              <p id="fp-count" className="gx__note" aria-live="polite">
                {T.results(results.length, query.trim())}
              </p>
            </div>
            {results.length ? (
              <ul className="fp-list" role="list">
                {results.map((c) => {
                  const done = hasStamp(pass, c.code);
                  return (
                    <li key={c.code}>
                      <button type="button" className={`fp-row ${done ? 'is-done' : ''}`} onClick={() => choose(c.code)} aria-label={done ? T.showIt(c.name) : T.stampIt(c.name)}>
                        <span className="fp-row__flag" aria-hidden="true">
                          {c.flag}
                        </span>
                        <span className="fp-row__name">{c.name}</span>
                        <span className="fp-row__state" aria-hidden="true">
                          {done ? (
                            <>
                              <Check size={14} /> {T.stamped}
                            </>
                          ) : (
                            T.stamp
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="gx__note">{T.none}</p>
            )}
          </>
        ) : (
          <div className="paper fp-page">
            {dreams.length === 0 ? (
              <p className="fp-empty serif">{T.dreamsEmpty}</p>
            ) : (
              <ul className="fp-dreams" role="list">
                {dreams.map((id) => (
                  <li key={id} className="fp-dream">
                    <ExperienceArt id={id} prefix="fp" />
                    <span className="serif">{dreamsCopy.experiences[id]}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="fp-links">
        <button type="button" className="gx__link" onClick={() => onOpenGift('dream-experiences')}>
          <Sparkles size={16} aria-hidden="true" /> {T.toDreams}
        </button>
        <button type="button" className="gx__link" onClick={() => onOpenGift('travel-journal')}>
          <BookOpen size={16} aria-hidden="true" /> {T.toJournal}
        </button>
      </div>
    </div>
  );
}

/** viewBox 0 0 240 320: a teal leather cover with a gold crown over a globe. */
function PassportCover() {
  return (
    <svg viewBox="0 0 300 330" role="img" aria-label={T.coverLabel}>
      <defs>
        <linearGradient id="fp-leather" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f6f6a" />
          <stop offset="1" stopColor="#0f3f44" />
        </linearGradient>
      </defs>
      <g transform="rotate(-4 150 165)">
        <rect x="64" y="22" width="176" height="250" rx="12" fill="#0a2a2e" opacity="0.5" transform="translate(6 8)" />
        <rect x="64" y="22" width="176" height="250" rx="12" fill="url(#fp-leather)" stroke="#0a2e30" strokeWidth="2" />
        <rect x="74" y="32" width="156" height="230" rx="6" fill="none" stroke="#e1b04f" strokeOpacity="0.55" strokeWidth="1.2" />
        <text x="152" y="72" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontWeight="600" fontSize="24" letterSpacing="4" fill="#f2c66d">
          {T.coverTitle.toUpperCase()}
        </text>
        <g transform="translate(152 150)" fill="none" stroke="#f2c66d" strokeWidth="2">
          <circle r="34" />
          <ellipse rx="14" ry="34" />
          <path d="M-34 0 H34 M-30 -16 H30 M-30 16 H30" />
          <path d="M-22 -40 L-24 -58 L-12 -48 L0 -64 L12 -48 L24 -58 L22 -40 Z" fill="#f2c66d" />
        </g>
        <text x="152" y="230" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontSize="10" letterSpacing="3" fill="#f2c66d" opacity="0.85">
          {T.coverRealm.toUpperCase()}
        </text>
      </g>
      <path d={sparklePath(42, 60, 5)} fill="#fff3c4" />
      <path d={sparklePath(262, 250, 4)} fill="#fff3c4" />
      <path d={sparklePath(256, 40, 3)} fill="#e9f2fc" />
    </svg>
  );
}
