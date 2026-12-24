-- Run this migration once in the Supabase SQL Editor.
-- Contact messages are stored separately from internship applications.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 10 and 4000),
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

-- No public policies are created. The Cloudflare Worker writes with the
-- service-role key, which must remain a server-side secret.
