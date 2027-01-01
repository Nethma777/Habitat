import { svg } from './svg.jsx';

// Original artwork drawn for Habitat. Each entry: [name, group, width, height, viewBox, drawing].
const BLUE = '#a8c1ea', BLUE_E = '#5f82c4', LILAC = '#c6b6e8', LILAC_E = '#8a72c0';
const TEAL = '#a9d0cf', TEAL_E = '#4f8f8d', BLUSH = '#f2bccb', BLUSH_E = '#c26a82';
const SAGE = '#b9d1a9', SAGE_E = '#6b8c56', BUTTER = '#f6e7b4', BUTTER_E = '#b8953b';
const PEACH = '#f8cfb4', PEACH_E = '#c27f54', CREAM = '#fffdf6', KRAFT = '#d9bf9f', KRAFT_E = '#94714b';
const SQ = '0 0 100 100';
const around = (count, draw) => Array.from({ length: count }, (_, i) => <g key={i} transform={`rotate(${(360 / count) * i} 50 50)`}>{draw}</g>);
const ink = (stroke, children, width = 2) => (
  <g stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none">{children}</g>
);

const daisy = (petal, edge) => (
  <>
    {around(12, <path d="M50 50C42 36 43 14 50 7 57 14 58 36 50 50Z" fill={petal} stroke={edge} strokeWidth="1.5" />)}
    <circle cx="50" cy="50" r="12" fill={BUTTER} stroke={BUTTER_E} strokeWidth="2" />
  </>
);
const tulip = (petal, edge) => ink(edge, (
  <>
    <path d="M35 52V118" stroke={SAGE_E} strokeWidth="3" />
    <path d="M35 112C12 104 8 84 9 68 25 76 34 92 35 112ZM35 104C54 98 60 82 60 70 46 76 36 88 35 104Z" fill={SAGE} stroke={SAGE_E} />
    <path d="M12 14C18 20 22 22 25 26 27 16 31 9 35 4 39 9 43 16 45 26 48 22 52 20 58 14 62 38 52 54 35 54S8 38 12 14Z" fill={petal} />
    <path d="M25 26C24 38 28 48 35 54 42 48 46 38 45 26" />
  </>
));
const balloon = (fill, edge) => ink(edge, (
  <>
    <path d="M40 84C34 96 46 106 38 124" />
    <path d="M40 78C18 66 8 50 8 36A32 32 0 0 1 72 36C72 50 62 66 40 78Z" fill={fill} />
    <path d="M40 78l-6 8h12Z" fill={fill} /><path d="M20 32C21 23 26 18 33 16" stroke="#fff" strokeWidth="5" />
  </>
));

