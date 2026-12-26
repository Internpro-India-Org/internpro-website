-- Make application POST requests idempotent.
-- Existing rows keep NULL; each new browser submission supplies a stable UUID.
alter table public.applications
  add column if not exists idempotency_key uuid;

create unique index if not exists applications_idempotency_key_uidx
  on public.applications (idempotency_key)
  where idempotency_key is not null;
