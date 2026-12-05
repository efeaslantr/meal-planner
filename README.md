# Macro Meal Planner

Plan your daily and weekly meals and see calories, protein, carbs and fat add up as you go. Built for people who train or diet.

> Status: **Phase A, clickable prototype.** Screens and calculations work with sample data in the browser. Accounts, a real database and USDA food search arrive in later phases.

## Features in this phase

- Sign up / log in screens (prototype: any input signs you in)
- Onboarding that suggests a daily calorie and macro target (Mifflin-St Jeor + activity factor)
- **Today**: four meals, a calorie ring and macro bars that update the moment you add or remove food
- **Add food**: search foods, pick grams or a portion, preview the macros, or create a custom food
- **Recipes**: build a dish from ingredients and get per-serving values
- **Week**: seven days against your target, with a weekly average
- **Profile**: edit your details and target
- Installable as a PWA on phones

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · vite-plugin-pwa · Vercel

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # nutrition maths tests (Vitest)
npm run build    # production build in dist/
```

## Deployment

The app is hosted on Vercel. Every push to `main` goes live, and every pull request gets its own preview link, posted on the PR. `vercel.json` sends all routes to `index.html` so links such as `/week` work after a page reload.

## Project structure

```
src/
  components/   shared UI (cards, inputs, macro bars, layout, food search)
  data/         types and sample data
  lib/          nutrition maths, dates, ids
  screens/      one file per screen
  state/        app state (in memory for now; Supabase in phase C)
```

## Disclaimer

Calorie and macro targets are estimates for information only, not medical advice. Talk to a doctor or registered dietitian before changing your diet.
