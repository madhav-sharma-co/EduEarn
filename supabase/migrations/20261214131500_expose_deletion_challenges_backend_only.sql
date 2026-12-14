drop table if exists private.account_deletion_challenges;
create table public.account_deletion_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz
);
alter table public.account_deletion_challenges enable row level security;
revoke all on table public.account_deletion_challenges from public, anon, authenticated;
grant all on table public.account_deletion_challenges to service_role;
