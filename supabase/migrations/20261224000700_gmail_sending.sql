create table public.gmail_connections (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  email text not null,
  refresh_token text not null
);
alter table public.gmail_connections enable row level security;
revoke all on public.gmail_connections from anon, authenticated;
grant select, insert, update, delete on public.gmail_connections to service_role;

create table public.outreach_send_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  draft_id uuid not null,
  revision integer not null,
  recipient_email text not null,
  sender_email text not null,
  subject text not null,
  attachment text,
  status text not null default 'sending' check (status in ('sending','sent','failed','uncertain')),
  detail text,
  gmail_id text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
alter table public.outreach_send_attempts enable row level security;
revoke all on public.outreach_send_attempts from anon, authenticated;
grant select on public.outreach_send_attempts to authenticated;
grant select, insert, update on public.outreach_send_attempts to service_role;
create policy "Owners read send history" on public.outreach_send_attempts for select to authenticated
  using ((select auth.uid()) = user_id);
create index outreach_send_history on public.outreach_send_attempts(user_id, created_at desc);
create unique index outreach_send_once on public.outreach_send_attempts(draft_id, revision)
  where status in ('sending','sent','uncertain');

create function public.claim_outreach_send(p_user uuid, p_draft uuid, p_revision integer, p_sender text, p_limit integer)
returns uuid language plpgsql set search_path = '' as $$
declare
  draft public.outreach_drafts%rowtype;
  contact public.contacts%rowtype;
  filename text;
  attempt uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 42));

  select * into draft from public.outreach_drafts
    where id = p_draft and user_id = p_user and revision = p_revision for share;
  if not found or draft.reviewed_at is null or btrim(draft.subject) = '' or btrim(draft.body) = '' then return null; end if;
  select * into contact from public.contacts where id = draft.contact_id and user_id = p_user for share;
  if not found or contact.suppressed or contact.verification_state = 'invalid'
    or contact.email is null or contact.email is distinct from draft.reviewed_email then return null; end if;
  if draft.version_id is not null then
    select v.filename || ' · v' || v.version_no into filename from public.resume_versions v
      join public.resumes r on r.id = v.resume_id and r.user_id = v.user_id
      where v.id = draft.version_id and r.user_id = p_user and r.archived_at is null for share of r;
    if not found then return null; end if;
  end if;

  if (select count(*) from public.outreach_send_attempts where user_id = p_user
    and created_at >= date_trunc('day', now(), 'UTC') and status in ('sending','sent','uncertain')) >= p_limit then
    return null;
  end if;

  insert into public.outreach_send_attempts(user_id,draft_id,revision,recipient_email,sender_email,subject,attachment)
    values (p_user,p_draft,p_revision,contact.email,p_sender,draft.subject,filename)
    on conflict do nothing returning id into attempt;
  return attempt;
end;
$$;
revoke all on function public.claim_outreach_send(uuid,uuid,integer,text,integer) from public, anon, authenticated;
grant execute on function public.claim_outreach_send(uuid,uuid,integer,text,integer) to service_role;
