-- Kumbida · new package prices, shown as a sale.
--
--   Essential   was 1,499  -> 749
--   Premium     was 2,499  -> 1,249
--   Unli Edit   was 3,999  -> 2,000   (the old "Luxe": unlimited edits until the event)
--   Customized  new        -> 3,000   (was 4,999)
--
-- compare_price is the crossed-out "was" price. Clear it (set to null) in the admin Catalog to end the sale.
-- Existing orders keep the price they were placed at (orders store a snapshot). Safe to run twice.

alter table public.packages add column if not exists compare_price numeric(10, 2) check (compare_price is null or compare_price >= 0);

update public.packages set price = 749,  compare_price = 1499 where slug = 'essential';
update public.packages set price = 1249, compare_price = 2499 where slug = 'premium';
-- the slug stays "luxe" so existing orders and links keep working; only the name and price change
update public.packages set
  name = 'Unli Edit',
  description = 'Edit as often as you like until your big day, plus the cinematic keepsake.',
  price = 2000, compare_price = 3999,
  features = array['Everything in Premium', 'Unlimited edits until the event', 'Cinematic intro video', 'Hidden secret notes', 'Wedding-day & thank-you modes']
where slug = 'luxe';

insert into public.packages (slug, name, description, price, compare_price, features, revision_limit, includes_video, includes_guestbook, sort, active) values
  ('custom', 'Customized', 'A design made around your story, with our designer.', 3000, 4999,
   array['Everything in Unli Edit', 'A layout customized for you', 'Your colors, wording and photos styled by our designer', 'Unlimited edits until the event'],
   99, true, true, 4, true)
on conflict (slug) do update set
  name = excluded.name, description = excluded.description, price = excluded.price, compare_price = excluded.compare_price,
  features = excluded.features, revision_limit = excluded.revision_limit, includes_video = excluded.includes_video,
  includes_guestbook = excluded.includes_guestbook, sort = excluded.sort, active = true;
