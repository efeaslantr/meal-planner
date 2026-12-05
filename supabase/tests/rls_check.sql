-- Row Level Security check: user B must not see or change user A's data.
-- Local Postgres only: run 00_local_auth_stub.sql, then ../migrations/0001_init.sql, then this file.
-- Expected: "A sees 1|2|1|1", "B sees 0|1|0|0|0|0", then 3 RLS errors, kcal still 165, and 1 check-constraint error.
\set ON_ERROR_STOP 1
grant select, insert, update, delete on all tables in schema public to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
insert into public.foods (source, source_id, name, kcal_per_100g, protein_per_100g) values ('usda', '171477', 'Chicken breast', 165, 31);

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into profiles (id, sex, birth_date, height_cm, weight_kg, activity_level, goal, health_data_consent_at)
  values (auth.uid(), 'male', '2001-01-01', 180, 80, 'moderate', 'cut', now());
insert into daily_targets (user_id, calories_kcal, protein_g, carbs_g, fat_g) values (auth.uid(), 2300, 160, 271.3, 63.9);
insert into foods (source, name, kcal_per_100g, owner_id) values ('custom', 'Simit', 300, auth.uid());
insert into recipes (owner_id, name, servings) values (auth.uid(), 'Soup', 4);
insert into recipe_ingredients (recipe_id, food_id, amount_g) select r.id, f.id, 200 from recipes r, foods f where f.source='usda';
insert into meal_plans (user_id, date) values (auth.uid(), '2026-12-05');
insert into meal_entries (meal_plan_id, meal_type, food_id, amount_g) select id, 'lunch', (select id from foods where source='usda'), 150 from meal_plans;
select 'A sees', (select count(*) from profiles) p, (select count(*) from foods) f, (select count(*) from recipes) r, (select count(*) from meal_entries) e;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
select 'B sees', (select count(*) from profiles) p, (select count(*) from foods) f, (select count(*) from recipes) r, (select count(*) from recipe_ingredients) i, (select count(*) from meal_entries) e, (select count(*) from daily_targets) t;
\set ON_ERROR_STOP 0
-- B tries to write into A's data / shared foods: all must fail
insert into profiles (id, sex, birth_date, height_cm, weight_kg, activity_level, goal, health_data_consent_at) values ('00000000-0000-0000-0000-00000000000a', 'male', '2001-01-01', 180, 80, 'moderate', 'cut', now());
insert into foods (source, source_id, name, kcal_per_100g) values ('usda', 'x', 'Fake', 1);
insert into meal_entries (meal_plan_id, meal_type, food_id, amount_g) select 1, 'lunch', 1, 100;
update foods set kcal_per_100g = 0 where source = 'usda';
select 'usda kcal still', kcal_per_100g from foods where source='usda';
-- bad entry: both food and recipe
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into meal_entries (meal_plan_id, meal_type, food_id, amount_g, recipe_id, servings) select 1, 'lunch', 1, 100, 1, 1;
