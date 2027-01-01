export const PAGE_WIDTH = 800;
export const PAGE_MIN_HEIGHT = 1130;

const NEW_SECTIONS = {
  habits: () => ({ title: 'Habits', width: 'full', content: { habitIds: [] } }),
  goals: () => ({ title: 'Goals', width: 'half', content: { items: [] } }),
  writing: () => ({ title: 'Notes', width: 'half', content: { text: '' } }),
  heatmap: () => ({ title: 'My days', width: 'full', content: { period: 'month', show: 'all' } }),
};
export const createSection = (type, id) => ({ id, type, ...NEW_SECTIONS[type]() });

// Long enough that every decoration's middle stays on the page, even when its sections get shorter.
export const heightFor = (decorations) =>
  Math.ceil(Math.max(PAGE_MIN_HEIGHT, ...decorations.map((d) => d.y + d.height / 2)));

// Positions are in page units. Array order is layer order: the last decoration is on top.
export function createStarterPage(title) {
  return {
    formatVersion: 1,
    title,
    style: { paper: 'dotted', paperColor: '#FBFAFC', colours: 'bluebell', titleFont: 'letter', pageFont: 'print' },
    sections: [
      createSection('habits', 'habits'),
      {
        id: 'goals', type: 'goals', title: 'Goals', width: 'half',
        content: {
          items: [
            { id: 'goal-1', text: 'Exercise 15 days', done: false },
            { id: 'goal-2', text: 'Finish one book', done: false },
            { id: 'goal-3', text: 'Call grandma', done: true },
            { id: 'goal-4', text: 'Learn a new song', done: false },
          ],
        },
      },
      {
        id: 'notes', type: 'writing', title: 'Notes', width: 'half',
        content: { text: 'Slow morning, good coffee, finished chapter six.' },
      },
    ],
    decorations: [
      { id: 'start-leaf', kind: 'sticker', asset: 'leaf-sage', x: 655, y: 95, width: 84, height: 126, angle: 24, content: {} },
      { id: 'start-lilac', kind: 'sticker', asset: 'flower-lilac', x: 532, y: 128, width: 76, height: 76, angle: -10, content: {} },
      { id: 'start-blue', kind: 'sticker', asset: 'flower-blue', x: 588, y: 48, width: 116, height: 116, angle: 8, content: {} },
      { id: 'start-note', kind: 'note', asset: 'note', x: 452, y: 850, width: 270, height: 130, angle: -2, content: { text: 'small steps count too' } },
      { id: 'start-tape', kind: 'tape', asset: 'tape-blush', x: 520, y: 832, width: 130, height: 36, angle: -5, content: {} },
    ],
  };
}
