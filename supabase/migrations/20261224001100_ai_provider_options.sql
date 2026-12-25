alter table public.ai_connections
  drop constraint if exists ai_connections_provider_check,
  drop constraint if exists ai_connections_provider_key_check,
  drop constraint if exists ai_connections_provider_model_check,
  alter column encrypted_key drop not null,
  add column if not exists model text,
  add constraint ai_connections_provider_check check (provider in ('openai','gemini','openrouter','ninerouter','ollama')),
  add constraint ai_connections_provider_key_check check ((provider = 'ollama') = (encrypted_key is null)),
  add constraint ai_connections_provider_model_check check (
    provider in ('openai','gemini') or (model is not null and char_length(model) between 1 and 160)
  );
