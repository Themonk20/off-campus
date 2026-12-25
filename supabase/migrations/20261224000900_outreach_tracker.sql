alter table public.outreach_send_attempts
  add column outcome text check (outcome in ('replied','referred','interview','rejected','do_not_contact')),
  add column follow_up_on date;

grant update (outcome, follow_up_on) on public.outreach_send_attempts to authenticated;

create policy "Owners track their sent emails" on public.outreach_send_attempts
  for update to authenticated
  using ((select auth.uid()) = user_id and status = 'sent')
  with check ((select auth.uid()) = user_id and status = 'sent');

create index outreach_follow_up_due on public.outreach_send_attempts(user_id, follow_up_on)
  where status = 'sent' and outcome is null and follow_up_on is not null;
