import DraftText from '../sections/DraftText.jsx';

// Each mood has its own colour and face, so the colour is never the only sign.
const around = [0, 60, 120, 180, 240, 300];
export const MOODS = {
  great: { name: 'Great', petal: '#f6d98a', edge: '#b8862b', face: 'M-8-3q2.500-4 5 0M3-3q2.500-4 5 0M-7 4Q0 13 7 4Z' },
  good: { name: 'Good', petal: '#bcd8ab', edge: '#5f8449', face: 'M-5.500-4v1.500M5.500-4v1.500M-6 4Q0 10 6 4' },
  okay: { name: 'Okay', petal: '#b3cbf0', edge: '#5478b8', face: 'M-5.500-4v1.500M5.500-4v1.500M-5 5.500H5' },
  hard: { name: 'Hard', petal: '#cfc0ec', edge: '#7c63b4', face: 'M-8-3q2.500 3 5 0M3-3q2.500 3 5 0M-5 7Q0 3 5 7' },
};
export function MoodFace({ mood }) {
  const { petal, edge, face } = MOODS[mood];
  return (
    <svg className="mood-face" viewBox="-30 -30 60 60" aria-hidden="true" focusable="false">
      {around.map((turn) => <circle key={turn} cy="-16" r="12" fill={petal} stroke={edge} strokeWidth="1.500" transform={`rotate(${turn})`} />)}
      <circle r="17" fill={petal} />
      <circle r="14" fill="#fffdf6" stroke={edge} strokeWidth="1.200" />
      <path d={face} fill={mood === 'great' ? edge : 'none'} stroke={edge} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Mood({ day, isToday, tracking }) {
  const chosen = tracking.moods[day];
  return (
    <section className="today-part today-mood" aria-labelledby="mood-title">
      <h2 id="mood-title">{isToday ? 'How was today?' : 'How was this day?'}</h2>
      <div className="moods">
        {Object.entries(MOODS).map(([mood, { name }]) => {
          const on = chosen?.mood === mood;
          return (
            <button type="button" key={mood} className="mood" aria-pressed={on} onClick={() => tracking.setMood(day, on ? null : mood)}>
              <MoodFace mood={mood} />
              {name}
            </button>
          );
        })}
      </div>
      {chosen && (
        <DraftText
          className="quiet-field"
          aria-label="A note about the day"
          placeholder="Add a few words, if you like"
          maxLength={500}
          value={chosen.note}
          onCommit={(text) => tracking.setMood(day, chosen.mood, text)}
        />
      )}
    </section>
  );
}
