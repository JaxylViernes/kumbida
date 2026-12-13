-- PayPal (personal account via PayPal.me) as a manual payment method:
-- the customer pays through the link, then uploads the receipt like GCash/Maya.
alter type public.payment_method add value if not exists 'paypal';
