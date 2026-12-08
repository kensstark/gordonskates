-- GordonSkates initial schema.
-- Every user-owned table has row-level security so a signed-in user can only
-- read and write their own rows. The anon role gets nothing.


-- ─── Profiles ────────────────────────────────────────────────────────────────
create table public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  display_name    text check (char_length(display_name) <= 60),
  goals           text[] not null default '{}',
  sex             text check (sex in ('male', 'female', 'unspecified')),
  birth_year      smallint check (birth_year between 1900 and 2100),
  height_cm       numeric(5,1) check (height_cm between 50 and 260),
  weight_kg       numeric(5,1) check (weight_kg between 20 and 400),
  activity_level  text check (activity_level in ('sedentary','light','moderate','very','extra')),
  cooking_skill   text check (cooking_skill in ('beginner','intermediate','advanced')),
  household_size  smallint check (household_size between 1 and 20),
  dietary_prefs   text[] not null default '{}',
  allergies       text[] not null default '{}',
  calorie_target  integer check (calorie_target between 800 and 6000),
  protein_target_g integer check (protein_target_g between 0 and 400),
  carbs_target_g  integer check (carbs_target_g between 0 and 1000),
  fat_target_g    integer check (fat_target_g between 0 and 400),
  health_data_consent_at timestamptz,
  terms_accepted_at      timestamptz,
  onboarded_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ─── Pantry ──────────────────────────────────────────────────────────────────
create table public.pantry_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  quantity    numeric(10,2) check (quantity >= 0),
  unit        text check (char_length(unit) <= 16),
  category    text not null default 'Other'
              check (category in ('Protein','Vegetables','Fruit','Carbs','Dairy','Fats','Flavour','Other')),
  location    text not null default 'fridge' check (location in ('fridge','freezer','pantry')),
  expires_on  date,
  barcode     text check (barcode ~ '^[0-9]{6,14}$'),
  source      text not null default 'manual' check (source in ('manual','scan','barcode')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index pantry_items_user_idx on public.pantry_items (user_id, location);

-- ─── Food log ────────────────────────────────────────────────────────────────
-- Nutrients are copied onto the row at log time so history never changes if a
-- source database revises a value.
create table public.food_logs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on      date not null default current_date,
  meal          text not null check (meal in ('breakfast','lunch','dinner','snack')),
  food_name     text not null check (char_length(food_name) between 1 and 160),
  brand         text check (char_length(brand) <= 120),
  source        text not null check (source in ('usda','off','custom','recipe')),
  source_id     text check (char_length(source_id) <= 64),
  grams         numeric(7,1) not null check (grams > 0 and grams <= 5000),
  kcal          numeric(7,1) not null check (kcal >= 0),
  protein_g     numeric(6,1) not null default 0 check (protein_g >= 0),
  carbs_g       numeric(6,1) not null default 0 check (carbs_g >= 0),
  fat_g         numeric(6,1) not null default 0 check (fat_g >= 0),
  fiber_g       numeric(6,1) check (fiber_g >= 0),
  sugar_g       numeric(6,1) check (sugar_g >= 0),
  sodium_mg     numeric(7,1) check (sodium_mg >= 0),
  created_at    timestamptz not null default now()
);
create index food_logs_user_day_idx on public.food_logs (user_id, eaten_on);

-- ─── Shopping list ───────────────────────────────────────────────────────────
create table public.shopping_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  quantity    text check (char_length(quantity) <= 32),
  for_recipe  text check (char_length(for_recipe) <= 120),
  checked     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index shopping_items_user_idx on public.shopping_items (user_id);

-- ─── AI usage (server-written only, for rate limiting) ───────────────────────
create table public.ai_usage (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('chat','scan','suggest')),
  created_at timestamptz not null default now()
);
create index ai_usage_user_time_idx on public.ai_usage (user_id, created_at);

-- ─── Food search cache (server-written only) ─────────────────────────────────
-- Open Food Facts allows ~10 searches/min per IP, so results are cached.
create table public.food_search_cache (
  query_key  text primary key,
  results    jsonb not null,
  created_at timestamptz not null default now()
);

-- ─── updated_at triggers ─────────────────────────────────────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger pantry_items_touch before update on public.pantry_items
  for each row execute function public.touch_updated_at();

-- ─── New user → empty profile ────────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Row-level security ──────────────────────────────────────────────────────
alter table public.profiles          enable row level security;
alter table public.pantry_items      enable row level security;
alter table public.food_logs         enable row level security;
alter table public.shopping_items    enable row level security;
alter table public.ai_usage          enable row level security;
alter table public.food_search_cache enable row level security;

create policy "own profile: read"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile: update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own pantry" on public.pantry_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own food logs" on public.food_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own shopping items" on public.shopping_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ai_usage and food_search_cache: no policies, so only the service role
-- (edge functions) can touch them.

revoke all on public.ai_usage, public.food_search_cache from anon, authenticated;
