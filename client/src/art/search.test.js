import { ART } from './stickers.jsx';
import { findArt } from './search.js';

const names = (kind, words) => findArt(kind, words).map(([, art]) => art.name);

test('an empty search shows everything of that kind', () => {
  expect(findArt('tape', ' ')).toHaveLength(Object.values(ART).filter((art) => art.kind === 'tape').length);
});
test('finds by other words, by group, and in capitals', () => {
  expect(names('sticker', 'GYM')).toEqual(['Dumbbell']);
  expect(names('sticker', 'sky')).toContain('Cloud');
  expect(names('tape', 'hearts')).toEqual(['Lilac hearts', 'Blush hearts']);
  expect(names('sticker', 'constructor')).toEqual([]);
});
