# 2. Business requirements

## The problem

People who love aesthetic journals do two jobs by hand: decorating and counting. Paper is personal, but it cannot total a month, go everywhere or be backed up. Habit apps count well, but many feel cold and use streaks that make one missed day feel like failure.

## The opportunity

Apps such as Zinnia and GoodNotes already offer digital planners, stickers and paper templates. Habitat's difference is the combination: **a page that looks handmade, whose habits, moods and goals are real data that count themselves.** This is a belief to test with users, not a proven fact.

## Objectives

| ID | Objective |
|---|---|
| BO-1 | Show strong design and full-stack skills in a portfolio |
| BO-2 | Give people a digital journal they choose over paper |
| BO-3 | Help people keep habits without guilt |
| BO-4 | Be safe and complete enough to launch publicly later |

## People with an interest

| Who | What they need |
|---|---|
| Journal keepers | Beauty, ease, privacy, no lost work |
| Project owner | A finished, impressive product that is affordable to run |
| Employers and teachers | A live demo and clear documents |
| Early testers | A quick start and an easy way to give feedback |

## Example users

These are invented from what we know so far. Talk to five real journal keepers to check them.

**Maya, 24, the main user.** Works in an office and saves journal ideas online. Buys notebooks but stops by the second week because drawing trackers takes too long. Wants a beautiful page in ten minutes and quick ticking on the bus.

**Ishara, 21, student.** Juggles exams, a part-time job and the gym. Wants study, money and habits in one place, with a calm look.

**Leo, 29, quiet writer.** Mostly writes before bed. Prefers dark pages, few decorations and a PIN.

## Business requirements

| ID | Requirement | Objective | Release |
|---|---|---|---|
| BR-01 | People can keep journals under a private account that opens on any device | BO-2, BO-4 | R1 |
| BR-02 | People can make attractive pages without drawing skill | BO-1, BO-2 | R1 |
| BR-03 | People can change how a page looks and how it is arranged | BO-2 | R1 |
| BR-04 | People can track habits and moods daily in little time | BO-3 | R1 |
| BR-05 | People can set goals and see progress towards them | BO-3 | R1 |
| BR-06 | People can write freely and privately | BO-2 | R1 |
| BR-07 | Habitat shows week, month and year progress by itself | BO-2, BO-3 | R1 |
| BR-08 | Habitat encourages and never punishes | BO-3 | R1 |
| BR-09 | People control their data: lock, export and delete | BO-4 | R1 |
| BR-10 | One app covers the many kinds of journal people keep | BO-2 | R2 |
| BR-11 | People have gentle reasons to return and share | BO-2, BO-3 | R3 |

## Business rules

| ID | Rule |
|---|---|
| RULE-1 | A person must be at least 13. A country that sets a higher age must be handled before launching there. |
| RULE-2 | One entry per habit per day, and one mood per day. Logging again updates it. |
| RULE-3 | Past days can be changed. Future days cannot be logged. |
| RULE-4 | Missed days look pale, never red. Nothing resets to zero. |
| RULE-5 | Deleting or redesigning a page never deletes habit, mood or goal history. |
| RULE-6 | Journals are private. Sharing is always a deliberate action by the owner. |
| RULE-7 | Journal content is never sold, used for advertising or used to train AI. |
| RULE-8 | Mood pages are for reflection. Habitat never diagnoses or gives medical advice. |

## How we measure success

These targets are proposals to adjust after the first tests. Only actions are counted, never journal content.

| Measure | Proposed target |
|---|---|
| Testers who finish and decorate a page in their first visit | 8 of 10 |
| Time to log a normal day on a phone | Under 60 seconds |
| Testers still logging in week four | 4 of 10 |
| Testers who say they would use it instead of paper | 6 of 10 |
| Journals lost | 0 |
| Portfolio | Live demo, sample journal and public documents |

## Risks

| Risk | Effect | What we do |
|---|---|---|
| The scope is very large | It never gets finished | Three releases, each useful alone |
| The page editor is hard to build | Release 1 is delayed | Build and test a small editor first |
| Pages look cheap | The main audience leaves | Invest in art early and test the look with real people |
| Pale colours are hard to see | Some people cannot use it | Dark text, outlines and contrast checks |
| A private diary leaks | Serious harm and lost trust | Security requirements, review before launch |
| Photos cost money to store | Running costs grow | Shrink photos and limit storage |
| Sticker or font copied without permission | Legal trouble | Keep a licence list for every asset |
| Legal duties differ by country | Launch is delayed | Get privacy advice before a public launch |

## Assumptions

- People are online when they use Release 1.
- Habitat is free while it is a portfolio project.
- The main audience will accept a web app before a store app.
