# Habitat🌱

> A gentle habit tracker that celebrates small wins instead of punishing missed days.

## The Problem

Most habit and productivity apps feel boring and heavy. They rely on streaks, guilt and long checklists, so it's easy to forget to use them, and one missed day makes people feel like they failed and quit. I wanted something I would actually enjoy opening every day.

## The Idea

Habitat is a web app that helps you build better habits by getting just a little better than yesterday, and by making that progress something you can *see*.

Take reducing phone screen time as an example. If you spent 3 hours on your phone today, the app suggests aiming for 2h 55m tomorrow. You log your day, and a beautiful visual shows how you're doing, so you feel motivated to keep going.

Most apps punish you when you break a streak, and that's why people quit. Your idea rewards small improvements. But in this app,

-**Target-based habits.** Besides tick or not tick, support measured habits like screen time in hours, with a goal that goes down (or up for things like water or reading).

-**Tiny-improvement suggestion.** Yesterday 3h, so the app suggests 2h 55m today. You can accept or edit it.

-**A "better than yesterday" visual.** A garden, a plant, or a little creature that grows when you improve and rests (never dies) when you miss a day. This is your cute factor and your memorable demo.

-**Progress views.** A weekly and monthly heatmap, a line chart for measured habits, and a "best day" highlight.

## What Makes It Different

| Typical habit apps | Habitat |
|---|---|
| Streaks that reset to zero when you miss a day | No streak anxiety: progress is measured against yesterday, not against perfection |
| Simple tick or no tick | Tick habits *and* measured habits (like hours or minutes) with a goal that goes up or down |
| Plain lists and numbers | Beautiful, motivating visuals that show your progress at a glance |
| You decide your own goals alone | Small "beat yesterday" targets suggested for you, plus habit suggestions |
| Guilt when you slip | Rest days are okay: your progress pauses, it doesn't die |

## What We're Building

### MVP (Version 1)
The smallest working version of the app:
1. Sign up and log in
2. Add, edit and archive habits (tick habits and number habits)
3. Daily check-in screen to log today's habits
4. Today vs. yesterday comparison
5. Weekly progress view with a simple chart

### Version 2
- Monthly heatmap and trend charts
- Habit suggestions and starter templates
- Goals for a chosen period (week or month)
- Gentle reminders
- Dark mode and mobile-friendly layout (installable as a PWA)

### Version 3 (Stand-out features)
- A growing garden or creature that reflects your progress
- AI-generated weekly summary with a small suggestion for next week
- Shareable progress cards
- Optional accountability partner

## Tech Stack

- **Frontend:** React
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Deployment:** To be decided
