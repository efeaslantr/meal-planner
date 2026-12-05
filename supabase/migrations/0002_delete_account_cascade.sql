-- Phase G: let "Delete account" remove everything in one go.
--
-- Deleting a user cascades to their custom foods. Recipe ingredients and meal entries that point at
-- those foods blocked that delete, so they now go with the food too. (Their recipes and meal plans
-- are deleted by the same cascade anyway.)

alter table public.recipe_ingredients
  drop constraint recipe_ingredients_food_id_fkey,
  add constraint recipe_ingredients_food_id_fkey foreign key (food_id) references public.foods (id) on delete cascade;

alter table public.meal_entries
  drop constraint meal_entries_food_id_fkey,
  add constraint meal_entries_food_id_fkey foreign key (food_id) references public.foods (id) on delete cascade;
