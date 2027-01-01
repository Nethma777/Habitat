import { ART } from '../art/stickers.jsx';
import { createSection } from '../editor/page.js';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const put = (asset, x, y, size, angle) => {
  const { kind, width, height } = ART[asset];
  return { id: `start-${asset}`, kind, asset, x, y, width: Math.round(width * size), height: Math.round(height * size), angle, content: {} };
};
const section = (type, id, changes) => ({ ...createSection(type, id), ...changes });
const page = (journal, title, sections, decorations) => ({
  formatVersion: 1,
  title,
  style: { paper: 'dotted', paperColor: '#FBFAFC', colours: journal.theme, titleFont: 'letter', pageFont: 'print' },
  sections,
  decorations,
});

// The pages a person can add. Each is nice to look at before they change anything.
export const PAGE_TYPES = {
  month: {
    name: 'Month',
    about: 'Habits, goals and notes',
    create: ({ journal, title }) =>
      page(journal, title, [section('habits', 'habits'), section('goals', 'goals'), section('writing', 'notes')], [
        put('leaf-sage', 655, 95, 0.93, 24), put('flower-lilac', 532, 128, 0.7, -10), put('flower-blue', 588, 48, 1.05, 8),
      ]),
  },
  habits: {
    name: 'Habits',
    about: 'A petal for each day',
    create: ({ journal, title }) =>
      page(journal, title, [section('habits', 'habits', { title: 'Every day' }), section('writing', 'notes', { title: 'How it went', width: 'full' })], [
        put('butterfly', 590, 70, 1, 12), put('daisy-white', 670, 130, 0.7, -8),
      ]),
  },
  goals: {
    name: 'Goals',
    about: 'What you hope to do',
    create: ({ journal, title }) =>
      page(journal, title, [section('goals', 'soon', { title: 'Soon' }), section('goals', 'later', { title: 'One day' }), section('writing', 'why', { title: 'Why it matters', width: 'full' })], [
        put('moon-stars', 590, 60, 1, 6), put('star', 540, 140, 0.7, -12),
      ]),
  },
  blank: {
    name: 'Notes',
    about: 'Room to write',
    create: ({ journal, title }) =>
      page(journal, title, [section('writing', 'notes', { title: 'Notes', width: 'full' })], [put('tulip-blush', 640, 60, 1, 10)]),
  },
  cover: {
    name: 'Cover',
    about: 'A page just to decorate',
    create: ({ journal, title }) =>
      page(journal, title, [], [
        put('leaf-teal', 300, 430, 1.8, -28), put('leaf-sage', 420, 420, 1.8, 26), put('flower-lilac', 250, 540, 1.3, -10),
        put('flower-blush', 430, 550, 1.2, 12), put('flower-blue', 320, 500, 1.7, 4),
      ]),
  },
};

export const titleFor = (type, month, journal) =>
  ({ cover: journal.name, month: month ? MONTHS[month - 1] : 'This month', blank: 'New page' })[type] ?? PAGE_TYPES[type].name;
