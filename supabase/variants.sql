-- Nish RW: colour × size stock and girls/boys products.
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- products.audience  'girls' | 'boys' | 'unisex' (null = not set)
-- products.variants  [{ "color": "Red", "hex": "#DC2626", "image": "https://…",
--                       "sizes": [{ "size": "M", "stock": 4 }, …] }, …]
-- products.stock     kept equal to the sum of every colour/size, so older screens still work.

alter table public.products add column if not exists audience text;
alter table public.products add column if not exists variants jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_audience_check') then
    alter table public.products
      add constraint products_audience_check check (audience is null or audience in ('girls', 'boys', 'unisex'));
  end if;
end $$;

-- 1. Keep products.stock = total of the colour/size grid.
create or replace function public.nish_sync_variant_stock()
returns trigger
language plpgsql
as $$
begin
  if jsonb_typeof(new.variants) = 'array' and jsonb_array_length(new.variants) > 0 then
    new.stock := coalesce((
      select sum(greatest(0, coalesce((s ->> 'stock')::int, 0)))
      from jsonb_array_elements(new.variants) v,
           jsonb_array_elements(coalesce(v -> 'sizes', '[]'::jsonb)) s
    ), 0)::int;
  end if;
  return new;
end;
$$;

drop trigger if exists nish_sync_variant_stock on public.products;
create trigger nish_sync_variant_stock
  before insert or update on public.products
  for each row execute function public.nish_sync_variant_stock();

-- 2. When an order becomes paid, take its items out of that exact colour + size.
--    Moving it back to pending puts them back.
create or replace function public.nish_adjust_variant_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  was_paid boolean := coalesce(old.status, '') in ('paid', 'shipped', 'delivered');
  now_paid boolean := coalesce(new.status, '') in ('paid', 'shipped', 'delivered');
  dir int;
  it record;
begin
  if was_paid = now_paid then
    return new;
  end if;
  dir := case when now_paid then -1 else 1 end;

  for it in
    select product_id, coalesce(color, '') as color, coalesce(size, '') as size, quantity
    from public.order_items
    where order_id = new.id
  loop
    update public.products p
    set variants = (
      select jsonb_agg(
               case when coalesce(v ->> 'color', '') = it.color then
                 jsonb_set(v, '{sizes}', (
                   select coalesce(jsonb_agg(
                            case when coalesce(s ->> 'size', '') = it.size then
                              jsonb_set(s, '{stock}', to_jsonb(greatest(0, coalesce((s ->> 'stock')::int, 0) + dir * it.quantity)))
                            else s end
                            order by so), '[]'::jsonb)
                   from jsonb_array_elements(coalesce(v -> 'sizes', '[]'::jsonb)) with ordinality x(s, so)
                 ))
               else v end
               order by vo)
      from jsonb_array_elements(p.variants) with ordinality y(v, vo)
    )
    where p.id = it.product_id
      and jsonb_array_length(coalesce(p.variants, '[]'::jsonb)) > 0;
  end loop;

  return new;
end;
$$;

-- Named "zz_" so it runs after any older stock trigger on orders.
drop trigger if exists zz_nish_variant_stock on public.orders;
create trigger zz_nish_variant_stock
  after update of status on public.orders
  for each row execute function public.nish_adjust_variant_stock();

-- Make the API see the new columns right away.
notify pgrst, 'reload schema';

-- Check: should list audience and variants.
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'products' and column_name in ('audience', 'variants');
