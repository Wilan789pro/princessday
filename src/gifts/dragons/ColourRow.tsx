import type { CSSProperties } from 'react';
import { designCopy as T, dragonNames as N } from '../../content/dragons';
import { DIAMOND, type ColourSwatch } from './colour';
import '../../components/Atelier/Atelier.css';

/** A swatch's name, or "your own colour" for one chosen with the picker. */
export function colourName(hex: string | null, list: readonly ColourSwatch[]): string {
  const s = hex ? list.find((x) => x.hex === hex) : null;
  return s ? N.colours[s.id] ?? s.id : T.own;
}

function Dot({ hex }: { hex: string }) {
  return <span className={`dd-dot ${hex === DIAMOND ? 'dd-dot--diamond' : ''}`} style={{ '--c': hex } as CSSProperties} aria-hidden="true" />;
}

/**
 * One colour choice: the curated swatches, "Matches" (follow the body; not for
 * the body itself) and "Any colour ✨" – a native colour picker (works on iOS
 * Safari) laid over its own pretty swatch, so a tap opens it directly.
 */
export function ColourRow({
  id,
  label,
  what,
  value,
  shown,
  list,
  auto,
  onPick,
}: {
  id: string;
  label: string;
  /** What it colours, e.g. "scales" (for accessible names). */
  what: string;
  /** The stored colour (null = matching the body). */
  value: string | null;
  /** The colour actually drawn (derived when value is null) – the picker starts from it. */
  shown: string;
  list: readonly ColourSwatch[];
  /** Offer "Matches" (null). */
  auto: boolean;
  onPick: (hex: string | null) => void;
}) {
  const custom = value !== null && !list.some((s) => s.hex === value);
  return (
    <div className="atl__row">
      <p className="atl__row-label mono" id={`sw-row-${id}`}>
        {label}
      </p>
      <div className="atl__scroll" role="group" aria-labelledby={`sw-row-${id}`}>
        {auto && (
          <button type="button" className="atl-opt" aria-pressed={value === null} aria-label={T.autoName(what)} onClick={() => onPick(null)}>
            <span className="atl-opt__thumb">
              <span className="dd-dot dd-dot--auto" style={{ '--c': shown } as CSSProperties} aria-hidden="true" />
            </span>
            <span className="atl-opt__caption" aria-hidden="true">
              {T.auto}
            </span>
          </button>
        )}
        {list.map((s) => {
          const name = N.colours[s.id] ?? s.id;
          return (
            <button key={s.id} type="button" className="atl-opt" aria-pressed={value === s.hex} aria-label={`${name} ${what}`} title={name} onClick={() => onPick(s.hex)}>
              <span className="atl-opt__thumb">
                <Dot hex={s.hex} />
              </span>
              <span className="atl-opt__caption" aria-hidden="true">
                {name}
              </span>
            </button>
          );
        })}
        <label className={`atl-opt dd-any ${custom ? 'is-on' : ''}`}>
          <span className="atl-opt__thumb">
            <span className="dd-dot dd-dot--any" style={{ '--c': custom ? value! : shown } as CSSProperties} aria-hidden="true" />
          </span>
          <span className="atl-opt__caption" aria-hidden="true">
            {T.any}
          </span>
          <input type="color" className="dd-any__input" value={value ?? shown} aria-label={T.anyName(what)} onChange={(e) => onPick(e.target.value.toLowerCase())} />
        </label>
      </div>
    </div>
  );
}
