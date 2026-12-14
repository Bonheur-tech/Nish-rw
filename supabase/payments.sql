-- Nish RW: how customers pay after placing an order (Admin → Settings → Payment).
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- payment_phone       number customers send money to, e.g. 0788 123 456
-- payment_phone_name  name registered on that number (shown so customers know they pay the right person)
-- payment_code        payment / merchant code, e.g. 123456
-- payment_code_name   name registered on that code
--
-- store_settings is already readable by everyone and editable only by admins (see setup.sql).

alter table public.store_settings add column if not exists payment_phone text;
alter table public.store_settings add column if not exists payment_phone_name text;
alter table public.store_settings add column if not exists payment_code text;
alter table public.store_settings add column if not exists payment_code_name text;

-- Make the API see the new columns straight away.
notify pgrst, 'reload schema';
