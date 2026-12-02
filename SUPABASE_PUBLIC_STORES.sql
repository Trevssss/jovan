create table if not exists public.jovan_public_stores (
  store_id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_data jsonb not null check (jsonb_typeof(store_data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jovan_public_stores enable row level security;
grant select on public.jovan_public_stores to anon, authenticated;
grant insert, update on public.jovan_public_stores to authenticated;

drop policy if exists "Anyone can view JOVAN stores" on public.jovan_public_stores;
create policy "Anyone can view JOVAN stores"
  on public.jovan_public_stores for select
  to anon, authenticated
  using (true);

drop policy if exists "Vendors can create their own JOVAN stores" on public.jovan_public_stores;
create policy "Vendors can create their own JOVAN stores"
  on public.jovan_public_stores for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "Vendors can update their own JOVAN stores" on public.jovan_public_stores;
create policy "Vendors can update their own JOVAN stores"
  on public.jovan_public_stores for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create table if not exists public.jovan_store_payment_details (
  store_id text primary key references public.jovan_public_stores(store_id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.jovan_store_payment_details enable row level security;
grant select on public.jovan_store_payment_details to authenticated;
grant insert, update on public.jovan_store_payment_details to authenticated;

drop policy if exists "Signed-in customers can view vendor payment details" on public.jovan_store_payment_details;
create policy "Signed-in customers can view vendor payment details"
  on public.jovan_store_payment_details for select
  to authenticated
  using (true);

drop policy if exists "Vendors can add payment details to their own stores" on public.jovan_store_payment_details;
create policy "Vendors can add payment details to their own stores"
  on public.jovan_store_payment_details for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.jovan_public_stores s
      where s.store_id = jovan_store_payment_details.store_id
        and s.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Vendors can update payment details on their own stores" on public.jovan_store_payment_details;
create policy "Vendors can update payment details on their own stores"
  on public.jovan_store_payment_details for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.jovan_public_stores s
      where s.store_id = jovan_store_payment_details.store_id
        and s.owner_id = (select auth.uid())
    )
  )
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.jovan_public_stores s
      where s.store_id = jovan_store_payment_details.store_id
        and s.owner_id = (select auth.uid())
    )
  );
