# Page Editor Trial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build one decorated journal page that can be edited on a laptop and used on a phone, to prove the sections-plus-decorations approach before the rest of Release 1.

**Architecture:** A React app in `client/` with no server. A page is a plain object changed only by a reducer, which makes undo and saving simple. Tracking data is stored separately from the page. Decorations use our own pointer-event code, not a drag library.

**Tech Stack:** JavaScript, React 19, Vite 7, Vitest 3, React Testing Library, user-event, jsdom, plain CSS.

**Spec:** [SRS](../04-srs.md), [design guide](../06-design-guide.md), [diagrams](../05-diagrams.md), [decisions](../07-decisions.md)

## Global Constraints

- Node 22.12 or later. Plain JavaScript. No drag, state or styling libraries.
- Work on branch `feature/page-editor`. The old `Prototype/` folder stays untouched.
- A page is 800 units wide and at least 1130 high. Positions are stored in these units, never screen pixels.
- Below 768 px, pages open in Daily view.
- Undo covers at least 50 page edits. One drag is one edit.
- Save within 2 seconds of a pause. Status text is exactly `Saving`, `Saved` or `Not saved yet`.
- Every decorating action also works by keyboard. Text contrast is at least 4.5:1 and controls 3:1.
- Changing or removing a page never changes tracking data.
- No copied artwork. Draw simple SVG stickers for this trial.
- Missed days are pale, never red.

**Not in this trial:** accounts, server, photos, heat maps, diary formatting, all five themes, page gallery.

## Review Focus

1. **A sticker dragged off the page** must stay reachable. Pinned in Task 4.
2. **A drag interrupted by the system** (call, notification) must leave the sticker where it was. Pinned in Task 5.
3. **Damaged or older saved data** must open a fresh page and keep the damaged copy. Pinned in Task 7.
4. **Full or blocked browser storage** must show `Not saved yet` and keep the page usable. Pinned in Task 7.
5. **Typing in a section while a sticker is selected:** Delete and arrow keys must edit the text, not the sticker. Pinned in Task 5.

## File map

| File in `client/src/` | Responsibility |
|---|---|
| `App.jsx` | Connects page, tracking, saving and views |
| `editor/page.js` | Page shape and starter page |
| `editor/pageReducer.js` | Every allowed page change |
| `editor/history.js` | Undo and redo |
| `editor/geometry.js` | Move, resize and rotate sums |
| `editor/storage.js` | Load and save on this device |
| `editor/useAutosave.js` | When to save, and the status text |
| `editor/PageCanvas.jsx` | Paper, sections and decorations together, scaled |
| `editor/DecorationLayer.jsx` | Selecting and dragging decorations |
| `editor/Toolbox.jsx` | Add and change things |
| `editor/Inspector.jsx` | Size, angle, layer, copy and delete controls |
| `editor/DailyView.jsx` | One-column phone view |
| `sections/Section.jsx` | Chooses and shows a section |
| `tracking/tracking.js` | Sample habits and entries |
| `art/stickers.jsx` | SVG stickers and tapes |
| `theme/theme.css` | Pastel bouquet colours, paper and lettering |

Tests sit beside each file as `name.test.js` or `name.test.jsx`.

---

### Task 1: The app opens on a Pastel bouquet page

**Files:** Create `client/package.json`, `client/vite.config.js`, `client/index.html`, `client/src/main.jsx`, `client/src/test-setup.js`, `client/src/App.jsx`, `client/src/theme/theme.css`, `.gitignore`. Test: `client/src/App.test.jsx`.

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `test` (`vitest run`). CSS classes `paper`, `paper-dotted`, `paper-lined`, `paper-grid`, `paper-plain`, and variables `--paper`, `--ink`, `--title`, `--dots`, `--note`.

