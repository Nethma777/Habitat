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

// `size` evens out fonts that are drawn much larger or smaller than others.
export const TITLE_FONTS = {
  letter: { name: 'Old letter', family: "'Pinyon Script', cursive", size: 1 },
  romantic: { name: 'Romantic', family: "'Great Vibes', cursive", size: 1 },
  brush: { name: 'Brush', family: "'Satisfy', cursive", size: 0.86 },
  flowing: { name: 'Flowing', family: "'Charm', cursive", size: 0.8 },
  marker: { name: 'Marker', family: "'Caveat Brush', cursive", size: 0.92 },
  chunky: { name: 'Chunky', family: "'Grandstander', cursive", size: 0.76, weight: 800 },
  magazine: { name: 'Magazine', family: "'Playfair Display', serif", size: 0.76 },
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

// Turns a page's saved choices into CSS values. Missing or unknown choices use the first of each list,
// so pages saved before a choice existed still open.
export function lookOf(style) {
  const colours = pick(COLOUR_THEMES, style.colours);
  const title = pick(TITLE_FONTS, style.titleFont);
  const body = pick(PAGE_FONTS, style.pageFont);
  // Section headings are small, so the very thin letter styles use Brush for them.
  const heading = ['letter', 'romantic'].includes(style.titleFont ?? 'letter') ? TITLE_FONTS.brush : title;
  return {
    '--paper': style.paperColor,
    '--title': colours.title,
    '--ink': colours.ink,
    '--wash-a': colours.washA,
    '--wash-b': colours.washB,
    '--torn': colours.torn,
    '--font-title': title.family,
    '--title-size': title.size,
    '--title-weight': title.weight ?? 400,
    '--font-heading': heading.family,
    '--heading-size': heading.size / TITLE_FONTS.brush.size,
    '--heading-weight': heading.weight ?? 400,
    '--font-page': body.family,
    '--page-size': body.size,
  };
}
