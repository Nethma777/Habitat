import { svg } from './svg.jsx';

// Paper scraps, paint, lines and words. Original artwork drawn for Habitat.
// Each entry: [name, group, width, height, viewBox, drawing].
// Lines and words use `currentColor`, so they follow the page's colour theme.

// A rough edge that is always the same for the same seed.
function rough(seed) {
  let roll = seed;
  return (size) => {
    roll = (roll * 16807) % 2147483647;
    return ((roll % 1000) / 1000) * size;
  };
}

function tornSheet(width, height, seed, inset = 0) {
  const r = rough(seed);
  const points = [];
  const step = 7;
  for (let x = 6; x < width - 6; x += step) points.push([x, 4 + r(6)]);
  for (let y = 6; y < height - 6; y += step) points.push([width - 4 - r(6), y]);
  for (let x = width - 6; x > 6; x -= step) points.push([x, height - 4 - r(6)]);
  for (let y = height - 6; y > 6; y -= step) points.push([4 + r(6), y]);
  const pull = (value, size) => (value < size / 2 ? value + inset : value - inset);
  return `M${points.map(([x, y]) => `${pull(x, width).toFixed(1)} ${pull(y, height).toFixed(1)}`).join('L')}Z`;
}

const scrap = (seed, fill, edge, pattern) => {
  const id = `scrap-${seed}`;
  return (
    <>
      <clipPath id={id}><path d={tornSheet(220, 150, seed, 2.5)} /></clipPath>
      <path d={tornSheet(220, 150, seed)} fill="#fff" stroke={edge} strokeWidth=".8" />
      <g clipPath={`url(#${id})`}><rect width="220" height="150" fill={fill} />{pattern}</g>
    </>
  );
};
const rows = (from, to, step, draw) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => draw(from + i * step));
const lined = <g stroke="#b9cbe8" strokeWidth="1.2">{rows(28, 140, 17, (y) => <path key={y} d={`M0 ${y}H220`} />)}<path d="M30 0V150" stroke="#f2bccb" /></g>;
const grid = <g stroke="#cfcbe2" strokeWidth=".9">{rows(10, 210, 14, (x) => <path key={x} d={`M${x} 0V150`} />)}{rows(10, 150, 14, (y) => <path key={`y${y}`} d={`M0 ${y}H220`} />)}</g>;
const music = (
  <g stroke="#8b8299" strokeWidth=".9" fill="#8b8299">
    {[22, 66, 110].map((top) => <g key={top}>{rows(top, top + 24, 6, (y) => <path key={y} d={`M8 ${y}H212`} />)}{[26, 52, 78, 104, 130, 156, 182].map((x, i) => <g key={x}><ellipse cx={x} cy={top + 6 + ((i * 7 + top) % 4) * 6} rx="4" ry="3" /><path d={`M${x + 4} ${top + 6 + ((i * 7 + top) % 4) * 6}v-19`} /></g>)}</g>)}
  </g>
);
const petals = <g fill="#fff" opacity=".75">{[[30, 30], [84, 52], [140, 28], [192, 60], [52, 96], [112, 110], [168, 102]].map(([x, y]) => <g key={`${x}${y}`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={x} cy={y - 8} rx="5" ry="8" transform={`rotate(${a} ${x} ${y})`} />)}</g>)}</g>;

const brush = (seed, fill) => {
  const r = rough(seed);
  const strands = rows(8, 62, 6, (y) => <path key={y} d={`M${4 + r(26)} ${y + r(3)}Q110 ${y - 6 + r(10)} ${196 + r(22)} ${y + r(3)}`} strokeWidth={7 + r(4)} />);
  return <g stroke={fill} fill="none" strokeLinecap="round" opacity=".72">{strands}</g>;
};
const blot = (seed, fill) => (
  <>
    <filter id={`blot-${seed}`} x="-25%" y="-25%" width="150%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="4" seed={seed} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale="38" result="d" />
      <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 .1" />
      <feComposite in="d" operator="in" />
    </filter>
    <ellipse cx="100" cy="75" rx="76" ry="52" fill={fill} filter={`url(#blot-${seed})`} />
  </>
);

const line = (children, width = 2.4) => (
  <g fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">{children}</g>
);
const heartPath = (x, y, s) => <path d={`M${x} ${y + 9 * s}C${x - 14 * s} ${y} ${x - 10 * s} ${y - 9 * s} ${x - 5 * s} ${y - 9 * s} ${x - 2 * s} ${y - 9 * s} ${x} ${y - 6 * s} ${x} ${y - 4 * s} ${x} ${y - 6 * s} ${x + 2 * s} ${y - 9 * s} ${x + 5 * s} ${y - 9 * s} ${x + 10 * s} ${y - 9 * s} ${x + 14 * s} ${y} ${x} ${y + 9 * s}Z`} fill="currentColor" />;
const twig = (flip) => (
  <g transform={flip ? 'translate(300 0) scale(-1 1)' : undefined}>
    <path d="M128 20Q80 10 14 22" />
    {[34, 54, 74, 94, 112].map((x) => <path key={x} d={`M${x} ${19 - (x - 14) * 0.03}q-10-3-14-13 12 1 14 13M${x} ${19 - (x - 14) * 0.03}q-10 4-13 13 12-1 13-13`} fill="currentColor" fillOpacity=".3" />)}
  </g>
);

const word = (text, width, size = 40) => [
  width, 60, `0 0 ${width} 60`,
  <text x={width / 2} y="42" textAnchor="middle" fill="currentColor" style={{ fontFamily: 'var(--font-heading)', fontSize: size }}>{text}</text>,
];