- [ ] **Step 1:** Create branch `feature/page-editor`. Set up React, Vite and Vitest in `client/` with the `jsdom` environment and `test-setup.js` importing `@testing-library/jest-dom/vitest`. Ignore `node_modules/`, `dist/` and `.superpowers/`.
- [ ] **Step 2: Write the failing test**

```jsx
test('opens on the June page', () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1, name: 'June' })).toBeVisible();
});
```

- [ ] **Step 3:** Run `npm test` in `client/`. Expected: FAIL, heading not found.
- [ ] **Step 4:** Implement `App` with an 800-unit-wide dotted paper page and the title. Put the base colours from the design guide in `theme.css`. Install Pinyon Script, Satisfy, Patrick Hand and Figtree through their `@fontsource` packages, so no outside font service is called.
- [ ] **Step 5:** Run `npm test` and `npm run build`. Expected: 1 passing test and a finished build.
- [ ] **Step 6:** Commit: `add journal page app`.

### Task 2: Page changes and undo

**Files:** Create `client/src/editor/page.js`, `pageReducer.js`, `history.js`. Test: `pageReducer.test.js`, `history.test.js`.

**Interfaces:**
- Produces:

```js
// page.js
PAGE_WIDTH = 800; PAGE_MIN_HEIGHT = 1130;
createStarterPage() // -> Page
// Page: { formatVersion: 1, title, style: { paper, paperColor }, sections: [], decorations: [] }
// Section: { id, type: 'habits' | 'goals' | 'writing', title, width: 'half' | 'full', content }
//   habits content: { habitIds: [] }; goals: { items: [{ id, text, done }] }; writing: { text }
// Decoration: { id, kind: 'sticker' | 'tape' | 'note' | 'label', asset, x, y, width, height, angle, content: { text } }
//   x and y are the top left before turning. Array order is layer order; the last is on top.

// pageReducer.js
pageReducer(page, action) // -> Page, never changes its input
// { type: 'page/style', changes }
// { type: 'section/add', section }, { type: 'section/update', id, changes }
// { type: 'section/move', id, toIndex }, { type: 'section/remove', id }
// { type: 'decoration/add', decoration }, { type: 'decoration/update', id, changes }
// { type: 'decoration/copy', id, newId }, { type: 'decoration/remove', id }
// { type: 'decoration/order', id, direction: 'forward' | 'back' }

// history.js
createHistory(page)        // -> { past: [], present: page, future: [] }
commit(history, page)      // new step, clears future, keeps the latest 100
undo(history); redo(history) // return the same object when nothing is left
```

- [ ] **Step 1: Write the failing tests.** `page` has sections `a`, `b`, `c` and stickers `s1`, `s2`, with `s1` at 10, 10.

