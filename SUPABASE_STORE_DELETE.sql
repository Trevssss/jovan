grant delete on table public.jovan_public_stores to authenticated;

drop policy if exists "Vendors can delete their own JOVAN stores"
  on public.jovan_public_stores;

create policy "Vendors can delete their own JOVAN stores"
  on public.jovan_public_stores
  for delete
  to authenticated
  using (owner_id = (select auth.uid()));
