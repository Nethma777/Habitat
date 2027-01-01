// The rules behind heat maps and recaps. Everything here is worked out from the records each time, and never stored.
import { addDays, amountWords, formatDay, formatMonth } from '../tracking/tracking.js';

export const PERIODS = { week: 'Week', month: 'Month', year: 'Year' };
export const MOOD_NAMES = { great: 'Great', good: 'Good', okay: 'Okay', hard: 'Hard' };
const toUtc = (day) => new Date(`${day}T00:00:00Z`);
const toDay = (date) => date.toISOString().slice(0, 10);

// The first and last day of the week, month or year around a day.
export function periodOf(period, day, weekStart) {
  const [year, month] = day.split('-').map(Number);
  if (period === 'year') return [`${year}-01-01`, `${year}-12-31`];
  if (period === 'month') return [toDay(new Date(Date.UTC(year, month - 1, 1))), toDay(new Date(Date.UTC(year, month, 0)))];
  const back = (toUtc(day).getUTCDay() - (weekStart === 'sunday' ? 0 : 1) + 7) % 7;
  return [addDays(day, -back), addDays(day, 6 - back)];
}
export function daysOf(from, to) {
  const days = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}
export function periodTitle(period, from) {
  if (period === 'year') return from.slice(0, 4);
  if (period === 'month') return `${formatMonth(from)} ${from.slice(0, 4)}`;
  const to = addDays(from, 6);
  return from.slice(0, 7) === to.slice(0, 7) ? `${Number(from.slice(8))} to ${formatDay(to)}` : `${formatDay(from)} to ${formatDay(to)}`;
}
// The last finished year, month and week, without those already offered.
export function finishedBefore(today, seen, weekStart) {
  return ['year', 'month', 'week'].map((period) => {
    const [from, to] = periodOf(period, addDays(periodOf(period, today, weekStart)[0], -1), weekStart);
    return { period, from, to };
  }).filter(({ to }) => to >= seen);
}

// Rule C-2: how strong a day's colour is, from 0 to 3. Level 3 means the habit was done. The server has the same rule.
export function levelOf({ type, direction, target }, value, previous) {
  if (value === undefined || value === null) return 0;
  if (type === 'check') return value ? 3 : 0;
  const up = direction === 'up';
  if (up && value === 0) return 0;
  if (target === null) {
    if (previous === undefined || previous === null || previous === value) return 2;
    return value > previous === up ? 3 : 1;
  }
  if (up) return value >= target ? 3 : value >= target / 2 ? 2 : 1;
  if (value <= target) return 3;
  return target > 0 && value <= target * 1.25 ? 2 : 1;
}

const loggedDays = (entries = {}, from, to) => Object.keys(entries).filter((day) => day >= from && day <= to).sort();

// The level of each logged day. `before` is the last number from before the period.
export function levelsOf(habit, entries, before, from, to) {
  const levels = {};
  let previous = before;
  for (const day of loggedDays(entries, from, to)) {
    const { value } = entries[day];
    levels[day] = levelOf(habit, value, previous);
    previous = value;
  }
  return levels;
}
const levelsIn = (tracking, habit, from, to) =>
  levelsOf(habit, tracking.entries[habit.id], tracking.lastBefore?.(habit, from) ?? null, from, to);

// Rule C-3: how many of the habits a person had on a day were done.
export function allLevels(tracking, from, to) {
  const each = tracking.habits.map((habit) => ({ habit, levels: levelsIn(tracking, habit, from, to) }));
  const result = { levels: {}, done: {}, active: {} };
  for (const day of daysOf(from, to)) {
    const active = each.filter(({ habit, levels }) =>
      levels[day] !== undefined || ((habit.startDate ?? '') <= day && (!habit.archivedOn || day <= habit.archivedOn)));
    const done = active.filter(({ levels }) => levels[day] === 3).length;
    result.done[day] = done;
    result.active[day] = active.length;
    result.levels[day] = done === 0 ? 0 : done === active.length ? 3 : done / active.length >= 0.5 ? 2 : 1;
  }
  return result;
}

// Gives a function that says what a day looks like on a map of all habits, one habit or mood.
export function readable(tracking, show, from, to) {
  if (show === 'mood') {
    return (day) => {
      const mood = tracking.moods?.[day]?.mood;
      return { mood, level: 0, words: MOOD_NAMES[mood] ?? 'No mood chosen' };
    };
  }
  const habit = tracking.habits.find(({ id }) => String(id) === show);
  if (habit) {
    const levels = levelsIn(tracking, habit, from, to);
    return (day) => {
      const entry = tracking.entries[habit.id]?.[day];
      const words = !entry ? 'Nothing logged' : habit.type === 'amount' ? amountWords(habit, entry.value) : entry.value ? 'Done' : 'Not done';
      return { level: levels[day] ?? 0, words };
    };
  }
  const { levels, done, active } = allLevels(tracking, from, to);
  return (day) => ({ level: levels[day], words: active[day] ? `${done[day]} of ${active[day]} habit${active[day] === 1 ? '' : 's'} done` : 'No habits yet' });
}

// Rule C-5 for one number habit: the highest or lowest number, and the latest day when two are the same.
export function bestNumber(habit, entries, from, to) {
  let best = null;
  for (const day of loggedDays(entries, from, to)) {
    const { value } = entries[day];
    if (!best || (habit.direction === 'up' ? value >= best.value : value <= best.value)) best = { day, value };
  }
  return best;
}

export function summarize(tracking, from, to) {
  const inside = (day) => day >= from && day <= to;
  const active = new Set();
  const counts = {};
  const habits = tracking.habits.map((habit) => {
    const levels = levelsIn(tracking, habit, from, to);
    for (const [day, level] of Object.entries(levels)) {
      if (habit.type === 'amount' || level) active.add(day);
      if (level === 3) counts[day] = (counts[day] ?? 0) + 1;
    }
    return {
      habit,
      done: Object.values(levels).filter((level) => level === 3).length,
      best: habit.type === 'amount' ? bestNumber(habit, tracking.entries[habit.id], from, to) : null,
      isUsed: Object.keys(levels).length > 0,
    };
  }).filter((item) => item.isUsed);
  let best = null;
  for (const day of Object.keys(counts).sort()) if (!best || counts[day] >= best.count) best = { day, count: counts[day] };
  const moods = { great: 0, good: 0, okay: 0, hard: 0 };
  for (const [day, { mood }] of Object.entries(tracking.moods ?? {})) if (inside(day)) moods[mood] += 1;
  const goals = tracking.goals.filter((goal) => goal.isDone && inside(goal.start) && inside(goal.end));
  const hasData = active.size > 0 || goals.length > 0 || Object.values(moods).some(Boolean);
  return { activeDays: active.size, best, moods, goals, habits, hasData };
}

// A kind sentence about the period before. A lower number is only told, never judged.
export function comparePeriods(period, now, before, beforeFrom) {
  if (!before.hasData) return null;
  const name = { week: 'the week before', month: `in ${formatMonth(beforeFrom)}`, year: `in ${beforeFrom.slice(0, 4)}` }[period];
  const more = now.activeDays - before.activeDays;
  if (more > 0) return `That's ${more} day${more === 1 ? '' : 's'} more than ${name}.`;
  if (more === 0) return `The same as ${name}.`;
  return `${name[0].toUpperCase()}${name.slice(1)} it was ${before.activeDays}. Every ${period} has its own pace.`;
}
