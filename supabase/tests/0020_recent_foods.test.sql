\set ON_ERROR_STOP on
-- Run on a fresh scratch database after stub_supabase_auth.sql (see README).
\i ../migrations/0020_recent_foods.sql
\i ../migrations/0020_recent_foods.sql
delete from auth.mfa_factors where user_id='00000000-0000-0000-0000-000000000002';
set role authenticated;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
set request.jwt.claims='{"aal":"aal1"}';
-- 12 foods in order: only the newest 10 stay
insert into public.recent_foods(user_id, food_id, portion, used_at)
  select '00000000-0000-0000-0000-000000000002', 'fruit/f' || g, 'medium', timestamptz '2026-12-01 10:00:00+00' + g * interval '1 second' from generate_series(1, 12) g;
select 'kept (expect 10)', count(*) from public.recent_foods;
select 'oldest kept (expect fruit/f3)', food_id from public.recent_foods order by used_at asc limit 1;
-- same food again: moves to the top with the new size, no extra row
insert into public.recent_foods(user_id, food_id, portion, used_at) values ('00000000-0000-0000-0000-000000000002', 'fruit/f3', 'large', timestamptz '2026-12-01 11:00:00+00')
  on conflict (user_id, food_id) do update set portion = excluded.portion, used_at = excluded.used_at;
select 'still 10, f3 large and newest (expect fruit/f3 large)', food_id, portion from public.recent_foods order by used_at desc limit 1;
do $$ begin
  begin insert into public.recent_foods(user_id, food_id, portion) values ('00000000-0000-0000-0000-000000000001','fruit/x','small'); raise exception 'FAIL: inserted for another user'; exception when insufficient_privilege then raise notice 'ok: other-user insert blocked'; end;
  begin insert into public.recent_foods(user_id, food_id, portion) values ('00000000-0000-0000-0000-000000000002','fruit/x','huge'); raise exception 'FAIL: bad portion'; exception when check_violation then raise notice 'ok: bad portion rejected'; end;
  begin insert into public.recent_foods(user_id, food_id, portion) values ('00000000-0000-0000-0000-000000000002','Bad Food!','small'); raise exception 'FAIL: bad food id'; exception when check_violation then raise notice 'ok: bad food id rejected'; end;
end $$;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select 'other user sees (expect 0)', count(*) from public.recent_foods;
delete from public.recent_foods;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select 'untouched (expect 10)', count(*) from public.recent_foods;
reset role;
set role anon;
do $$ begin
  begin perform count(*) from public.recent_foods; raise exception 'FAIL: anon read'; exception when insufficient_privilege then raise notice 'ok: anon blocked'; end;
end $$;
reset role;
-- two-step rule: enrolled person on aal1 is blocked
insert into auth.mfa_factors(user_id, status) values ('00000000-0000-0000-0000-000000000002','verified');
set role authenticated;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
do $$ begin
  begin insert into public.recent_foods(user_id, food_id, portion) values ('00000000-0000-0000-0000-000000000002','fruit/y','small'); raise exception 'FAIL: aal1 write allowed'; exception when insufficient_privilege then raise notice 'ok: enrolled aal1 write blocked'; end;
end $$;
reset role;
