import { memo } from 'react';
import { TornEdge, Wash } from './PageArt.jsx';

// The large artwork for each theme: its book cover, and the top and bottom of its pages.
// Covers are 300 by 420. Page tops are 800 by 260 and page bottoms 800 by 130.
const list = (count, draw) => Array.from({ length: count }, (_, i) => draw(i));
// The same uneven spread every time, between 0 and 1.
const scatter = (i, seed) => { const roll = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return roll - Math.floor(roll); };
const around = (count, draw, start = 0) => list(count, (i) => <g key={i} transform={`rotate(${start + (i * 360) / count})`}>{draw(i)}</g>);
const At = ({ x = 0, y = 0, s = 1, sx = s, r = 0, children }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${sx} ${s})`}>{children}</g>;

const coverArt = (Art) => memo(() => (
  <svg className="jcover-scene" viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><Art /></svg>
));
const topArt = (Art) => memo(() => (
  <svg className="page-top" viewBox="0 0 800 260" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" focusable="false"><Art /></svg>
));
const bottomArt = (Art) => memo(() => (
  <svg className="torn" viewBox="0 0 800 130" aria-hidden="true" focusable="false"><Art /></svg>
));

// Flowers and leaves
const petal = (w, h, notch = 0.1) =>
  `M0 3C${-w * 0.7} ${-h * 0.25} ${-w * 1.25} ${-h * 0.95} ${-w * 0.35} ${-h}Q0 ${-h * (1 - notch)} ${w * 0.35} ${-h}C${w * 1.25} ${-h * 0.95} ${w * 0.7} ${-h * 0.25} 0 3Z`;

const PEONY = { blue: ['#5f7fc4', '#8eabe0', '#b4c9f0', '#d9e5fa'], lilac: ['#8468bd', '#ad96dc', '#cdbcee', '#e7ddf8'], blush: ['#c8688a', '#e79bb3', '#f5bfcf', '#fbdfe6'] };
const Peony = ({ tone }) => {
  const [deep, mid, soft, pale] = PEONY[tone];
  const ring = (count, w, h, start, a, b) => around(count, (i) => <path d={petal(w, h)} fill={i % 2 ? a : b} stroke={deep} strokeOpacity=".28" strokeWidth="1" />, start);
  return (
    <>
      {ring(9, 21, 54, 0, soft, pale)}
      {ring(8, 18, 43, 20, mid, soft)}
      {ring(7, 15, 32, 8, soft, pale)}
      {ring(6, 12, 22, 30, mid, soft)}
      {ring(5, 8, 13, 0, deep, mid)}
    </>
  );
};
const Daisy = ({ fill = '#fff', edge = '#c8cfe4', centre = '#f0c24f', dark = '#c8912b', count = 12, w = 8, h = 40 }) => (
  <>
    {around(count, () => <path d={petal(w, h, 0.03)} fill={fill} stroke={edge} strokeWidth="1" />)}
    <circle r={h * 0.27} fill={centre} />
    {around(9, () => <circle cy={-h * 0.18} r="1.3" fill={dark} />)}
  </>
);
const Anemone = ({ fill = '#fdfcff', edge = '#b9b6d8', eye = '#3d3f6e' }) => (
  <>
    {around(4, () => <path d={petal(23, 42)} fill={fill} stroke={edge} strokeWidth="1" />, 45)}
    {around(4, () => <path d={petal(22, 40)} fill={fill} stroke={edge} strokeWidth="1" />)}
    {around(18, (i) => <><path d="M0-9V-17" stroke={eye} strokeWidth=".8" /><circle cy={i % 2 ? -18 : -15} r="1.5" fill={eye} /></>)}
    <circle r="8" fill={eye} />
  </>
);
const Filler = ({ fill, centre = '#f6e7b4' }) => <>{around(5, () => <path d={petal(7, 13)} fill={fill} />)}<circle r="3" fill={centre} /></>;
const Leaf = ({ fill, vein }) => (
  <><path d="M0 0C4-20 22-34 48-36 44-12 26 4 0 0Z" fill={fill} /><path d="M0 0C14-10 28-22 42-32" fill="none" stroke={vein} strokeWidth="1.1" /></>
);
const Sprig = ({ pairs = 5, fill, vein, stem = vein }) => (
  <>
    <path d={`M0 0Q7 ${-pairs * 12} 0 ${-pairs * 24 - 8}`} fill="none" stroke={stem} strokeWidth="2" strokeLinecap="round" />
    {list(pairs, (i) => {
      const s = 0.9 - i * 0.09;
      return <At key={i} x={3.5} y={-16 - i * 23}><At s={s}><Leaf fill={fill} vein={vein} /></At><At y={-9} x={0} s={s} sx={-s}><Leaf fill={fill} vein={vein} /></At></At>;
    })}
    <At x={0} y={-pairs * 24 + 2} s={0.55} r={-52}><Leaf fill={fill} vein={vein} /></At>
  </>
);
const Breath = ({ fill = '#fff', stem = '#8fa98a' }) => (
  <g fill="none" stroke={stem} strokeWidth="1.3">
    {[[-26, -66], [-12, -86], [4, -96], [20, -80], [30, -58], [-34, -44]].map(([x, y]) => (
      <g key={x}><path d={`M0 0Q${x * 0.2} ${y * 0.6} ${x} ${y}`} />{around(5, () => <circle cx={x * 0} cy="-3.4" r="3.2" fill={fill} stroke="none" />).map((dot, i) => <g key={i} transform={`translate(${x} ${y})`}>{dot}</g>)}</g>
    ))}
  </g>
);

// Edges and patterns
const scallops = (width, r, y, depth = r) => `M0 0V${y}${list(Math.ceil(width / (2 * r)), () => `a${r} ${depth} 0 0 0 ${2 * r} 0`).join('')}V0Z`;
const Lace = ({ width, r = 15, y = 20, fill = '#fff', hole }) => (
  <>
    <path d={scallops(width, r, y)} fill={fill} />
    {list(Math.ceil(width / (2 * r)), (i) => (
      <g key={i} transform={`translate(${r + i * 2 * r} ${y})`} fill={hole}>
        <circle cy={r * 0.15} r={r * 0.24} />
        {[-60, -30, 0, 30, 60].map((a) => <circle key={a} cy={r * 0.72} r={r * 0.1} transform={`rotate(${a})`} />)}
        <circle cx={-r} cy={-r * 0.45} r={r * 0.16} /><circle cy={-r * 0.75} r={r * 0.12} />
      </g>
    ))}
  </>
);
const Gingham = ({ width, height, size, fill }) => (
  <g fill={fill} opacity=".5">
    {list(Math.ceil(width / size / 2), (i) => <rect key={`x${i}`} x={i * size * 2} width={size} height={height} />)}
    {list(Math.ceil(height / size / 2), (i) => <rect key={`y${i}`} y={i * size * 2} width={width} height={size} />)}
  </g>
);
const Waves = ({ width, rows, r, top, tones }) => list(rows, (row) => (
  <g key={row} transform={`translate(${row % 2 ? 0 : -r} ${top + row * r * 0.52})`}>
    {list(Math.ceil(width / r / 2) + 1, (i) => (
      <g key={i} transform={`translate(${r + i * 2 * r} ${r})`}>
        {[1, 0.78, 0.56, 0.34].map((part, n) => <circle key={part} r={r * part} fill={n % 2 ? '#f7fbfa' : tones[row % tones.length]} />)}
      </g>
    ))}
  </g>
));
const star = (r, thin = 0.13) => `M0 ${-r}Q${r * thin} ${-r * thin} ${r} 0 ${r * thin} ${r * thin} 0 ${r} ${-r * thin} ${r * thin} ${-r} 0 ${-r * thin} ${-r * thin} 0 ${-r}Z`;
const crescent = (r) => `M${r * 0.35} ${-r * 0.94}A${r} ${r} 0 1 0 ${r * 0.94} ${r * 0.35} ${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.35} ${-r * 0.94}Z`;

const SatinBow = () => (
  <g stroke="#b9546f" strokeOpacity=".35" strokeWidth="1.2" strokeLinejoin="round">
    <path d="M-5 6C-16 46-34 74-58 104L-34 99-24 118C-4 86 6 46 9 8Z" fill="#e58fa6" />
    <path d="M5 6C14 48 30 78 50 110L29 103 17 120C0 84-8 44-7 8Z" fill="#ee9fb4" />
    {[1, -1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M6-2C26-46 74-64 92-44 106-26 100 22 84 34 62 48 26 26 6 8Z" fill="#f2a9bc" />
        <path d="M6 2C32-20 66-30 88-22 96-8 94 16 82 28 58 34 28 20 6 6Z" fill="#dc7f99" stroke="none" />
        <path d="M6 4C34 2 62 2 84 12 86 20 84 26 80 30 56 34 28 20 6 7Z" fill="#f6bccb" stroke="none" />
        <path d="M14-8C32-34 60-50 82-45" fill="none" stroke="#fde6ec" strokeOpacity=".9" strokeWidth="3.500" strokeLinecap="round" />
      </g>
    ))}
    <path d="M-12-10Q0-16 12-10 17 4 12 17 0 22-12 17-17 4-12-10Z" fill="#f7c3d0" />
    <path d="M-5-8Q-8 4-5 15M5-8Q8 4 5 15" fill="none" strokeOpacity=".6" />
  </g>
);
const CherryPair = () => (
  <g strokeLinecap="round">
    <path d="M-26 26C-22-6-4-30 14-46M26 34C26 4 22-24 14-46" fill="none" stroke="#5d7d3d" strokeWidth="4" />
    <At x={14} y={-46} s={0.95} r={18}><Leaf fill="#7fa357" vein="#57793a" /></At>
    <At x={12} y={-46} s={0.7} sx={-0.7} r={-6}><Leaf fill="#95b66c" vein="#57793a" /></At>
    {[[-28, 42], [27, 50]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <path d="M0-19C14-27 27-14 25 3 23 19 10 27 0 26-12 27-24 18-25 3-27-14-13-27 0-19Z" fill="#c8243f" />
        <path d="M-25 3C-24 18-12 27 0 26 10 27 23 19 25 3 18 15-12 20-25 3Z" fill="#99152f" />
        <path d="M-15-7C-14-13-10-15-6-15" fill="none" stroke="#ffb9c2" strokeWidth="4.500" />
      </g>
    ))}
  </g>
);
const Poppy = ({ fill = '#ea7a5c', deep = '#c9543b' }) => (
  <><path d="M-24 2C-32-24-14-34 0-26 14-34 32-24 24 2 14 14-14 14-24 2Z" fill={deep} /><path d="M-25 0C-22-16-10-20 0-12 10-20 22-16 25 0 16 17-16 17-25 0Z" fill={fill} /></>
);
const Lavender = ({ fill = '#8d7cc9' }) => list(8, (i) => (
  <g key={i} fill={fill}><ellipse cx={-4 + i * 0.3} cy={-i * 7} rx="4.500" ry="5.500" transform={`rotate(-24 0 ${-i * 7})`} /><ellipse cx={4 - i * 0.3} cy={-i * 7 - 3} rx="4.500" ry="5.500" transform={`rotate(24 0 ${-i * 7})`} /></g>
));
const Stem = ({ x, y, to = 430, lean = 8, colour = '#4f7a4a' }) => <path d={`M${x} ${y}Q${x + lean} ${(y + to) / 2} ${x + lean / 2} ${to}`} fill="none" stroke={colour} strokeWidth="2.400" />;
const CloudPuff = ({ fill = '#fff', opacity = 1 }) => <path d="M-62 18C-82 16-80-10-58-10-56-32-26-38-14-22-2-44 36-38 36-12 58-20 76-2 64 18Z" fill={fill} opacity={opacity} />;
const Bean = () => <><ellipse rx="10" ry="14" fill="#7a4f3a" /><path d="M1-13Q-6 0 1 5 5 9-1 13" fill="none" stroke="#4d2e20" strokeWidth="2" /></>;
const Corner = ({ colour }) => (
  <g fill="none" stroke={colour} strokeWidth="1.700" strokeLinecap="round">
    <path d="M0 62V10Q0 0 10 0H62M8 50V18Q8 8 18 8H50" />
    <path d="M8 34C26 34 34 26 34 8M14 14C22 30 40 38 52 28 58 20 48 13 43 20M14 14C30 22 38 40 28 52 20 58 13 48 20 43" />
    <circle cx="14" cy="14" r="3" fill={colour} />
  </g>
);
const Moth = ({ colour, back }) => (
  <g fill={back} stroke={colour} strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round">
    {[1, -1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        <path d="M5 4C26 8 50 26 46 48 42 66 26 62 18 46 12 34 6 22 5 12Z" />
        <path d="M4-12C22-42 62-58 92-50 88-22 62 8 30 14 18 15 8 8 4 2Z" />
        <path d="M6-8C32-22 62-36 86-44M8-2C34-8 58-16 76-26M12 6C30 4 46-2 60-10M9 12C22 20 34 32 38 46" strokeWidth=".9" />
        <circle cx="52" cy="-25" r="7" /><circle cx="52" cy="-25" r="2.800" fill={colour} /><circle cx="31" cy="38" r="4" />
        <path d="M2-22C8-40 18-48 28-52M7-33l7-2M11-40l8 0M17-45l7 3" strokeWidth="1.200" />
      </g>
    ))}
    <path d="M0-26C7-20 7-8 6 2 7 20 4 34 0 42-4 34-7 20-6 2-7-8-7-20 0-26Z" /><path d="M-6 6H6M-6 14H6M-5 22H5M-4 30H4" strokeWidth="1" />
  </g>
);
const LinePoppy = ({ colour, width = 1.8 }) => (
  <g fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 24C-22 26-44 10-46-12-48-30-38-44-26-42-22-58 0-64 10-52 24-60 46-46 44-22 48-4 32 24 0 24Z" />
    <path d="M-26-42C-16-40-8-30-4-16M10-52C2-44-4-32-4-16M44-22C30-34 10-32-4-16M-46-12C-32-20-16-22-4-16" />
    <path d="M-12 -4C-10-14 4-16 8-6 8 2-8 6-12-4ZM-8 6-10 12M0 7V14M7 3 12 9" />
    <path d="M0 24C4 70-8 120 4 190" />
    <path d="M0 92C18 62 44 58 62 62 54 86 28 102 0 92ZM0 92C22 84 40 74 62 62M-1 132C-20 104-46 104-62 112-50 134-26 146-1 132ZM-1 132C-22 126-42 120-62 112" />
  </g>
);

const LEAF = { sage: { fill: '#a9c19b', vein: '#7c9a6e' }, teal: { fill: '#93bdb9', vein: '#5f918d' }, pale: { fill: '#c6d8bb', vein: '#94ae86' } };
const GOLD = '#e8c77a';
const RETRO = ['#7c2f3e', '#cf4a2c', '#ee8a2e', '#f4bd45', '#f6dfae'];

export const SCENES = {
  bouquet: {
    background: 'linear-gradient(165deg, #f6f3fd, #dfe7fa)',
    words: { top: '9%', left: '13%', right: '9%', colour: '#4f599b', font: "'Pinyon Script', cursive", size: 17 },
    Cover: coverArt(() => (
      <>
        <At x={70} y={330} s={1.25} r={-34}><Sprig {...LEAF.teal} pairs={6} /></At>
        <At x={170} y={318} s={1.2} r={6}><Sprig {...LEAF.pale} pairs={5} /></At>
        <At x={240} y={320} s={1.3} r={26}><Sprig {...LEAF.sage} pairs={6} /></At>
        <At x={112} y={292} s={1.2} r={-14}><Breath /></At><At x={222} y={276} s={1.1} r={12}><Breath /></At>
        <At x={36} y={380} s={1.15} r={-58}><Sprig {...LEAF.sage} pairs={4} /></At><At x={282} y={386} s={1.1} r={42}><Sprig {...LEAF.teal} pairs={4} /></At>
        <At x={250} y={262} s={0.72}><Anemone /></At>
        <At x={92} y={276} s={0.85} r={12}><Peony tone="lilac" /></At>
        <At x={176} y={268} s={0.68} r={30}><Peony tone="blush" /></At>
        <At x={28} y={332} s={0.84}><Anemone /></At>
        <At x={250} y={334} s={1.12} r={8}><Peony tone="blush" /></At>
        <At x={142} y={346} s={1.34}><Peony tone="blue" /></At>
        <At x={54} y={398} s={1} r={20}><Peony tone="blush" /></At>
        <At x={216} y={410} s={0.95} r={14}><Peony tone="lilac" /></At>
        <At x={290} y={402} s={0.8}><Anemone /></At>
        {[[196, 312], [84, 330], [128, 410], [262, 390]].map(([x, y]) => <At key={x} x={x} y={y} s={1.05}><Filler fill="#fff" /></At>)}
      </>
    )),
    Top: Wash,
    Bottom: TornEdge,
    stickers: ['leaf-teal', 'leaf-sage', 'flower-lilac', 'flower-blush', 'flower-blue'],
  },
  ribbon: {
    background: 'repeating-linear-gradient(90deg, #fbe3e9 0 11px, #f8d6df 11px 22px)',
    words: { top: '20%', left: '12%', right: '6%', colour: '#a33f60', font: "'Great Vibes', cursive", size: 17, align: 'center' },
    Cover: coverArt(() => (
      <>
        <Lace width={300} r={15} y={22} hole="#f3bccb" />
        <g transform="translate(0 420) scale(1 -1)"><Lace width={300} r={15} y={34} hole="#f3bccb" /></g>
        <rect y="252" width="300" height="38" fill="#eda0b4" /><path d="M0 257H300M0 285H300" stroke="#fbdbe3" strokeWidth="2" /><path d="M0 268H300" stroke="#f6bccb" strokeWidth="8" />
        <ellipse cx="156" cy="282" rx="84" ry="18" fill="#b9546f" opacity=".16" />
        <At x={156} y={266} s={1.08}><SatinBow /></At>
      </>
    )),
    Top: topArt(() => <Lace width={800} r={20} y={14} fill="#f9dbe3" hole="#fff" />),
    Bottom: bottomArt(() => (
      <>
        {list(20, (i) => <rect key={i} x={i * 40} y="62" width="40" height="68" fill={i % 2 ? '#fbe3e9' : '#f7d2dc'} />)}
        <g transform="translate(0 50)"><Lace width={800} r={16} y={10} hole="#f3bccb" /></g>
      </>
    )),
    stickers: ['tulip-blush', 'flower-blush', 'heart', 'daisy-blush', 'bow'],
  },
  berries: {
    background: '#fff8f3',
    words: { top: '20%', height: '30%', left: '24%', right: '18%', colour: '#b3223c', font: "'Grandstander', cursive", weight: 800, size: 11.5, align: 'center', middle: true },
    Cover: coverArt(() => (
      <>
        <Gingham width={300} height={420} size={25} fill="#e0566c" />
        <g transform="translate(156 150)">
          <g fill="#a8213a" opacity=".16" transform="translate(0 5)">{around(18, () => <circle cy="-94" r="20" />)}</g>
          {around(18, () => <circle cy="-94" r="19" fill="#fff" />)}
          <circle r="96" fill="#fff" /><circle r="90" fill="none" stroke="#e0566c" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />
        </g>
        <At x={158} y={311} s={1.18}><CherryPair /></At>
      </>
    )),
    Top: topArt(() => (
      <g transform="translate(800 0)">
        {around(40, () => <circle cy="-196" r="17" fill="#fbd3d9" />)}
        <circle r="196" fill="#fff6f4" /><circle r="184" fill="none" stroke="#ee9ba9" strokeWidth="2.500" strokeDasharray="1 9" strokeLinecap="round" />
      </g>
    )),
    Bottom: bottomArt(() => (
      <>
        <g transform="translate(0 46)"><rect width="800" height="84" fill="#fff8f3" /><Gingham width={800} height={84} size={21} fill="#e0566c" /></g>
        <g transform="translate(0 34)"><path d={scallops(800, 16, 12)} fill="#fff" /><path d={scallops(800, 16, 8)} fill="none" stroke="#e0566c" strokeWidth="1.500" strokeDasharray="1 5" /></g>
      </>
    )),
    stickers: ['lemon', 'strawberry', 'daisy-white', 'cupcake', 'cherries'],
  },
  meadow: {
    background: 'linear-gradient(#bfdcf0, #fbe6cf 52%, #f9dcc0)',
    words: { top: '10%', left: '13%', right: '8%', colour: '#2f5a3d', font: "'Charm', cursive", size: 15 },
    Cover: coverArt(() => (
      <>
        <circle cx="222" cy="176" r="40" fill="#fff3cf" opacity=".6" /><circle cx="222" cy="176" r="29" fill="#fdd98b" />
        <At x={66} y={176} s={0.62}><CloudPuff opacity=".85" /></At><At x={262} y={138} s={0.42}><CloudPuff opacity=".75" /></At>
        <path d="M0 236C48 196 96 200 142 226 196 190 250 196 300 224V420H0Z" fill="#b6cfc0" />
        <path d="M0 262C66 226 132 262 180 248 228 232 268 236 300 252V420H0Z" fill="#96ba94" />
        <path d="M0 300C80 262 160 300 300 274V420H0Z" fill="#76a36f" />
        <path d="M0 346C90 312 190 342 300 318V420H0Z" fill="#588a58" />
        <Stem x={40} y={286} /><Stem x={84} y={322} lean={-8} /><Stem x={128} y={276} lean={12} /><Stem x={172} y={328} /><Stem x={214} y={288} lean={-10} /><Stem x={262} y={312} lean={8} /><Stem x={106} y={360} /><Stem x={236} y={362} /><Stem x={16} y={344} />
        <At x={40} y={296} s={1.3}><Lavender /></At><At x={214} y={296} s={1.35}><Lavender /></At>
        <At x={128} y={276} s={1}><Poppy /></At><At x={262} y={312} s={1.1}><Poppy fill="#f19a7c" deep="#d8694c" /></At><At x={16} y={346} s={0.85}><Poppy fill="#f19a7c" deep="#d8694c" /></At>
        <At x={84} y={322} s={0.66}><Daisy edge="#dfe3ea" /></At><At x={172} y={330} s={0.76}><Daisy edge="#dfe3ea" /></At><At x={236} y={366} s={0.58}><Daisy edge="#dfe3ea" /></At>
        <At x={106} y={364} s={1.5}><Filler fill="#6f8fd6" /></At><At x={150} y={388} s={1.3}><Filler fill="#f7d25f" centre="#c8912b" /></At><At x={54} y={378} s={1.4}><Filler fill="#f5b8c8" /></At><At x={204} y={396} s={1.5}><Filler fill="#6f8fd6" /></At><At x={284} y={380} s={1.3}><Filler fill="#f7d25f" centre="#c8912b" /></At>
        {list(26, (i) => <path key={i} d={`M${i * 12} 424q${(i % 5) - 2} -20 ${((i * 7) % 11) - 5} ${-32 - ((i * 13) % 24)}`} stroke={i % 2 ? '#3f6e46' : '#7fac6a'} strokeWidth="2.600" fill="none" strokeLinecap="round" />)}
      </>
    )),
    Top: topArt(() => (
      <>
        <circle cx="690" cy="96" r="74" fill="#fdf1cf" /><circle cx="690" cy="96" r="52" fill="#fbe2a4" />
        <At x={610} y={150} s={1.1}><CloudPuff fill="#dcebf5" /></At><At x={766} y={64} s={0.8}><CloudPuff fill="#e6f1f8" /></At><At x={440} y={44} s={0.6}><CloudPuff fill="#e9f3f9" /></At>
      </>
    )),
    Bottom: bottomArt(() => (
      <>
        <path d="M0 62C120 22 240 58 380 46 520 20 660 30 800 58V130H0Z" fill="#cfe0cb" />
        <path d="M0 90C160 54 300 92 460 72 600 52 720 70 800 84V130H0Z" fill="#a9c9a2" />
        {list(66, (i) => <path key={i} d={`M${i * 12.3} 132q0 -14 ${((i * 7) % 9) - 4} ${-20 - ((i * 13) % 20)}`} stroke={i % 2 ? '#6f9a68' : '#86b07a'} strokeWidth="2.400" fill="none" />)}
        {[[40, 76, '#f5b8c8'], [118, 92, '#f7d25f'], [196, 74, '#7f9bdb'], [300, 92, '#fff'], [402, 78, '#f19a7c'], [486, 94, '#f5b8c8'], [574, 72, '#7f9bdb'], [668, 88, '#fff'], [748, 76, '#f7d25f']].map(([x, y, fill]) => (
          <g key={x}><Stem x={x} y={y} to={134} lean={4} /><At x={x} y={y} s={1.25}><Filler fill={fill} centre="#dca23a" /></At></g>
        ))}
      </>
    )),
    stickers: ['tulip-butter', 'lavender', 'daisy-white', 'bee', 'butterfly'],
  },
  cosy: {
    background: '#f3dfd0',
    words: { top: '22%', left: '12%', right: '6%', colour: '#5d372a', font: "'Yeseva One', serif", size: 12.5, align: 'center' },
    Cover: coverArt(() => (
      <>
        {list(8, (i) => <path key={i} d={`M${i * 37.5} 0V58a18.750 18.750 0 0 0 37.500 0V0Z`} fill={i % 2 ? '#fff7ef' : '#d9827b'} />)}
        {list(8, (i) => <path key={i} d={`M${i * 37.5} 58a18.750 18.750 0 0 0 37.500 0`} fill="#7a3f3a" opacity=".1" />)}
        <rect width="300" height="9" fill="#5d372a" />
        <path d="M0 362H300V420H0Z" fill="#8a5a45" /><path d="M0 362H300V371H0Z" fill="#a87359" />
        <g fill="none" stroke="#fffaf4" strokeWidth="6" strokeLinecap="round" opacity=".9"><path d="M128 230C117 220 139 212 128 201" /><path d="M156 226C145 214 167 207 156 194" /><path d="M184 230C173 220 195 212 184 201" /></g>
        <ellipse cx="154" cy="364" rx="98" ry="11" fill="#5d372a" opacity=".28" />
        <ellipse cx="154" cy="354" rx="94" ry="12" fill="#fff7ef" /><ellipse cx="154" cy="351" rx="66" ry="7" fill="#ecd3c2" />
        <path d="M222 266C268 258 268 320 210 318" fill="none" stroke="#e59d95" strokeWidth="13" />
        <path d="M78 252H230C232 306 210 348 180 352H128C98 348 76 306 78 252Z" fill="#eba9a1" /><path d="M196 252H230C232 306 210 348 180 352H160C188 340 200 300 196 252Z" fill="#d98a83" />
        <ellipse cx="154" cy="252" rx="76" ry="17" fill="#fff7ef" /><ellipse cx="154" cy="253" rx="67" ry="13" fill="#8a5a45" />
        <path d="M154 264C128 257 124 248 134 245 143 243 152 246 154 250 156 246 165 243 174 245 184 248 180 257 154 264Z" fill="#fbead8" />
        <At x={46} y={388} r={32}><Bean /></At><At x={76} y={400} r={-48} s={0.9}><Bean /></At><At x={254} y={394} r={70}><Bean /></At>
      </>
    )),
    Top: topArt(() => list(20, (i) => <path key={i} d={`M${i * 40} 0V20a20 20 0 0 0 40 0V0Z`} fill={i % 2 ? '#fffaf4' : '#efbcb5'} stroke="#efbcb5" strokeWidth="1" />)),
    Bottom: bottomArt(() => (
      <>
        <path d="M0 62C90 26 170 88 280 58 400 26 470 84 590 58 690 36 750 62 800 54V130H0Z" fill="#ecd3c2" />
        <path d="M0 88C110 60 200 108 320 84 430 60 520 108 640 84 720 68 770 88 800 82V130H0Z" fill="#a87a63" />
        {[[70, 104, 30], [104, 112, -40], [392, 108, 64], [690, 104, 24], [728, 112, -50]].map(([x, y, r]) => <At key={x} x={x} y={y} r={r} s={0.85}><Bean /></At>)}
      </>
    )),
    stickers: ['plant', 'candle', 'croissant', 'book', 'cup'],
  },
  sky: {
    background: 'linear-gradient(#151a45, #2f2f73 55%, #6b539b)',
    words: { top: '55%', left: '12%', right: '6%', colour: '#f6dd9d', font: "'Cinzel Decorative', serif", size: 11, align: 'center' },
    Cover: coverArt(() => (
      <>
        {list(54, (i) => <circle key={i} cx={Math.round(scatter(i, 3) * 300)} cy={Math.round(scatter(i, 4) * 226)} r={0.7 + (i % 4) * 0.35} fill={i % 3 ? '#fff' : GOLD} opacity={0.45 + (i % 3) * 0.22} />)}
        <g transform="translate(156 134)" stroke={GOLD} fill="none">
          {around(36, (i) => <path d={`M0-78V${i % 3 ? -86 : -98}`} strokeWidth={i % 3 ? 1 : 1.8} strokeLinecap="round" />)}
          <circle r="72" strokeWidth="1.500" /><circle r="67" strokeWidth=".7" />
          <path d={crescent(50)} fill="#f3d690" stroke="none" transform="rotate(-18)" />
          <path d="M-31-16Q-25-11-19-16M-30 10Q-22 18-13 12" stroke="#9b7430" strokeWidth="1.800" strokeLinecap="round" />
          <circle cx="-34" cy="2" r="5" fill="#eab48b" stroke="none" opacity=".7" />
          <At x={20} y={-4}><path d={star(15)} fill="#fbeabf" stroke="none" /></At><At x={36} y={22}><path d={star(7)} fill="#fbeabf" stroke="none" /></At><At x={4} y={22}><path d={star(5)} fill="#fbeabf" stroke="none" /></At>
        </g>
        <g fill={GOLD}><At x={40} y={60}><path d={star(11)} /></At><At x={272} y={52}><path d={star(9)} /></At><At x={262} y={216}><path d={star(12)} /></At><At x={46} y={206}><path d={star(8)} /></At></g>
        <g fill="none" stroke={GOLD} strokeWidth=".8" opacity=".75" transform="translate(0 14)"><path d="M28 318 62 296 96 310 118 290M118 290 142 312M216 318 246 300 276 314" /></g>
        {[[28, 318], [62, 296], [96, 310], [118, 290], [142, 312], [216, 318], [246, 300], [276, 314]].map(([x, y]) => <circle key={x} cx={x} cy={y + 14} r="2.600" fill="#fbeabf" />)}
        <path d="M0 364C14 340 48 340 60 356 76 328 122 332 130 356 150 338 184 344 190 362 212 336 254 342 262 360 276 350 292 352 300 360V420H0Z" fill="#a792cf" />
        <path d="M0 388C24 366 54 372 66 388 88 364 126 370 136 388 160 370 196 376 206 392 230 372 272 378 300 396V420H0Z" fill="#d6c6ec" />
      </>
    )),
    Top: topArt(() => (
      <>
        {list(60, (i) => <circle key={i} cx={Math.round(scatter(i, 1) * 800)} cy={Math.round(scatter(i, 2) * 245)} r={0.9 + (i % 4) * 0.45} fill={i % 3 ? '#fff' : GOLD} opacity=".6" />)}
        <g fill={GOLD} opacity=".9"><At x={470} y={44}><path d={star(12)} /></At><At x={762} y={204}><path d={star(14)} /></At><At x={36} y={34}><path d={star(9)} /></At></g>
        <path d="M0 0H800" stroke={GOLD} strokeWidth="5" />
      </>
    )),
    Bottom: bottomArt(() => (
      <>
        <path d="M0 76C30 40 92 42 116 66 150 24 230 32 246 66 284 40 340 46 356 72 400 32 474 42 490 70 530 42 590 46 606 72 650 36 724 40 740 68 764 54 786 56 800 64V130H0Z" fill="#50488a" />
        <path d="M0 106C50 72 110 78 136 102 180 66 260 76 276 102 330 74 400 80 420 106 470 74 540 80 560 106 620 74 700 82 720 106 750 90 780 90 800 98V130H0Z" fill="#8474b8" />
      </>
    )),
    stickers: ['cloud', 'moon', 'star', 'sparkles', 'moon-stars'],
  },
  library: {
    background: 'radial-gradient(circle at 55% 40%, #2f5546, #1c382d)',
    words: { top: '48%', height: '30%', left: '20%', right: '14%', colour: '#f0d797', font: "'IM Fell English', serif", size: 12, align: 'center', middle: true },
    Cover: coverArt(() => (
      <>
        <rect x="33" y="22" width="247" height="376" rx="3" fill="none" stroke={GOLD} strokeWidth="2.400" />
        <rect x="41" y="30" width="231" height="360" rx="2" fill="none" stroke={GOLD} strokeWidth=".9" />
        {[[47, 36, 1, 1], [266, 36, -1, 1], [47, 384, 1, -1], [266, 384, -1, -1]].map(([x, y, a, b]) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${a} ${b})`}><Corner colour={GOLD} /></g>)}
        <At x={156} y={148} s={0.98}><Moth colour={GOLD} back="#27493b" /></At>
        <g fill={GOLD}><At x={156} y={66}><path d={star(9)} /></At><At x={102} y={76}><path d={star(5)} /></At><At x={210} y={76}><path d={star(5)} /></At></g>
        <g transform="translate(156 346)">
          {[1, -1].map((side) => <g key={side} transform={`scale(${side} 1)`}><At x={6} y={0} r={82} s={0.42}><Sprig pairs={4} fill={GOLD} vein="#1c382d" stem={GOLD} /></At></g>)}
          <circle r="4" fill={GOLD} />
        </g>
      </>
    )),
    Top: topArt(() => (
      <>
        <At x={16} y={16} s={1.1}><Corner colour="#a98a4d" /></At><At x={784} y={16} s={1.1} sx={-1.1}><Corner colour="#a98a4d" /></At>
        <path d="M90 16H710M90 25H710" stroke="#a98a4d" strokeWidth="1.300" />
        <g opacity=".42"><At x={800} y={232} r={-52} s={1.5}><Sprig pairs={6} fill="#a8bd9a" vein="#748c68" /></At></g>
      </>
    )),
    Bottom: bottomArt(() => (
      <>
        <At x={16} y={114} s={-1.1} sx={1.1}><Corner colour="#a98a4d" /></At><At x={784} y={114} s={-1.1}><Corner colour="#a98a4d" /></At>
        <path d="M90 114H710M90 105H710" stroke="#a98a4d" strokeWidth="1.300" />
        {[1, -1].map((side) => <g key={side} transform={`translate(400 76) scale(${side} 1)`}><At x={8} y={0} r={84} s={0.5}><Sprig pairs={5} fill="#7f9673" vein="#56704e" /></At></g>)}
      </>
    )),
    stickers: ['mushroom', 'eucalyptus', 'candle', 'envelope', 'book'],
  },
  retro: {
    background: '#f8e6c1',
    words: { top: '9%', left: '13%', right: '7%', colour: '#7c2f3e', font: "'Shrikhand', serif", size: 14 },
    Cover: coverArt(() => (
      <>
        <g transform="translate(300 420)">{RETRO.map((tone, i) => <circle key={tone} r={272 - i * 36} fill={tone} />)}<circle r="92" fill="#ee8a2e" /></g>
        <At x={70} y={334} s={1.38} r={10}><Daisy fill="#fffaf0" edge="#e9cfa2" centre="#ee8a2e" dark="#cf4a2c" count={8} w={15} h={42} /></At>
        <At x={142} y={228} s={0.82} r={22}><Daisy fill="#f5a9a0" edge="#e08377" centre="#f4bd45" dark="#cf4a2c" count={8} w={15} h={42} /></At>
        <At x={236} y={352} s={1.16}><Daisy fill="#f5a9a0" edge="#e08377" centre="#7c2f3e" dark="#f4bd45" count={8} w={15} h={42} /></At>
        <At x={258} y={200} s={0.62} r={14}><Daisy fill="#fffaf0" edge="#e9cfa2" centre="#ee8a2e" dark="#cf4a2c" count={8} w={15} h={42} /></At>
        <At x={146} y={392} s={0.66}><Daisy fill="#f4bd45" edge="#dd9a28" centre="#7c2f3e" dark="#f4bd45" count={8} w={15} h={42} /></At>
      </>
    )),
    Top: topArt(() => <g transform="translate(800 0)">{['#eab5a4', '#f4b394', '#f8cf96', '#fae2a9', '#fdf0d2'].map((tone, i) => <circle key={tone} r={212 - i * 32} fill={tone} />)}</g>),
    Bottom: bottomArt(() => RETRO.map((tone, i) => (
      <path key={tone} transform={`translate(0 ${80 - i * 18})`} d="M0 34C100-14 200-14 300 26 400 66 500 66 600 26 680-4 740-4 800 14V170H0Z" fill={tone} />
    )).reverse()),
    stickers: ['rainbow', 'mushroom', 'daisy-white', 'record', 'sun'],
  },
  sea: {
    background: 'linear-gradient(#fbe3d3, #f9efe4 45%, #e5f1ef)',
    words: { top: '10%', left: '13%', right: '8%', colour: '#1f6070', font: "'Satisfy', cursive", size: 14.5 },
    Cover: coverArt(() => (
      <>
        <circle cx="204" cy="216" r="66" fill="#f3a183" /><circle cx="204" cy="216" r="80" fill="none" stroke="#f3a183" strokeWidth="1.500" opacity=".6" />
        <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".9"><path d="M118 196H196M214 196H244M146 212H170" /></g>
        <g fill="none" stroke="#3d7f8c" strokeWidth="2.400" strokeLinecap="round"><path d="M70 168q9-10 16 0 8-10 17 0M108 148q6-7 11 0 6-7 12 0" /></g>
        <Waves width={300} rows={9} r={34} top={232} tones={['#8cc5c6', '#5fa7b0', '#3d8594', '#2a6c7f']} />
      </>
    )),
    Top: topArt(() => (
      <>
        <circle cx="690" cy="112" r="72" fill="#f9d3c2" />
        <g fill="none" stroke="#fdfdfb" strokeWidth="7" strokeLinecap="round"><path d="M610 108H700M722 108H770M640 128H676" /></g>
        <g fill="none" stroke="#6aa3ad" strokeWidth="2.400" strokeLinecap="round"><path d="M500 60q9-10 16 0 8-10 17 0M548 38q6-7 11 0 6-7 12 0" /></g>
      </>
    )),
    Bottom: bottomArt(() => <Waves width={800} rows={5} r={30} top={36} tones={['#b9dedd', '#93c8ca', '#72b3ba']} />),
    stickers: ['raindrops', 'suitcase', 'cloud', 'plane', 'shell'],
  },
  plain: {
    background: 'repeating-linear-gradient(0deg, #ffffff12 0 1px, #0000 1px 3px), repeating-linear-gradient(90deg, #5a4f4212 0 1px, #0000 1px 3px), #a9b5a4',
    words: { bottom: '8%', left: '17%', right: '8%', colour: '#26332a', font: "'Italiana', serif", size: 14.5 },
    Cover: coverArt(() => (
      <>
        <At x={178} y={104} s={1.04} r={6}><LinePoppy colour="#fdfbf4" /></At>
        <At x={98} y={180} s={0.58} r={-16}><LinePoppy colour="#fdfbf4" width={3} /></At>
      </>
    )),
    Top: topArt(() => <At x={704} y={92} s={0.9} r={10}><LinePoppy colour="#b3beac" width={2} /></At>),
    Bottom: null,
    stickers: ['eucalyptus', 'leaf-sage', 'daisy-white', 'candle', 'leaf-teal'],
  },
};
export const sceneOf = (id) => (Object.hasOwn(SCENES, id ?? '') ? SCENES[id] : SCENES.bouquet);
