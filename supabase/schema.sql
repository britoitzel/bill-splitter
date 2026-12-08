-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.

create table if not exists public.splits (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  mode        text not null check (mode in ('even', 'itemized')),
  subtotal    numeric(12, 2) not null,
  tax         numeric(12, 2) not null,
  tip_pct     numeric(6, 2) not null,
  tip         numeric(12, 2) not null,
  total       numeric(12, 2) not null,
  -- [{ "name": "Ana", "sub": 33.34, "tax": 2.75, "tip": 6.00, "owes": 42.09 }, ...]
  people      jsonb not null
);

create index if not exists splits_user_created_idx on public.splits (user_id, created_at desc);

-- Let logged-in users reach the table at all (newer Supabase projects don't
-- grant this automatically). Logged-out visitors get no access.
grant select, insert, delete on table public.splits to authenticated;

-- Row Level Security: each user can only see, add and delete their own splits.
alter table public.splits enable row level security;

drop policy if exists "Users read own splits" on public.splits;
create policy "Users read own splits" on public.splits
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users insert own splits" on public.splits;
create policy "Users insert own splits" on public.splits
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users delete own splits" on public.splits;
create policy "Users delete own splits" on public.splits
  for delete to authenticated using (auth.uid() = user_id);
