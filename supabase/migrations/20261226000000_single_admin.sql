-- Kumbida · exactly one admin account.
--
-- A partial unique index lets the database hold at most one profile whose
-- role is 'admin'. Promoting a second account fails, whoever tries it.
-- (Staff accounts are unaffected: they can manage orders but aren't admins.)
--
-- If this fails with "could not create unique index", more than one admin
-- exists today. Demote the extras first, e.g.
--   update public.profiles set role = 'staff' where role = 'admin' and email <> 'the-one-to-keep@example.com';
--
-- To move the admin to a different account later, demote the old one first.
-- Safe to run twice.

create unique index if not exists profiles_one_admin on public.profiles ((role)) where role = 'admin';
