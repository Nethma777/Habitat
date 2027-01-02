# Habitat 🌱

> A digital journal you decorate like paper, with habits that count themselves.

![A shelf of decorated journals, each with its own cover](docs/images/journals.webp)

**Release 1 is built and runs on your own computer.** It is not online yet. The [launch checklist](docs/launch-checklist.md) shows what is left.

## A Look Inside

| A month page | A diary page |
|---|---|
| ![A December page with habit leaves, goals, notes and stickers](docs/images/month.webp) | ![A night sky diary page with a question and writing](docs/images/diary.webp) |

**A whole year of moods, drawn for you**

![A year of moods as small coloured faces, one for each day](docs/images/year.webp)

**Decorate on a laptop, log your day on a phone**

<p>
  <img src="docs/images/decorate.webp" width="70%" alt="The decorating tools beside a page: stickers, tape, photos, notes and more">
  <img src="docs/images/today.webp" width="23%" alt="The Today screen on a phone, with moods and habits">
</p>

The person and the writing in these pictures are made up.

## The Problem

Paper journals are beautiful, but you draw every tracker and count every day by hand. Habit apps count for you, but many feel boring and heavy. They rely on streaks and guilt, so one missed day makes people feel like they failed and quit. I wanted something I would actually enjoy opening every day.

## The Idea

Habitat is a web app where you make your own journal. Pick a page, decorate it with stickers, tape and photos, write, set goals and mark your habits. Habitat then turns your days into heat maps for the week, month and year.

It also helps you get just a little better than yesterday. If you spent 3 hours on your phone, it suggests about 2h 58m next time. You can change the suggestion or turn it off.

It is for anyone aged 13 or over, and designed first for women in their 20s who love aesthetic journals.

## What Makes It Different

| Typical habit apps | Habitat |
|---|---|
| Plain lists and numbers | Pages that look handmade and feel like yours |
| Streaks that reset to zero | Missed days stay pale, and nothing is lost |
| Simple tick or no tick | Tick habits *and* measured habits, with a goal that goes up or down |
| You count your own goals | A goal like "Exercise 15 days" counts itself |
| Guilt when you slip | Rest days are okay |

## What You Can Do

- **Make it yours:** ten themes with their own covers, 60+ stickers, tape, photos, notes and lettering
- **Log your day:** habits you tick or count, a mood, and goals that count themselves
- **Look back:** heat maps for the week, month and year, recaps and line charts
- **Write:** diary pages with a question to start, lists, bold and italic
- **Keep it private:** a PIN lock that the server keeps, a download of everything, and a real delete

## What We're Building

- **Release 1, a beautiful journal that tracks:** accounts, journals, themes, paper, stickers, photos, habits, mood, goals, diary, heat maps and recaps
- **Release 2, every kind of journal:** calendar, planner, gratitude, lists, reading, travel, money, study and more, plus drawing and saved designs
- **Release 3, reasons to come back:** a growing garden, gentle reminders, share cards and installing on a phone

## Documents

Start with the [project documents](docs/README.md) for the scope, requirements, user stories, diagrams and design guide. The [Release 1 roadmap](docs/plans/release-1-roadmap.md) shows the building order.

## Tech Stack

- **Frontend:** React, Vite, the Tiptap writing editor and plain CSS
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Tests:** Vitest, with 405 automatic tests
- **Hosting:** ready for a [free test version](docs/free-hosting.md)

## Run It

You need Docker Desktop and Node 22.12 or newer. Follow the [server guide](server/README.md), then open http://localhost:5199.
