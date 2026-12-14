-- =====================================================================
-- Nish RW: database security + realtime setup
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run again: it rebuilds the policies from scratch each time.
--
-- What it does
--   1. Admins: only accounts listed in public.admins can manage the store.
--      Every account that exists right now (your admin login) is added automatically.
--   2. Shoppers (not logged in) can:
--        - read the catalogue: products, categories, gallery, store_settings, textiles
--        - place orders, custom orders and send contact messages
--      They can NOT read orders, messages or customer phone numbers any more.
--   3. Turns on realtime for every table the website listens to, so pages update
--      instantly and the admin hears new orders/messages without refreshing.
-- =====================================================================

-- 1. Admins -------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

insert into public.admins (user_id)
select id from auth.users
on conflict do nothing;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

alter table public.admins enable row level security;

-- 2. Remove every existing policy on the store tables, then rebuild ------
do $$
declare pol record;
begin
  for pol in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('admins', 'products', 'categories', 'gallery', 'store_settings', 'textiles',
                        'orders', 'order_items', 'custom_orders', 'notifications')
  loop
    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;

create policy "Admins can see the admin list" on public.admins
  for select to authenticated using (public.is_admin());

-- Public catalogue: everyone reads, only admins write.
do $$
declare t text;
begin
  foreach t in array array['products', 'categories', 'gallery', 'store_settings', 'textiles'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Anyone can read %1$s" on public.%1$I for select to anon, authenticated using (true)', t);
    execute format('create policy "Admins manage %1$s" on public.%1$I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Private customer data: shoppers may only create rows; admins do everything.
do $$
declare t text;
begin
  foreach t in array array['orders', 'order_items', 'custom_orders', 'notifications'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "Admins manage %1$s" on public.%1$I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy "Shoppers can place orders" on public.orders
  for insert to anon, authenticated
  with check (status = 'pending' and total_amount >= 0);

create policy "Shoppers can add order items" on public.order_items
  for insert to anon, authenticated
  with check (quantity > 0);

create policy "Shoppers can place custom orders" on public.custom_orders
  for insert to anon, authenticated
  with check (status = 'pending');

create policy "Shoppers can send notifications" on public.notifications
  for insert to anon, authenticated
  with check (type in ('order', 'message', 'custom') and coalesce(is_read, false) = false);

-- 3. Realtime -----------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['products', 'categories', 'gallery', 'store_settings', 'textiles',
                           'orders', 'order_items', 'custom_orders', 'notifications'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- 4. Image uploads (storage bucket "products") ------------------------------
-- Anyone can view images (the bucket is public); only admins can upload, replace or delete.
drop policy if exists "Nish admins upload images" on storage.objects;
drop policy if exists "Nish admins update images" on storage.objects;
drop policy if exists "Nish admins delete images" on storage.objects;
create policy "Nish admins upload images" on storage.objects
  for insert to authenticated with check (bucket_id = 'products' and public.is_admin());
create policy "Nish admins update images" on storage.objects
  for update to authenticated using (bucket_id = 'products' and public.is_admin());
create policy "Nish admins delete images" on storage.objects
  for delete to authenticated using (bucket_id = 'products' and public.is_admin());

-- To add another admin later (after creating their login in Authentication -> Users):
--   insert into public.admins (user_id) select id from auth.users where email = 'their@email.com';
