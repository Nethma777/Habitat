# 7. Decisions

## Chosen by the project owner

| Topic | Decision |
|---|---|
| Direction | A digital journal and habit tracker that replaces paper |
| Purpose | Portfolio first, then launch |
| Audience | 13 and over, focused on women in their 20s |
| Saving | Account from the start |
| Screens | Phone for daily use, laptop for decorating |
| Scope | All suggested page types and customizing tools |
| Order | Three releases |
| Privacy | Strong standard privacy, where a forgotten password can be reset |
| Look | Pastel bouquet, a pastel mix of blue watercolour and pressed garden |

## Approaches considered

### How a page works

| Approach | Good | Not so good |
|---|---|---|
| **Sections plus a decoration layer (chosen)** | Counting stays reliable, works on phones, still feels personal | Sections snap into place |
| Everything floats freely | Most freedom | Hardest to build, messy on phones |
| Fixed layouts plus stickers | Quickest | People can't rearrange pages |

### How private writing is stored

| Approach | Good | Not so good |
|---|---|---|
| **Strong standard privacy (chosen)** | A forgotten password can be reset | The operator could technically reach the data |
| Only the owner can read it | Most private | Losing the password and key loses the journal |

Because of this choice, Habitat must never claim that nobody else could possibly read a journal.

### Release order

| Approach | Good | Not so good |
|---|---|---|
| **Three releases (chosen)** | Useful and beautiful early | Some pages arrive later |
| Tracking first, beauty second | Fastest start | Lacks what attracts the audience |
| One big release | Complete on day one | Slow, with problems found late |

## Calls made while writing

The owner approved these with the documents on 1 January 2027.

| # | Call | Reason |
|---|---|---|
| 1 | On a phone, Daily view hides free decorations, and Page view shows them all | A narrow column can't keep every sticker in its place |
| 2 | Release 1 has 6 page types, and the other 16 come in Release 2 | Follows the chosen release order. Calendar, gratitude and lists therefore wait. |
| 3 | Soft blue, Garden letter, Cherry scrapbook and Night sky are extra themes | Proposed with the mockups, and people have different tastes |
| 4 | Moods are great, good, okay and hard | "Hard" is kinder than "bad" |
| 5 | No weight or calorie features | Safer for a young audience |
| 6 | The AI summary and accountability partner from the first README are parked | They weren't part of the new direction |
| 7 | Date of birth is checked but not stored | Keeps less private information |
| 8 | Release 1 needs a connection, but protects unsaved changes | Full offline use is much more work |
| 9 | Heat maps use one colour from light to strong | Mixed colours hide which days were better |
| 10 | Number limits, such as 500 MB of photos and 60 stickers, are starting points | They can change after testing |

## Added after the first look at the page editor

The owner asked for these on 1 January 2027, so they moved from step 6 of the roadmap into the trial:

- Title lettering, writing style and colour themes for each page
- At least 60 stickers in groups, and 15 tapes
- Photos with frames, paper scraps, paint, lines, handwritten words, speech bubbles and coloured notes

Colour themes change the words, watercolour and torn paper together. Later the same day the owner found the covers and themes too alike, so ten full themes with their own covers replaced the five planned for step 6.

## Diary, writing and photos (step 6)

| Decision | Why |
|---|---|
| Photos are kept apart from pages, and a page holds only a photo's number | Saving one word no longer sends every photo again, and the server can check who is asking |
| Each photo is drawn again as WebP when it arrives | It removes hidden details, such as the place, and saves space |
| An unused photo waits 7 days before it is deleted | Undo, or a phone that was offline, may still need it |
| Writing uses the Tiptap editor (MIT licence) and is saved as a tree of allowed parts | Web page code could hide something harmful |
| iPhone photos are opened with libheif (LGPL 3.0 licence), used unchanged | iPhones save photos as HEIC, which most tools can't open |

## Privacy (step 7)

| Decision | Why |
|---|---|
| The server keeps the lock, not only the screen | A lock that only hides the page can be walked around by asking the server directly |
| Five wrong PINs ask for the password, on every device | A 4 digit PIN has only 10,000 possibilities, so the number of tries must be small |
| The download is made while it is sent, and never stored | The first plan had a link that lasts 24 hours. With no stored copy, there is nothing to leak. |
| The download holds web pages and one data file, packed with yazl (MIT licence) | Any browser can read it in ten years, without Habitat |
| Deleting happens at once, with no waiting period | People who ask for their diary to be gone expect it to be gone. A copy is offered first. |
| Photo files of a deleted account are put on a list first | If a file can't be deleted at that moment, the server tries again every hour |

## Left to the builder

- Libraries for the page editor and charts. Test a small editor with 100 decorations before choosing.
- Folder structure, API details and test tools. Continue in JavaScript, as the prototype does.
- Hosting, email and photo storage services, chosen by price and location near launch.

## Still open

None of these stop work on Release 1.

1. Which country launches first? It affects age and privacy rules.
2. Will Habitat stay free, or sell extras later?
3. Who will draw or buy the final stickers and textures?
4. Is "Habitat" free to use as a product name? Check before launch.

## Next

The build follows the [Release 1 roadmap](plans/release-1-roadmap.md), starting with a trial of the page editor.
