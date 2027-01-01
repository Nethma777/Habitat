import { memo } from 'react';
import { sceneOf } from '../art/scenes.jsx';

// Longer names are written smaller, so they still fit the cover.
const sizeFor = (name) => (name.length > 24 ? 0.55 : name.length > 12 ? 0.76 : 1);

export default memo(function JournalCover({ journal: { name, year, cover } }) {
  const { background, words, Cover } = sceneOf(cover);
  const title = name || 'My journal';
  return (
    <span className="jcover" style={{ background }}>
      <Cover />
      <span
        className={`jcover-words${words.middle ? ' is-middle' : ''}`}
        style={{ top: words.top, bottom: words.bottom, left: words.left, right: words.right, height: words.height, color: words.colour, textAlign: words.align }}
      >
        <span className="jcover-name" style={{ font: `${words.weight ?? 400} ${words.size * sizeFor(title)}cqi/1.18 ${words.font}` }}>{title}</span>
        {!title.includes(year) && <span className="jcover-year">{year}</span>}
      </span>
    </span>
  );
});
