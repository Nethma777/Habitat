// Watercolour and torn paper behind a Pastel bouquet page.
function tornEdge(y, seed) {
  let roll = seed;
  let path = `M0 130V${y}`;
  for (let x = 8; x <= 800; x += 8) {
    roll = (roll * 16807) % 2147483647;
    path += `L${x} ${(y + Math.sin(x / 95) * 14 + (roll % 10)).toFixed(1)}`;
  }
  return `${path}V130Z`;
}
const PAPER_EDGE = tornEdge(46, 7);
const COLOUR_EDGE = tornEdge(56, 11);

export function Wash({ className = '' }) {
  return (
    <svg className={`wash ${className}`} viewBox="0 0 400 260" aria-hidden="true" focusable="false">
      <filter id="watercolour" x="-30%" y="-30%" width="160%" height="160%">
        <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="4" seed="4" result="grain" />
        <feDisplacementMap in="SourceGraphic" in2="grain" scale="46" result="blot" />
        <feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="9" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.7 0 0 0 -.1" />
        <feComposite in="blot" operator="in" />
      </filter>
      <g filter="url(#watercolour)">
        <ellipse cx="200" cy="66" rx="138" ry="84" fill="var(--wash-a)" />
        <ellipse cx="335" cy="130" rx="112" ry="88" fill="var(--wash-b)" />
      </g>
    </svg>
  );
}

export function TornEdge() {
  return (
    <svg className="torn" viewBox="0 0 800 130" aria-hidden="true" focusable="false">
      <path d={PAPER_EDGE} fill="#fff" />
      <path d={COLOUR_EDGE} fill="var(--torn)" />
    </svg>
  );
}
