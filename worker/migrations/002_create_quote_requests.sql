-- Free Quote / business lead CRM table. Run once in Supabase SQL Editor.
create table if not exists public.quote_requests (
 id uuid primary key default gen_random_uuid(),
 full_name text not null check (char_length(full_name) between 2 and 120),
 business_name text not null default '' check (char_length(business_name) <= 160),
 email text not null check (char_length(email) between 3 and 254),
 phone text not null default '' check (char_length(phone) <= 30),
 service text not null check (service in ('Web Development','Digital Marketing','HR Solutions','AI & Automation','Multiple Services','Not sure yet')),
 project_details text not null check (char_length(project_details) between 10 and 2500),
 status text not null default 'new' check (status in ('new','contacted','qualified','proposal_sent','won','lost','archived')),
 notification_sent_at timestamptz,
 notification_error text,
 idempotency_key uuid unique,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists quote_requests_created_at_idx on public.quote_requests (created_at desc);
create index if not exists quote_requests_status_created_at_idx on public.quote_requests (status, created_at desc);
alter table public.quote_requests enable row level security;
-- No public policies: only the Cloudflare Worker service-role key can access these records.