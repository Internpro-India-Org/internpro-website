create extension if not exists pgcrypto;

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) <= 254),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  college text,
  qualification text not null,
  current_year text,
  programme text not null,
  message text,
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now(),
  google_sheet_synced_at timestamptz,
  google_sheet_last_error text
);

create index if not exists applications_sheet_sync_idx
  on public.applications (created_at)
  where google_sheet_synced_at is null;

alter table public.applications enable row level security;

-- No anon/authenticated policies: visitors must submit through the Cloudflare Worker.
-- The Worker uses the service-role key, which must only exist as a Worker secret.
revoke all on table public.applications from anon, authenticated;
grant all on table public.applications to service_role;
