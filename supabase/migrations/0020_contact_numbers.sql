-- "My people": more than one phone number per person, each marked Home, Business or Mobile.
-- The first number stays in emergency_contacts.phone (now with its kind in phone_kind). Extra numbers, up to 4, go in
-- more_phones as [{"kind":"home","phone":"+16135550100"}]. Saved single numbers keep working and count as Mobile.
-- Same owner-only rules as 0010: nothing else changes. Fake data only until the Supabase region is settled. Requires 0010.

alter table public.emergency_contacts
  add column if not exists phone_kind text not null default 'mobile',
  add column if not exists more_phones jsonb not null default '[]'::jsonb;

alter table public.emergency_contacts drop constraint if exists emergency_contacts_phone_kind_check;
alter table public.emergency_contacts add constraint emergency_contacts_phone_kind_check check (phone_kind in ('home','business','mobile'));

create or replace function public.emergency_more_phones_ok(j jsonb) returns boolean
language sql immutable set search_path = public as $$
  select case
    when jsonb_typeof(j) <> 'array' or jsonb_array_length(j) > 4 then false
    else not exists (
      select 1 from jsonb_array_elements(j) e
      where jsonb_typeof(e) <> 'object'
         or coalesce(e ->> 'kind', '') not in ('home','business','mobile')
         or coalesce(e ->> 'phone', '') !~ '^\+[1-9][0-9]{6,14}$'
    )
  end
$$;

alter table public.emergency_contacts drop constraint if exists emergency_contacts_more_phones_check;
alter table public.emergency_contacts add constraint emergency_contacts_more_phones_check check (public.emergency_more_phones_ok(more_phones));

-- People can change the two new columns, like the other fields they edit.
grant update (name, relationship, phone, phone_kind, more_phones) on public.emergency_contacts to authenticated;