```js
test('moves a section', () => {
  const next = pageReducer(page, { type: 'section/move', id: 'c', toIndex: 0 });
  expect(next.sections.map(s => s.id)).toEqual(['c', 'a', 'b']);
  expect(page.sections.map(s => s.id)).toEqual(['a', 'b', 'c']);
});
test('copies a decoration slightly away, on top', () => {
  const next = pageReducer(page, { type: 'decoration/copy', id: 's1', newId: 's3' });
  expect(next.decorations.at(-1)).toMatchObject({ id: 's3', x: 30, y: 30 });
});
test('brings a decoration forward and stops at the top', () => {
  const forward = { type: 'decoration/order', id: 's1', direction: 'forward' };
  const once = pageReducer(page, forward);
  expect(once.decorations.map(d => d.id)).toEqual(['s2', 's1']);
  expect(pageReducer(once, forward).decorations.map(d => d.id)).toEqual(['s2', 's1']);
});
test('an unknown id changes nothing', () => {
  expect(pageReducer(page, { type: 'decoration/remove', id: 'zz' })).toEqual(page);
});
test('undoes and redoes 50 edits', () => {
  let h = createHistory(0);
  for (let i = 1; i <= 50; i++) h = commit(h, i);
  for (let i = 0; i < 50; i++) h = undo(h);
  expect(h.present).toBe(0);
  for (let i = 0; i < 50; i++) h = redo(h);
  expect(h.present).toBe(50);
  expect(redo(h)).toBe(h);
});
test('a new edit after undo clears redo', () => {
  const h = commit(undo(commit(createHistory(0), 1)), 2);
  expect(h.future).toEqual([]);
});
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 3:** Implement the three files. The starter page has a full-width habits section, a half-width goals section (Exercise 15 days, Finish one book, Call grandma, Learn a new song), a half-width writing section, and five decorations.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `add page changes and undo`.

### Task 3: Sections with separate tracking

**Files:** Create `client/src/tracking/tracking.js`, `client/src/sections/Section.jsx`, `client/src/editor/PageCanvas.jsx`. Modify `App.jsx`. Test: `tracking.test.js`, `Section.test.jsx`.

**Interfaces:**
- Consumes: `createStarterPage`, `pageReducer`, the history functions.
- Produces:

```js
// tracking.js. Dates are 'YYYY-MM-DD'.
createSampleTracking(today) // -> { habits: [{ id, name, color }], entries: { [habitId]: { [date]: 1 } } }
toggleEntry(tracking, habitId, date, today) // -> tracking; unchanged when date > today
```

```jsx
<Section section tracking today onToggle={(habitId, date) => {}} onChange={(changes) => {}} />
<PageCanvas page tracking today scale onToggle onSectionChange>{children}</PageCanvas>
```

- [ ] **Step 1: Write the failing tests**

```jsx
test('marks and clears a day', () => {
  const marked = toggleEntry(tracking, 'read', '2027-06-03', '2027-06-04');
  expect(marked.entries.read['2027-06-03']).toBe(1);
  expect(toggleEntry(marked, 'read', '2027-06-03', '2027-06-04').entries.read['2027-06-03']).toBeUndefined();
});
test('refuses a future day', () => {
  expect(toggleEntry(tracking, 'read', '2027-06-05', '2027-06-04')).toBe(tracking);
});
test('a habit day is a labelled toggle button', async () => {
  render(<Section section={habitsSection} tracking={tracking} today="2027-06-04" onToggle={onToggle} onChange={() => {}} />);
  const day = screen.getByRole('button', { name: 'Read, 3 June' });
  expect(day).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(day);
  expect(onToggle).toHaveBeenCalledWith('read', '2027-06-03');
  expect(screen.getByRole('button', { name: 'Read, 5 June' })).toBeDisabled();
});
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. Sample habits are Exercise, Read, Drink water, Stretch and Sleep by 11, in blue, lilac, teal, blush and sage, with petal and outline colours from the design guide. Habits show the last 14 days and the next day. Sections sit in a two-column grid, and the page grows when they do not fit. Long words wrap inside their section.
- [ ] **Step 4:** Keep tracking in `App` state, outside page history. Add this test to `App.test.jsx`, with `today` passed to `App` as an optional prop:

```jsx
test('undo does not undo a logged day', async () => {
  render(<App today="2027-06-04" />);
  const day = screen.getByRole('button', { name: 'Read, 4 June' });
  const before = day.getAttribute('aria-pressed');
  await userEvent.click(day);
  await userEvent.keyboard('{Control>}z{/Control}');
  expect(day).not.toHaveAttribute('aria-pressed', before);
});
```

- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** Commit: `add page sections and habit marks`.

### Task 4: Moving, resizing and turning sums

**Files:** Create `client/src/editor/geometry.js`. Test: `geometry.test.js`.

**Interfaces:**
- Produces, with `box` as `{ x, y, width, height, angle }` and points as `{ x, y }` in page units:

```js
toPagePoint(clientX, clientY, pageRect, scale) // -> point
moveBox(box, dx, dy, pageHeight)  // keeps the centre on the page
resizeBox(box, pointer)           // keeps centre and proportions; width stays 24 to 800
rotateBox(box, pointer)           // whole degrees, 0 to 359; handle is above the box
```

