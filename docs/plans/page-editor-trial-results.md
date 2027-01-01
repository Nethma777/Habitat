# Page editor trial results

**Date:** 1 January 2027. **Status:** technical checks done, waiting for the owner's ten-minute try.

## Speed

Dragging one sticker on a page with 105 decorations, production build, on a laptop with Intel Iris Xe graphics. Target: 50 frames per second.

| Test | Frames per second |
|---|---|
| Normal speed, three runs | 44.1, 57.6, 53.6 (middle result 53.6) |
| Processor slowed 2 times | 56.5 |
| Processor slowed 4 times | 43.0 |

The target is met in the middle normal run and the 2 times slower test, but the first run and the 4 times slower test fell short. A page this busy is unusual. Not yet measured on a real phone.

## Accessibility

- The automated check (axe, WCAG 2.2 AA) found no problems in reading mode or Daily view.
- A complete keyboard run worked: open the tools, add a sticker, move it, turn it and delete it.
- Known limit: on a phone at 100%, Page view habit petals are about 16 px, below the 24 px guideline. Daily view has 44 px petals for the same job, and zoom enlarges the page.
- Known limit: a sticker placed over a petal covers part of it while decorating. Outside decorating, taps pass through.

## Found and fixed while trying it

- The Decorate button was cut off on a 360 px phone.
- Typing a number slowly was accepted too early.
- The turning handle was hidden for stickers near the top of the page.
- New stickers needed about 110 presses of Tab to reach. They now get focus at once.

## Owner's try

To fill in after ten minutes on a laptop, then on a phone.

| Question | Answer |
|---|---|
| What felt good? | |
| What was confusing? | |
| What looked ugly or plain? | |
| Would you enjoy using this every day? | |

## Decision

To be made after the owner's try: keep this approach, keep it with named changes, or try a drag library. The technical results support keeping it.
