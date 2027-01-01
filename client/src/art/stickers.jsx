import { memo } from 'react';
import { MORE_STICKERS } from './moreStickers.jsx';
import { PIECES } from './pieces.jsx';
import { svg } from './svg.jsx';

// Original artwork drawn for Habitat.
function flower({ petal, shade, edge }) {
  return function Flower() {
    return svg('0 0 120 120', [0, 72, 144, 216, 288].map((turn) => (
      <g key={turn} transform={`rotate(${turn} 60 60)`}>
        <path d="M60 60C38 48 34 22 50 9q10-7 20 0C86 22 82 48 60 60Z" fill={petal} stroke={edge} strokeWidth="1.4" />
        <path d="M60 58C50 46 50 32 60 22 70 32 70 46 60 58Z" fill={shade} opacity=".6" />
        <path d="M60 52V24M60 44l-6-9M60 44l6-9" fill="none" stroke={edge} strokeWidth=".9" opacity=".6" />
      </g>
    )).concat(
      <g key="centre">
        <circle cx="60" cy="60" r="10" fill="#f6e7b4" stroke="#c9ab55" strokeWidth="1.4" />
        {[0, 60, 120, 180, 240, 300].map((turn) => (
          <circle key={turn} cx="60" cy="54" r="1.5" fill="#b8953b" transform={`rotate(${turn} 60 60)`} />
        ))}
      </g>,
    ));
  };
}

function leaves({ leaf, shade, edge }) {
  return function Leaves() {
    return svg('0 0 100 150', (
      <g stroke={edge} strokeWidth="1.4" strokeLinecap="round">
        <path d="M50 147C46 108 56 66 50 14" fill="none" strokeWidth="2" />
        {[126, 103, 80, 58].map((y, i) => {
          const size = 1 - i * 0.13;
          return [1, -1].map((side) => (
            <g key={`${y}${side}`} transform={`translate(50 ${y}) scale(${side * size} ${size})`}>
              <path d="M0 0C10-25 28-31 44-31 42-12 24 1 0 0Z" fill={leaf} />
              <path d="M0 0C15-5 30-16 44-31 42-12 24 1 0 0Z" fill={shade} stroke="none" opacity=".65" />
              <path d="M0 0C15-5 27-14 35-23" fill="none" strokeWidth=".9" />
            </g>
          ));
        })}
        <path d="M50 38C40 26 42 12 50 3 58 12 60 26 50 38Z" fill={leaf} />
      </g>
    ));
  };
}

const Star = () => svg('0 0 100 100', (
  <path d="M50 5Q55 44 95 50 55 56 50 95 45 56 5 50 45 44 50 5Z" fill="#f6e7b4" stroke="#b8953b" strokeWidth="2" strokeLinejoin="round" />
));

const Heart = () => svg('0 0 100 90', (
  <>
    <path d="M50 84C14 58 4 40 9 23 15 4 41 3 50 24 59 3 85 4 91 23 96 40 86 58 50 84Z" fill="#f2bccb" stroke="#c26a82" strokeWidth="2" />
    <path d="M20 34C19 23 26 17 34 18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8" />
  </>
));

const Moon = () => svg('0 0 100 100', (
  <>
    <path d="M66 8A44 44 0 1 0 92 68 37 37 0 0 1 66 8Z" fill="#cfdcf3" stroke="#5f82c4" strokeWidth="2" />
    <circle cx="35" cy="42" r="5" fill="#a8c1ea" /><circle cx="46" cy="70" r="7" fill="#a8c1ea" /><circle cx="27" cy="62" r="3" fill="#a8c1ea" />
  </>
));

const Bow = () => svg('0 0 120 100', (
  <g fill="#f2bccb" stroke="#c26a82" strokeWidth="2" strokeLinejoin="round">
    <path d="M55 46C44 62 36 78 24 94l14-3 7 7C54 82 59 66 63 50Z" />
    <path d="M65 46c11 16 19 32 31 48l-14-3-7 7C66 82 61 66 57 50Z" />
    <path d="M58 42C42 10 12 2 7 18 2 36 4 56 12 63 26 72 46 60 58 42Z" />
    <path d="M62 42C78 10 108 2 113 18c5 18 3 38-5 45-14 9-34-3-46-21Z" />
    <path d="M54 41C40 36 28 34 18 37M66 41c14-5 26-7 36-4" fill="none" strokeWidth="1.3" />
    <rect x="50" y="31" width="20" height="23" rx="7" fill="#f9dfe6" />
  </g>
));

