alter table public.contacts add column discovery_ref text check (char_length(discovery_ref) <= 100);
create unique index contacts_owner_discovery_ref on public.contacts(user_id, discovery_ref);
grant insert (discovery_ref, source_kind) on public.contacts to authenticated;