- [ ] **Step 1: Write the failing tests**

```js
const box = { x: 100, y: 100, width: 100, height: 50, angle: 0 };
test('turns screen points into page points', () => {
  expect(toPagePoint(210, 120, { left: 10, top: 20 }, 0.5)).toEqual({ x: 400, y: 200 });
});
test('a sticker dragged off the page stays reachable', () => {
  expect(moveBox(box, -1000, 5000, 1130)).toMatchObject({ x: -50, y: 1105 });
});
test('resizes around the centre', () => {
  expect(resizeBox(box, { x: 250, y: 175 })).toMatchObject({ x: 50, y: 75, width: 200, height: 100 });
});
test('never gets too small to grab', () => {
  expect(resizeBox(box, { x: 150, y: 125 }).width).toBe(24);
});
test('turns to follow the pointer', () => {
  expect(rotateBox(box, { x: 300, y: 125 }).angle).toBe(90);
  expect(rotateBox(box, { x: 150, y: 0 }).angle).toBe(0);
});
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. The resize factor is the pointer's distance from the centre divided by the corner's distance from the centre, so it also works for turned boxes. The angle is `atan2(dy, dx)` in degrees plus 90.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `add decoration geometry`.

### Task 5: Decorate by mouse, touch and keyboard

**Files:** Create `client/src/art/stickers.jsx`, `client/src/editor/DecorationLayer.jsx`, `client/src/editor/Inspector.jsx`. Modify `App.jsx`. Test: `DecorationLayer.test.jsx`, `Inspector.test.jsx`.

**Interfaces:**
- Consumes: geometry functions and decoration actions.
- Produces:

```jsx
// stickers.jsx: ART = { [asset]: { name, kind: 'sticker' | 'tape', width, height, Picture } }
<DecorationLayer decorations decorating selectedId scale pageHeight onSelect={(id) => {}} onAction={(action) => {}} />
<Inspector decoration pageHeight onAction />
```

- [ ] **Step 1: Write the failing tests.** Sticker `s1` is a flower at 100, 100, and `scale` is 1.

```jsx
test('one drag is one change', () => {
  const s = screen.getByRole('button', { name: 'Blue flower sticker' });
  fireEvent.pointerDown(s, { pointerId: 1, clientX: 110, clientY: 110 });
  fireEvent.pointerMove(s, { pointerId: 1, clientX: 130, clientY: 115 });
  fireEvent.pointerMove(s, { pointerId: 1, clientX: 150, clientY: 120 });
  fireEvent.pointerUp(s, { pointerId: 1, clientX: 150, clientY: 120 });
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onAction).toHaveBeenCalledWith({ type: 'decoration/update', id: 's1', changes: expect.objectContaining({ x: 140, y: 110 }) });
});
test('an interrupted drag changes nothing', () => {
  const s = screen.getByRole('button', { name: 'Blue flower sticker' });
  fireEvent.pointerDown(s, { pointerId: 1, clientX: 110, clientY: 110 });
  fireEvent.pointerMove(s, { pointerId: 1, clientX: 150, clientY: 120 });
  fireEvent.pointerCancel(s, { pointerId: 1 });
  expect(onAction).not.toHaveBeenCalled();
});
test('arrow keys move and Delete removes the focused sticker', async () => {
  screen.getByRole('button', { name: 'Blue flower sticker' }).focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/update', id: 's1', changes: expect.objectContaining({ x: 105 }) });
  await userEvent.keyboard('{Delete}');
  expect(onAction).toHaveBeenLastCalledWith({ type: 'decoration/remove', id: 's1' });
});
test('outside decorating mode stickers are not controls', () => {
  // render again with decorating={false}
  expect(screen.queryByRole('button', { name: 'Blue flower sticker' })).toBeNull();
});
```

In `App.test.jsx`, select a sticker, focus the writing section, press Delete and ArrowRight, then assert the sticker is still present and its position is unchanged.

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `DecorationLayer`. Keep the live drag in local state and send one action on pointer up, or none if nothing moved. Use pointer capture when available. Handle keys on the decoration itself, never on the window. Arrow keys move 5 units, or 1 with Shift. When not decorating, the layer has `pointer-events: none`.
- [ ] **Step 4:** Implement `Inspector` with labelled number fields for Width and Angle, a Text field for notes and labels, and buttons `Bring forward`, `Send back`, `Copy` and `Delete`. Test that entering Angle 45 sends `{ angle: 45 }`, and that each button sends its matching action.
- [ ] **Step 5:** Draw 12 stickers (three flowers, two leaves, star, heart, moon, bow, cup, book, butterfly) and 3 tapes in the Pastel bouquet colours. Hide the SVGs from screen readers, because the wrapper has the name.
- [ ] **Step 6:** In `App`, add `Decorate` and `Done` buttons, plus `Undo` and `Redo` buttons with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. Leave the browser's own undo alone while typing in a text field.
- [ ] **Step 7:** Run `npm test`. Expected: PASS. Commit: `add decorating tools`.

### Task 6: Toolbox for pages and sections

**Files:** Create `client/src/editor/Toolbox.jsx`. Modify `App.jsx`, `theme.css`. Test: `Toolbox.test.jsx`.

**Interfaces:**
- Consumes: `ART` and page actions.
- Produces: `<Toolbox page onAction />`

- [ ] **Step 1: Write the failing tests**

```jsx
test('adds a sticker near the middle', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Add Blue flower' }));
  const { decoration } = onAction.mock.calls[0][0];
  expect(decoration).toMatchObject({ kind: 'sticker', asset: 'flower-blue', angle: 0 });
  expect(decoration.x + decoration.width / 2).toBe(400);
});
test('changes paper', async () => {
  await userEvent.click(screen.getByRole('radio', { name: 'Lined' }));
  expect(onAction).toHaveBeenCalledWith({ type: 'page/style', changes: { paper: 'lined' } });
});
test('moves a section without dragging', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Move Goals up' }));
  expect(onAction).toHaveBeenCalledWith({ type: 'section/move', id: 'goals', toIndex: 0 });
});
test('asks before removing writing, and not before removing habits', async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Remove Notes' }));
  expect(onAction).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: 'Remove Notes and its writing?' })).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Keep' }));
  await userEvent.click(screen.getByRole('button', { name: 'Remove Habits' }));
  expect(onAction).toHaveBeenCalledWith({ type: 'section/remove', id: 'habits' });
});
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement groups Stickers, Tape, Notes, Paper and Sections. Notes adds a sticky note or a label. Paper offers Dotted, Lined, Grid and Plain in `#FBFAFC`, `#F6F8F4`, `#FFF4F7` and `#F1F5FC`. Sections can be added, renamed, moved up or down, switched between half and full width, and removed.
- [ ] **Step 4:** Lay out the laptop screen as sketched in the design guide.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit: `add page toolbox`.

