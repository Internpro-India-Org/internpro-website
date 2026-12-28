-- Cross-form idempotency and normalized application duplicate protection.
-- Existing records are retained; this migration adds constraints only for new submissions.

alter table public.contact_messages
  add column if not exists idempotency_key uuid;

create unique index if not exists contact_messages_idempotency_key_uidx
  on public.contact_messages (idempotency_key)
  where idempotency_key is not null;

-- Match application identity consistently even if legacy rows contain email
-- casing/whitespace or phone punctuation. The same person may apply to a
-- different programme. No existing rows are changed or deleted.
create or replace function public.find_existing_programme_application(
  p_email text,
  p_phone text,
  p_programme text
)
returns setof public.applications
language sql
stable
security definer
set search_path = public
as $$
  select a.*
  from public.applications a
  where lower(trim(a.email)) = lower(trim(p_email))
    and regexp_replace(coalesce(a.phone, ''), '\D', '', 'g')
        = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
    and lower(trim(a.programme)) = lower(trim(p_programme))
  order by a.created_at asc
  limit 1;
$$;

revoke all on function public.find_existing_programme_application(text, text, text) from public, anon, authenticated;
grant execute on function public.find_existing_programme_application(text, text, text) to service_role;

create or replace function public.prevent_duplicate_programme_application()
returns trigger
language plpgsql
as $$
declare
  normalized_email text := lower(trim(new.email));
  normalized_phone text := regexp_replace(coalesce(new.phone, ''), '\D', '', 'g');
  normalized_programme text := lower(trim(new.programme));
begin
  -- Let a retry with the same idempotency key reach the unique-key handling.
  if new.idempotency_key is not null and exists (
    select 1 from public.applications where idempotency_key = new.idempotency_key
  ) then
    return new;
  end if;

  -- Serialize concurrent submissions using the same normalized identity.
  perform pg_advisory_xact_lock(
    hashtextextended(normalized_email || '|' || normalized_phone || '|' || normalized_programme, 0)
  );

  if exists (
    select 1
    from public.applications a
    where lower(trim(a.email)) = normalized_email
      and regexp_replace(coalesce(a.phone, ''), '\D', '', 'g') = normalized_phone
      and lower(trim(a.programme)) = normalized_programme
  ) then
    raise exception 'You have already applied to this programme.'
      using errcode = '23505';
  end if;

  return new;
end;
$$;

drop trigger if exists applications_prevent_duplicate_programme
  on public.applications;

create trigger applications_prevent_duplicate_programme
before insert on public.applications
for each row
execute function public.prevent_duplicate_programme_application();
