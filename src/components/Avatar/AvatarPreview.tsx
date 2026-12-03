import { Suspense, lazy, useMemo, useState } from 'react';
import { CROWN_IDS, OUTFIT_IDS, loadAvatar, saveAvatar, type AvatarAnimation, type AvatarConfig, type CrownId, type OutfitId } from '../../avatar/config';
import { CROWNS } from '../../avatar/crowns';
import { LIKENESS, type Likeness } from '../../avatar/likeness';
import { OUTFITS } from '../../avatar/outfits';
import './AvatarPreview.css';

/** The avatar itself is its own chunk (the same one the birthday gifts will use). */
const PrincessAvatar = lazy(() => import('./PrincessAvatar'));

const TUNABLE: (keyof Likeness)[] = ['skin', 'skinShade', 'blush', 'lip', 'hair', 'hairSheen', 'eyes', 'liner'];

const outfitName = (id: OutfitId) => OUTFITS[id].name;
const crownName = (id: CrownId) => (id === 'none' ? 'No crown' : CROWNS[id].name);

/**
 * DEVELOPMENT ONLY – likeness approval page, opened with `?avatar` in
 * `npm run dev`. Never bundled into a production build (see App.tsx).
 */
export default function AvatarPreview() {
  const [config, setConfig] = useState<AvatarConfig>(() => loadAvatar());
  const [anim, setAnim] = useState<AvatarAnimation>('idle');
  const [replay, setReplay] = useState(0);
  const [tuning, setTuning] = useState<Likeness>({ ...LIKENESS });
  const [copied, setCopied] = useState('');

  const update = (next: AvatarConfig) => {
    setConfig(next);
    saveAvatar(next);
  };
  const trigger = (a: AvatarAnimation) => {
    setAnim(a);
    setReplay((n) => n + 1);
  };

  const snippet = useMemo(
    () =>
      `export const LIKENESS = {\n${TUNABLE.map((k) => `  ${k}: '${tuning[k].toUpperCase()}',`).join('\n')}\n} as const;`,
    [tuning],
  );
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied('Copied – paste over LIKENESS in src/avatar/likeness.ts');
    } catch {
      setCopied('Clipboard unavailable – select the text below and copy it');
    }
  };

  const tile = (c: AvatarConfig, label: string, key: string) => (
    <figure key={key} className="avp-tile">
      <PrincessAvatar config={c} size={150} glow tuning={tuning} />
      <figcaption>{label}</figcaption>
    </figure>
  );

  return (
    <Suspense fallback={<p className="scene-loading mono">Loading the avatar…</p>}>
      <main className="avp">
        <header className="avp__head">
          <p className="avp__badge mono">DEV ONLY · never in production</p>
          <h1 className="serif">Princess Prism – likeness preview</h1>
          <p className="avp__note">Compare privately with your own photo. No photo is, or ever will be, stored in the repository.</p>
        </header>

        <section className="avp__hero">
          <div className="avp__stage">
            <PrincessAvatar config={config} animation={anim} replay={replay} onAnimationEnd={() => setAnim('idle')} size={320} glow tuning={tuning} />
          </div>
          <div className="avp__controls">
            <div className="avp__row">
              <button type="button" className="btn btn--primary btn--small" onClick={() => trigger('wave')}>
                Wave
              </button>
              <button type="button" className="btn btn--gold btn--small" onClick={() => trigger('celebrate')}>
                Celebrate
              </button>
              <button type="button" className="btn btn--ghost btn--small" onClick={() => trigger(anim === 'none' ? 'idle' : 'none')}>
                {anim === 'none' ? 'Resume idle' : 'Freeze'}
              </button>
            </div>
            <label className="avp__field">
              Outfit
              <select value={config.outfit} onChange={(e) => update({ ...config, outfit: e.target.value as OutfitId, outfitColour: undefined })}>
                {OUTFIT_IDS.map((id) => (
                  <option key={id} value={id}>
                    {outfitName(id)}
                  </option>
                ))}
              </select>
            </label>
            {config.outfit !== 'casual' && (
              <label className="avp__field">
                Gown colour
                <input type="color" value={config.outfitColour ?? OUTFITS[config.outfit].defaultColour} onChange={(e) => update({ ...config, outfitColour: e.target.value })} />
              </label>
            )}
            <label className="avp__field">
              Crown
              <select value={config.crown} onChange={(e) => update({ ...config, crown: e.target.value as CrownId, gemColour: undefined })}>
                {CROWN_IDS.map((id) => (
                  <option key={id} value={id}>
                    {crownName(id)}
                  </option>
                ))}
              </select>
            </label>
            {config.crown !== 'none' && (
              <label className="avp__field">
                Gem colour
                <input type="color" value={config.gemColour ?? CROWNS[config.crown].defaultGem} onChange={(e) => update({ ...config, gemColour: e.target.value })} />
              </label>
            )}
            <label className="avp__check">
              <input type="checkbox" checked={config.sunglasses} onChange={(e) => update({ ...config, sunglasses: e.target.checked })} /> Sunglasses pushed up
            </label>

            <fieldset className="avp__tuning">
              <legend>Likeness tuning (dev only)</legend>
              {TUNABLE.map((k) => (
                <label key={k} className="avp__field avp__field--colour">
                  {k}
                  <input type="color" value={tuning[k]} onChange={(e) => setTuning({ ...tuning, [k]: e.target.value })} />
                  <code>{tuning[k].toUpperCase()}</code>
                </label>
              ))}
              <div className="avp__row">
                <button type="button" className="btn btn--gold btn--small" onClick={copy}>
                  Copy constants
                </button>
                <button type="button" className="btn btn--ghost btn--small" onClick={() => setTuning({ ...LIKENESS })}>
                  Reset
                </button>
              </div>
              {copied && <p className="avp__copied">{copied}</p>}
              <textarea className="avp__snippet mono" readOnly value={snippet} rows={TUNABLE.length + 2} />
            </fieldset>
          </div>
        </section>

        <section>
          <h2 className="avp__h2 serif">Both themes</h2>
          <div className="avp__themes">
            <div className="avp__theme avp__theme--sapphire">
              <p className="mono">SAPPHIRE</p>
              <PrincessAvatar config={config} size={240} glow tuning={tuning} />
            </div>
            <div className="avp__theme avp__theme--gold">
              <p className="mono">GOLD</p>
              <PrincessAvatar config={config} size={240} glow tuning={tuning} />
            </div>
          </div>
        </section>

        <section>
          <h2 className="avp__h2 serif">Outfits – sunglasses on / off</h2>
          <div className="avp__grid">
            {OUTFIT_IDS.flatMap((o) =>
              [true, false].map((g) => tile({ outfit: o, crown: 'none', sunglasses: g }, `${outfitName(o)} · glasses ${g ? 'on' : 'off'}`, `${o}-${g}`)),
            )}
          </div>
          <h2 className="avp__h2 serif">Crowns – sunglasses on / off</h2>
          <div className="avp__grid">
            {CROWN_IDS.flatMap((c) =>
              [true, false].map((g) => tile({ outfit: 'gown-starlight', crown: c, sunglasses: g }, `${crownName(c)} · glasses ${g ? 'on' : 'off'}`, `${c}-${g}`)),
            )}
          </div>
        </section>
      </main>
    </Suspense>
  );
}