export const MORE_STICKERS = {
  // Flowers and leaves
  'daisy-white': ['White daisy', 'Nature', 90, 90, SQ, daisy(CREAM, BLUE_E)],
  'daisy-blush': ['Blush daisy', 'Nature', 90, 90, SQ, daisy(BLUSH, BLUSH_E)],
  'tulip-blush': ['Blush tulip', 'Nature', 70, 122, '0 0 70 122', tulip(BLUSH, BLUSH_E)],
  'tulip-blue': ['Blue tulip', 'Nature', 70, 122, '0 0 70 122', tulip(BLUE, BLUE_E)],
  'tulip-butter': ['Yellow tulip', 'Nature', 70, 122, '0 0 70 122', tulip(BUTTER, BUTTER_E)],
  lavender: ['Lavender', 'Nature', 60, 130, '0 0 60 130', ink(LILAC_E, (
    <>
      <path d="M30 126C32 90 28 60 30 12M30 110C18 106 12 96 11 86M31 98c10-4 16-12 17-22" stroke={SAGE_E} />
      {[14, 25, 36, 47, 58, 69].map((y, i) => <g key={y}><ellipse cx={22 - i * 0.6} cy={y} rx="7" ry="5" fill={LILAC} transform={`rotate(28 22 ${y})`} /><ellipse cx={38 + i * 0.6} cy={y} rx="7" ry="5" fill={LILAC} transform={`rotate(-28 38 ${y})`} /></g>)}
      <ellipse cx="30" cy="8" rx="5" ry="6" fill={LILAC} />
    </>
  ), 1.6)],
  eucalyptus: ['Eucalyptus', 'Nature', 80, 130, '0 0 80 130', ink(TEAL_E, (
    <>
      <path d="M40 127C36 90 44 50 40 12" />
      {[108, 86, 64, 42].map((y, i) => <g key={y}><ellipse cx={22 + i * 2} cy={y - 6} rx={15 - i * 2} ry={11 - i} fill={TEAL} /><ellipse cx={58 - i * 2} cy={y - 14} rx={15 - i * 2} ry={11 - i} fill={TEAL} /></g>)}
      <ellipse cx="40" cy="12" rx="7" ry="9" fill={TEAL} />
    </>
  ), 1.7)],
  monstera: ['Monstera leaf', 'Nature', 95, 100, '0 0 100 105', ink(SAGE_E, (
    <>
      <path d="M50 100C10 92 2 58 12 30c8 2 12 6 16 10 0-12 2-22 12-32 6 4 9 8 10 14C51 16 54 12 60 8 70 18 72 28 72 40c4-4 8-8 16-10 10 28 2 62-38 70Z" fill={SAGE} />
      <path d="M50 102V24M50 50 28 40M50 50 72 40M50 72 22 64M50 72 78 64" />
      <path d="M12 54l14 2M88 54 74 56M18 78l14-4M82 78 68 74" stroke={CREAM} strokeWidth="4" />
    </>
  ))],
  plant: ['Potted plant', 'Nature', 84, 110, '0 0 90 116', ink(SAGE_E, (
    <>
      <path d="M45 72C40 48 22 42 10 44 12 62 26 72 45 72ZM45 72C48 46 64 36 80 38 80 58 66 72 45 72ZM45 70C32 48 36 20 46 6 60 22 58 50 45 70Z" fill={SAGE} /><path d="M45 72V24" />
      <path d="M20 72H70L64 112H26Z" fill={PEACH} stroke={PEACH_E} /><path d="M16 70H74V82H16Z" fill={PEACH} stroke={PEACH_E} />
    </>
  ))],
  mushroom: ['Mushroom', 'Nature', 84, 84, SQ, ink(BLUSH_E, (
    <>
      <path d="M38 52C40 70 36 84 32 92H68C64 84 60 70 62 52Z" fill={CREAM} />
      <path d="M6 54C6 26 26 8 50 8S94 26 94 54C76 62 24 62 6 54Z" fill={BLUSH} />
      <g fill={CREAM} stroke="none"><circle cx="34" cy="28" r="8" /><circle cx="62" cy="22" r="6" /><circle cx="74" cy="42" r="8" /><circle cx="48" cy="46" r="5" /><circle cx="20" cy="46" r="5" /></g>
    </>
  ))],
  shell: ['Shell', 'Nature', 84, 80, '0 0 100 95', ink(PEACH_E, (
    <>
      <path d="M50 88 38 80C14 66 2 46 10 30 16 18 26 18 30 20 34 8 66 8 70 20 74 18 84 18 90 30 98 46 86 66 62 80Z" fill={PEACH} />
      <path d="M50 84 30 22M50 84V12M50 84 70 22M50 84 12 34M50 84 88 34" /><path d="M36 80H64L60 92H40Z" fill={PEACH} />
    </>
  ))],

  // Sky
  cloud: ['Cloud', 'Sky', 110, 68, '0 0 120 74', ink(BLUE_E, <path d="M28 68C10 68 4 56 7 46 10 36 20 33 27 35 28 16 44 6 58 8 70 9 79 18 81 28 96 24 112 32 113 48 114 62 104 68 92 68Z" fill="#e3ecfa" />)],
  sun: ['Sun', 'Sky', 92, 92, SQ, (
    <>
      {around(12, <path d="M50 4l5 15H45Z" fill={BUTTER} stroke={BUTTER_E} strokeWidth="1.6" strokeLinejoin="round" />)}
      <circle cx="50" cy="50" r="26" fill={BUTTER} stroke={BUTTER_E} strokeWidth="2" />
      <path d="M40 46v3M60 46v3M41 56q9 8 18 0" fill="none" stroke={BUTTER_E} strokeWidth="2.6" strokeLinecap="round" />
    </>
  )],
  rainbow: ['Rainbow', 'Sky', 116, 72, '0 0 120 74', (
    <g fill="none" strokeWidth="9">
      {[[52, BLUSH], [43, PEACH], [34, BUTTER], [25, SAGE], [16, BLUE]].map(([r, c]) => <path key={r} d={`M${60 - r} 62A${r} ${r} 0 0 1 ${60 + r} 62`} stroke={c} />)}
      <g fill="#eef3fb" stroke={BLUE_E} strokeWidth="1.6"><path d="M6 70C0 58 14 52 20 58 26 48 42 54 38 70ZM82 70C78 54 94 48 100 58 106 52 120 58 114 70Z" /></g>
    </g>
  )],
  'moon-stars': ['Sleepy moon', 'Sky', 92, 92, SQ, ink(LILAC_E, (
    <>
      <path d="M62 10A42 42 0 1 0 90 66 36 36 0 0 1 62 10Z" fill={LILAC} /><path d="M26 50q5 5 10 0M44 66q5 4 9-1" />
      <path d="M78 14l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM88 42l1.500 4.500 4.500 1.500-4.500 1.500-1.500 4.500-1.500-4.500-4.500-1.500 4.500-1.500Z" fill={BUTTER} stroke={BUTTER_E} strokeWidth="1.2" />
    </>
  ))],
  raindrops: ['Raindrops', 'Sky', 72, 78, '0 0 80 86', ink(BLUE_E, <path d="M22 6C34 24 36 32 36 38A14 14 0 0 1 8 38C8 32 10 24 22 6ZM58 26C68 42 70 48 70 54A12 12 0 0 1 46 54C46 48 48 42 58 26ZM30 54c7 11 8 15 8 19a8 8 0 0 1-16 0c0-4 1-8 8-19Z" fill={BLUE} />)],
  sparkles: ['Sparkles', 'Sky', 80, 80, SQ, <path d="M40 8Q44 42 76 48 44 54 40 90 36 54 6 48 36 42 40 8ZM80 6q2 14 15 17-13 3-15 17-2-14-15-17 13-3 15-17ZM80 66q1 11 12 13-11 2-12 13-1-11-12-13 11-2 12-13Z" fill={BUTTER} stroke={BUTTER_E} strokeWidth="1.8" strokeLinejoin="round" />],

  // Food and drink
  cherries: ['Cherries', 'Food', 84, 88, '0 0 90 94', ink(BLUSH_E, (
    <>
      <path d="M26 60C28 38 38 20 54 8 58 28 66 44 66 58" stroke={SAGE_E} strokeWidth="2.600" /><path d="M54 8C66 0 80 6 86 18 72 24 58 20 54 8Z" fill={SAGE} stroke={SAGE_E} />
      <circle cx="24" cy="72" r="18" fill="#ec9bb0" /><circle cx="66" cy="70" r="18" fill="#ec9bb0" /><path d="M14 68q2-7 8-8M56 66q2-7 8-8" stroke="#fff" strokeWidth="3.500" />
    </>
  ))],
  strawberry: ['Strawberry', 'Food', 76, 86, '0 0 84 96', ink(BLUSH_E, (
    <>
      <path d="M42 92C18 80 4 52 10 34 16 20 32 22 42 26 52 22 68 20 74 34 80 52 66 80 42 92Z" fill="#f0a3b6" />
      <path d="M42 28C32 30 22 26 18 18 28 14 36 16 40 20L38 6H46L44 20C50 16 58 14 66 18 62 26 52 30 42 28Z" fill={SAGE} stroke={SAGE_E} />
      <path d="M26 42v5M42 42v5M58 42v5M34 56v5M50 56v5M42 70v5" stroke={BUTTER} strokeWidth="3.500" />
    </>
  ))],
  lemon: ['Lemon', 'Food', 90, 76, '0 0 100 84', ink(BUTTER_E, (
    <>
      <path d="M6 46C14 42 16 20 44 16 70 12 80 28 86 36c8 2 10 8 6 14-6 2-10 24-38 28C28 82 20 64 14 56 8 56 4 52 6 46Z" fill="#f8ea9d" />
      <path d="M50 16C54 4 70 0 82 4 78 16 64 22 50 16Z" fill={SAGE} stroke={SAGE_E} /><path d="M28 36q8-8 18-9" stroke="#fff" strokeWidth="5" />
    </>
  ))],
  cake: ['Slice of cake', 'Food', 92, 88, '0 0 100 96', ink(BLUSH_E, (
    <>
      <path d="M6 44 72 20C86 24 94 34 94 44Z" fill="#fbe3ea" /><path d="M6 44H94V86H6Z" fill={PEACH} /><path d="M6 58H94V68H6Z" fill={CREAM} />
      <path d="M6 44H94V50Q88 60 82 50 76 60 70 50 64 60 58 50 52 60 46 50 40 60 34 50 28 60 22 50 14 60 6 50Z" fill="#fbe3ea" /><circle cx="66" cy="16" r="9" fill="#ec9bb0" />
    </>
  ))],
  cupcake: ['Cupcake', 'Food', 78, 90, '0 0 84 98', ink(LILAC_E, (
    <>
      <path d="M14 54H70L62 94H22Z" fill={BUTTER} stroke={BUTTER_E} /><path d="M28 56l4 36M42 56v36M56 56l-4 36" stroke={BUTTER_E} />
      <path d="M12 56C2 50 6 36 18 36 16 24 28 18 34 20 34 10 50 10 50 20 58 18 68 26 66 36 78 36 82 50 72 56Z" fill={LILAC} /><path d="M26 42l6-4M50 32l6 3M40 48l7-2" stroke="#fff" strokeWidth="3.500" /><circle cx="42" cy="10" r="7" fill="#ec9bb0" stroke={BLUSH_E} />
    </>
  ))],
  croissant: ['Croissant', 'Food', 100, 70, '0 0 110 76', ink(KRAFT_E, (
    <>
      <path d="M4 62C2 40 20 12 54 8 90 8 108 38 106 62 98 72 86 68 82 58 76 46 66 42 55 42S34 46 28 58C24 68 12 72 4 62Z" fill="#edc993" /><path d="M22 62C22 50 16 38 14 34M38 46C36 32 32 20 30 15M72 46c2-14 6-26 8-31M88 62c0-12 6-24 8-28" />
    </>
  ))],
  tea: ['Iced drink', 'Food', 64, 108, '0 0 68 114', ink(KRAFT_E, (
    <>
      <path d="M40 30 50 4H62" stroke={BLUSH_E} strokeWidth="4" /><path d="M10 34H58L50 110H18Z" fill="#f3e0cd" /><path d="M13 54H55L50 110H18Z" fill="#d9b18b" stroke="none" />
      <path d="M10 34H58L50 110H18ZM6 26H62V34H6Z" /><path d="M6 26H62V34H6Z" fill="#fff" /><g fill={KRAFT_E} stroke="none"><circle cx="24" cy="102" r="4" /><circle cx="34" cy="98" r="4" /><circle cx="44" cy="102" r="4" /><circle cx="28" cy="91" r="4" /><circle cx="40" cy="90" r="4" /></g>
    </>
  ))],

  // Cosy days
  candle: ['Candle', 'Cosy', 64, 96, '0 0 70 106', ink(LILAC_E, (
    <>
      <path d="M35 4C48 18 46 32 35 34 24 32 22 18 35 4Z" fill={BUTTER} stroke={BUTTER_E} /><path d="M35 30V44" /><path d="M10 46H60V98Q35 106 10 98Z" fill={LILAC} /><ellipse cx="35" cy="46" rx="25" ry="6" fill="#e6ddf7" /><path d="M18 64H52V84H18Z" fill={CREAM} /><path d="M26 74H44" />
    </>
  ))],
  envelope: ['Love letter', 'Cosy', 100, 74, '0 0 110 82', ink(BLUE_E, (
    <>
      <path d="M5 8H105V76H5Z" fill="#e3ecfa" /><path d="M5 76 42 40M105 76 68 40M5 8 55 50 105 8" /><path d="M55 64C41 54 38 46 42 40 46 35 53 37 55 43 57 37 64 35 68 40 72 46 69 54 55 64Z" fill={BLUSH} stroke={BLUSH_E} />
    </>
  ))],
  camera: ['Camera', 'Cosy', 100, 78, '0 0 110 86', ink(LILAC_E, (
    <>
      <path d="M36 16 42 5H68L74 16H98Q105 16 105 24V74Q105 81 98 81H12Q5 81 5 74V24Q5 16 12 16Z" fill={LILAC} /><path d="M5 32H105V64H5Z" fill="#eee8fa" /><circle cx="55" cy="48" r="23" fill={CREAM} /><circle cx="55" cy="48" r="14" fill={BLUE} /><path d="M47 44q3-6 9-6" stroke="#fff" strokeWidth="3" /><path d="M84 23H96" strokeWidth="5" />
    </>
  ))],
  headphones: ['Headphones', 'Cosy', 92, 88, SQ, ink(BLUE_E, (
    <><path d="M14 62V50A36 36 0 0 1 86 50V62" strokeWidth="6" /><rect x="6" y="54" width="20" height="36" rx="9" fill={BLUE} /><rect x="74" y="54" width="20" height="36" rx="9" fill={BLUE} /></>
  ))],
  record: ['Record', 'Cosy', 92, 92, SQ, (
    <><circle cx="50" cy="50" r="46" fill="#5b5b80" stroke="#474767" strokeWidth="2" /><g fill="none" stroke="#8d8db0" strokeWidth="1.2"><circle cx="50" cy="50" r="38" /><circle cx="50" cy="50" r="31" /><circle cx="50" cy="50" r="24" /></g><circle cx="50" cy="50" r="17" fill={BLUSH} /><circle cx="50" cy="50" r="4" fill={CREAM} /></>
  )],
  window: ['Window', 'Cosy', 84, 104, '0 0 90 112', ink(KRAFT_E, (
    <><path d="M9 100V44A36 36 0 0 1 81 44V100Z" fill="#dfe9f9" /><path d="M9 76Q28 60 45 74T81 68V100H9Z" fill={SAGE} stroke="none" /><circle cx="60" cy="42" r="9" fill={BUTTER} stroke="none" /><path d="M9 100V44A36 36 0 0 1 81 44V100ZM45 8V100M9 54H81" strokeWidth="4" /><path d="M3 100H87V108H3Z" fill={KRAFT} /></>
  ))],
  lamp: ['Bedside lamp', 'Cosy', 78, 96, '0 0 84 104', ink(PEACH_E, (
    <><path d="M26 8H58L76 52H8Z" fill={BUTTER} /><path d="M42 52V88" strokeWidth="5" /><path d="M20 98C20 86 64 86 64 98Z" fill={PEACH} /><path d="M60 52V68" /><circle cx="60" cy="71" r="3" fill={PEACH} /></>
  ))],
  bath: ['Bubble bath', 'Cosy', 104, 84, '0 0 116 94', ink(BLUE_E, (
    <><path d="M96 48V16Q96 6 86 6T76 16" strokeWidth="4" /><g fill="#eef3fb"><circle cx="24" cy="38" r="11" /><circle cx="42" cy="32" r="14" /><circle cx="62" cy="36" r="12" /><circle cx="78" cy="40" r="8" /></g><path d="M5 46H111C110 70 98 82 84 82H32C18 82 6 70 5 46Z" fill={BLUSH} stroke={BLUSH_E} /><path d="M28 82 24 91M88 82l4 9" stroke={BLUSH_E} strokeWidth="5" /></>
  ))],

  // Busy days
  pencil: ['Pencil', 'Doing', 110, 36, '0 0 130 42', ink(BUTTER_E, (
    <><path d="M26 6H106V36H26Z" fill={BUTTER} /><path d="M26 16H106M26 26H106" strokeWidth="1.400" /><path d="M26 6 4 21 26 36Z" fill={PEACH} /><path d="M12 15.500 4 21l8 5.500Z" fill="#474767" stroke="#474767" /><path d="M106 6H114V36H106Z" fill="#dcdce8" /><path d="M114 6Q127 8 127 21T114 36Z" fill={BLUSH} stroke={BLUSH_E} /></>
  ))],
  laptop: ['Laptop', 'Doing', 110, 76, '0 0 124 86', ink(LILAC_E, (
    <><rect x="20" y="5" width="84" height="58" rx="6" fill={LILAC} /><rect x="27" y="12" width="70" height="44" rx="2" fill={CREAM} /><path d="M62 46C48 36 45 29 49 24 53 19 60 21 62 27 64 21 71 19 75 24 79 29 76 36 62 46Z" fill={BLUSH} stroke={BLUSH_E} /><path d="M4 68H120L112 80H12Z" fill="#e6ddf7" /></>
  ))],
  dumbbell: ['Dumbbell', 'Doing', 104, 52, '0 0 120 60', ink(BLUE_E, (
    <><path d="M34 24H86V36H34Z" fill="#dcdce8" /><rect x="20" y="6" width="16" height="48" rx="6" fill={BLUE} /><rect x="84" y="6" width="16" height="48" rx="6" fill={BLUE} /><rect x="6" y="15" width="14" height="30" rx="5" fill={BLUE} /><rect x="100" y="15" width="14" height="30" rx="5" fill={BLUE} /></>
  ))],
  water: ['Glass of water', 'Doing', 60, 88, '0 0 66 96', ink(BLUE_E, (
    <><path d="M6 6H60L52 90H14Z" fill="#f4f8fe" /><path d="M9 34Q22 28 33 34T57 34L52 90H14Z" fill={BLUE} stroke="none" /><path d="M6 6H60L52 90H14Z" /><path d="M20 46l2 28" stroke="#fff" strokeWidth="4" /></>
  ))],
  checklist: ['Checklist', 'Doing', 76, 96, '0 0 84 106', ink(SAGE_E, (
    <><rect x="5" y="12" width="74" height="90" rx="7" fill={SAGE} /><path d="M14 24H70V94H14Z" fill={CREAM} /><rect x="27" y="4" width="30" height="16" rx="5" fill={BUTTER} stroke={BUTTER_E} /><path d="M21 40l4 4 7-8M21 58l4 4 7-8M21 76l4 4 7-8M40 41H62M40 59H62M40 77H56" /></>
  ))],
  bag: ['Shopping bag', 'Doing', 80, 94, '0 0 86 102', ink(BLUSH_E, (
    <><path d="M28 40V24A15 15 0 0 1 58 24V40" strokeWidth="3" /><path d="M10 32H76L82 96H4Z" fill={BLUSH} /><path d="M43 80C28 69 25 61 29 56 33 50 41 53 43 59 45 53 53 50 57 56 61 61 58 69 43 80Z" fill={CREAM} /></>
  ))],
  suitcase: ['Suitcase', 'Doing', 92, 86, '0 0 100 94', ink(TEAL_E, (
    <><path d="M36 22V10H64V22" strokeWidth="4" /><rect x="5" y="22" width="90" height="64" rx="9" fill={TEAL} /><path d="M24 22V86M76 22V86" strokeWidth="5" /><path d="M50 66C40 59 38 53 41 49 44 45 49 47 50 51 51 47 56 45 59 49 62 53 60 59 50 66Z" fill={BLUSH} stroke={BLUSH_E} /></>
  ))],
  plane: ['Paper plane', 'Doing', 96, 78, '0 0 110 90', ink(BLUE_E, (
    <><path d="M6 44 104 6 74 82 46 58Z" fill="#e3ecfa" /><path d="M104 6 46 58 48 84 58 68" fill={BLUE} /><path d="M4 78Q16 88 28 76" strokeDasharray="2 7" strokeWidth="3" /></>
  ))],

  // Celebrations and friends
  gift: ['Gift', 'Happy', 82, 90, '0 0 90 98', ink(LILAC_E, (
    <><path d="M12 44H78V94H12Z" fill={LILAC} /><path d="M5 28H85V46H5Z" fill="#dcd0f2" /><path d="M37 28H53V94H37Z" fill={BUTTER} stroke={BUTTER_E} /><path d="M45 28C30 30 18 24 20 12 26 2 40 10 45 28ZM45 28C60 30 72 24 70 12 64 2 50 10 45 28Z" fill={BUTTER} stroke={BUTTER_E} /></>
  ))],
  'balloon-blush': ['Blush balloon', 'Happy', 68, 106, '0 0 80 126', balloon(BLUSH, BLUSH_E)],
  'balloon-blue': ['Blue balloon', 'Happy', 68, 106, '0 0 80 126', balloon(BLUE, BLUE_E)],
  bunting: ['Bunting', 'Happy', 160, 52, '0 0 200 64', ink('#474767', (
    <><path d="M3 8Q100 34 197 8" />{[[16, 12, BLUSH], [50, 18, BUTTER], [84, 21, SAGE], [118, 20, BLUE], [152, 15, LILAC]].map(([x, y, c]) => <path key={x} d={`M${x} ${y}h28l-14 34Z`} fill={c} />)}</>
  ), 1.6)],
  trophy: ['Trophy', 'Happy', 84, 92, '0 0 92 100', ink(BUTTER_E, (
    <><path d="M22 16H6C6 38 16 46 28 46M70 16H86C86 38 76 46 64 46" strokeWidth="5" /><path d="M22 6H70C70 38 62 58 46 60 30 58 22 38 22 6Z" fill={BUTTER} /><path d="M46 60V78M28 94C28 82 64 82 64 94Z" fill={BUTTER} strokeWidth="3" /><path d="M46 18l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1Z" fill={CREAM} /></>
  ))],
  cat: ['Sleeping cat', 'Happy', 108, 70, '0 0 124 80', ink(KRAFT_E, (
    <><path d="M28 74C8 72 2 50 14 36L12 14 28 24H40L54 14 54 32C80 18 114 26 116 54 117 72 100 76 84 74Z" fill="#f2dcc2" /><path d="M116 54C118 78 76 78 62 68" strokeWidth="6" stroke="#dcb98f" /><path d="M20 46q5 5 10 0M38 46q5 5 10 0M32 54h4l-2 3Z" /><path d="M74 28l4 12M90 29l2 12" strokeWidth="4" stroke="#dcb98f" /></>
  ))],
  bunny: ['Bunny', 'Happy', 76, 100, '0 0 84 110', ink(LILAC_E, (
    <><path d="M26 48C12 30 14 6 24 4 36 6 38 28 38 42M58 48C72 30 70 6 60 4 48 6 46 28 46 42" fill={CREAM} /><path d="M24 14q4 12 7 24M60 14q-4 12-7 24" stroke={BLUSH} strokeWidth="5" /><ellipse cx="42" cy="72" rx="34" ry="33" fill={CREAM} /><path d="M30 68v3M54 68v3M39 78h6l-3 4ZM42 82q-5 7-10 3M42 82q5 7 10 3" /><g fill={BLUSH} stroke="none" opacity=".8"><circle cx="22" cy="79" r="6" /><circle cx="62" cy="79" r="6" /></g></>
  ))],
  bee: ['Bee', 'Happy', 84, 70, '0 0 100 84', ink('#6a5a3a', (
    <><ellipse cx="44" cy="24" rx="14" ry="21" fill="#e9f1fc" stroke={BLUE_E} transform="rotate(-24 44 24)" /><ellipse cx="64" cy="24" rx="12" ry="19" fill="#e9f1fc" stroke={BLUE_E} transform="rotate(20 64 24)" /><ellipse cx="52" cy="56" rx="35" ry="22" fill="#f8e08e" /><path d="M42 36v40M58 35v42M73 40v32" strokeWidth="6" /><path d="M26 52v3M20 36Q12 26 6 30M87 56l10 2" /></>
  ))],
  'heart-lilac': ['Lilac heart', 'Happy', 70, 63, '0 0 100 90', ink(LILAC_E, <><path d="M50 84C14 58 4 40 9 23 15 4 41 3 50 24 59 3 85 4 91 23 96 40 86 58 50 84Z" fill={LILAC} /><path d="M20 34C19 23 26 17 34 18" stroke="#fff" strokeWidth="5" /></>)],
};
