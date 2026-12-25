-- Task 106: name and photo from Google are dropped by the triggers on auth.identities
-- and auth.users. Run: npx supabase db query -f tests/supabase/google_profile_106.sql --remote
-- One DO block = one transaction; the test user is deleted at the end.
do $test$
declare
  a uuid := gen_random_uuid();
  mail text := 'google106-' || a || '@example.invalid';
  full_data jsonb := jsonb_build_object('iss', 'https://accounts.google.com', 'sub', 'g-' || a, 'provider_id', 'g-' || a,
    'email', mail, 'email_verified', true, 'phone_verified', false, 'name', 'Test Name', 'full_name', 'Test Name',
    'given_name', 'Test', 'picture', 'https://x.invalid/p.jpg', 'avatar_url', 'https://x.invalid/p.jpg',
    'custom_claims', jsonb_build_object('hd', 'x.invalid'));
  kept jsonb := full_data - array['name', 'full_name', 'given_name', 'picture', 'avatar_url', 'custom_claims'];
  got jsonb;
  em text;
begin
  -- First login: Auth inserts the user and the identity
  insert into auth.users (id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (a, 'authenticated', 'authenticated', mail, full_data, now(), now());
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values ('g-' || a, a, full_data, 'google', now(), now(), now());
  select raw_user_meta_data into got from auth.users where id = a;
  if got is distinct from kept then raise exception 'FAIL: user insert %', got; end if;
  select identity_data, email into got, em from auth.identities where user_id = a;
  if got is distinct from kept then raise exception 'FAIL: identity insert %', got; end if;
  if em is distinct from mail then raise exception 'FAIL: identities.email %', em; end if;

  -- Next login: Auth writes the whole data again
  update auth.users set raw_user_meta_data = full_data where id = a;
  update auth.identities set identity_data = full_data, last_sign_in_at = now() where user_id = a;
  select raw_user_meta_data into got from auth.users where id = a;
  if got is distinct from kept then raise exception 'FAIL: user update %', got; end if;
  select identity_data into got from auth.identities where user_id = a;
  if got is distinct from kept then raise exception 'FAIL: identity update %', got; end if;

  -- Missing metadata does not break anything
  update auth.users set raw_user_meta_data = null where id = a;
  delete from auth.users where id = a;
  if exists (select 1 from auth.identities where user_id = a) then raise exception 'FAIL: identity left'; end if;
end
$test$;

select 'google 106: finished without FAIL' as result,
       (select count(*) from auth.users where email like 'google106-%') as test_users_left;
