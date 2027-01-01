import { ART } from '../art/stickers.jsx';
import { createSection } from '../editor/page.js';
import { promptFor } from '../sections/prompts.js';
import { sceneOf } from '../art/scenes.jsx';
import { themeStyle } from '../theme/looks.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const put = (asset, x, y, size, angle) => {
  const { kind, width, height } = ART[asset];
  return { id: `start-${asset}`, kind, asset, x, y, width: Math.round(width * size), height: Math.round(height * size), angle, content: {} };
};
const section = (type, id, changes) => ({ ...createSection(type, id), ...changes });
const page = (journal, title, sections, decorations) => ({ formatVersion: 1, title, style: themeStyle(journal.theme), sections, decorations });
// Each theme has five stickers that suit it: two tall, two small and a main one.
const stickersFor = ({ theme }) => sceneOf(theme).stickers;

// The pages a person can add. Each is nice to look at before they change anything.
export const PAGE_TYPES = {
  month: {
    name: 'Month',
    about: 'Habits, goals and notes',
    create: ({ journal, title }) => {
      const [, side, small, , main] = stickersFor(journal);
      return page(journal, title, [section('habits', 'habits'), section('goals', 'goals'), section('writing', 'notes')], [
        put(side, 655, 95, 0.93, 24), put(small, 532, 128, 0.7, -10), put(main, 588, 48, 1.05, 8),
      ]);
    },
  },
  diary: {
    name: 'Diary',
    about: 'A day, with a question to start',
    create: ({ journal, title, day }) => {
      const [side, , small, , main] = stickersFor(journal);
      return page(journal, title, [
        section('writing', 'day', { title: 'My day', width: 'full', content: { text: '', prompt: promptFor(day) } }),
        section('writing', 'good', { title: 'Small good things' }), section('writing', 'tomorrow', { title: 'Tomorrow' }),
      ], [put(side, 655, 70, 0.9, 18), put(main, 575, 60, 0.9, -6), put(small, 700, 190, 0.6, 12)]);
    },
  },
  mood: {
    name: 'Moods',
    about: 'How each day felt',
    create: ({ journal, title }) => {
      const [, side, small, second] = stickersFor(journal);
      return page(journal, title, [
        section('heatmap', 'mood', { title: 'How I felt', content: { period: 'month', show: 'mood' } }),
        section('writing', 'smile', { title: 'What made me smile' }), section('writing', 'hard', { title: 'What was hard' }),
      ], [put(second, 590, 60, 1, -8), put(side, 680, 70, 0.85, 20), put(small, 540, 150, 0.65, 10)]);
    },
  },
  habits: {
    name: 'Habits',
    about: 'A petal for each day',
    create: ({ journal, title }) => {
      const [, , small, , main] = stickersFor(journal);
      return page(journal, title, [section('habits', 'habits', { title: 'Every day' }), section('writing', 'notes', { title: 'How it went', width: 'full' })], [
        put(main, 590, 70, 1, 12), put(small, 690, 130, 0.7, -8),
      ]);
    },
  },
  goals: {
    name: 'Goals',
    about: 'What you hope to do',
    create: ({ journal, title }) => {
      const [, , small, second] = stickersFor(journal);
      return page(journal, title, [section('goals', 'soon', { title: 'Soon' }), section('goals', 'later', { title: 'One day' }), section('writing', 'why', { title: 'Why it matters', width: 'full' })], [
        put(second, 610, 70, 1, 6), put(small, 540, 140, 0.7, -12),
      ]);
    },
  },
  progress: {
    name: 'My days',
    about: 'A month in colours',
    create: ({ journal, title }) => {
      const [, , small, second] = stickersFor(journal);
      return page(journal, title, [section('heatmap', 'map', { title: 'How my days went' }), section('writing', 'notes', { title: 'What I noticed', width: 'full' })], [
        put(second, 620, 70, 1, 8), put(small, 545, 140, 0.7, -10),
      ]);
    },
  },
  year: {
    name: 'Year in colours',
    about: 'Every day of the year',
    create: ({ journal, title }) => {
      const [side, , small] = stickersFor(journal);
      return page(journal, title, [
        section('heatmap', 'habits', { title: 'Habits', content: { period: 'year', show: 'all' } }), section('heatmap', 'mood', { title: 'Mood', content: { period: 'year', show: 'mood' } }),
      ], [put(side, 640, 50, 0.9, 14), put(small, 560, 130, 0.7, -10)]);
    },
  },
  blank: {
    name: 'Notes',
    about: 'Room to write',
    create: ({ journal, title }) =>
      page(journal, title, [section('writing', 'notes', { title: 'Notes', width: 'full' })], [put(stickersFor(journal)[1], 640, 60, 1, 10)]),
  },
  cover: {
    name: 'Cover',
    about: 'A page just to decorate',
    create: ({ journal, title }) => {
      const [left, right, small, second, main] = stickersFor(journal);
      return page(journal, title, [], [
        put(left, 290, 430, 1.8, -28), put(right, 430, 420, 1.8, 26), put(small, 250, 560, 1.3, -10), put(second, 440, 570, 1.2, 12), put(main, 320, 500, 1.7, 4),
      ]);
    },
  },
};

export const titleFor = (type, month, journal) =>
  ({ cover: journal.name, month: month ? MONTHS[month - 1] : 'This month', progress: month ? `My ${MONTHS[month - 1]}` : 'My days', year: String(journal.year), blank: 'New page', diary: 'Dear diary', mood: 'My moods' })[type] ?? PAGE_TYPES[type].name;
