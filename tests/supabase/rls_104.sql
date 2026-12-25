-- Task 104: access-rule test for the account tables (run against the linked project):
--   npx supabase db query -f tests/supabase/rls_104.sql --remote
-- One DO block = one transaction: on any failure everything is rolled back,
-- on success the two test users are deleted at the end (cascade check), so no
-- test data stays in the project either way. No keys or passwords needed.
-- Prints 'RLS 104: ALL OK (<n> checks)' or fails with 'FAIL: ...'.

do $test$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  n int;
  checks int := 0;
  t text;

begin
  insert into auth.users (id, aud, role, email, created_at, updated_at)
  values (a, 'authenticated', 'authenticated', 'rls104-a-' || a || '@example.invalid', now(), now()),
         (b, 'authenticated', 'authenticated', 'rls104-b-' || b || '@example.invalid', now(), now());

  -- ---------- user A writes own rows
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  if (select auth.uid()) is distinct from a then raise exception 'FAIL: auth.uid() is not A'; end if;

  insert into public.favorite_venues (user_id, venue_id) values (a, 'roxy');
  insert into public.saved_events (user_id, event_id, event_date, venue_id, title)
    values (a, 'ev-a', '2027-01-15', 'roxy', 'Test A');
  insert into public.user_settings (user_id, language, pref_genres) values (a, 'sk', '{techno}');
  insert into public.consents (user_id, kind, version) values (a, 'privacy', '2027-01');
  insert into public.push_subscriptions (user_id, platform, endpoint) values (a, 'web', 'https://push.invalid/a');
  update public.saved_events set status = 'going' where user_id = a;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: A cannot update own saved_events'; end if;
  update public.user_settings set language = 'en' where user_id = a;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: A cannot update own user_settings'; end if;
  -- task 105: onboarding_done defaults to false, the owner can set it
  if (select onboarding_done from public.user_settings where user_id = a) is distinct from false then
    raise exception 'FAIL: onboarding_done default';
  end if;
  update public.user_settings set onboarding_done = true where user_id = a;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'FAIL: A cannot set onboarding_done'; end if;
  checks := checks + 2;
  checks := checks + 7;

  -- A cannot write rows for B
  begin
    insert into public.favorite_venues (user_id, venue_id) values (b, 'roxy');
    raise exception 'FAIL: A inserted a favorite for B';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.consents (user_id, kind, version) values (b, 'terms', '2027-01');
    raise exception 'FAIL: A inserted a consent for B';
  exception when insufficient_privilege then null; end;
  checks := checks + 2;

  -- genres max 5
  begin
    update public.user_settings set pref_genres = '{a,b,c,d,e,f}' where user_id = a;
    raise exception 'FAIL: 6 pref_genres accepted';
  exception when check_violation then null; end;
  checks := checks + 1;

  -- consents: no update, no delete
  begin
    update public.consents set version = 'x' where user_id = a;
    raise exception 'FAIL: consent updated';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.consents where user_id = a;
    raise exception 'FAIL: consent deleted';
  exception when insufficient_privilege then null; end;
  checks := checks + 2;

  -- notifications_sent: user cannot write
  begin
    insert into public.notifications_sent (user_id, kind) values (a, 'test');
    raise exception 'FAIL: user inserted into notifications_sent';
  exception when insufficient_privilege then null; end;
  checks := checks + 1;

  -- ---------- server (postgres, like service_role) writes a notification for A
  perform set_config('role', 'postgres', true);
  insert into public.notifications_sent (user_id, kind, event_id) values (a, 'test', 'ev-a');
  -- and B's rows
  insert into public.favorite_venues (user_id, venue_id) values (b, 'archa');
  insert into public.saved_events (user_id, event_id, event_date, venue_id, title)
    values (b, 'ev-b', '2027-01-16', 'archa', 'Test B');
  insert into public.user_settings (user_id) values (b);
  insert into public.consents (user_id, kind, version) values (b, 'age_16', '2027-01');
  insert into public.push_subscriptions (user_id, platform, endpoint) values (b, 'web', 'https://push.invalid/b');
  insert into public.notifications_sent (user_id, kind) values (b, 'test');

  -- ---------- user B sees only own rows and cannot touch A's
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  foreach t in array array['favorite_venues', 'saved_events', 'user_settings', 'consents',
                           'push_subscriptions', 'notifications_sent'] loop
    execute format('select count(*) from public.%I', t) into n;
    if n <> 1 then raise exception 'FAIL: B sees % rows in % (expected 1)', n, t; end if;
    execute format('select count(*) from public.%I where user_id = %L', t, a) into n;
    if n <> 0 then raise exception 'FAIL: B sees A''s rows in %', t; end if;
    checks := checks + 2;
  end loop;
  update public.saved_events set title = 'hacked' where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B updated A''s saved_events'; end if;
  update public.user_settings set language = 'xx' where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B updated A''s user_settings'; end if;
  update public.user_settings set onboarding_done = false where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B changed A''s onboarding_done'; end if;
  checks := checks + 1;
  delete from public.favorite_venues where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B deleted A''s favorite'; end if;
  delete from public.saved_events where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B deleted A''s saved_events'; end if;
  delete from public.push_subscriptions where user_id = a;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: B deleted A''s push_subscriptions'; end if;
  begin
    update public.saved_events set user_id = a where user_id = b;
    raise exception 'FAIL: B moved own row to A';
  exception when insufficient_privilege then null; end;
  checks := checks + 6;

  -- ---------- anonymous sees nothing, writes nothing
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('role', 'anon', true);
  foreach t in array array['favorite_venues', 'saved_events', 'user_settings', 'consents',
                           'push_subscriptions', 'notifications_sent'] loop
    begin
      execute format('select count(*) from public.%I', t) into n;
      raise exception 'FAIL: anon can read %', t;
    exception when insufficient_privilege then null; end;
    checks := checks + 1;
  end loop;
  begin
    insert into public.favorite_venues (user_id, venue_id) values (a, 'roxy');
    raise exception 'FAIL: anon inserted a favorite';
  exception when insufficient_privilege then null; end;
  if public.health_check() <> 1 then raise exception 'FAIL: health_check'; end if;
  checks := checks + 2;

  -- ---------- account deletion cascades to every table
  perform set_config('role', 'postgres', true);
  delete from auth.users where id in (a, b);
  foreach t in array array['favorite_venues', 'saved_events', 'user_settings', 'consents',
                           'push_subscriptions', 'notifications_sent'] loop
    execute format('select count(*) from public.%I where user_id in (%L, %L)', t, a, b) into n;
    if n <> 0 then raise exception 'FAIL: % rows left in % after deleting the users', n, t; end if;
    checks := checks + 1;
  end loop;

  raise notice 'RLS 104: ALL OK (% checks)', checks;
end
$test$;

select 'RLS 104: finished without FAIL' as result,
       (select count(*) from auth.users where email like 'rls104-%') as test_users_left;
