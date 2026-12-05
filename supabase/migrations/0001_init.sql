-- Macro Meal Planner: initial schema (roadmap section 5)
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Every table has Row Level Security (RLS): a user can only see and change their own rows.

-- ---------- Profiles: one row per user ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  sex text not null check (sex in ('male', 'female')),
  birth_date date not null,
  height_cm numeric(5, 1) not null check (height_cm between 100 and 250),
  weight_kg numeric(5, 1) not null check (weight_kg between 30 and 300),
  activity_level text not null check (activity_level in ('sedentary', 'light', 'moderate', 'very', 'extra')),
  goal text not null check (goal in ('cut', 'maintain', 'bulk')),
  health_data_consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Daily targets: a new row whenever the target changes, so past days keep their old target ----------
create table public.daily_targets (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  calories_kcal numeric(6, 1) not null check (calories_kcal > 0),
  protein_g numeric(6, 1) not null check (protein_g >= 0),
  carbs_g numeric(6, 1) not null check (carbs_g >= 0),
  fat_g numeric(6, 1) not null check (fat_g >= 0),
  valid_from date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, valid_from)
);

-- ---------- Foods: shared USDA / Open Food Facts rows (owner_id null) and private custom foods ----------
create table public.foods (
  id bigint generated always as identity primary key,
  source text not null check (source in ('usda', 'off', 'custom')),
  source_id text,
  name text not null,
  brand text,
  kcal_per_100g numeric(7, 2) not null check (kcal_per_100g >= 0),
  protein_per_100g numeric(6, 2) not null default 0 check (protein_per_100g >= 0),
  carbs_per_100g numeric(6, 2) not null default 0 check (carbs_per_100g >= 0),
  fat_per_100g numeric(6, 2) not null default 0 check (fat_per_100g >= 0),
  owner_id uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((source = 'custom') = (owner_id is not null)),
  unique (source, source_id)
);

create table public.food_portions (
  id bigint generated always as identity primary key,
  food_id bigint not null references public.foods (id) on delete cascade,
  label text not null,
  grams numeric(7, 2) not null check (grams > 0)
);

-- ---------- Recipes ----------
create table public.recipes (
  id bigint generated always as identity primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  servings numeric(5, 2) not null default 1 check (servings > 0),
  cooked_weight_g numeric(7, 1) check (cooked_weight_g > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipe_ingredients (
  id bigint generated always as identity primary key,
  recipe_id bigint not null references public.recipes (id) on delete cascade,
  food_id bigint not null references public.foods (id),
  amount_g numeric(7, 1) not null check (amount_g > 0),
  position int not null default 0
);

-- ---------- Meal plans: one row per user per day, entries hang off it ----------
create table public.meal_plans (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  unique (user_id, date)
);

create table public.meal_entries (
  id bigint generated always as identity primary key,
  meal_plan_id bigint not null references public.meal_plans (id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  food_id bigint references public.foods (id),
  recipe_id bigint references public.recipes (id) on delete cascade,
  amount_g numeric(7, 1) check (amount_g > 0),
  servings numeric(5, 2) check (servings > 0),
  position int not null default 0,
  created_at timestamptz not null default now(),
  -- an entry is either a food with grams or a recipe with servings, never both
  check (
    (food_id is not null and amount_g is not null and recipe_id is null and servings is null)
    or (recipe_id is not null and servings is not null and food_id is null and amount_g is null)
  )
);

create index on public.daily_targets (user_id, valid_from desc);
create index on public.foods (owner_id);
create index on public.foods using gin (to_tsvector('english', name));
create index on public.food_portions (food_id);
create index on public.recipes (owner_id);
create index on public.recipe_ingredients (recipe_id);
create index on public.meal_entries (meal_plan_id);

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.daily_targets enable row level security;
alter table public.foods enable row level security;
alter table public.food_portions enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.meal_plans enable row level security;
alter table public.meal_entries enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own targets" on public.daily_targets
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Shared foods are readable by everyone signed in; custom foods only by their owner.
-- Shared foods are written by the server (Edge Function, phase D), not by the browser.
create policy "read shared and own foods" on public.foods
  for select to authenticated using (owner_id is null or owner_id = (select auth.uid()));
create policy "write own custom foods" on public.foods
  for insert to authenticated with check (source = 'custom' and owner_id = (select auth.uid()));
create policy "update own custom foods" on public.foods
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "delete own custom foods" on public.foods
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy "read portions of visible foods" on public.food_portions
  for select to authenticated using (
    exists (select 1 from public.foods f where f.id = food_id and (f.owner_id is null or f.owner_id = (select auth.uid())))
  );
create policy "write portions of own foods" on public.food_portions
  for all to authenticated
  using (exists (select 1 from public.foods f where f.id = food_id and f.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.foods f where f.id = food_id and f.owner_id = (select auth.uid())));

create policy "own recipes" on public.recipes
  for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "ingredients of own recipes" on public.recipe_ingredients
  for all to authenticated
  using (exists (select 1 from public.recipes r where r.id = recipe_id and r.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.recipes r where r.id = recipe_id and r.owner_id = (select auth.uid())));

create policy "own meal plans" on public.meal_plans
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "entries of own meal plans" on public.meal_entries
  for all to authenticated
  using (exists (select 1 from public.meal_plans p where p.id = meal_plan_id and p.user_id = (select auth.uid())))
  with check (exists (select 1 from public.meal_plans p where p.id = meal_plan_id and p.user_id = (select auth.uid())));

-- ---------- Keep updated_at fresh ----------
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger recipes_touch before update on public.recipes
  for each row execute function public.touch_updated_at();
