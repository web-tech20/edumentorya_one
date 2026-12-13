create table if not exists public.user_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  file_type text not null check (file_type in ('image', 'pdf')),
  file_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists user_uploads_user_month_idx
  on public.user_uploads (user_id, created_at desc);

alter table public.user_uploads enable row level security;

create policy "Users can read their own uploads"
  on public.user_uploads for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own uploads"
  on public.user_uploads for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

grant select, insert on public.user_uploads to authenticated;