const Cup = () => svg('0 0 120 110', (
  <>
    <path d="M42 30C35 20 49 16 42 5M62 30C55 20 69 16 62 5" fill="none" stroke="#8a72c0" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M88 50C118 42 114 82 82 78" fill="none" stroke="#5f82c4" strokeWidth="6" />
    <path d="M16 40H90C90 74 80 92 68 96H38C26 92 16 74 16 40Z" fill="#cfdcf3" stroke="#5f82c4" strokeWidth="2" />
    <ellipse cx="53" cy="40" rx="37" ry="7" fill="#b79a86" stroke="#5f82c4" strokeWidth="2" />
    <path d="M53 84C41 75 38 70 40 64c2-6 11-6 13 1 2-7 11-7 13-1 2 6-1 11-13 20Z" fill="#f2bccb" />
    <path d="M10 101H96" stroke="#5f82c4" strokeWidth="4" strokeLinecap="round" />
  </>
));

const Book = () => svg('0 0 130 90', (
  <g stroke="#8a72c0" strokeWidth="2" strokeLinejoin="round">
    <path d="M5 16 65 26l60-10v62L65 86 5 78Z" fill="#c6b6e8" />
    <path d="M65 24C48 8 28 7 12 11V70c17-4 36-3 53 11 17-14 36-15 53-11V11C102 7 82 8 65 24Z" fill="#fffdf8" />
    <path d="M65 24V81M23 25c11-2 22 0 32 6M23 38c11-2 22 0 32 6M23 51c11-2 22 0 32 6M107 25c-11-2-22 0-32 6M107 38c-11-2-22 0-32 6" fill="none" strokeWidth="1.3" />
    <path d="M96 8v34l6-6 6 6V9Z" fill="#f2bccb" stroke="#c26a82" strokeWidth="1.3" />
  </g>
));

const Butterfly = () => svg('0 0 120 100', (
  <>
    {[1, -1].map((side) => (
      <g key={side} transform={`translate(60 0) scale(${side} 1)`} stroke="#8a72c0" strokeWidth="1.8">
        <path d="M2 46C12 12 40 2 54 11 60 32 44 54 2 52Z" fill="#c6b6e8" />
        <path d="M2 54C26 50 46 60 44 78 36 96 12 88 2 60Z" fill="#a8c1ea" />
        <path d="M12 42C22 22 36 16 46 19 47 32 34 44 12 42Z" fill="#e6ddf7" stroke="none" />
        <circle cx="31" cy="73" r="5" fill="#f6e7b4" strokeWidth="1" />
        <path d="M1 32C4 20 10 14 16 12" fill="none" strokeLinecap="round" />
      </g>
    ))}
    <path d="M60 30c5 12 5 34 0 46-5-12-5-34 0-46Z" fill="#6f5aa5" />
  </>
));

function tape(base, pattern) {
  return function Tape() {
    return svg('0 0 180 50', (
      <g opacity=".9">
        <path d="M6 1H174L180 9 174 17 180 25 174 33 180 41 174 49H6L0 41 6 33 0 25 6 17 0 9Z" fill={base} />
        {pattern}
      </g>
    ));
  };
}

const gingham = (
  <g fill="#fff" opacity=".5">
    {[12, 36, 60, 84, 108, 132, 156].map((x) => <rect key={x} x={x} y="1" width="12" height="48" />)}
    <rect x="6" y="7" width="168" height="10" /><rect x="6" y="29" width="168" height="10" />
  </g>
);
const dots = (
  <g fill="#fff" opacity=".8">
    {[16, 40, 64, 88, 112, 136, 160].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 35 : 15} r="5" />)}
  </g>
);
const sprigs = (
  <g fill="none" stroke="#6b8c56" strokeWidth="2" strokeLinecap="round">
    {[22, 62, 102, 142].map((x) => <path key={x} d={`M${x} 38q8-12 16-26m-11 18-9-4m13-3 9 1m-5-8-7-5`} />)}
  </g>
);

