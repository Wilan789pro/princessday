import type { ReactNode } from 'react';
import './shared.css';

/**
 * A letter / card surface: warm paper, a fine gold rule, elegant serif text.
 * Long content scrolls inside the card on phones.
 */
export function PaperCard({ title, children, signature, className = '', scroll = false, labelledBy }: { title?: ReactNode; children: ReactNode; signature?: ReactNode; className?: string; scroll?: boolean; labelledBy?: string }) {
  return (
    <article className={`paper ${scroll ? 'paper--scroll' : ''} ${className}`} aria-labelledby={labelledBy} tabIndex={scroll ? 0 : undefined}>
      {title && (
        <h3 className="paper__title serif" id={labelledBy}>
          {title}
        </h3>
      )}
      <div className="paper__body">{children}</div>
      {signature && <p className="paper__sign serif">{signature}</p>}
    </article>
  );
}
