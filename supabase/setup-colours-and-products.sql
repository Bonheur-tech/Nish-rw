-- Nish RW: ONE file to run in Supabase → SQL Editor (paste everything, press Run).
-- 1) adds colour × size stock and girls/boys,  2) converts your current products,  3) adds example products.
-- Safe to run again: the conversion just rewrites the same data and examples are not duplicated.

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


begin;

-- Converts the existing products to colour × size stock (totals unchanged).
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 1}, {"size": "L", "stock": 1}, {"size": "XL", "stock": 2}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 0}, {"size": "L", "stock": 1}, {"size": "XL", "stock": 1}]}, {"color": "Yellow", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 1}, {"size": "L", "stock": 1}, {"size": "XL", "stock": 1}]}]'::jsonb, colors = array['Black','White','Yellow']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = '2ee69d27-1e0e-4722-ab12-056a7e732ad8';  -- Jampa
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 2}, {"size": "M", "stock": 1}, {"size": "L", "stock": 0}, {"size": "XL", "stock": 2}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 2}, {"size": "L", "stock": 1}, {"size": "XL", "stock": 2}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = 'a437524b-48de-4ac3-bf04-fd06a000ff1e';  -- complete
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 1}, {"size": "L", "stock": 0}, {"size": "XL", "stock": 0}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 2}, {"size": "M", "stock": 2}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 2}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = 'b283bf19-65d6-4d71-80ed-1c007714d521';  -- valez
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 0}, {"size": "L", "stock": 1}, {"size": "XL", "stock": 1}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 1}, {"size": "L", "stock": 3}, {"size": "XL", "stock": 2}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = '70997000-e339-4d58-b831-5e0dfdece382';  -- valez
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 2}, {"size": "M", "stock": 0}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 1}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 1}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 1}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = '997a5b7e-8aa9-464c-8879-8255addd7f30';  -- valez
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 1}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 2}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 3}, {"size": "L", "stock": 0}, {"size": "XL", "stock": 1}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = '4782e203-d986-4df7-9e0e-c3fa65ea4a63';  -- complete
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 4}, {"size": "M", "stock": 1}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 0}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 0}, {"size": "L", "stock": 0}, {"size": "XL", "stock": 3}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = 'f11983cd-d7d8-4df1-a830-8849da14b3ca';  -- complete
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 2}, {"size": "M", "stock": 0}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 1}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 0}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 2}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = 'b4a66da0-a7c7-46e8-b88d-a74a8791e119';  -- Complete
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 1}, {"size": "L", "stock": 2}, {"size": "XL", "stock": 3}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 1}, {"size": "L", "stock": 1}, {"size": "XL", "stock": 0}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'girls' where id = 'f66c46b0-984a-4398-b28a-17d3beaa73b9';  -- Dress
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 3}, {"size": "M", "stock": 1}, {"size": "L", "stock": 1}, {"size": "XL", "stock": 3}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 1}, {"size": "L", "stock": 0}, {"size": "XL", "stock": 0}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = 'f147c99b-3bdc-4b6e-83c0-f0b3b536ea7e';  -- Complete
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 0}, {"size": "L", "stock": 0}, {"size": "XL", "stock": 0}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 0}, {"size": "L", "stock": 0}, {"size": "XL", "stock": 0}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = '9cdaa9de-a3be-4e60-a5e5-e458ee5ee3d6';  -- Summer clothes
update public.products set variants = '[{"color": "Mixed", "hex": null, "image": null, "sizes": [{"size": "40", "stock": 1}, {"size": "41", "stock": 2}, {"size": "45", "stock": 1}]}]'::jsonb, colors = array['Mixed']::text[], sizes = array['40','41','45']::text[], audience = 'unisex' where id = 'd54d4ce2-eca5-4b1c-bcb2-4a5889dd5107';  -- Nike
update public.products set variants = '[{"color": "Mixed", "hex": null, "image": null, "sizes": [{"size": "40", "stock": 9}, {"size": "41", "stock": 20}, {"size": "42", "stock": 17}, {"size": "43", "stock": 4}]}]'::jsonb, colors = array['Mixed']::text[], sizes = array['40','41','42','43']::text[], audience = 'unisex' where id = 'ebf55057-6ac8-43b7-9730-1f743346f841';  -- Jordan
update public.products set variants = '[{"color": "", "hex": null, "image": null, "sizes": [{"size": "One size", "stock": 10}]}]'::jsonb, colors = '{}'::text[], sizes = array['One size']::text[], audience = 'unisex' where id = 'b775fcd9-f804-4848-b985-37f30cc9895d';  -- Kids Toys
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 1}, {"size": "M", "stock": 6}, {"size": "L", "stock": 8}, {"size": "XL", "stock": 4}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 3}, {"size": "M", "stock": 10}, {"size": "L", "stock": 10}, {"size": "XL", "stock": 8}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = '4ddda00b-ce5d-4dcc-9aa9-2a41735c2b6b';  -- Accessories Item 10
update public.products set variants = '[{"color": "", "hex": null, "image": null, "sizes": [{"size": "One size", "stock": 50}]}]'::jsonb, colors = '{}'::text[], sizes = array['One size']::text[], audience = 'unisex' where id = 'f55bb701-5bdc-48fd-8235-e283ae77d9d3';  -- Toys Item 10
update public.products set variants = '[{"color": "Black", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 0}, {"size": "M", "stock": 4}, {"size": "L", "stock": 10}, {"size": "XL", "stock": 1}]}, {"color": "White", "hex": null, "image": null, "sizes": [{"size": "S", "stock": 18}, {"size": "M", "stock": 8}, {"size": "L", "stock": 9}, {"size": "XL", "stock": 0}]}]'::jsonb, colors = array['Black','White']::text[], sizes = array['S','M','L','XL']::text[], audience = 'unisex' where id = 'e0783de0-1962-40d9-9c2c-dd4d539acf65';  -- Baby care Item 10
update public.products set variants = '[{"color": "Sky blue", "hex": null, "image": null, "sizes": [{"size": "0-3M", "stock": 0}, {"size": "3-6M", "stock": 2}, {"size": "12-18M", "stock": 4}, {"size": "6Y", "stock": 0}]}, {"color": "Navy", "hex": null, "image": null, "sizes": [{"size": "0-3M", "stock": 3}, {"size": "3-6M", "stock": 1}, {"size": "12-18M", "stock": 2}, {"size": "6Y", "stock": 3}]}]'::jsonb, colors = array['Sky blue','Navy']::text[], sizes = array['0-3M','3-6M','12-18M','6Y']::text[], audience = 'unisex' where id = '51320b8f-a382-4800-8e77-991fe027939d';  -- Kids caring

