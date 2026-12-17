import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { NameText, splitName } from './NameText';
import { RoyalName } from './RoyalName';
import { MIN_FIT, fitScale } from './fitLine';

const HERS = '❤️💎Princess Prism💎❤️™';

describe('her name never breaks across lines', () => {
  it('finds the name as she writes it (no spaces) and as the site writes it, and keeps her characters exactly', () => {
    const t = `A song for ${HERS}`;
    expect(splitName(t)).toEqual([
      { text: 'A song for ', name: false },
      { text: HERS, name: true },
    ]);
    expect(splitName('a ❤️💎 Princess Prism 💎❤️™ b').map((p) => p.name)).toEqual([false, true, false]);
    expect(splitName(`${HERS} and ${HERS}`).filter((p) => p.name)).toHaveLength(2);
    expect(splitName('no name here')).toEqual([{ text: 'no name here', name: false }]);
  });

  it('renders the name as one nowrap unit; the Royal Letter heading puts it on its own line', () => {
    const html = renderToStaticMarkup(<NameText text={`I love you ${HERS}!`} />);
    expect(html).toBe(`I love you <span class="name-unit">${HERS}</span>!`);
    const head = renderToStaticMarkup(<NameText text={`A song for ${HERS}`} nameOnOwnLine />);
    expect(head).toBe(`<span class="name-unit name-unit--line">A song for</span><span class="name-unit name-unit--line">${HERS}</span>`);
    expect(renderToStaticMarkup(<RoyalName />)).toMatch(/^<span class="royal-name /);
    const css = readFileSync(new URL('./RoyalName.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(css).toMatch(/\.royal-name,\n\.name-unit \{[^}]*white-space: nowrap;/);
  });

  it('shrinks to fit its line instead of wrapping', () => {
    expect(fitScale(200, 300)).toBe(1);
    expect(fitScale(400, 300)).toBe(0.75);
    expect(fitScale(1000, 100)).toBe(MIN_FIT);
  });

  it('every place her words are shown keeps the name whole', () => {
    for (const f of ['../../gifts/heart/RoyalLetter.tsx', '../../gifts/heart/StarJar.tsx', '../../gifts/heart/OpenWhen.tsx', '../../gifts/finale/The25thStar.tsx']) {
      expect(readFileSync(new URL(f, import.meta.url), 'utf8')).toContain('<NameText text=');
    }
  });
});
