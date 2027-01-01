import { useMemo, useRef } from 'react';
import { MoodFace, MOODS } from '../today/Mood.jsx';
import { addDays, amountWords, formatDay, formatMonth, weekdayLetter } from '../tracking/tracking.js';
import { daysOf, MOOD_NAMES, readable } from './progress.js';

const MONTH_LETTERS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const colorOf = (tracking, show) => tracking.habits.find(({ id }) => String(id) === show)?.color ?? 'blue';

// For a narrow week, where there is no room for words: 6, or 7:45 for time.
const shortAmount = ({ unit }, value) => (unit === 'minutes' ? `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}` : value);

// The same day a month earlier or later. 31 May goes to 30 June.
function sameDay(day, months) {
  const [year, month, date] = day.split('-').map(Number);
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0));
  return `${last.toISOString().slice(0, 8)}${String(Math.min(date, last.getUTCDate())).padStart(2, '0')}`;
}

// The small face of a mood, for places too small for the whole flower.
const MoodMark = ({ mood }) => (
  <svg viewBox="-12 -12 24 24" aria-hidden="true" focusable="false"><path d={MOODS[mood].face} fill={mood === 'great' ? '#3a3350' : 'none'} stroke="#3a3350" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

function WeekMap({ tracking, show, from, to, today, selected, onSelect }) {
  const days = daysOf(from, to);
  const chosen = tracking.habits.filter(({ id }) => String(id) === show);
  const habits = chosen.length ? chosen : show === 'mood' ? [] : tracking.habits.filter((habit) => !habit.isArchived || days.some((day) => tracking.entries[habit.id]?.[day]));
  return (
    <div className="week-map">
      <table>
        <thead>
          <tr>
            <td />
            {days.map((day) => (
              <th key={day} scope="col" className={day === today ? 'is-today' : undefined}>
                {day > today ? <span>{weekdayLetter(day)}<br />{Number(day.slice(8))}</span> : (
                  <button type="button" aria-pressed={day === selected} onClick={() => onSelect(day)}>{weekdayLetter(day)}<br />{Number(day.slice(8))}<span className="sr-only"> {formatMonth(day)}, show this day</span></button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {habits.map((habit) => {
            const read = readable(tracking, String(habit.id), from, to);
            return (
              <tr key={habit.id} className={`petal-${habit.color}`}>
                <th scope="row">{habit.name}</th>
                {days.map((day) => {
                  if (day > today) return <td key={day}><span className="heat is-future" /></td>;
                  const { level, words } = read(day);
                  const entry = tracking.entries[habit.id]?.[day];
                  return (
                    <td key={day} title={`${formatDay(day)}: ${words}`} onClick={() => onSelect(day)}>
                      <span className="heat" data-level={level} aria-hidden="true" />
                      {habit.type === 'amount' && entry ? <small data-short={shortAmount(habit, entry.value)}>{amountWords(habit, entry.value)}</small> : <span className="sr-only">{words}</span>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
          {!chosen.length && (
            <tr>
              <th scope="row">Mood</th>
              {days.map((day) => {
                const mood = tracking.moods?.[day]?.mood;
                return <td key={day} onClick={day > today ? undefined : () => onSelect(day)}>{mood ? <><MoodFace mood={mood} /><small>{MOOD_NAMES[mood]}</small></> : day <= today && <span className="sr-only">No mood chosen</span>}</td>;
              })}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// A month is a calendar. A year is a row for each month, or a column for each month where there is less room.
function DayMap({ period, tracking, show, from, to, today, selected, onSelect }) {
  const map = useRef(null);
  const read = useMemo(() => readable(tracking, show, from, to), [tracking.habits, tracking.entries, tracking.moods, show, from, to]); // eslint-disable-line
  const days = daysOf(from, to);
  const last = to < today ? to : today;
  const isMonth = period === 'month';
  const entrance = selected && selected >= from && selected <= last ? selected : last; // the one day the Tab key stops at
  const walk = (event) => {
    const day = event.target.dataset?.day;
    const next = day && {
      ArrowLeft: () => addDays(day, -1), ArrowRight: () => addDays(day, 1), Home: () => from, End: () => last,
      ArrowUp: () => (isMonth ? addDays(day, -7) : sameDay(day, -1)), ArrowDown: () => (isMonth ? addDays(day, 7) : sameDay(day, 1)),
    }[event.key]?.();
    if (!next) return;
    event.preventDefault();
    if (next < from || next > last) return;
    onSelect(next);
    map.current.querySelector(`[data-day="${next}"]`)?.focus();
  };
  const column = (new Date(`${from}T00:00:00Z`).getUTCDay() - (tracking.weekStart === 'sunday' ? 0 : 1) + 7) % 7;
  return (
    <div className={`${period}-map petal-${colorOf(tracking, show)}`} ref={map} onKeyDown={walk} role="group" aria-label={show === 'mood' ? 'Mood map' : 'Heat map'}>
      {isMonth
        ? days.slice(0, 7).map((day, i) => <span key={day} className="map-label" aria-hidden="true">{weekdayLetter(addDays(from, i - column))}</span>)
        : MONTH_LETTERS.map((name, i) => <span key={name} className="map-label month-label" aria-hidden="true" style={{ '--m': i + 1 }}><span>{name}</span></span>)}
      {!isMonth && Array.from({ length: 31 }, (_, i) => <span key={i} className="map-label day-label" aria-hidden="true" style={{ '--d': i + 1 }}>{i + 1}</span>)}
      {days.map((day, i) => {
        const place = isMonth ? (i === 0 ? { gridColumnStart: column + 1 } : undefined) : { '--m': Number(day.slice(5, 7)), '--d': Number(day.slice(8)) };
        const number = isMonth && <span className="day-number">{Number(day.slice(8))}</span>;
        if (day > today) return <span key={day} className="heat is-future" style={place} aria-hidden="true">{number}</span>;
        const { level, mood, words } = read(day);
        return (
          <button
            type="button" key={day} className={`heat${day === today ? ' is-today' : ''}${mood ? ' has-mood' : ''}`} data-day={day} data-level={level}
            style={mood ? { ...place, '--mood': MOODS[mood].petal } : place}
            aria-label={`${formatDay(day)}: ${words}`} title={`${formatDay(day)}: ${words}`} aria-pressed={day === selected} tabIndex={day === entrance ? 0 : -1}
            onClick={() => onSelect(day)}
          >
            {number}
            {mood ? <MoodMark mood={mood} /> : isMonth && level > 0 && <span className="level-dots" aria-hidden="true">{'•'.repeat(level)}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Legend({ tracking, show }) {
  if (show === 'mood') {
    return (
      <p className="map-legend">
        {Object.entries(MOOD_NAMES).map(([mood, name]) => <span key={mood}><span className="heat has-mood" style={{ '--mood': MOODS[mood].petal }}><MoodMark mood={mood} /></span>{name}</span>)}
      </p>
    );
  }
  const isTick = tracking.habits.find(({ id }) => String(id) === show)?.type === 'check';
  return (
    <p className={`map-legend petal-${colorOf(tracking, show)}`}>
      <span>{isTick ? 'Not yet' : 'Less'}</span>
      {(isTick ? [0, 3] : [0, 1, 2, 3]).map((level) => <span key={level} className="heat" data-level={level} aria-hidden="true" />)}
      <span>{isTick ? 'Done' : 'More'}</span>
    </p>
  );
}

// `show` is 'all', 'mood' or the id of a habit as text.
export default function HeatMap(props) {
  const Map = props.period === 'week' ? WeekMap : DayMap;
  return (
    <div className="heat-map">
      <Map {...props} />
      <Legend {...props} />
    </div>
  );
}
