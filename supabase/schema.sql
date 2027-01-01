-- YOUR ORDER: one Supabase project serves all client stores.
-- Each store owner is a Supabase Auth user linked to exactly one store_slug.
-- Row Level Security: public can READ products; only the owning user can
-- insert/update/delete products of their own store. Nobody can touch code.

create table if not exists public.store_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  store_slug text not null unique
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_slug text not null,
  name text not null check (char_length(name) between 2 and 120),
  price numeric check (price is null or (price > 0 and price <= 10000000)),
  price_label text check (price_label is null or char_length(price_label) <= 60),
  description text not null check (char_length(description) between 2 and 2000),
  image text check (image is null or image like 'https://%'),
  available boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.store_owners enable row level security;
alter table public.products enable row level security;

-- Public storefront reads products (store is public by design).
create policy "public read products" on public.products
  for select using (true);

-- Owner manages only their own store's products.
create policy "owner insert own products" on public.products
  for insert with check (
    exists (select 1 from public.store_owners o
            where o.user_id = auth.uid() and o.store_slug = products.store_slug)
  );
create policy "owner update own products" on public.products
  for update using (
    exists (select 1 from public.store_owners o
            where o.user_id = auth.uid() and o.store_slug = products.store_slug)
  );
create policy "owner delete own products" on public.products
  for delete using (
    exists (select 1 from public.store_owners o
            where o.user_id = auth.uid() and o.store_slug = products.store_slug)
  );

-- store_owners: no public policies. Only the project owner (programmer)
-- manages it from the Supabase dashboard / service role.

-- Onboarding a client:
-- 1. Authentication > Users > Add user (client email + password).
-- 2. insert into public.store_owners (user_id, store_slug)
--    values ('<user-uuid>', '<client-store-slug>');
-- 3. Put the project URL + anon key + store_slug in the store's
--    assets/config.js and publish the static storefront.
