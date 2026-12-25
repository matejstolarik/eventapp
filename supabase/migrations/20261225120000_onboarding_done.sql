-- Task 105: "onboarding done" also on the account (docs/design.md 7d.11, 7d.12),
-- so a finished or skipped onboarding does not open again on another phone.
-- Table grants and RLS policies of user_settings (task 104) cover the new column.
alter table public.user_settings
  add column onboarding_done boolean not null default false;
