-- Make an account an admin (run in Supabase → SQL Editor).
--
-- 1. Sign up on the site first, with the email you want to be the admin
--    (open /login, request the link, open it). That creates the profile.
-- 2. Put that email below and run this.
--
-- There can be only one admin (see migration 20261226000000_single_admin.sql).
-- The admin area lives at /kumbida-desk (set in src/app/adminPath.ts).
--
-- Only the SQL editor can do this: the site itself can never promote an account.

update public.profiles
   set role = 'admin'
 where lower(email) = lower('YOUR-EMAIL@example.com');

-- check: should show one row with role = admin
select id, email, role from public.profiles where role in ('admin', 'staff');

-- later, to add a staff member who can manage orders but isn't an admin:
-- update public.profiles set role = 'staff' where lower(email) = lower('team-member@example.com');
