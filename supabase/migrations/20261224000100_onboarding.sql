create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  account_email text not null,
  professional_email text not null,
  education jsonb,
  experience jsonb,
  graduation_year integer check (graduation_year between 1900 and 2200),
  skills text[] not null default '{}',
  linkedin_url text,
  portfolio_url text,
  github_url text,
  resumes_reviewed_at timestamptz,
  onboarding_completed_at timestamptz,
  updated_at timestamptz not null default now(),
  revision integer not null default 1
);

create table public.career_preferences (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  target_roles text[] not null check (cardinality(target_roles) between 1 and 12),
  preferred_industries text[] not null default '{}',
  preferred_locations text[] not null default '{}',
  relocation text check (relocation in ('yes', 'remote', 'local')),
  tone text,
  send_cap integer not null default 10 check (send_cap between 1 and 20),
  updated_at timestamptz not null default now()
);

create table public.resumes (
  id uuid primary key,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  label text not null,
  category text not null check (category in ('general','product','data','engineering','strategy')),
  archived_at timestamptz,
  current_version_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  revision integer not null default 1,
  unique (user_id, id)
);

create table public.resume_versions (
  id uuid primary key,
  user_id uuid not null,
  resume_id uuid not null,
  version_no integer not null check (version_no > 0),
  filename text not null,
  storage_path text not null unique,
  sha256 text not null check (sha256 ~ '^[a-f0-9]{64}$'),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  mime text not null check (mime = 'application/pdf'),
  parse_state text not null default 'pending',
  extracted_text text,
  facts jsonb,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (user_id, resume_id) references public.resumes(user_id, id) on delete cascade,
  unique (resume_id, version_no),
  unique (user_id, resume_id, id),
  check (storage_path = user_id::text || '/' || resume_id::text || '/' || id::text || '.pdf')
);

alter table public.resumes add constraint resumes_own_current_version
  foreign key (user_id, id, current_version_id) references public.resume_versions(user_id, resume_id, id);

create index resumes_owner_active_idx on public.resumes (user_id, created_at) where archived_at is null;

alter table public.profiles enable row level security;
alter table public.career_preferences enable row level security;
alter table public.resumes enable row level security;
alter table public.resume_versions enable row level security;

revoke all on public.profiles, public.career_preferences, public.resumes, public.resume_versions from anon, authenticated;
grant select, insert, update on public.profiles, public.career_preferences, public.resumes to authenticated;
grant select, insert on public.resume_versions to authenticated;

create policy "Owners manage profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owners manage preferences" on public.career_preferences for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owners manage resumes" on public.resumes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owners read resume versions" on public.resume_versions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Owners insert resume versions" on public.resume_versions for insert to authenticated
  with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 10485760, array['application/pdf']);

create policy "Owners upload private resumes" on storage.objects for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners read private resumes" on storage.objects for select to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners clean up unregistered resume uploads" on storage.objects for delete to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.resume_versions where storage_path = name));

create function public.register_onboarding_resume(
  p_resume_id uuid, p_version_id uuid, p_filename text, p_hash text, p_size bigint
) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  insert into public.resumes(id, user_id, label, category)
    values (p_resume_id, owner_id, p_filename, 'general');
  insert into public.resume_versions(id, user_id, resume_id, version_no, filename, storage_path, sha256, size_bytes, mime)
    values (p_version_id, owner_id, p_resume_id, 1, p_filename,
            owner_id::text || '/' || p_resume_id::text || '/' || p_version_id::text || '.pdf',
            p_hash, p_size, 'application/pdf');
  update public.resumes set current_version_id = p_version_id where id = p_resume_id and user_id = owner_id;
end;
$$;

revoke all on function public.register_onboarding_resume(uuid, uuid, text, text, bigint) from public, anon;
grant execute on function public.register_onboarding_resume(uuid, uuid, text, text, bigint) to authenticated;
