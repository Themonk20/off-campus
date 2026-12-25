-- The server-only claim checks ownership itself and needs row locks across
-- tables whose write permissions are otherwise scoped to authenticated users.
alter function public.claim_outreach_send(uuid,uuid,integer,text,integer) security definer;
