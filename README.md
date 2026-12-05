# Macro Meal Planner

Plan your daily and weekly meals and see calories, protein, carbs and fat add up as you go. Built for people who train or diet.

> Status: **MVP complete (phases A–G).** Accounts, profiles, targets, foods, recipes and the meal plan are stored in Supabase, food search uses USDA FoodData Central, and you can export or delete your data.

<p>
  <img src="docs/screenshots/today.png" width="200" alt="Today: calorie ring and meals">
  <img src="docs/screenshots/add-food.png" width="200" alt="Add food: search">
  <img src="docs/screenshots/recipe.png" width="200" alt="Recipe editor">
  <img src="docs/screenshots/week.png" width="200" alt="Week overview">
</p>

## Features

- Email sign-up and sign-in (Supabase Auth, email confirmation)
- Onboarding that suggests a daily calorie and macro target (Mifflin-St Jeor + activity factor), with explicit consent for health data
- **Today**: four meals, a calorie ring and macro bars that update the moment you add or remove food; saved in the background
- **Add food**: search USDA FoodData Central, pick grams or a portion, preview the macros, or create a custom food
- **Recipes**: build a dish from ingredients and get per-serving values
- **Week**: seven days against your target, with a weekly average
- **Profile**: edit your details and target, **export all your data** as JSON, **delete your account**
- Privacy policy (`/privacy`) and health disclaimer (`/disclaimer`)
- Installable as a PWA on phones

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router · vite-plugin-pwa · Vercel

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (Vitest)
npm run e2e      # end-to-end tests in a browser, demo mode (Playwright)
npm run build    # production build in dist/
```

## Database (Supabase)

1. Create a Supabase project (EU region).
2. In **SQL Editor**, run each file in `supabase/migrations/` once, in order (`0001_init.sql`, then `0002_delete_account_cascade.sql`). It creates every table with Row Level Security, so each user can only read and change their own rows.
3. Copy `.env.example` to `.env.local` and fill in the Project URL and anon key. Without them the app runs in **demo mode** on sample data.

`supabase/tests/rls_check.sql` checks the security rules on a local Postgres.

## Food data

Search goes through our own Vercel Function, `api/foods.ts`, so the USDA key never reaches the browser. A food you pick is saved once into the shared `foods` table, so later lookups don't call USDA again. Data: [USDA FoodData Central](https://fdc.nal.usda.gov/) (public domain, CC0).

Server-only environment variables (Vercel, never prefixed with `VITE_`):

| Name | Where to get it |
| --- | --- |
| `USDA_API_KEY` | https://fdc.nal.usda.gov/api-key-signup |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → secret / service_role. Also used by `api/account.ts` to delete accounts. |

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
