import { read } from '../journals/fields.js';
import { isDay } from './rules.js';

export const COLORS = ['blue', 'lilac', 'teal', 'blush', 'sage'];
const MOODS = ['great', 'good', 'okay', 'hard'];
const MOST = 100_000;

const isWords = (max) => (v) => typeof v === 'string' && v.trim() !== '' && v.length <= max;
const isCount = (v) => Number.isInteger(v) && v >= 0 && v <= MOST;
const orNone = (check) => (v) => v === null || check(v);
const isBoolean = (v) => typeof v === 'boolean';
const isId = (v) => Number.isInteger(v) && v > 0 && v < 2 ** 31;

const NOTE = [(v) => typeof v === 'string' && v.length <= 500, 'Use 500 characters or fewer.'];
const HABIT = {
  name: [isWords(60), 'Give it a name of up to 60 characters.'],
  color: [(v) => COLORS.includes(v), 'Choose a colour.'],
  unit: [orNone(isWords(20)), 'Use up to 20 characters, such as glasses or pages.'],
  direction: [orNone((v) => ['up', 'down'].includes(v)), 'Choose more or less.'],
  target: [orNone(isCount), 'Use a whole number, or leave it empty.'],
  suggestions: [isBoolean, 'Choose on or off.'],
};
export function readNewHabit(body) {
  const { value, fields } = read({ ...HABIT, type: [(v) => ['check', 'amount'].includes(v), 'Choose a tick or a number.'] }, body, true);
  if (value.type === 'amount' && !value.direction && !fields.direction) fields.direction = HABIT.direction[1];
  if (value.type === 'check') Object.assign(value, { unit: null, direction: null, target: null });
  return { value, fields };
}
export const readHabitChanges = (body) => read({ ...HABIT, isArchived: [isBoolean, 'Choose yes or no.'] }, body, false);

// A tick is 0 or 1. Everything else is a whole number.
export const readEntry = (body, type) =>
  read({ value: [(v) => isCount(v) && (type === 'amount' || v <= 1), 'Use a whole number of 0 or more.'], note: NOTE }, body, true);
export const readMood = (body) => read({ mood: [(v) => MOODS.includes(v), 'Choose how the day felt.'], note: NOTE }, body, true);

const GOAL = {
  title: [isWords(200), 'Write a goal of up to 200 characters.'],
  category: [isWords(40), 'Use up to 40 characters.'],
  habitId: [orNone(isId), 'Choose one of your habits.'],
  targetDays: [orNone((v) => Number.isInteger(v) && v > 0 && v <= 366), 'Choose a number of days.'],
};
export const readNewGoal = (body) =>
  read({ ...GOAL, period: [(v) => ['week', 'month', 'year'].includes(v), 'Choose a week, month or year.'], date: [isDay, 'Choose a day.'] }, body, true);
export const readGoalChanges = (body) => read({ ...GOAL, isDone: [isBoolean, 'Choose yes or no.'] }, body, false);
