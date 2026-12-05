# Macro Meal Planner

Plan your daily and weekly meals and see calories, protein, carbs and fat add up as you go. Built for people who train or diet.

> Status: **Phase F, saved meal plan.** Accounts, profiles, targets, foods, recipes and the meal plan are all stored in Supabase, and food search uses USDA FoodData Central. Next: phase G (tests, privacy pages, data export, account delete).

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

## Food data

Search goes through our own Vercel Function, `api/foods.ts`, so the USDA key never reaches the browser. A food you pick is saved once into the shared `foods` table, so later lookups don't call USDA again. Data: [USDA FoodData Central](https://fdc.nal.usda.gov/) (public domain, CC0).

Server-only environment variables (Vercel, never prefixed with `VITE_`):

| Name | Where to get it |
| --- | --- |
| `USDA_API_KEY` | https://fdc.nal.usda.gov/api-key-signup |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → secret / service_role |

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
