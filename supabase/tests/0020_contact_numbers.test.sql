\set ON_ERROR_STOP on
-- Run on a fresh scratch database after stub_supabase_auth.sql and 0010 (see README).
\i ../migrations/0010_emergency_contacts.sql
insert into public.emergency_contacts(user_id, name, relationship, phone) values ('00000000-0000-0000-0000-000000000002','Old single','friend','+16135550100');
\i ../migrations/0020_contact_numbers.sql
\i ../migrations/0020_contact_numbers.sql
select 'old row is mobile with no more numbers (expect mobile, [])', phone_kind, more_phones from public.emergency_contacts;
delete from auth.mfa_factors where user_id='00000000-0000-0000-0000-000000000002';
set role authenticated;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
set request.jwt.claims='{"aal":"aal1"}';
update public.emergency_contacts set phone_kind='home', more_phones='[{"kind":"business","phone":"+16135550101"},{"kind":"mobile","phone":"+447700900123"}]'::jsonb where name='Old single';
select 'saved (expect home, 2)', phone_kind, jsonb_array_length(more_phones) from public.emergency_contacts;
do $$ begin
  begin update public.emergency_contacts set phone_kind='work'; raise exception 'FAIL: bad kind'; exception when check_violation then raise notice 'ok: unknown kind rejected'; end;
  begin update public.emergency_contacts set more_phones='[{"kind":"work","phone":"+16135550101"}]'::jsonb; raise exception 'FAIL: bad extra kind'; exception when check_violation then raise notice 'ok: unknown extra kind rejected'; end;
  begin update public.emergency_contacts set more_phones='[{"kind":"home","phone":"6135550101"}]'::jsonb; raise exception 'FAIL: no plus'; exception when check_violation then raise notice 'ok: extra number without plus rejected'; end;
  begin update public.emergency_contacts set more_phones='[{"kind":"home"}]'::jsonb; raise exception 'FAIL: missing phone'; exception when check_violation then raise notice 'ok: extra number missing rejected'; end;
  begin update public.emergency_contacts set more_phones='["+16135550101"]'::jsonb; raise exception 'FAIL: not objects'; exception when check_violation then raise notice 'ok: plain text entries rejected'; end;
  begin update public.emergency_contacts set more_phones='{"kind":"home"}'::jsonb; raise exception 'FAIL: not array'; exception when check_violation then raise notice 'ok: non-array rejected'; end;
  begin update public.emergency_contacts set more_phones='[{"kind":"home","phone":"+16135550101"},{"kind":"home","phone":"+16135550102"},{"kind":"home","phone":"+16135550103"},{"kind":"home","phone":"+16135550104"},{"kind":"home","phone":"+16135550105"}]'::jsonb; raise exception 'FAIL: 5 extras'; exception when check_violation then raise notice 'ok: more than 4 extra numbers rejected'; end;
  begin update public.emergency_contacts set user_id='00000000-0000-0000-0000-000000000001'; raise exception 'FAIL: owner changed'; exception when insufficient_privilege then raise notice 'ok: owner column cannot be updated'; end;
end $$;
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
select 'other user sees (expect 0)', count(*) from public.emergency_contacts;
update public.emergency_contacts set phone_kind='business';
set request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select 'untouched by other user (expect home)', phone_kind from public.emergency_contacts;
reset role;
do $$ begin set role anon; begin perform 1 from public.emergency_contacts; raise exception 'FAIL: anon read'; exception when insufficient_privilege then raise notice 'ok: anon blocked'; end; end $$;
