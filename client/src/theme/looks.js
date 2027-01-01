// Everything a person can choose for how a page's words and colours look.
// Title and writing colours reach at least 4.5:1 on every paper below.

export const PAPERS = [['dotted', 'Dotted'], ['lined', 'Lined'], ['grid', 'Grid'], ['plain', 'Plain']];

export const PAPER_COLOURS = [
  ['#FBFAFC', 'White'], ['#F6F8F4', 'Sage'], ['#FFF4F7', 'Blush'], ['#F1F5FC', 'Sky'],
  ['#FFF9E8', 'Butter'], ['#F3EFFB', 'Lilac'], ['#EEF6F3', 'Mint'],
];

// title and ink colour the words. washA, washB and torn colour the art behind them.
export const COLOUR_THEMES = {
  bluebell: { name: 'Bluebell', title: '#5C66A6', ink: '#474767', washA: '#b5cdf3', washB: '#f6c6d4', torn: '#d5caef' },
  rose: { name: 'Rose', title: '#A8476A', ink: '#5B3A48', washA: '#f7c3d2', washB: '#fadfc4', torn: '#f6ccd8' },
  forest: { name: 'Forest', title: '#4B7046', ink: '#37483A', washA: '#c5dcb7', washB: '#f5eab9', torn: '#cbdcbe' },
  lavender: { name: 'Lavender', title: '#7656AE', ink: '#4A4066', washA: '#d0c0ef', washB: '#bcd2f4', torn: '#d9cdf3' },
  ocean: { name: 'Ocean', title: '#2F7386', ink: '#2F4858', washA: '#a9d8dc', washB: '#b9cff3', torn: '#bfdfe2' },
  cocoa: { name: 'Cocoa', title: '#8A5A3C', ink: '#4F4038', washA: '#ecd5bb', washB: '#f5cfc4', torn: '#e6d2ba' },
  berry: { name: 'Berry', title: '#8C3B62', ink: '#4A2F42', washA: '#e3b4cf', washB: '#cdbdec', torn: '#e5c0d5' },
  classic: { name: 'Classic', title: '#3A3A4A', ink: '#3A3A4A', washA: '#dcdde6', washB: '#ecebf1', torn: '#dddde6' },
};

const colours = (title, ink, washA, washB, torn) => ({ title, ink, washA, washB, torn });

// A whole mood: paper, lettering and colours. Its artwork is in art/scenes.jsx, under the same id.
// Saved journals and pages refer to these ids, so never rename one.
export const THEMES = {
  bouquet: { name: 'Pastel bouquet', paper: 'dotted', paperColor: '#FBFAFC', titleFont: 'letter', pageFont: 'print', colours: COLOUR_THEMES.bluebell },
  ribbon: { name: 'Ribbon and lace', paper: 'plain', paperColor: '#FFF7F8', titleFont: 'romantic', pageFont: 'book', colours: colours('#A33F60', '#5A3543', '#f7c3d2', '#fbe3e9', '#f7d2dc') },
  berries: { name: 'Cherry picnic', paper: 'grid', paperColor: '#FFFBF7', titleFont: 'chunky', pageFont: 'playful', colours: colours('#B3223C', '#54282F', '#ef8a9a', '#bcd39b', '#fbd3d9') },
  meadow: { name: 'Wildflower meadow', paper: 'lined', paperColor: '#FBFCF5', titleFont: 'flowing', pageFont: 'quick', colours: colours('#386446', '#34483A', '#a9c9a2', '#fbe2a4', '#cfe0cb') },
  cosy: { name: 'Corner café', paper: 'plain', paperColor: '#FFFAF4', titleFont: 'poster', pageFont: 'rounded', colours: colours('#7A4636', '#4D342A', '#efbcb5', '#c79c83', '#ecd3c2') },
  sky: { name: 'Night sky', paper: 'dotted', paperColor: '#20264F', titleFont: 'starry', pageFont: 'rounded', isDark: true, colours: colours('#F2D58C', '#ECEAF8', '#50488a', '#8474b8', '#50488a') },
  library: { name: 'Old library', paper: 'plain', paperColor: '#F6EEDC', titleFont: 'bookish', pageFont: 'book', colours: colours('#2F5546', '#40382A', '#a8bd9a', '#d9c18a', '#d9c9a4') },
  retro: { name: 'Seventies', paper: 'plain', paperColor: '#FFF8E8', titleFont: 'groovy', pageFont: 'clean', colours: colours('#A83A20', '#55302C', '#ee8a2e', '#f4bd45', '#f4b394') },
  sea: { name: 'Seaside', paper: 'grid', paperColor: '#F8FCFB', titleFont: 'brush', pageFont: 'print', colours: colours('#1F6070', '#2C4650', '#93c8ca', '#f9c2ab', '#b9dedd') },
  plain: { name: 'Soft linen', paper: 'plain', paperColor: '#FAF9F5', titleFont: 'slender', pageFont: 'clean', colours: colours('#46564A', '#3E453F', '#c3ccbd', '#e4e1d6', '#d5dbcf') },
};
const DARK_PAPERS = [['#20264F', 'Indigo'], ['#34264F', 'Plum'], ['#17324A', 'Deep blue'], ['#25252F', 'Charcoal']];
const themeOf = (id) => (Object.hasOwn(THEMES, id ?? '') ? THEMES[id] : THEMES.bouquet);

