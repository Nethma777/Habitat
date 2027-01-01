import { act } from '@testing-library/react';
import { useState } from 'react';
import App from './App.jsx';
import './sections/RichEditor.jsx'; // loaded first, so tests do not wait for it
import { createStarterPage } from './editor/page.js';
import { createSampleTracking, switchDay } from './tracking/tracking.js';

// For tests: the page screen with a pretend server that accepts every save, and example habits.
export function stubServer() {
  let version = 1;
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ version: (version += 1) }), { status: 200 })));
}
// Writes into a writing section, as if typed. The pretend browser cannot type into rich writing by itself.
export const writeIn = (box, words) => act(() => { box.editor.commands.insertContent(words); });

const nothing = () => {};
export function TestApp({ page = createStarterPage('June'), version = 1, goalMonth, tracking }) {
  const [sample, setSample] = useState(() => createSampleTracking('2027-06-04'));
  const tick = ({ id }, day) => setSample((s) => ({ ...s, entries: { ...s.entries, [id]: { ...s.entries[id], [day]: switchDay(s.entries[id][day]) } } }));
  return <App today="2027-06-04" userId={1} saved={{ id: 7, version, page }} goalMonth={goalMonth} tracking={{ ...sample, status: 'Saved', need: nothing, tick, ...tracking }} />;
}