-- Example products (stock photos from Unsplash). Skipped if a product with the same name already exists.
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Boys cotton T-shirt', 'Soft breathable cotton T-shirt for everyday play.', 5000, 'Clothes', array['https://images.unsplash.com/photo-1471286174890-9c112ffca5b4?w=900&q=80&auto=format&fit=crop','https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80&auto=format&fit=crop']::text[], array['2Y','4Y','6Y','8Y','10Y']::text[], array['Red','White','Navy']::text[], 26, true, false, 'boys', '[{"color": "Red", "hex": null, "image": "https://images.unsplash.com/photo-1471286174890-9c112ffca5b4?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "2Y", "stock": 3}, {"size": "4Y", "stock": 5}, {"size": "6Y", "stock": 0}, {"size": "8Y", "stock": 2}]}, {"color": "White", "hex": null, "image": "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "4Y", "stock": 4}, {"size": "6Y", "stock": 6}, {"size": "8Y", "stock": 3}, {"size": "10Y", "stock": 1}]}, {"color": "Navy", "hex": null, "image": null, "sizes": [{"size": "6Y", "stock": 2}, {"size": "8Y", "stock": 0}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Boys cotton T-shirt');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Girls polka-dot blouse', 'Light long-sleeve blouse with a playful polka-dot print.', 8000, 'Clothes', array['https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=900&q=80&auto=format&fit=crop']::text[], array['2Y','4Y','6Y','8Y']::text[], array['White','Pink']::text[], 14, true, false, 'girls', '[{"color": "White", "hex": null, "image": "https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "2Y", "stock": 2}, {"size": "4Y", "stock": 4}, {"size": "6Y", "stock": 3}]}, {"color": "Pink", "hex": null, "image": null, "sizes": [{"size": "4Y", "stock": 2}, {"size": "6Y", "stock": 0}, {"size": "8Y", "stock": 3}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Girls polka-dot blouse');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Boys check shirt & denim set', 'Checked shirt with matching denim, smart for church and parties.', 16000, 'Clothes', array['https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?w=900&q=80&auto=format&fit=crop']::text[], array['12-18M','2Y','4Y','6Y']::text[], array['Blue check','Red check']::text[], 10, true, false, 'boys', '[{"color": "Blue check", "hex": null, "image": "https://images.unsplash.com/photo-1514090458221-65bb69cf63e6?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "12-18M", "stock": 2}, {"size": "2Y", "stock": 3}, {"size": "4Y", "stock": 1}]}, {"color": "Red check", "hex": null, "image": null, "sizes": [{"size": "2Y", "stock": 0}, {"size": "4Y", "stock": 2}, {"size": "6Y", "stock": 2}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Boys check shirt & denim set');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Girls denim jacket outfit', 'Denim jacket with white top and leggings, ready for any outing.', 18000, 'Clothes', array['https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=900&q=80&auto=format&fit=crop']::text[], array['4Y','6Y','8Y','10Y']::text[], array['Light blue']::text[], 5, true, false, 'girls', '[{"color": "Light blue", "hex": null, "image": "https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "4Y", "stock": 2}, {"size": "6Y", "stock": 2}, {"size": "8Y", "stock": 1}, {"size": "10Y", "stock": 0}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Girls denim jacket outfit');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Baby bear hooded onesie', 'Warm fleece onesie with bear ears, gentle on baby''s skin.', 12000, 'Baby care', array['https://images.unsplash.com/photo-1522771930-78848d9293e8?w=900&q=80&auto=format&fit=crop']::text[], array['0-3M','3-6M','6-12M','12-18M']::text[], array['Brown','Cream']::text[], 16, true, false, 'unisex', '[{"color": "Brown", "hex": null, "image": "https://images.unsplash.com/photo-1522771930-78848d9293e8?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "0-3M", "stock": 3}, {"size": "3-6M", "stock": 4}, {"size": "6-12M", "stock": 2}]}, {"color": "Cream", "hex": null, "image": null, "sizes": [{"size": "0-3M", "stock": 0}, {"size": "3-6M", "stock": 2}, {"size": "6-12M", "stock": 3}, {"size": "12-18M", "stock": 2}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Baby bear hooded onesie');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Newborn gift set', 'Cotton tee, knitted hat and soft toys: a lovely gift for a new baby.', 18000, 'Baby care', array['https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80&auto=format&fit=crop']::text[], array['0-3M','3-6M']::text[], array['White']::text[], 7, true, false, 'unisex', '[{"color": "White", "hex": null, "image": "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "0-3M", "stock": 4}, {"size": "3-6M", "stock": 3}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Newborn gift set');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Wooden train set', 'Wooden tracks, trains and a station that build imagination.', 22000, 'Toys', array['https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=900&q=80&auto=format&fit=crop']::text[], array['One size']::text[], '{}'::text[], 6, true, false, 'unisex', '[{"color": "", "hex": null, "image": null, "sizes": [{"size": "One size", "stock": 6}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Wooden train set');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Building bricks box', 'Hundreds of colourful bricks for endless creations.', 15000, 'Toys', array['https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=900&q=80&auto=format&fit=crop']::text[], array['One size']::text[], '{}'::text[], 9, true, false, 'unisex', '[{"color": "", "hex": null, "image": null, "sizes": [{"size": "One size", "stock": 9}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Building bricks box');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Soft animal friends', 'A cuddly set of soft animals, safe for little hands.', 9000, 'Toys', array['https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=900&q=80&auto=format&fit=crop']::text[], array['One size']::text[], '{}'::text[], 0, true, false, 'unisex', '[{"color": "", "hex": null, "image": null, "sizes": [{"size": "One size", "stock": 0}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Soft animal friends');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Kids running sneakers', 'Light, comfy sneakers with a grippy sole for running and school.', 25000, 'Shoes', array['https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=900&q=80&auto=format&fit=crop']::text[], array['28','30','32','34','35']::text[], array['White','Black']::text[], 14, true, false, 'unisex', '[{"color": "White", "hex": null, "image": "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "28", "stock": 2}, {"size": "30", "stock": 3}, {"size": "32", "stock": 0}, {"size": "34", "stock": 1}]}, {"color": "Black", "hex": null, "image": null, "sizes": [{"size": "30", "stock": 2}, {"size": "32", "stock": 2}, {"size": "34", "stock": 3}, {"size": "35", "stock": 1}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Kids running sneakers');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Kids school backpack', 'Roomy, padded backpack for books, lunch and a water bottle.', 14000, 'Accessories', array['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&q=80&auto=format&fit=crop']::text[], array['One size']::text[], array['Navy','Pink','Black']::text[], 10, true, false, 'unisex', '[{"color": "Navy", "hex": null, "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "One size", "stock": 7}]}, {"color": "Pink", "hex": null, "image": null, "sizes": [{"size": "One size", "stock": 3}]}, {"color": "Black", "hex": null, "image": null, "sizes": [{"size": "One size", "stock": 0}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Kids school backpack');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Girls mini handbag', 'Shiny little handbag for special days out.', 12000, 'Accessories', array['https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900&q=80&auto=format&fit=crop']::text[], array['One size']::text[], array['Red']::text[], 4, true, false, 'girls', '[{"color": "Red", "hex": null, "image": "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "One size", "stock": 4}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Girls mini handbag');
insert into public.products (name, description, price, category, images, sizes, colors, stock, featured, best_seller, audience, variants)
select 'Rattan handbag', 'Hand-woven rattan bag with a leather flap.', 16000, 'Accessories', array['https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=900&q=80&auto=format&fit=crop']::text[], array['One size']::text[], array['Tan']::text[], 2, true, false, 'girls', '[{"color": "Tan", "hex": null, "image": "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=900&q=80&auto=format&fit=crop", "sizes": [{"size": "One size", "stock": 2}]}]'::jsonb
where not exists (select 1 from public.products where name = 'Rattan handbag');

commit;

notify pgrst, 'reload schema';

select name, category, audience, stock, jsonb_array_length(variants) as colours from public.products order by created_at desc;
