import type { ReactElement } from 'react';
import '../../components/Atelier/Atelier.css';

export interface Swatch {
  key: string;
  /** Accessible name, e.g. "Rose ball gown". */
  name: string;
  /** Short visible caption. */
  caption: string;
  selected: boolean;
  thumb: ReactElement;
  disabled?: boolean;
}

/**
 * A labelled, horizontally scrolling row of drawn swatches (from the Royal
 * Atelier). Each swatch is a real toggle button with an accessible name.
 */
export function SwatchRow({ id, label, options, note, onPick }: { id: string; label: string; options: Swatch[]; note?: string; onPick: (key: string) => void }) {
  return (
    <div className="atl__row">
      <p className="atl__row-label mono" id={`sw-row-${id}`}>
        {label}
      </p>
      <div className="atl__scroll" role="group" aria-labelledby={`sw-row-${id}`}>
        {options.map((o) => (
          <button key={o.key} type="button" className="atl-opt" aria-pressed={o.selected} aria-label={o.name} title={o.name} disabled={o.disabled} onClick={() => onPick(o.key)}>
            <span className="atl-opt__thumb">{o.thumb}</span>
            <span className="atl-opt__caption" aria-hidden="true">
              {o.caption}
            </span>
          </button>
        ))}
      </div>
      {note && <p className="atl__note">{note}</p>}
    </div>
  );
}
