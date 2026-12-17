import { Fragment } from 'react';
import { useFitLine } from './fitLine';
import './RoyalName.css';

/**
 * Her name, in any of the ways it is written (with or without spaces beside the emoji,
 * with or without the ™). Her own words are matched as she typed them and shown exactly.
 */
export const NAME_PATTERN = /❤️?\s*\u{1F48E}\s*Princess\s+Prism\s*\u{1F48E}\s*❤️?(?:\s*™️?)?/gu;

/** One unbreakable unit: never split across lines; shrinks to fit its line instead. */
export function NameUnit({ text, block = false }: { text: string; block?: boolean }) {
  const ref = useFitLine<HTMLSpanElement>();
  return (
    <span ref={ref} className={`name-unit${block ? ' name-unit--line' : ''}`}>
      {text}
    </span>
  );
}

/** Splits text around her name (for tests and the renderer). */
export function splitName(text: string): { text: string; name: boolean }[] {
  const out: { text: string; name: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(NAME_PATTERN)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: text.slice(last, at), name: false });
    out.push({ text: m[0], name: true });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), name: false });
  return out;
}

/**
 * Her words, exactly as written, with every occurrence of her name kept whole.
 * `nameOnOwnLine`: the name sits on a line of its own (the Royal Letter heading).
 */
export function NameText({ text, nameOnOwnLine = false }: { text: string; nameOnOwnLine?: boolean }) {
  const parts = splitName(text);
  return (
    <>
      {parts.map((p, i) => {
        if (!p.name) {
          if (!nameOnOwnLine) return <Fragment key={i}>{p.text}</Fragment>;
          const line = p.text.trim();
          // each part of the heading keeps to one line of its own (shrinking to fit if it must)
          return line ? <NameUnit key={i} text={line} block /> : null;
        }
        return <NameUnit key={i} text={p.text} block={nameOnOwnLine} />;
      })}
    </>
  );
}
