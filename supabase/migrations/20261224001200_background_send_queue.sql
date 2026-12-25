create table public.outreach_send_queue (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null,
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  draft_id uuid not null,
  revision integer not null,
  recipient_name text,
  recipient_email text not null,
  sender_email text not null,
  subject text not null,
  attachment text,
  status text not null default 'queued' check (status in ('queued','sending','sent','failed','uncertain')),
  detail text,
  attempt_id uuid references public.outreach_send_attempts(id) on delete set null,
  created_at timestamptz not null default now(),
  available_at timestamptz not null default now(),
  started_at timestamptz,
  submitted_at timestamptz,
  unique(user_id,draft_id,revision)
);
alter table public.outreach_send_queue enable row level security;
revoke all on public.outreach_send_queue from public, anon, authenticated;
grant select on public.outreach_send_queue to authenticated;
create policy "Owners read their send queue" on public.outreach_send_queue
  for select to authenticated using ((select auth.uid()) = user_id);
create index outreach_send_queue_ready on public.outreach_send_queue(available_at, created_at) where status = 'queued';
create index outreach_send_queue_owner_history on public.outreach_send_queue(user_id, created_at desc);

create function public.enqueue_outreach(p_user uuid, p_batch uuid, p_sender text, p_drafts jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  requested integer;
  inserted integer;
begin
  requested := jsonb_array_length(p_drafts);
  if requested is null or requested not between 1 and 20 then raise exception 'Invalid send batch'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 42));
  if (select count(*) from public.outreach_send_queue where user_id=p_user and batch_id=p_batch) = requested then
    return requested;
  end if;
  if not exists (select 1 from public.gmail_connections where user_id=p_user and email=p_sender) then
    raise exception 'Sender changed';
  end if;
  insert into public.outreach_send_queue(batch_id,user_id,draft_id,revision,recipient_name,recipient_email,sender_email,subject,attachment)
  select p_batch,p_user,d.id,d.revision,c.full_name,c.email,p_sender,d.subject,
    v.filename || ' · v' || v.version_no
  from jsonb_to_recordset(p_drafts) x(id uuid, revision integer)
  join public.outreach_drafts d on d.id=x.id and d.revision=x.revision and d.user_id=p_user
  join public.contacts c on c.id=d.contact_id and c.user_id=p_user
  left join public.resume_versions v on v.id=d.version_id and v.user_id=p_user
  left join public.resumes r on r.id=d.resume_id and r.user_id=p_user and r.archived_at is null
  where d.reviewed_at is not null and d.reviewed_email=c.email and not c.suppressed
    and c.verification_state <> 'invalid' and btrim(d.subject) <> '' and btrim(d.body) <> ''
    and (d.version_id is null or (v.id is not null and r.id is not null))
    and not exists (
      select 1 from public.outreach_send_attempts a where a.user_id=p_user and a.draft_id=d.id and a.revision=d.revision
        and a.status in ('sending','sent','uncertain')
    )
  on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted <> requested then raise exception 'Drafts changed or already queued'; end if;
  return inserted;
end;
$$;

create function public.retry_outreach(p_user uuid, p_sender text, p_ids uuid[])
returns integer language plpgsql security definer set search_path = '' as $$
declare
  changed integer;
begin
  if cardinality(p_ids) not between 1 and 20 then raise exception 'Invalid send batch'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 42));
  update public.outreach_send_queue q
    set status='queued', detail=null, available_at=now(), attempt_id=null, started_at=null, submitted_at=null
    from public.outreach_drafts d
    where q.user_id=p_user and q.id=any(p_ids) and q.status='failed' and q.sender_email=p_sender
      and d.id=q.draft_id and d.user_id=p_user and d.revision=q.revision and d.reviewed_at is not null
      and exists (select 1 from public.gmail_connections g where g.user_id=p_user and g.email=p_sender)
      and not exists (select 1 from public.outreach_send_attempts a
        where a.draft_id=q.draft_id and a.revision=q.revision and a.status in ('sending','sent','uncertain'));
  get diagnostics changed = row_count;
  return changed;
end;
$$;