export const papersFor = (id) => {
  const { isDark, paperColor } = themeOf(id);
  if (isDark) return DARK_PAPERS;
  return PAPER_COLOURS.some(([paper]) => paper === paperColor) ? PAPER_COLOURS : [[paperColor, 'Theme'], ...PAPER_COLOURS];
};

// The page style for a theme. Older journals saved only a colour, which belongs to the bouquet theme.
export function themeStyle(id) {
  const isColour = Object.hasOwn(COLOUR_THEMES, id);
  const theme = Object.hasOwn(THEMES, id) ? id : 'bouquet';
  const { paper, paperColor, titleFont, pageFont } = THEMES[theme];
  return { theme, paper, paperColor, titleFont, pageFont, colours: isColour ? id : theme === 'bouquet' ? 'bluebell' : 'own' };
}

// `size` evens out fonts that are drawn much larger or smaller than others.
export const TITLE_FONTS = {
  letter: { name: 'Old letter', family: "'Pinyon Script', cursive", size: 1 },
  romantic: { name: 'Romantic', family: "'Great Vibes', cursive", size: 1 },
  brush: { name: 'Brush', family: "'Satisfy', cursive", size: 0.86 },
  flowing: { name: 'Flowing', family: "'Charm', cursive", size: 0.8 },
  marker: { name: 'Marker', family: "'Caveat Brush', cursive", size: 0.92 },
  chunky: { name: 'Chunky', family: "'Grandstander', cursive", size: 0.76, weight: 800 },
  magazine: { name: 'Magazine', family: "'Playfair Display', serif", size: 0.76 },
  groovy: { name: 'Groovy', family: "'Shrikhand', serif", size: 0.74 },
  poster: { name: 'Poster', family: "'Yeseva One', serif", size: 0.72 },
  bookish: { name: 'Old book', family: "'IM Fell English', serif", size: 0.84 },
  starry: { name: 'Starry', family: "'Cinzel Decorative', serif", size: 0.6 },
  slender: { name: 'Slender', family: "'Italiana', serif", size: 0.82 },
};

export const PAGE_FONTS = {
  print: { name: 'Hand print', family: "'Patrick Hand', system-ui, sans-serif", size: 1 },
  quick: { name: 'Quick pen', family: "'Caveat', system-ui, cursive", size: 1.16 },
  playful: { name: 'Playful', family: "'Gaegu', system-ui, cursive", size: 1.08 },
  rounded: { name: 'Rounded', family: "'Mali', system-ui, sans-serif", size: 0.86 },
  book: { name: 'Book', family: "'EB Garamond', Georgia, serif", size: 1 },
  clean: { name: 'Clean', family: "'Figtree', system-ui, sans-serif", size: 0.84 },
};

const pick = (list, id) => (Object.hasOwn(list, id ?? '') ? list[id] : Object.values(list)[0]);

// Lines, boxes and hints for writing on dark paper.
const DARK = { '--edge': '#a9abd8', '--dots': '#5a609a', '--rule': '#3f467c', '--field': '#ffffff1a', '--hover': '#ffffff12', '--note-ink': '#474767', '--hint': '#bfc1e2' };

// The paper pattern, and whether the paper is dark.
export const paperClass = (style) => `paper-${style.paper}${themeOf(style.theme).isDark ? ' is-dark-paper' : ''}`;

// Turns a page's saved choices into CSS values. Missing or unknown choices use the first of each list,
// so pages saved before a choice existed still open.
export function lookOf(style) {
  const theme = themeOf(style.theme);
  // A dark theme keeps its own light words, and every theme only uses papers its words can be read on.
  const colours = !theme.isDark && Object.hasOwn(COLOUR_THEMES, style.colours ?? '') ? COLOUR_THEMES[style.colours] : theme.colours;
  const papers = papersFor(style.theme);
  const paper = papers.some(([id]) => id === style.paperColor) ? style.paperColor : theme.paperColor;
  const title = pick(TITLE_FONTS, style.titleFont);
  const body = pick(PAGE_FONTS, style.pageFont);
  // Section headings are small, so the very thin letter styles use a thicker one for them.
  const heading = { letter: TITLE_FONTS.brush, romantic: TITLE_FONTS.brush, slender: TITLE_FONTS.bookish }[style.titleFont ?? 'letter'] ?? title;
  return {
    '--paper': paper,
    '--title': colours.title,
    '--ink': colours.ink,
    '--wash-a': colours.washA,
    '--wash-b': colours.washB,
    '--torn': colours.torn,
    '--today': `${colours.washA}66`,
    '--font-title': title.family,
    '--title-size': title.size,
    '--title-weight': title.weight ?? 400,
    '--font-heading': heading.family,
    '--heading-size': heading.size / TITLE_FONTS.brush.size,
    '--heading-weight': heading.weight ?? 400,
    '--font-page': body.family,
    '--page-size': body.size,
    ...(theme.isDark && DARK),
  };
}
