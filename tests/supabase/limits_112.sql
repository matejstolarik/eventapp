-- Task 112: limits, server times, no passwords, deletion of unconfirmed accounts.
-- Run: npx supabase db query -f tests/supabase/limits_112.sql --remote
-- One DO block = one transaction; the test users are deleted at the end.
do $test$
declare
  a uuid := gen_random_uuid();
  old_un uuid := gen_random_uuid();
  new_un uuid := gen_random_uuid();
  resent uuid := gen_random_uuid();
  old_ok uuid := gen_random_uuid();
  others int;
  s text;
begin
  select count(*) into others from auth.users;
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, last_sign_in_at, confirmation_sent_at, created_at, updated_at)
  select id, 'authenticated', 'authenticated', 'limits112-' || id || '@example.invalid', pw, confirmed, confirmed, sent, created, created
  from (values
    (a,      'hash', now(),                      null::timestamptz,          now()),
    (old_un, '',     null::timestamptz,          now() - interval '8 days',  now() - interval '8 days'),
    (new_un, '',     null,                       now() - interval '6 days',  now() - interval '6 days'),
    (resent, '',     null,                       now() - interval '1 hour',  now() - interval '8 days'),
    (old_ok, '',     now() - interval '8 days',  null,                       now() - interval '8 days')
  ) v(id, pw, confirmed, sent, created);

  -- N1
  if (select encrypted_password from auth.users where id = a) <> '' then raise exception 'FAIL: password kept on insert'; end if;
  update auth.users set encrypted_password = 'hash2' where id = a;
  if (select encrypted_password from auth.users where id = a) <> '' then raise exception 'FAIL: password kept on update'; end if;

  -- S5
  perform public.delete_unconfirmed_users();
  if exists (select 1 from auth.users where id = old_un) then raise exception 'FAIL: old unconfirmed kept'; end if;
  if (select count(*) from auth.users where id in (a, new_un, resent, old_ok)) <> 4 then raise exception 'FAIL: deleted too much'; end if;
  if not exists (select 1 from cron.job where jobname = 'delete-unconfirmed-users' and active) then raise exception 'FAIL: no cron job'; end if;
  if has_schema_privilege('authenticated', 'cron', 'usage') or has_schema_privilege('anon', 'cron', 'usage') then
    raise exception 'FAIL: app roles can use cron'; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  -- N9
  insert into public.consents (user_id, kind, version, accepted_at) values (a, 'terms', '2026-12', '2099-01-01');
  if (select accepted_at from public.consents where user_id = a) <> now() then raise exception 'FAIL: accepted_at from client'; end if;
  begin
    insert into public.consents (user_id, kind, version) values (a, 'privacy', 'nonsense');
    raise exception 'FAIL: unknown version';
  exception when check_violation then null; end;
  insert into public.user_settings (user_id, last_active_at, created_at, updated_at) values (a, '2099-01-01', '2099-01-01', '2099-01-01');
  if (select row(last_active_at, created_at, updated_at) from public.user_settings where user_id = a) <> row(now(), now(), now()) then raise exception 'FAIL: settings times on insert'; end if;
  update public.user_settings set last_active_at = '2099-01-01', created_at = '2000-01-01' where user_id = a;
  if (select row(last_active_at, created_at) from public.user_settings where user_id = a) <> row(now(), now()) then raise exception 'FAIL: settings times on update'; end if;
  insert into public.saved_events (user_id, event_id, event_date, venue_id, title, created_at) values (a, 'e0', '2027-01-15', 'roxy', repeat('x', 500), '2099-01-01');
  if (select created_at from public.saved_events where user_id = a) <> now() then raise exception 'FAIL: created_at from client'; end if;

  -- S2 lengths
  foreach s in array array[
    format('insert into public.saved_events (user_id, event_id, event_date, venue_id, title) values (%L, ''big'', ''2027-01-15'', ''roxy'', repeat(''x'', 1000000))', a),
    format('insert into public.saved_events (user_id, event_id, event_date, venue_id, title) values (%L, repeat(''x'', 301), ''2027-01-15'', ''roxy'', ''t'')', a),
    format('insert into public.favorite_venues (user_id, venue_id) values (%L, repeat(''x'', 101))', a),
    format('update public.user_settings set language = repeat(''x'', 11) where user_id = %L', a),
    format('update public.user_settings set pref_types = array_fill(''x''::text, array[51]) where user_id = %L', a),
    format('update public.user_settings set pref_subtypes = array[repeat(''x'', 2001)] where user_id = %L', a),
    format('update public.user_settings set pref_genres = array[repeat(''x'', 501)] where user_id = %L', a),
    format('insert into public.push_subscriptions (user_id, platform, endpoint) values (%L, ''web'', repeat(''x'', 2049))', a),
    -- S2 rows in one statement
    format('insert into public.favorite_venues (user_id, venue_id) select %L, ''v'' || i from generate_series(1, 501) i', a),
    format('insert into public.saved_events (user_id, event_id, event_date, venue_id, title) select %L, ''e'' || i, ''2027-01-15'', ''roxy'', ''t'' from generate_series(1, 2000) i', a),
    format('insert into public.push_subscriptions (user_id, platform, endpoint) select %L, ''web'', ''p'' || i from generate_series(1, 11) i', a)
  ] loop
    begin
      execute s;
    exception when check_violation then continue; end;
    raise exception 'FAIL: accepted: %', left(s, 160);
  end loop;

  -- At the limit: exactly 500 pass, repeating them passes, one more does not
  insert into public.favorite_venues (user_id, venue_id) select a, 'v' || i from generate_series(1, 500) i;
  insert into public.favorite_venues (user_id, venue_id) values (a, 'v1') on conflict do nothing;
  begin
    insert into public.favorite_venues (user_id, venue_id) values (a, 'one-more');
  exception when check_violation then s := 'refused'; end;
  if s <> 'refused' then raise exception 'FAIL: row 501 accepted'; end if;

  perform set_config('role', 'postgres', true);
  delete from auth.users where id in (a, new_un, resent, old_ok);
  if (select count(*) from auth.users) <> others then raise exception 'FAIL: user count changed'; end if;
end
$test$;

select 'limits 112: finished without FAIL' as result,
       (select count(*) from auth.users where email like 'limits112-%') as test_users_left;
