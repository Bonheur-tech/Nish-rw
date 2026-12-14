-- =====================================================================
-- Nish RW: make the site LIVE and let the admin delete messages/orders
--
-- Run once: Supabase Dashboard -> SQL Editor -> New query -> paste all -> Run.
-- Safe to run again. It only ADDS permissions; nothing that works today is removed.
--
-- 1. Lets the logged-in admin read, update and delete messages, orders and custom orders.
--    (Without a DELETE rule, Supabase silently ignores deletes: that is why messages came back.)
-- 2. Turns on Realtime for every table the website listens to, so:
--      - new orders / custom orders / messages ring the admin instantly with a sound,
--      - product, category, gallery, fabric and settings changes appear on every open
--        page without anyone refreshing.
-- =====================================================================

-- 1. Admin permissions ---------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['notifications', 'orders', 'order_items', 'custom_orders'] loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists "Nish admin reads %1$s" on public.%1$I', t);
    execute format('create policy "Nish admin reads %1$s" on public.%1$I for select to authenticated using (true)', t);

    execute format('drop policy if exists "Nish admin updates %1$s" on public.%1$I', t);
    execute format('create policy "Nish admin updates %1$s" on public.%1$I for update to authenticated using (true) with check (true)', t);

    execute format('drop policy if exists "Nish admin deletes %1$s" on public.%1$I', t);
    execute format('create policy "Nish admin deletes %1$s" on public.%1$I for delete to authenticated using (true)', t);
  end loop;
end $$;

-- Shoppers (not logged in) may still create these rows, as before.
drop policy if exists "Nish shoppers send notifications" on public.notifications;
create policy "Nish shoppers send notifications" on public.notifications
  for insert to anon, authenticated
  with check (type in ('order', 'message', 'custom'));

-- 2. Realtime -----------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['products', 'categories', 'gallery', 'store_settings', 'textiles',
                           'orders', 'order_items', 'custom_orders', 'notifications'] loop
    if to_regclass('public.' || t) is not null and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Check: this should list all 9 tables.
select tablename from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' order by 1;
