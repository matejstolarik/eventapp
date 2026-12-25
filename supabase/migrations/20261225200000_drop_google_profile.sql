-- Task 106: the Privacy Policy promises that the name and photo from Google are not
-- stored. Supabase Auth writes them to auth.identities.identity_data and
-- auth.users.raw_user_meta_data on every Google login; these triggers keep only what
-- Auth itself needs: sub (NewIdentity fails without it), email (source of the generated
-- column identities.email), email_verified (account linking), plus the non-personal
-- iss, provider_id and phone_verified. Everything else (name, full_name, picture,
-- avatar_url, custom_claims, ...) is dropped.
-- An allow-list, so a new field from Google is not stored either.
-- No table is read or written here, so the triggers cannot fail on data or privileges.

create function public.strip_identity_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.provider = 'google' and jsonb_typeof(new.identity_data) = 'object' then
    new.identity_data := (
      select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
      from jsonb_each(new.identity_data) e
      where e.key in ('iss', 'sub', 'provider_id', 'email', 'email_verified', 'phone_verified'));
  end if;
  return new;
end $$;
revoke execute on function public.strip_identity_profile() from public, anon, authenticated;

create function public.strip_user_profile() returns trigger
language plpgsql set search_path = '' as $$
begin
  if jsonb_typeof(new.raw_user_meta_data) = 'object' then
    new.raw_user_meta_data := (
      select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
      from jsonb_each(new.raw_user_meta_data) e
      where e.key in ('iss', 'sub', 'provider_id', 'email', 'email_verified', 'phone_verified'));
  end if;
  return new;
end $$;
revoke execute on function public.strip_user_profile() from public, anon, authenticated;

create trigger strip_identity_profile before insert or update on auth.identities
  for each row execute function public.strip_identity_profile();
create trigger strip_user_profile before insert or update on auth.users
  for each row execute function public.strip_user_profile();

-- Existing rows: the update itself runs the triggers
update auth.identities set identity_data = identity_data where provider = 'google';
update auth.users set raw_user_meta_data = raw_user_meta_data where raw_user_meta_data is not null;
