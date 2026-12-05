# Macro Meal Planner

Plan your daily and weekly meals and see calories, protein, carbs and fat add up as you go. Built for people who train or diet.

> Status: **Phase C, accounts and database.** Sign-up, sign-in and your profile and daily target are stored in Supabase. Foods, recipes and the meal plan still use sample data in the browser; they move to the database in the next phases.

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

## Database (Supabase)

1. Create a Supabase project (EU region).
2. In **SQL Editor**, run `supabase/migrations/0001_init.sql` once. It creates every table with Row Level Security, so each user can only read and change their own rows.
3. Copy `.env.example` to `.env.local` and fill in the Project URL and anon key. Without them the app runs in **demo mode** on sample data.

`supabase/tests/rls_check.sql` checks the security rules on a local Postgres.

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
