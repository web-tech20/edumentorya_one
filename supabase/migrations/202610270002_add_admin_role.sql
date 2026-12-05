-- Add is_admin column to profiles table
alter table public.profiles
  add column if not exists is_admin boolean not null default false;

-- Create an index for admin lookup speed
create index if not exists profiles_is_admin_idx
  on public.profiles (is_admin)
  where is_admin = true;

-- Update RLS policy or ensure admins can manage archives
create policy "Admins can manage archives"
  on public.archives for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.is_admin = true
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.is_admin = true
    )
  );
