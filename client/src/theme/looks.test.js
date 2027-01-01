import { COLOUR_THEMES, lookOf, PAGE_FONTS, PAPER_COLOURS, papersFor, THEMES, themeStyle, TITLE_FONTS } from './looks.js';

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('every colour theme is readable on every paper', () => {
  for (const [id, { title, ink }] of Object.entries(COLOUR_THEMES)) {
    for (const [paper] of PAPER_COLOURS) {
      expect(contrast(title, paper), `${id} title on ${paper}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ink, paper), `${id} writing on ${paper}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});
test('every theme is readable on every paper it offers', () => {
  for (const [id, { colours, titleFont, pageFont }] of Object.entries(THEMES)) {
    expect(TITLE_FONTS).toHaveProperty(titleFont);
    expect(PAGE_FONTS).toHaveProperty(pageFont);
    for (const [paper] of papersFor(id)) {
      expect(contrast(colours.title, paper), `${id} title on ${paper}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colours.ink, paper), `${id} writing on ${paper}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});
test('no two themes share a title lettering and title colour', () => {
  const looks = Object.values(THEMES).map(({ colours, titleFont }) => titleFont + colours.title);
  expect(new Set(looks).size).toBe(looks.length);
});
test('a theme brings its own paper, lettering and colours', () => {
  const look = lookOf(themeStyle('sky'));
  expect(look).toMatchObject({ '--paper': THEMES.sky.paperColor, '--title': THEMES.sky.colours.title });
});
test('a journal made with an old colour keeps that colour on the bouquet theme', () => {
  expect(themeStyle('forest')).toMatchObject({ theme: 'bouquet', colours: 'forest' });
});
test('words stay readable when a saved paper or colour does not suit the theme', () => {
  expect(lookOf({ ...themeStyle('sky'), paperColor: '#FBFAFC', colours: 'rose' })).toMatchObject({ '--paper': THEMES.sky.paperColor, '--title': THEMES.sky.colours.title });
  expect(lookOf({ ...themeStyle('bouquet'), paperColor: THEMES.sky.paperColor })['--paper']).toBe(THEMES.bouquet.paperColor);
});
test('labels and notes keep dark writing on a dark page', () => {
  const look = lookOf(themeStyle('sky'));
  for (const label of ['#FFFDF3', '#F0EAFA']) expect(contrast(look['--note-ink'] ?? look['--ink'], label)).toBeGreaterThanOrEqual(4.5);
});
test('uses the chosen look', () => {
  const look = lookOf({ paperColor: '#FFF4F7', colours: 'rose', titleFont: 'chunky', pageFont: 'book' });
  expect(look).toMatchObject({ '--paper': '#FFF4F7', '--title': '#A8476A', '--title-weight': 800 });
  expect(look['--font-title']).toContain('Grandstander');
  expect(look['--font-page']).toContain('EB Garamond');
});
test('older pages and unknown choices get the first look', () => {
  expect(lookOf({ paperColor: '#FBFAFC' })['--title']).toBe('#5C66A6');
  expect(lookOf({ colours: 'nope', titleFont: 'constructor', pageFont: 'x' })['--font-title']).toContain('Pinyon');
});