create function public.claim_next_outreach(p_limit integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  job public.outreach_send_queue%rowtype;
  attempt uuid;
  payload jsonb;
begin
  -- Expired preparation is safe to retry. A worker that began submission may have reached Gmail.
  with expired as (
    select id,attempt_id,submitted_at from public.outreach_send_queue
    where status='sending' and started_at < now()-interval '5 minutes'
    for update skip locked
  ), jobs as (
    update public.outreach_send_queue q
      set status=case when e.submitted_at is null then 'failed' else 'uncertain' end,
          detail=case when e.submitted_at is null then 'Preparation was interrupted. You can retry.'
            else 'Gmail did not confirm the send. Check Gmail Sent.' end
      from expired e where q.id=e.id
      returning q.attempt_id,q.status,q.detail
  )
  update public.outreach_send_attempts a set status=j.status,detail=j.detail,finished_at=now()
    from jobs j where a.id=j.attempt_id and a.status='sending';

  select * into job from public.outreach_send_queue q
    where q.status='queued' and q.available_at<=now()
      and not exists (select 1 from public.outreach_send_queue s where s.user_id=q.user_id and s.status='sending')
    order by q.available_at,q.created_at,q.id limit 1 for update skip locked;
  if not found then return null; end if;

  -- A retry or another worker may already hold this sender's lock. Leave this row available.
  if not pg_try_advisory_xact_lock(hashtextextended(job.user_id::text,42)) then return null; end if;
  if exists (select 1 from public.outreach_send_queue s where s.user_id=job.user_id and s.status='sending') then return null; end if;

  select jsonb_build_object('id',job.id,'user_id',job.user_id,'sender',job.sender_email,
      'recipient',job.recipient_email,'subject',d.subject,'body',d.body,
      'storage_path',v.storage_path,'filename',v.filename,'refresh_token',g.refresh_token)
    into payload
    from public.outreach_drafts d
    join public.gmail_connections g on g.user_id=d.user_id and g.email=job.sender_email
    left join public.resume_versions v on v.id=d.version_id and v.user_id=d.user_id
    where d.id=job.draft_id and d.user_id=job.user_id and d.revision=job.revision
      and d.reviewed_email=job.recipient_email;
  if payload is null then
    update public.outreach_send_queue set status='failed',detail='The draft or Gmail account changed. Review the draft before queuing again.' where id=job.id;
    return jsonb_build_object('skipped',true);
  end if;

  if (select count(*) from public.outreach_send_attempts where user_id=job.user_id
    and created_at >= date_trunc('day',now(),'UTC') and status in ('sending','sent','uncertain')) >= p_limit then
    update public.outreach_send_queue set available_at=date_trunc('day',now(),'UTC')+interval '1 day',
      detail='Daily send limit reached. Resumes after midnight UTC.'
      where user_id=job.user_id and status='queued';
    return jsonb_build_object('skipped',true);
  end if;

  attempt := public.claim_outreach_send(job.user_id,job.draft_id,job.revision,job.sender_email,p_limit);
  if attempt is null then
    update public.outreach_send_queue set status='failed',detail='This draft changed, is already submitted, or can no longer be sent.' where id=job.id;
    return jsonb_build_object('skipped',true);
  end if;
  update public.outreach_send_queue set status='sending',detail=null,started_at=now(),attempt_id=attempt where id=job.id;
  return payload || jsonb_build_object('attempt_id',attempt);
end;
$$;

create function public.begin_queued_outreach(p_job uuid,p_attempt uuid)
returns boolean language sql security definer set search_path = '' as $$
  with claimed as (
    update public.outreach_send_queue q set submitted_at=now()
    from public.outreach_drafts d join public.contacts c on c.id=d.contact_id and c.user_id=d.user_id
    where q.id=p_job and q.attempt_id=p_attempt and q.status='sending' and q.submitted_at is null
      and q.started_at >= now()-interval '4 minutes'
      and d.id=q.draft_id and d.user_id=q.user_id and d.revision=q.revision and d.reviewed_at is not null
      and d.reviewed_email=q.recipient_email and c.email=q.recipient_email and not c.suppressed and c.verification_state <> 'invalid'
      and exists (select 1 from public.gmail_connections g where g.user_id=q.user_id and g.email=q.sender_email)
      and (d.resume_id is null or exists (select 1 from public.resumes r where r.id=d.resume_id and r.user_id=q.user_id and r.archived_at is null))
    returning q.id
  )
  select exists(select 1 from claimed);
$$;

create function public.finish_queued_outreach(p_job uuid,p_attempt uuid,p_status text,p_detail text,p_gmail_id text)
returns boolean language sql security definer set search_path = '' as $$
  with job as (
    update public.outreach_send_queue set status=p_status,detail=p_detail
    where id=p_job and attempt_id=p_attempt and status='sending'
      and p_status in ('sent','failed','uncertain')
      and (p_status <> 'sent' or (submitted_at is not null and p_gmail_id is not null))
    returning attempt_id
  ), attempt as (
    update public.outreach_send_attempts a set status=p_status,detail=p_detail,gmail_id=p_gmail_id,finished_at=now()
    from job where a.id=job.attempt_id and a.status='sending' returning a.id
  )
  select exists(select 1 from attempt);
$$;

revoke all on function public.enqueue_outreach(uuid,uuid,text,jsonb),public.retry_outreach(uuid,text,uuid[]),
  public.claim_next_outreach(integer),public.begin_queued_outreach(uuid,uuid),public.finish_queued_outreach(uuid,uuid,text,text,text)
  from public,anon,authenticated;
grant execute on function public.enqueue_outreach(uuid,uuid,text,jsonb),public.retry_outreach(uuid,text,uuid[]),
  public.claim_next_outreach(integer),public.begin_queued_outreach(uuid,uuid),public.finish_queued_outreach(uuid,uuid,text,text,text)
  to service_role;