const scrapOf = (name, drawing) => [name, 'Paper', 230, 157, '0 0 220 150', drawing];
const paintOf = (name, drawing) => [name, 'Paint', 230, 75, '0 0 220 72', drawing];
const blotOf = (name, drawing) => [name, 'Paint', 210, 157, '0 0 200 150', drawing];
const lineOf = (name, drawing) => [name, 'Lines', 300, 40, '0 0 300 40', drawing];

export const PIECES = {
  'scrap-white': scrapOf('Torn white paper', scrap(11, '#fffefa', '#c9c5da')),
  'scrap-kraft': scrapOf('Torn brown paper', scrap(23, '#dfc8a9', '#b89b76')),
  'scrap-lined': scrapOf('Torn lined paper', scrap(37, '#fffefa', '#c9c5da', lined)),
  'scrap-grid': scrapOf('Torn grid paper', scrap(41, '#fbfaff', '#c9c5da', grid)),
  'scrap-music': scrapOf('Torn sheet music', scrap(53, '#f7f0e0', '#c9b995', music)),
  'scrap-flowers': scrapOf('Torn flower paper', scrap(67, '#c9dbf6', '#9db4dc', petals)),
  tag: ['Gift tag', 'Paper', 200, 92, '0 0 200 92', (
    <><path d="M30 5H188Q195 5 195 12V80Q195 87 188 87H30L5 62V30Z" fill="#e9d9bf" stroke="#b89b76" strokeWidth="1.600" /><circle cx="26" cy="46" r="8" fill="#fbfafc" stroke="#b89b76" strokeWidth="2.500" /><path d="M26 46Q8 30 2 48T14 72" fill="none" stroke="#c26a82" strokeWidth="2.200" /></>
  )],
  ticket: ['Ticket', 'Paper', 220, 92, '0 0 220 92', (
    <><path d="M5 5H215V34A12 12 0 0 0 215 58V87H5V58A12 12 0 0 0 5 34Z" fill="#fbe3ea" stroke="#c26a82" strokeWidth="1.600" /><path d="M14 13H206V79H14Z" fill="none" stroke="#c26a82" strokeWidth="1" /><path d="M164 8V84" stroke="#c26a82" strokeWidth="1.600" strokeDasharray="5 5" /></>
  )],
  doily: ['Lace circle', 'Paper', 160, 160, '0 0 200 200', (
    <g fill="#fff" stroke="#b9b3d3" strokeWidth="1.500">
      {rows(0, 345, 15, (a) => <circle key={a} cx="100" cy="17" r="12" transform={`rotate(${a} 100 100)`} />)}
      <circle cx="100" cy="100" r="82" />{rows(0, 340, 20, (a) => <ellipse key={`e${a}`} cx="100" cy="33" rx="6" ry="10" fill="#f0eafa" transform={`rotate(${a} 100 100)`} />)}<circle cx="100" cy="100" r="50" fill="none" strokeDasharray="3 4" />
    </g>
  )],

  'brush-blue': paintOf('Blue brush stroke', brush(5, '#b9d0f3')),
  'brush-blush': paintOf('Blush brush stroke', brush(9, '#f6ccd8')),
  'brush-lilac': paintOf('Lilac brush stroke', brush(15, '#d5c8f0')),
  'brush-sage': paintOf('Sage brush stroke', brush(21, '#cbdcbe')),
  'brush-butter': paintOf('Yellow brush stroke', brush(27, '#f8ebba')),
  'blot-blue': blotOf('Blue watercolour', blot(3, '#a9c5f0')),
  'blot-blush': blotOf('Blush watercolour', blot(8, '#f3b9ca')),
  'blot-lilac': blotOf('Lilac watercolour', blot(13, '#c5b3ea')),

  'line-leaves': lineOf('Leafy divider', line(<>{twig(false)}{twig(true)}{heartPath(150, 20, 0.9)}</>, 1.8)),
  'line-wave': lineOf('Wavy line', line(<path d="M6 20q12-16 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0" />)),
  'line-dots': lineOf('Dotted line', line(<path d="M8 20H294" strokeDasharray=".1 14" strokeWidth="6" />)),
  'line-hearts': lineOf('Heart line', line(<><path d="M6 20H118M182 20H294" />{heartPath(150, 20, 1.2)}{heartPath(128, 20, 0.6)}{heartPath(172, 20, 0.6)}</>)),
  arrow: ['Curly arrow', 'Lines', 120, 70, '0 0 120 70', line(<path d="M6 14C30 2 62 14 56 34 51 50 32 42 40 28 52 8 92 24 108 56M92 52l17 6 4-18" />, 3)],
  underline: ['Brush underline', 'Lines', 240, 32, '0 0 240 32', line(<path d="M6 13Q120 2 234 11M34 24Q130 14 206 21" />, 3.4)],
  circle: ['Hand-drawn circle', 'Lines', 200, 90, '0 0 200 90', line(<path d="M150 12C90-4 12 10 8 44 4 80 88 90 138 80 190 70 206 38 172 20 150 9 110 8 84 14" />, 2.8)],

  'word-today': ['Today', 'Words', ...word('today', 140)],
  'word-todo': ['To do', 'Words', ...word('to do', 130)],
  'word-goodday': ['Good day', 'Words', ...word('good day', 190)],
  'word-remember': ['Remember this', 'Words', ...word('remember this', 290)],
  'word-love': ['Love this', 'Words', ...word('love this', 190)],
  'word-thankful': ['Thankful', 'Words', ...word('thankful', 190)],
  'word-weekend': ['Weekend', 'Words', ...word('weekend', 190)],
  'word-proud': ['So proud of me', 'Words', ...word('so proud of me', 300)],
  'word-slow': ['Take it slow', 'Words', ...word('take it slow', 240)],
  'word-birthday': ['Happy birthday', 'Words', ...word('happy birthday', 300)],
};
