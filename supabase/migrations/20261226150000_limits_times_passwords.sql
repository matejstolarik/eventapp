-- Task 112 (audit 109: S2, N1, N9). Data model: docs/data-model.md "Účty (Supabase)".

-- ================================================================ S2: length limits
-- Longest values on 2026-12-26: venue id 24, event id 94, title 100 characters.
alter table public.favorite_venues
  add constraint favorite_venues_len check (length(venue_id) <= 100);

alter table public.saved_events
  add constraint saved_events_len check (
    length(event_id) <= 300 and length(venue_id) <= 100 and length(title) <= 500);

alter table public.user_settings
  add constraint user_settings_len check (
    length(language) <= 10
    and cardinality(pref_types) <= 50    and length(array_to_string(pref_types, ',', '')) <= 2000
    and cardinality(pref_subtypes) <= 50 and length(array_to_string(pref_subtypes, ',', '')) <= 2000
    and length(array_to_string(pref_genres, ',', '')) <= 500);  -- at most 5 items since task 104

alter table public.push_subscriptions
  add constraint push_subscriptions_len check (
    length(platform) <= 20 and length(endpoint) <= 2048 and length(p256dh) <= 200
    and length(auth) <= 100 and length(user_agent) <= 200);

alter table public.notifications_sent
  add constraint notifications_sent_len check (length(kind) <= 50 and length(event_id) <= 300);

-- ================================================================ S2: rows per account
-- Once per statement, over the rows really inserted (a repeated upsert of existing rows
-- adds none). The lock makes parallel requests of one account wait for each other.
create function public.limit_rows_per_user() returns trigger
language plpgsql set search_path = '' as $$
declare
  max_rows int := tg_argv[0]::int;
  uid uuid;
  n int;
begin
  for uid in select distinct r.user_id from new_rows r loop
    perform pg_advisory_xact_lock(hashtextextended(tg_table_name || ':' || uid, 112));
    execute format('select count(*) from public.%I where user_id = $1', tg_table_name) into n using uid;
    if n > max_rows then
      raise exception 'too many rows in % (at most %)', tg_table_name, max_rows using errcode = 'check_violation';
    end if;
  end loop;
  return null;
end $$;
revoke execute on function public.limit_rows_per_user() from public, anon, authenticated;

create trigger limit_rows after insert on public.favorite_venues
  referencing new table as new_rows for each statement execute function public.limit_rows_per_user(500);
create trigger limit_rows after insert on public.saved_events
  referencing new table as new_rows for each statement execute function public.limit_rows_per_user(2000);
create trigger limit_rows after insert on public.push_subscriptions
  referencing new table as new_rows for each statement execute function public.limit_rows_per_user(10);

-- ================================================================ N9: times from the database
-- Only for requests from the app; the server (postgres, service_role) may write its own
-- values, e.g. when restoring a backup.
create function public.server_created_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then new.created_at := now(); else new.created_at := old.created_at; end if;
  end if;
  return new;
end $$;
revoke execute on function public.server_created_at() from public, anon, authenticated;

create trigger server_created_at before insert on public.favorite_venues
  for each row execute function public.server_created_at();
create trigger server_created_at before insert or update on public.saved_events
  for each row execute function public.server_created_at();
create trigger server_created_at before insert or update on public.user_settings
  for each row execute function public.server_created_at();
create trigger server_created_at before insert on public.push_subscriptions
  for each row execute function public.server_created_at();

-- last_active_at: whatever the phone sends means "active now"
create function public.server_last_active_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.updated_at := now();
      if new.last_active_at is not null then new.last_active_at := now(); end if;
    elsif new.last_active_at is distinct from old.last_active_at then
      new.last_active_at := now();
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.server_last_active_at() from public, anon, authenticated;
create trigger server_last_active_at before insert or update on public.user_settings
  for each row execute function public.server_last_active_at();

create function public.server_accepted_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then new.accepted_at := now(); end if;
  return new;
end $$;
revoke execute on function public.server_accepted_at() from public, anon, authenticated;
create trigger server_accepted_at before insert on public.consents
  for each row execute function public.server_accepted_at();

-- Known versions of docs/legal/*.md. A new version = a new migration that extends the
-- list, deployed BEFORE the app that sends it (CONSENT_VERSION in web/src/core/sync.ts).
alter table public.consents
  add constraint consents_version_check check (version in ('2026-12'));

-- ================================================================ N1: no passwords
-- The app logs in with a code or Google only. A password set through the Auth API
-- (a stolen login could make itself a permanent entry) is dropped.
create function public.drop_password() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.encrypted_password := null;
  return new;
end $$;
revoke execute on function public.drop_password() from public, anon, authenticated;
create trigger drop_password before insert or update on auth.users
  for each row when (new.encrypted_password <> '') execute function public.drop_password();
