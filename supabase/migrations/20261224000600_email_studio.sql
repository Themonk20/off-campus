alter table public.contacts add constraint contacts_owner_id_unique unique(user_id, id);

create table public.outreach_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  contact_id uuid not null,
  resume_id uuid,
  version_id uuid,
  subject text not null check (char_length(subject) <= 200),
  body text not null check (char_length(body) <= 20000),
  objective text not null,
  tone text not null,
  instructions text not null default '' check (char_length(instructions) <= 1000),
  reviewed_at timestamptz,
  reviewed_email text,
  revision integer not null default 1,
  updated_at timestamptz not null default now(),
  unique(user_id, contact_id),
  foreign key (user_id, contact_id) references public.contacts(user_id, id) on delete cascade,
  foreign key (user_id, resume_id, version_id) references public.resume_versions(user_id, resume_id, id),
  check ((resume_id is null) = (version_id is null)),
  check ((reviewed_at is null) = (reviewed_email is null))
);

alter table public.outreach_drafts enable row level security;
revoke all on public.outreach_drafts from anon, authenticated;
grant select, insert, update on public.outreach_drafts to authenticated;
create policy "Owners read their drafts" on public.outreach_drafts for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners create their drafts" on public.outreach_drafts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners update their drafts" on public.outreach_drafts for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.update_outreach_draft() returns trigger language plpgsql set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  if (new.contact_id, new.subject, new.body, new.resume_id, new.version_id)
    is distinct from (old.contact_id, old.subject, old.body, old.resume_id, old.version_id) then
    new.reviewed_at := null;
    new.reviewed_email := null;
  end if;
  return new;
end;
$$;
create trigger outreach_draft_update before update on public.outreach_drafts
for each row execute function public.update_outreach_draft();
