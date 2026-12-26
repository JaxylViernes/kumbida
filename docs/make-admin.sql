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

-- ── Signing in with a username instead of an email ─────────────────────────
-- The team sign-in page also accepts a plain username. A username "amara" is the Supabase login
-- amara@team.kumbida.app (see TEAM_DOMAIN in src/app/admin/AdminLogin.tsx). So to use one:
--   Supabase → Authentication → Users → Add user → Create new user
--   Email: <username>@team.kumbida.app      Password: a strong one      tick "Auto Confirm User"
-- then promote it with the update above, using that same address. That address can't receive mail, so
-- set the secret NOTIFY_EMAIL on the notify-admin function to your real inbox for order alerts.
