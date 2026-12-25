create table public.contact_csv_imports (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  import_id uuid not null,
  filename text not null check (length(filename) between 1 and 255),
  created_at timestamptz not null default now(),
  result jsonb not null default '[]',
  primary key (user_id, import_id)
);

alter table public.contact_csv_imports enable row level security;
revoke all on public.contact_csv_imports from anon, authenticated;

create function public.commit_contact_csv(p_id uuid, p_filename text, p_rows jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  owner uuid := auth.uid();
  entry jsonb;
  val jsonb;
  keys jsonb;
  email_value text;
  affected uuid;
  outcome text;
  results jsonb := '[]';
begin
  if owner is null or p_id is null or p_rows is null or jsonb_typeof(p_rows) <> 'array'
    or jsonb_array_length(p_rows) not between 1 and 2500 then
    raise exception 'Invalid import';
  end if;

  insert into public.contact_csv_imports(user_id, import_id, filename) values (owner, p_id, p_filename)
    on conflict do nothing;
  if not found then
    select result into results from public.contact_csv_imports where user_id = owner and import_id = p_id;
    return results;
  end if;

  for entry in select value from jsonb_array_elements(p_rows) loop
    val := entry->'values';
    keys := entry->'updates';
    email_value := nullif(btrim(val->>'email'), '');
    affected := null;
    outcome := 'conflict';
    if (email_value is not null and email_value !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
      or (email_value is null and nullif(btrim(val->>'full_name'), '') is null) then
      raise exception 'Invalid contact';
    end if;

    if entry->>'id' is null then
      insert into public.contacts(user_id, full_name, company_name, title, department, location, email, profile_url, notes, source_kind)
      values (owner, nullif(val->>'full_name',''), nullif(val->>'company_name',''), nullif(val->>'title',''),
        nullif(val->>'department',''), nullif(val->>'location',''), email_value,
        nullif(val->>'profile_url',''), nullif(val->>'notes',''), 'csv')
      on conflict (user_id, email_normalized) where email_normalized is not null do nothing returning id into affected;
      if affected is not null then outcome := 'imported'; end if;
    elsif keys ?| array['full_name','company_name','title','department','location','profile_url','notes'] then
      update public.contacts set
        full_name = case when keys ? 'full_name' then coalesce(nullif(val->>'full_name',''),full_name) else full_name end,
        company_name = case when keys ? 'company_name' then coalesce(nullif(val->>'company_name',''),company_name) else company_name end,
        title = case when keys ? 'title' then coalesce(nullif(val->>'title',''),title) else title end,
        department = case when keys ? 'department' then coalesce(nullif(val->>'department',''),department) else department end,
        location = case when keys ? 'location' then coalesce(nullif(val->>'location',''),location) else location end,
        profile_url = case when keys ? 'profile_url' then coalesce(nullif(val->>'profile_url',''),profile_url) else profile_url end,
        notes = case when keys ? 'notes' then coalesce(nullif(val->>'notes',''),notes) else notes end
      where user_id = owner and id = (entry->>'id')::uuid and revision = (entry->>'revision')::int
        and email_normalized = lower(email_value) returning id into affected;
      if affected is not null then outcome := 'updated'; end if;
    end if;
    results := results || jsonb_build_array(jsonb_build_object('line', (entry->>'line')::int, 'outcome', outcome));
  end loop;

  update public.contact_csv_imports set result = results where user_id = owner and import_id = p_id;
  return results;
end;
$$;

revoke all on function public.commit_contact_csv(uuid, text, jsonb) from public, anon;
grant execute on function public.commit_contact_csv(uuid, text, jsonb) to authenticated;

create or replace function public.update_contact_metadata() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or lower(btrim(new.email)) is distinct from lower(btrim(old.email)) then
    new.verification_state := case
      when nullif(btrim(new.email), '') is null then 'not_searched'
      when tg_op = 'INSERT' and new.source_kind = 'csv' then 'unverified'
      else 'manually_added' end;
    new.verified_at := null;
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now();
    new.revision := old.revision + 1;
  end if;
  return new;
end;
$$;
