-- Disable RLS on archives table so sync script can insert/update freely
alter table public.archives disable row level security;

grant all on public.archives to anon, authenticated, service_role;
