-- Task 104: user accounts (Supabase). Data model: docs/data-model.md "Účty (Supabase)".
-- Every table: RLS on, user_id -> auth.users(id) on delete cascade.
-- Anonymous (anon) role: no access to any table.
-- Event date = Prague local date as in events.json, stored as `date`
-- (serialised as "YYYY-MM-DD", no time zone involved).

-- ---------------------------------------------------------------- favorite_venues
create table public.favorite_venues (
  user_id    uuid not null references auth.users(id) on delete cascade,
  venue_id   text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, venue_id)
);

-- ---------------------------------------------------------------- saved_events
create table public.saved_events (
  user_id    uuid not null references auth.users(id) on delete cascade,
  event_id   text not null,
  status     text not null default 'going'
             constraint saved_events_status_check check (status in ('going')),
  event_date date not null,
  venue_id   text not null,          -- copy, to re-match when event_id changes
  title      text not null,          -- copy, same reason
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);
create index saved_events_event_date_idx on public.saved_events (event_date);

-- ---------------------------------------------------------------- user_settings
create table public.user_settings (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  language       text,
  pref_types     text[] not null default '{}',
  pref_subtypes  text[] not null default '{}',
  pref_genres    text[] not null default '{}'
                 constraint user_settings_pref_genres_max5 check (cardinality(pref_genres) <= 5),
  notify_enabled boolean not null default false,
  last_active_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger user_settings_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- consents
-- Proof of consent: insert only, never updated or deleted by the user
-- (rows go away only with the account, via cascade).
create table public.consents (
  user_id     uuid not null references auth.users(id) on delete cascade,
  kind        text not null
              constraint consents_kind_check check (kind in ('privacy', 'terms', 'age_16')),
  version     text not null,          -- e.g. '2027-01'
  accepted_at timestamptz not null default now(),
  primary key (user_id, kind, version)
);

-- ---------------------------------------------------------------- push_subscriptions
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  platform   text not null,           -- e.g. 'web'
  endpoint   text not null,           -- web push endpoint or native token
  p256dh     text,
  auth       text,
  user_agent text,                    -- short, e.g. 'iOS Safari'
  created_at timestamptz not null default now(),
  last_ok_at timestamptz,
  unique (user_id, endpoint)
);

-- ---------------------------------------------------------------- notifications_sent
-- Written only by the server (service_role, bypasses RLS). Rows older than
-- 30 days are deleted by the notification job (later task).
create table public.notifications_sent (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references auth.users(id) on delete cascade,
  kind     text not null,             -- free text, types designed later
  event_id text,
  sent_at  timestamptz not null default now()
);
create index notifications_sent_sent_at_idx on public.notifications_sent (sent_at);
create index notifications_sent_user_id_idx on public.notifications_sent (user_id);

-- ---------------------------------------------------------------- privileges
-- Supabase grants all on new public tables to anon and authenticated by
-- default; take that away and grant only what each table needs. RLS policies
-- below then limit the rows to the user's own.
revoke all on public.favorite_venues, public.saved_events, public.user_settings,
              public.consents, public.push_subscriptions, public.notifications_sent
  from anon, authenticated;

grant select, insert, delete         on public.favorite_venues    to authenticated;
grant select, insert, update, delete on public.saved_events       to authenticated;
grant select, insert, update         on public.user_settings      to authenticated;
grant select, insert                 on public.consents           to authenticated;
grant select, insert, delete         on public.push_subscriptions to authenticated;
grant select                         on public.notifications_sent to authenticated;

-- ---------------------------------------------------------------- RLS
alter table public.favorite_venues    enable row level security;
alter table public.saved_events       enable row level security;
alter table public.user_settings      enable row level security;
alter table public.consents           enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notifications_sent enable row level security;

-- (select auth.uid()) is evaluated once per statement (Supabase RLS performance advice).
create policy favorite_venues_select on public.favorite_venues for select to authenticated
  using (user_id = (select auth.uid()));
create policy favorite_venues_insert on public.favorite_venues for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy favorite_venues_delete on public.favorite_venues for delete to authenticated
  using (user_id = (select auth.uid()));

create policy saved_events_select on public.saved_events for select to authenticated
  using (user_id = (select auth.uid()));
create policy saved_events_insert on public.saved_events for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy saved_events_update on public.saved_events for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy saved_events_delete on public.saved_events for delete to authenticated
  using (user_id = (select auth.uid()));

create policy user_settings_select on public.user_settings for select to authenticated
  using (user_id = (select auth.uid()));
create policy user_settings_insert on public.user_settings for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy user_settings_update on public.user_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy consents_select on public.consents for select to authenticated
  using (user_id = (select auth.uid()));
create policy consents_insert on public.consents for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy push_subscriptions_select on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
create policy push_subscriptions_insert on public.push_subscriptions for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy push_subscriptions_delete on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_sent_select on public.notifications_sent for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- pause check
-- Called daily by .github/workflows/supabase-check.yml through the REST API
-- (POST /rest/v1/rpc/health_check). A real database query, no personal data.
create function public.health_check() returns integer
language sql stable set search_path = '' as $$ select 1 $$;
revoke execute on function public.health_check() from public, authenticated;
grant execute on function public.health_check() to anon;
