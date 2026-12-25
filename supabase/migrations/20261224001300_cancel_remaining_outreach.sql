alter table public.outreach_send_queue
  drop constraint outreach_send_queue_status_check,
  add constraint outreach_send_queue_status_check
    check (status in ('queued','sending','sent','failed','uncertain','cancelled')),
  drop constraint outreach_send_queue_user_id_draft_id_revision_key;

-- Keep cancelled rows for history while allowing an explicit new submission.
create unique index outreach_send_queue_active_revision
  on public.outreach_send_queue(user_id,draft_id,revision) where status <> 'cancelled';

create function public.cancel_outreach_batch(p_user uuid,p_batch uuid)
returns integer language sql security definer set search_path = '' as $$
  with cancelled as (
    update public.outreach_send_queue
      set status='cancelled', detail='Cancelled before sending.'
      where user_id=p_user and batch_id=p_batch and status='queued' and attempt_id is null
      returning id
  )
  select count(*)::integer from cancelled;
$$;

revoke all on function public.cancel_outreach_batch(uuid,uuid) from public,anon,authenticated;
grant execute on function public.cancel_outreach_batch(uuid,uuid) to service_role;