### Task 7: Saving on this device

**Files:** Create `client/src/editor/storage.js`, `client/src/editor/useAutosave.js`. Modify `App.jsx`. Test: `storage.test.js`, `useAutosave.test.jsx`.

**Interfaces:**
- Produces:

```js
load(key, isValid)  // -> saved value, or null. Moves unreadable text to `${key}:damaged`.
save(key, value)    // -> true or false, never throws
isPage(value)       // true only for formatVersion 1 with a title, style and both arrays
useAutosave(key, value) // -> 'Saving' | 'Saved' | 'Not saved yet'
// Keys: 'habitat:trial:page' and 'habitat:trial:tracking'
```

- [ ] **Step 1: Write the failing tests**

```js
test('keeps damaged data and starts fresh', () => {
  localStorage.setItem('k', '{broken');
  expect(load('k', isPage)).toBeNull();
  expect(localStorage.getItem('k:damaged')).toBe('{broken');
});
test('rejects an unknown page format', () => {
  localStorage.setItem('k', JSON.stringify({ formatVersion: 99 }));
  expect(load('k', isPage)).toBeNull();
});
test('reports full storage without crashing', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
  expect(save('k', {})).toBe(false);
});
test('saves one second after the last change', () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(({ v }) => useAutosave('k', v), { initialProps: { v: 1 } });
  rerender({ v: 2 });
  expect(result.current).toBe('Saving');
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current).toBe('Saved');
  expect(localStorage.getItem('k')).toBe('2');
});
```

