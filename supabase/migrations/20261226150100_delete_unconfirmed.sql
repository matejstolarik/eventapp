-- Task 112 (audit 109: S5): an entered e-mail creates an account at once, even when the
-- code is never confirmed. Such accounts are deleted 7 days after the last code.
create extension if not exists pg_cron with schema pg_catalog;

create function public.delete_unconfirmed_users() returns integer
language plpgsql set search_path = '' as $$
declare n integer;
begin
  delete from auth.users
  where email_confirmed_at is null and phone_confirmed_at is null and last_sign_in_at is null
    and greatest(created_at, confirmation_sent_at, recovery_sent_at) < now() - interval '7 days';
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.delete_unconfirmed_users() from public, anon, authenticated, service_role;

-- 02:23 UTC, away from the other daily jobs. Runs as postgres.
select cron.schedule('delete-unconfirmed-users', '23 2 * * *', 'select public.delete_unconfirmed_users()');
