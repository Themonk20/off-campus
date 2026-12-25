create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  full_name text check (char_length(full_name) <= 160),
  company_name text check (char_length(company_name) <= 160),
  title text check (char_length(title) <= 160),
  department text check (char_length(department) <= 100),
  location text check (char_length(location) <= 160),
  email text check (char_length(email) <= 254),
  email_normalized text generated always as (nullif(lower(btrim(email)), '')) stored,
  profile_url text check (char_length(profile_url) <= 500 and profile_url ~ '^https?://'),
  notes text check (char_length(notes) <= 2000),
  source_kind text not null default 'manual' check (source_kind in ('manual', 'csv', 'pdf', 'discovery')),
  verification_state text not null default 'not_searched'
    check (verification_state in ('not_searched', 'found', 'verified', 'unverified', 'risky', 'invalid', 'not_found', 'manually_added')),
  verified_at timestamptz,
  suppressed boolean not null default false,
  search_text text generated always as (
    coalesce(full_name, '') || ' ' || coalesce(company_name, '') || ' ' || coalesce(title, '') || ' ' ||
    coalesce(department, '') || ' ' || coalesce(location, '') || ' ' || coalesce(email, '')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision integer not null default 1,
  check (nullif(btrim(full_name), '') is not null or email_normalized is not null)
);

create unique index contacts_owner_email_idx on public.contacts (user_id, email_normalized) where email_normalized is not null;
create index contacts_owner_recent_idx on public.contacts (user_id, created_at desc, id desc);

create function public.update_contact_metadata() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or lower(btrim(new.email)) is distinct from lower(btrim(old.email)) then
    new.verification_state := case when nullif(btrim(new.email), '') is null then 'not_searched' else 'manually_added' end;
    new.verified_at := null;
  end if;

  if tg_op = 'UPDATE' then
    new.updated_at := now();
    new.revision := old.revision + 1;
  end if;

  return new;
end;
$$;

create trigger contact_metadata before insert or update on public.contacts
for each row execute function public.update_contact_metadata();

alter table public.contacts enable row level security;
revoke all on public.contacts from anon, authenticated;
grant select on public.contacts to authenticated;
grant insert (user_id, full_name, company_name, title, department, location, email, profile_url, notes, suppressed) on public.contacts to authenticated;
grant update (full_name, company_name, title, department, location, email, profile_url, notes, suppressed) on public.contacts to authenticated;
create policy "Owners read their contacts" on public.contacts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Owners insert their contacts" on public.contacts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Owners edit their contacts" on public.contacts for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
