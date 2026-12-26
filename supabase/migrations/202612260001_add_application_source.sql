-- Capture the referral channel for new applications.
-- Existing applications remain unchanged because their original source is unknown.
alter table public.applications
  add column if not exists source_of_application text;

alter table public.applications
  drop constraint if exists applications_source_of_application_check;

alter table public.applications
  add constraint applications_source_of_application_check
  check (source_of_application in ('LinkedIn', 'Naukri', 'Job4U', 'College / University', 'Other')) not valid;
