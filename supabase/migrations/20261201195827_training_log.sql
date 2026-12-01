create table public.training_workouts (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  started_at timestamptz not null,
  exercises jsonb not null check (
    jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) between 1 and 20
    and octet_length(exercises::text) <= 80000
  ),
  primary key (user_id, id)
);

create table public.training_routines (
  user_id uuid not null references auth.users(id) on delete cascade,
  id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  updated_at timestamptz not null,
  exercises jsonb not null check (
    jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) between 1 and 20
    and octet_length(exercises::text) <= 10000
  ),
  primary key (user_id, id)
);

create index training_workouts_history on public.training_workouts (user_id, started_at desc, id desc);
create index training_routines_history on public.training_routines (user_id, updated_at desc, id desc);

alter table public.training_workouts enable row level security;
alter table public.training_routines enable row level security;

revoke all on public.training_workouts, public.training_routines from public, anon, authenticated;
grant select, insert, update, delete on public.training_workouts, public.training_routines to authenticated;

create policy "Users manage their own workouts" on public.training_workouts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own routines" on public.training_routines
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

