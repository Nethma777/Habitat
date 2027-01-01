import { useState } from 'react';
import { useIsPhone } from '../editor/useIsPhone.js';
import { amountWords, daysBetween, formatDay } from '../tracking/tracking.js';
import { bestNumber, daysOf, periodTitle } from './progress.js';

const HEIGHT = 220;
const ROOM = { left: 52, right: 18, top: 26, bottom: 28 };

// A round step, so that two steps reach past the highest number.
function roundStep(highest, isTime) {
  const half = Math.max(highest / 2, 1);
  if (isTime) return [15, 30, 60, 120, 180, 240, 300, 360, 480, 600, 720].find((step) => step >= half) ?? Math.ceil(half / 60) * 60;
  const size = 10 ** Math.floor(Math.log10(half));
  return [1, 2, 3, 4, 5, 6, 8, 10].map((n) => n * size).find((step) => step >= half);
}

// How a number habit went. Days without a number leave a gap, because nothing logged is not zero.
export default function LineChart({ habit, entries = {}, period, from, to, today }) {
  const isPhone = useIsPhone();
  const [pointed, setPointed] = useState(null);
  const last = to < today ? to : today;
  const points = daysOf(from, last).filter((day) => entries[day]).map((day) => ({ day, value: entries[day].value }));
  const best = bestNumber(habit, entries, from, last);
  if (!best) return <p>No numbers yet for {habit.name}. They draw a line here once you log some.</p>;

  const width = isPhone ? 340 : period === 'month' ? 480 : 860; // close to its real size, so the words keep theirs
  const step = roundStep(Math.max(habit.target ?? 0, ...points.map((p) => p.value)), habit.unit === 'minutes');
  const x = (day) => ROOM.left + (daysBetween(from, day) / daysBetween(from, to)) * (width - ROOM.left - ROOM.right);
  const y = (value) => HEIGHT - ROOM.bottom - (value / (step * 2)) * (HEIGHT - ROOM.top - ROOM.bottom);
  const short = (value) => (habit.unit === 'minutes' ? amountWords(habit, value) : value.toLocaleString('en-GB'));
  const line = points.map(({ day, value }, i) => `${i && daysBetween(points[i - 1].day, day) === 1 ? 'L' : 'M'}${x(day).toFixed(1)} ${y(value).toFixed(1)}`).join('');
  const marks = daysOf(from, to).filter((day) => (period === 'year' ? day.endsWith('-01') && (!isPhone || Number(day.slice(5, 7)) % 2) : period === 'week' || Number(day.slice(8)) % 7 === 1));
  const markName = (day) => (period === 'year' ? formatDay(day).slice(2, 5) : Number(day.slice(8)));
  const shownPoint = points.find((p) => p.day === pointed) ?? best;
  const point = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * width;
    setPointed(points.reduce((near, p) => (Math.abs(x(p.day) - at) < Math.abs(x(near.day) - at) ? p : near)).day);
  };
  const say = ({ day, value }) => `${formatDay(day)}, ${amountWords(habit, value)}`;
  const target = habit.target === null ? '' : ` Target: ${amountWords(habit, habit.target)}.`;
  return (
    <figure className={`line-chart petal-${habit.color}`}>
      <figcaption>{shownPoint === best ? 'Best day: ' : ''}{say(shownPoint)}</figcaption>
      <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={`${habit.name}, ${periodTitle(period, from)}. Best day: ${say(best)}.${target}`} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setPointed(null)}>
        {[0, step, step * 2].map((value) => (
          <g key={value}><path className="chart-grid" d={`M${ROOM.left} ${y(value)}H${width - ROOM.right}`} /><text x={ROOM.left - 8} y={y(value) + 4} textAnchor="end">{short(value)}</text></g>
        ))}
        {marks.map((day) => <text key={day} x={x(day)} y={HEIGHT - 8} textAnchor="middle">{markName(day)}</text>)}
        {habit.target !== null && <path className="chart-target" d={`M${ROOM.left} ${y(habit.target)}H${width - ROOM.right}`} />}
        {pointed && <path className="chart-pointer" d={`M${x(pointed)} ${ROOM.top}V${HEIGHT - ROOM.bottom}`} />}
        <path className="chart-line" d={line} />
        {points.map((p) => <circle key={p.day} className="chart-point" cx={x(p.day)} cy={y(p.value)} r={points.length > 40 ? 2.2 : 4} />)}
        <circle className="chart-best" cx={x(best.day)} cy={y(best.value)} r="7" />
        {pointed && <circle className="chart-point" cx={x(pointed)} cy={y(shownPoint.value)} r="6" />}
      </svg>
      <p className="map-legend">
        <span><i className="key-best" aria-hidden="true" />Best day</span>
        {habit.target !== null && <span><i className="key-target" aria-hidden="true" />Target, {amountWords(habit, habit.target)}</span>}
      </p>
    </figure>
  );
}