const stripes = (
  <g stroke="#fff" strokeWidth="9" opacity=".65">
    {[0, 26, 52, 78, 104, 130, 156].map((x) => <path key={x} d={`M${x + 6} 49 ${x + 24} 1`} />)}
  </g>
);
const lines = <path d="M6 9H174M6 17H174M6 33H174M6 41H174" stroke="#fff" strokeWidth="2.500" opacity=".8" />;
const hearts = (
  <g fill="#fff" opacity=".85">
    {[18, 46, 74, 102, 130, 158].map((x, i) => <path key={x} transform={`translate(${x} ${i % 2 ? 30 : 18})`} d="M0 8C-12-1-8-9-4-9-1-9 0-6 0-4 0-6 1-9 4-9 8-9 12-1 0 8Z" />)}
  </g>
);
const stars = (
  <g fill="#fff" opacity=".9">
    {[18, 42, 66, 90, 114, 138, 162].map((x, i) => <path key={x} transform={`translate(${x} ${i % 2 ? 34 : 16})`} d="M0-8Q1-1 8 0 1 1 0 8-1 1-8 0-1-1 0-8Z" />)}
  </g>
);
const blooms = (
  <g>
    {[20, 54, 88, 122, 156].map((x, i) => (
      <g key={x} transform={`translate(${x} ${i % 2 ? 31 : 20})`}>
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-6" rx="4" ry="6" fill="#fff" opacity=".9" transform={`rotate(${a})`} />)}
        <circle r="3" fill="#e9c862" />
      </g>
    ))}
  </g>
);

const art = (kind) => ([name, group, width, height, viewBox, drawing]) =>
  ({ name, kind, group, width, height, Picture: memo(() => svg(viewBox, drawing)) });
const all = (list, kind) => Object.fromEntries(Object.entries(list).map(([id, entry]) => [id, art(kind)(entry)]));
const sticker = (name, group, width, height, Picture) => ({ name, kind: 'sticker', group, width, height, Picture: memo(Picture) });
const strip = (name, base, pattern) => ({ name, kind: 'tape', group: 'Tape', width: 180, height: 50, Picture: memo(tape(base, pattern)) });

// Every drawn thing a person can place, by id. Saved pages refer to these ids, so never rename one.
export const ART = {
  'flower-blue': sticker('Blue flower', 'Nature', 110, 110, flower({ petal: '#a8c1ea', shade: '#8caade', edge: '#5f82c4' })),
  'flower-lilac': sticker('Lilac flower', 'Nature', 110, 110, flower({ petal: '#cfc1ee', shade: '#b19ddd', edge: '#8a72c0' })),
  'flower-blush': sticker('Blush flower', 'Nature', 110, 110, flower({ petal: '#f6cdd8', shade: '#eba9bc', edge: '#c26a82' })),
  'leaf-sage': sticker('Sage leaves', 'Nature', 90, 135, leaves({ leaf: '#c8dabb', shade: '#a5c192', edge: '#6b8c56' })),
  'leaf-teal': sticker('Teal leaves', 'Nature', 90, 135, leaves({ leaf: '#c3e0df', shade: '#98c5c4', edge: '#4f8f8d' })),
  butterfly: sticker('Butterfly', 'Nature', 110, 92, Butterfly),
  star: sticker('Star', 'Sky', 60, 60, Star),
  moon: sticker('Moon', 'Sky', 90, 90, Moon),
  cup: sticker('Cup', 'Food', 110, 101, Cup),
  book: sticker('Book', 'Cosy', 130, 90, Book),
  heart: sticker('Heart', 'Happy', 70, 63, Heart),
  bow: sticker('Bow', 'Happy', 110, 92, Bow),
  ...all(MORE_STICKERS, 'sticker'),
  'tape-blue': strip('Blue gingham', '#a8c1ea', gingham),
  'tape-blush': strip('Blush dots', '#f3c5d2', dots),
  'tape-sage': strip('Sage sprigs', '#cfdfc3', sprigs),
  'tape-blush-gingham': strip('Blush gingham', '#f0b4c5', gingham),
  'tape-lilac-gingham': strip('Lilac gingham', '#c3b2e8', gingham),
  'tape-sage-gingham': strip('Sage gingham', '#b2cca1', gingham),
  'tape-blue-stripes': strip('Blue stripes', '#b5cbf0', stripes),
  'tape-butter-stripes': strip('Yellow stripes', '#f3df98', stripes),
  'tape-lilac-hearts': strip('Lilac hearts', '#cdbeee', hearts),
  'tape-blush-hearts': strip('Blush hearts', '#f3bccb', hearts),
  'tape-blue-stars': strip('Starry blue', '#93aadb', stars),
  'tape-teal-dots': strip('Teal dots', '#afd6d4', dots),
  'tape-teal-flowers': strip('Teal flowers', '#a5cfcd', blooms),
  'tape-peach-flowers': strip('Peach flowers', '#f6c9ab', blooms),
  'tape-kraft-lines': strip('Brown paper lines', '#d9bf9f', lines),
  'tape-butter': strip('Plain yellow', '#f6e7b4', null),
  ...all(PIECES, 'piece'),
};
