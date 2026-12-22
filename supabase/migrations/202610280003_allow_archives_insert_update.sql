-- Allow inserts and updates on archives table for synchronization
drop policy if exists "Allow inserts on archives" on public.archives;
create policy "Allow inserts on archives"
  on public.archives for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow updates on archives" on public.archives;
create policy "Allow updates on archives"
  on public.archives for update
  to anon, authenticated
  using (true)
  with check (true);
