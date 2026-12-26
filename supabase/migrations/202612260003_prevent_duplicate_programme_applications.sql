-- Prevent the same applicant from applying to the same programme more than once.
-- The same applicant may still apply to a different programme.
-- Existing rows are not deleted or modified.
create or replace function public.prevent_duplicate_programme_application()
returns trigger
language plpgsql
as $$
begin
  -- Let a retry with the same idempotency key reach the unique-key handling.
  if new.idempotency_key is not null and exists (
    select 1
    from public.applications
    where idempotency_key = new.idempotency_key
  ) then
    return new;
  end if;

  -- Serialize concurrent submissions for the same email/phone/programme tuple.
  perform pg_advisory_xact_lock(
    hashtextextended(
      lower(trim(new.email)) || '|' || new.phone || '|' || new.programme,
      0
    )
  );

  if exists (
    select 1
    from public.applications
    where lower(email) = lower(trim(new.email))
      and phone = new.phone
      and programme = new.programme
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
