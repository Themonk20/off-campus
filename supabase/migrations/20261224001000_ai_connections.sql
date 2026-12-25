create table public.ai_connections (
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  provider text not null check (provider in ('openai', 'gemini')),
  encrypted_key text not null,
  primary key (user_id, provider)
);

alter table public.ai_connections enable row level security;
revoke all on public.ai_connections from anon, authenticated;
grant select, insert, update, delete on public.ai_connections to service_role;
