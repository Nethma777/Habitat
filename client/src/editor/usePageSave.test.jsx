import { act, cleanup, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { createStarterPage } from './page.js';
import { startFrom, toServer, usePageSave } from './usePageSave.js';

const KEY = 'habitat:draft:1:7';
const page = (text = 'first') => {
  const p = createStarterPage('June');
  p.sections[2].content.text = text;
  return p;
};
const wordsOf = (p) => p.sections[2].content.text;
const reply = (status, json) => new Response(json ? JSON.stringify(json) : null, { status });
const ok = (version) => reply(200, { version });
const clash = (text, version) => reply(409, { error: 'x', page: { id: 7, version, ...toServer(page(text)) } });
let answers;
beforeEach(() => {
  vi.useFakeTimers();
  answers = [];
  vi.stubGlobal('fetch', vi.fn(async () => {
    const next = answers.shift();
    if (!next) throw new TypeError('offline');
    return next;
  }));
});
afterEach(() => {
  cleanup(); // leaving a page keeps a copy, so leave before clearing
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});
const wait = (ms) => act(() => vi.advanceTimersByTimeAsync(ms));
const sent = () => fetch.mock.calls.filter(([, o]) => o.method === 'PUT').map(([, o]) => JSON.parse(o.body));
const draft = () => JSON.parse(localStorage.getItem(KEY));
const open = (saved = { id: 7, version: 1, page: page() }) =>
  renderHook(() => {
    const [start] = useState(() => startFrom(1, saved));
    const [now, setNow] = useState(start.page);
    return { now, setNow, ...usePageSave({ userId: 1, id: 7, start, page: now, onLoad: setNow }) };
  });

test('a change is sent after a pause, and the safety copy is then removed', async () => {
  const { result } = open();
  expect(result.current.status).toBe('Saved');
  act(() => result.current.setNow(page('second')));
  expect(result.current.status).toBe('Saving');
  answers.push(ok(2));
  await wait(1100);
  expect(result.current.status).toBe('Saved');
  expect(sent()).toEqual([{ version: 1, ...toServer(page('second')) }]);
  expect(draft()).toBeNull();
  act(() => result.current.setNow(page('third')));
  answers.push(ok(3));
  await wait(1100);
  expect(sent()[1].version).toBe(2);
});

test('without a connection the change is kept here and sent again later', async () => {
  const { result } = open();
  act(() => result.current.setNow(page('on the bus')));
  await wait(1100);
  expect(result.current.status).toBe('Not saved yet');
  expect(wordsOf(draft().page)).toBe('on the bus');
  answers.push(ok(2));
  await wait(5100);
  expect(result.current.status).toBe('Saved');
  expect(draft()).toBeNull();
});

test('a change made while sending is sent too', async () => {
  const { result } = open();
  act(() => result.current.setNow(page('a')));
  let finish;
  answers.push(new Promise((resolve) => { finish = () => resolve(ok(2)); }));
  await wait(1100);
  act(() => result.current.setNow(page('b')));
  await wait(1100);
  expect(sent()).toHaveLength(1);
  answers.push(ok(3));
  await act(async () => finish());
  expect(result.current.status).toBe('Saving');
  await wait(1100);
  expect(sent()[1]).toEqual({ version: 2, ...toServer(page('b')) });
  expect(result.current.status).toBe('Saved');
});

test('when another device saved first, nothing is overwritten until the person chooses', async () => {
  const { result } = open();
  act(() => result.current.setNow(page('laptop')));
  answers.push(clash('phone', 5));
  await wait(1100);
  expect(result.current.conflict).toBe(true);
  await wait(20000);
  expect(sent()).toHaveLength(1);
  answers.push(ok(6));
  act(() => result.current.keepMine());
  await wait(1100);
  expect(sent()[1]).toEqual({ version: 5, ...toServer(page('laptop')) });
  expect(result.current.status).toBe('Saved');
});

test('the other version can be loaded instead', async () => {
  const { result } = open();
  act(() => result.current.setNow(page('laptop')));
  answers.push(clash('phone', 5));
  await wait(1100);
  act(() => result.current.loadOther());
  expect(wordsOf(result.current.now)).toBe('phone');
  expect(result.current.status).toBe('Saved');
  expect(draft()).toBeNull();
});

test('if the server saved it but the answer got lost, there is no false alarm', async () => {
  const { result } = open();
  act(() => result.current.setNow(page('same words')));
  answers.push(clash('same words', 2));
  await wait(1100);
  expect(result.current.conflict).toBe(false);
  expect(result.current.status).toBe('Saved');
});

test('work left from last time comes back and is sent', async () => {
  localStorage.setItem(KEY, JSON.stringify({ version: 1, page: page('left behind') }));
  const { result } = open();
  expect(wordsOf(result.current.now)).toBe('left behind');
  answers.push(ok(2));
  await wait(1100);
  expect(wordsOf({ sections: sent()[0].content.sections })).toBe('left behind');
});

test('work left from last time does not overwrite a newer page', async () => {
  localStorage.setItem(KEY, JSON.stringify({ version: 1, page: page('left behind') }));
  const { result } = open({ id: 7, version: 4, page: page('newer') });
  expect(result.current.conflict).toBe(true);
  await wait(6000);
  expect(sent()).toHaveLength(0);
});

test('leaving without choosing a version asks again next time', async () => {
  localStorage.setItem(KEY, JSON.stringify({ version: 1, page: page('left behind') }));
  const newer = { id: 7, version: 4, page: page('newer') };
  open(newer).unmount();
  const { result } = open(newer);
  expect(result.current.conflict).toBe(true);
  await wait(6000);
  expect(sent()).toHaveLength(0);
});

test('leaving the page keeps and sends the last change', async () => {
  const { result, unmount } = open();
  act(() => result.current.setNow(page('bye')));
  answers.push(ok(2));
  unmount();
  expect(wordsOf(draft().page)).toBe('bye');
  await wait(0);
  expect(sent()).toHaveLength(1);
  expect(draft()).toBeNull();
});

test('coming back shows what another device saved meanwhile', async () => {
  const { result } = open();
  answers.push(reply(200, { page: { id: 7, version: 3, ...toServer(page('from the phone')) } }));
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); });
  await wait(0);
  expect(wordsOf(result.current.now)).toBe('from the phone');
  expect(result.current.status).toBe('Saved');
});

test('a page the server refuses is not sent again until it changes', async () => {
  const { result } = open();
  act(() => result.current.setNow(page('too big')));
  answers.push(reply(413, { error: 'This page is too big to save. Try removing a photo.' }));
  await wait(20000);
  expect(sent()).toHaveLength(1);
  expect(result.current.problem).toBe('This page is too big to save. Try removing a photo.');
  answers.push(ok(2));
  act(() => result.current.setNow(page('smaller')));
  await wait(1100);
  expect(result.current.status).toBe('Saved');
});
