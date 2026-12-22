-- Optional dedicated table for tracking SasPay payment transactions reliably
create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  payment_ref text not null unique,
  plan_id text not null default 'premium',
  operator text not null default '',
  phone text not null default '',
  amount numeric(10, 2) not null default 0,
  currency text not null default 'XOF',
  status text not null default 'PENDING'
    check (status in ('PENDING', 'SUCCESS', 'FAILED', 'CANCELLED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payment_transactions_user_id_idx
  on public.payment_transactions (user_id, created_at desc);

alter table public.payment_transactions enable row level security;

grant select, insert on public.payment_transactions to authenticated;

drop policy if exists "Users can read their own payments" on public.payment_transactions;
create policy "Users can read their own payments"
  on public.payment_transactions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own pending payments" on public.payment_transactions;
create policy "Users can insert their own pending payments"
  on public.payment_transactions for insert
  to authenticated
  with check ((select auth.uid()) = user_id and status = 'PENDING');