Also test that `useAutosave` returns `Not saved yet` when saving fails. Restore mocks, timers and storage after each test.

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement with a 1-second delay, a retry every 5 seconds after a failure, and an immediate save on `pagehide`. Save tracking under its own key. Show the page status in an `aria-live="polite"` area. Undo history is not saved.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Run `npm run dev`, move a sticker, mark a habit and reload. Expected: both remain.
- [ ] **Step 5:** Commit: `save trial page on device`.

### Task 8: Phone views

**Files:** Create `client/src/editor/DailyView.jsx`. Modify `App.jsx`, `PageCanvas.jsx`, `theme.css`. Test: `DailyView.test.jsx`, and add to `App.test.jsx`.

**Interfaces:**
- Consumes: `Section`, `PageCanvas`.
- Produces: `<DailyView page tracking today onToggle onSectionChange />`

- [ ] **Step 1: Write the failing tests.** Stub `window.matchMedia` so `(max-width: 767px)` matches.

```jsx
test('a phone opens in Daily view without placed stickers', () => {
  render(<App today="2027-06-04" />);
  expect(screen.getByRole('radio', { name: 'Daily' })).toBeChecked();
  expect(screen.queryByTestId('decoration-layer')).toBeNull();
});
test('Page view shows decorations, and marks carry over', async () => {
  render(<App today="2027-06-04" />);
  const before = screen.getByRole('button', { name: 'Read, 4 June' }).getAttribute('aria-pressed');
  await userEvent.click(screen.getByRole('button', { name: 'Read, 4 June' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Page' }));
  expect(screen.getByTestId('decoration-layer')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Read, 4 June' })).not.toHaveAttribute('aria-pressed', before);
});
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement Daily view as one column with theme art at the top. Show the last 7 days of habits, with touch targets at least 44 px. Page view fits the page to the screen width, with zoom buttons from 100% to 300% and scrolling. In decorating mode on a phone, the toolbox opens from the bottom.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** In a real browser at 360 x 740, check that nothing is cut off in Daily view, and that a sticker can be added, moved, resized and turned in Page view at 200% zoom. Commit: `add phone views`.

### Task 9: Try it and decide

**Files:** Create `docs/plans/page-editor-trial-results.md`.

- [ ] **Step 1:** Add a development-only button, `Add 100 decorations`. Confirm the text is absent from `client/dist` after `npm run build`.
- [ ] **Step 2:** Run the production build locally for the speed check, adding 100 decorations through the saved data. Record a drag in browser performance tools. Target: at least 50 frames per second.
- [ ] **Step 3:** Complete the page using only a keyboard. Run an automated accessibility check and fix failures.
- [ ] **Step 4:** Take laptop and phone screenshots and compare them with the approved Pastel bouquet mockup and design guide.
- [ ] **Step 5:** Ask the project owner to spend ten minutes making a page on a laptop and then using it on a phone. Record what felt good, confusing or ugly.
- [ ] **Step 6:** Write the results: speed, accessibility, owner feedback, and one decision: keep this approach, keep it with named changes, or try a drag library. Commit: `record page editor results`.

**The trial succeeds when** dragging meets the speed target, everything works without dragging, no tracking changes when the page changes, and the owner would enjoy using it.
