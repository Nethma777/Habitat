import { daysOf } from '../progress/progress.js';
import { createSampleTracking } from '../tracking/tracking.js';

const MOODS = ['good', 'great', 'good', 'okay', 'great', 'good', 'hard'];
const scatter = (i, seed) => { const roll = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return roll - Math.floor(roll); };

// A made-up full year, so the preview of a heat map shows what it will become.
export function sampleYear(year) {
  const days = daysOf(`${year}-01-01`, `${year}-12-31`);
  const { habits } = createSampleTracking(days.at(-1));
  return {
    habits,
    entries: Object.fromEntries(habits.map(({ id }, h) => [id, Object.fromEntries(days.filter((_, i) => scatter(i, h) < 0.5 + i / 800).map((day) => [day, { value: 1, note: '' }]))])),
    moods: Object.fromEntries(days.filter((_, i) => scatter(i, 9) < 0.9).map((day, i) => [day, { mood: MOODS[Math.floor(scatter(i, 7) * MOODS.length)], note: '' }])),
    goals: [],
  };
}
