-- Recent foods: the last 10 different foods a person added to a plate, with the size they last chose, so the Add food screen can offer them as one-tap buttons.
--   One row per person and food (food_id is the app's own food id, no free text). The app writes it when a plate is saved with Done.
--   At most 10 rows per person: a trigger deletes the oldest. Owner-only. Rows can be updated (same food again moves it to the top with its new size).
--   No target, limit or label is stored. Photos are never stored here.
--   Needs 0005 (has_verified_mfa). Safe to run twice. Fake data only until the region is settled.
-- Do not put this table's contents in logs: eating habits can reveal health information.

create table if not exists public.recent_foods (
  user_id uuid not null references auth.users (id) on delete cascade,
  food_id text not null check (food_id ~ '^[a-z0-9][a-z0-9/_-]{0,79}$'),
  portion text not null check (portion in ('small', 'medium', 'large')),
  used_at timestamptz not null default now(),
  primary key (user_id, food_id)
);

create index if not exists recent_foods_user_used_idx on public.recent_foods (user_id, used_at desc);

-- Keep only the 10 newest per person.
create or replace function public.recent_foods_trim() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  delete from public.recent_foods r
  where r.user_id = new.user_id
    and (r.user_id, r.food_id) not in (
      select user_id, food_id from public.recent_foods where user_id = new.user_id order by used_at desc, food_id limit 10);
  return null;
end $$;

drop trigger if exists recent_foods_trim_trg on public.recent_foods;
create trigger recent_foods_trim_trg after insert or update on public.recent_foods
  for each row execute function public.recent_foods_trim();

alter table public.recent_foods enable row level security;
revoke all on public.recent_foods from public, anon;
grant select, insert, update, delete on public.recent_foods to authenticated;

drop policy if exists recent_foods_select_own on public.recent_foods;
drop policy if exists recent_foods_insert_own on public.recent_foods;
drop policy if exists recent_foods_update_own on public.recent_foods;
drop policy if exists recent_foods_delete_own on public.recent_foods;
drop policy if exists require_aal2_if_enrolled on public.recent_foods;

create policy recent_foods_select_own on public.recent_foods for select to authenticated using (user_id = (select auth.uid()));
create policy recent_foods_insert_own on public.recent_foods for insert to authenticated with check (user_id = (select auth.uid()));
create policy recent_foods_update_own on public.recent_foods for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy recent_foods_delete_own on public.recent_foods for delete to authenticated using (user_id = (select auth.uid()));
create policy require_aal2_if_enrolled on public.recent_foods as restrictive for all to authenticated
  using ((auth.jwt() ->> 'aal') = 'aal2' or not public.has_verified_mfa())
  with check ((auth.jwt() ->> 'aal') = 'aal2' or not public.has_verified_mfa());
