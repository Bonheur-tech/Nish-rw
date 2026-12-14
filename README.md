# Nish RW

Online store for Nish Rwanda: a public shop (products, cart, checkout, custom hand-made orders)
and an admin dashboard (products, categories, orders, custom orders, messages, settings).

Built with React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query and Supabase.

## Getting started

1. Install: `npm install`
2. Create `.env` next to `package.json` (see `.env.example`):
   ```
   VITE_SUPABASE_URL=https://<project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<publishable / anon key>
   ```
3. Run once in Supabase (Dashboard → SQL Editor): `supabase/setup.sql`
   (security rules, admin list, realtime).
   Then, also once: `supabase/variants.sql` (colour × size stock) and
   `supabase/payments.sql` (payment number and code, set in Admin → Settings → Payment).
4. Start: `npm run dev`. Build: `npm run build`.

On Vercel, add the same two `VITE_` variables under Project → Settings → Environment Variables.

## Project structure

```
src/
  App.tsx                 routes; every page except Home is loaded on demand
  main.tsx                entry; shows a setup screen if .env is missing
  index.css               design tokens (brand colours) and shared classes: card, field, btn-*, chip, skeleton
  types/                  shapes of the Supabase rows
  lib/
    supabase.ts           Supabase client
    realtime.ts           live updates: database changes refresh the cached data on every open page
    sound.ts              admin notification chime (Web Audio, no files)
    translations.ts       English / Kinyarwanda text
  hooks/                  data access (TanStack Query): products, categories, settings, gallery, textiles, admin data
  contexts/               language, admin notifications (sound, toast, unread badge)
  components/
    layout/               navbar, footer, search
    shop/                 product card + grid (with loading skeletons)
    cart/                 cart drawer
    modals/               contact, location (map loads only when opened)
    admin/                admin shell (header, sidebar, mobile menu) and managers
  pages/
    store/                Home, Shop, Product, Cart, Checkout, Customize
    admin/                Login, Dashboard, Product edit, Orders, Custom orders, Messages, Settings
supabase/
  setup.sql               row-level security, admins table, realtime publication
```

## How live updates work

`useRealtimeSync` (in `lib/realtime.ts`) subscribes to Supabase realtime for each table and
refetches the matching cached queries when a row changes. The store listens to catalogue tables;
the admin listens to everything. New rows in `notifications` (created by checkout, the contact
form and custom orders) also trigger a sound, a toast and a desktop notification for the admin.

## Admins

Only accounts listed in `public.admins` can change data. `setup.sql` adds every existing login.
To add another admin, create the login in Supabase → Authentication, then run:

```sql
insert into public.admins (user_id) select id from auth.users where email = 'their@email.com';
```

Never put passwords in this repository.
