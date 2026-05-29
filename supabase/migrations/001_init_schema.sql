-- AstroVotes initial schema for Ghana GHS payment-validated voting.
-- Run in Supabase SQL editor or via `supabase db push`.

create extension if not exists "pgcrypto";

do $$ begin
  create type user_type as enum ('organizer', 'super_admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type event_status as enum ('draft', 'live', 'ended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending', 'completed', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('paystack', 'ussd', 'simulated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type admin_action_type as enum ('view', 'create', 'update', 'delete', 'login');
exception when duplicate_object then null; end $$;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text,
  user_type user_type not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login timestamptz
);

create table if not exists public.organizers (
  id uuid primary key references public.users(id) on delete cascade,
  business_name text not null,
  description text,
  phone text,
  current_live_event_id uuid,
  total_earnings numeric(10,2) not null default 0 check (total_earnings >= 0),
  total_withdrawn numeric(10,2) not null default 0 check (total_withdrawn >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.organizers(id) on delete cascade,
  title text not null,
  description text,
  event_type text not null default 'poll',
  vote_price numeric(10,2) not null check (vote_price > 0),
  platform_fee_amount numeric(10,2) generated always as (round(vote_price * 0.10, 2)) stored,
  organizer_payout_amount numeric(10,2) generated always as (round(vote_price * 0.90, 2)) stored,
  status event_status not null default 'draft',
  category text,
  category_color text check (category_color is null or category_color ~ '^#[0-9A-Fa-f]{6}$'),
  category_icon text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz,
  total_votes integer not null default 0 check (total_votes >= 0),
  total_revenue numeric(10,2) not null default 0 check (total_revenue >= 0),
  image_url text,
  constraint ended_after_started check (ended_at is null or started_at is null or ended_at >= started_at)
);

create table if not exists public.event_categories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  "order" integer not null default 1,
  created_at timestamptz not null default now(),
  unique (event_id, name),
  unique (event_id, "order")
);

alter table public.organizers
  drop constraint if exists organizers_current_live_event_id_fkey;

alter table public.organizers
  add constraint organizers_current_live_event_id_fkey
  foreign key (current_live_event_id) references public.events(id) on delete set null;

create table if not exists public.event_options (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  option_text text not null,
  photo_url text,
  "order" integer not null,
  vote_count integer not null default 0 check (vote_count >= 0),
  created_at timestamptz not null default now(),
  unique (event_id, "order")
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  option_id uuid not null references public.event_options(id) on delete cascade,
  voter_email text not null,
  voter_phone text,
  vote_price numeric(10,2) not null check (vote_price > 0),
  platform_fee numeric(10,2) generated always as (round(vote_price * 0.10, 2)) stored,
  organizer_earnings numeric(10,2) generated always as (round(vote_price * 0.90, 2)) stored,
  payment_reference text unique,
  payment_status payment_status not null default 'pending',
  payment_method payment_method not null default 'simulated',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_logs (
  id uuid primary key default gen_random_uuid(),
  vote_id uuid not null references public.votes(id) on delete cascade,
  voter_email text not null,
  amount numeric(10,2) not null check (amount > 0),
  payment_reference text unique,
  status payment_status not null,
  event_id uuid references public.events(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  processed_at timestamptz
);

create table if not exists public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_email text not null,
  action text not null,
  action_type admin_action_type not null,
  target_type text,
  target_id uuid,
  details jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.organizers(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  network text not null,
  phone_number text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_email on public.users(email);
create unique index if not exists idx_organizer_one_live_event on public.organizers(id) where current_live_event_id is not null;
create unique index if not exists idx_events_one_live_per_organizer on public.events(organizer_id) where status = 'live';
create unique index if not exists idx_vote_per_email_per_event on public.votes(event_id, lower(voter_email));
create index if not exists idx_events_organizer_id on public.events(organizer_id);
create index if not exists idx_events_status on public.events(status);
create index if not exists idx_events_created_at on public.events(created_at desc);
create index if not exists idx_event_categories_event_id on public.event_categories(event_id);
create index if not exists idx_votes_event_id on public.votes(event_id);
create index if not exists idx_votes_voter_email on public.votes(voter_email);
create index if not exists idx_votes_payment_status on public.votes(payment_status);
create index if not exists idx_votes_created_at on public.votes(created_at desc);
create index if not exists idx_payment_logs_status on public.payment_logs(status);
create index if not exists idx_payment_logs_voter_email on public.payment_logs(voter_email);
create index if not exists idx_admin_logs_created_at on public.admin_logs(created_at desc);
create index if not exists idx_admin_logs_action_type on public.admin_logs(action_type);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_users_updated_at on public.users;
create trigger trg_users_updated_at before update on public.users
for each row execute function public.set_updated_at();

drop trigger if exists trg_organizers_updated_at on public.organizers;
create trigger trg_organizers_updated_at before update on public.organizers
for each row execute function public.set_updated_at();

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at before update on public.events
for each row execute function public.set_updated_at();

drop trigger if exists trg_votes_updated_at on public.votes;
create trigger trg_votes_updated_at before update on public.votes
for each row execute function public.set_updated_at();

drop trigger if exists trg_payment_logs_updated_at on public.payment_logs;
create trigger trg_payment_logs_updated_at before update on public.payment_logs
for each row execute function public.set_updated_at();

create or replace function public.sync_current_live_event()
returns trigger language plpgsql as $$
begin
  if new.status = 'live' then
    update public.organizers set current_live_event_id = new.id where id = new.organizer_id;
  elsif old.status = 'live' and new.status <> 'live' then
    update public.organizers set current_live_event_id = null where id = new.organizer_id and current_live_event_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_current_live_event on public.events;
create trigger trg_sync_current_live_event after update of status on public.events
for each row execute function public.sync_current_live_event();

create or replace function public.delete_ended_event_data()
returns trigger language plpgsql as $$
begin
  if new.status = 'ended' then
    update public.organizers
      set current_live_event_id = null
      where current_live_event_id = new.id;

    delete from public.events
      where id = new.id;
  end if;

  return null;
end;
$$;

drop trigger if exists trg_delete_ended_event_data on public.events;
create trigger trg_delete_ended_event_data after insert or update of status on public.events
for each row execute function public.delete_ended_event_data();

create or replace function public.apply_completed_vote_totals()
returns trigger language plpgsql as $$
declare
  event_organizer uuid;
begin
  if new.payment_status = 'completed' and (tg_op = 'INSERT' or old.payment_status is distinct from 'completed') then
    update public.events
      set total_votes = total_votes + 1,
          total_revenue = total_revenue + new.vote_price
      where id = new.event_id;

    update public.event_options
      set vote_count = vote_count + 1
      where id = new.option_id;

    select organizer_id into event_organizer from public.events where id = new.event_id;
    update public.organizers
      set total_earnings = total_earnings + new.organizer_earnings
      where id = event_organizer;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_apply_completed_vote_totals on public.votes;
create trigger trg_apply_completed_vote_totals after insert or update of payment_status on public.votes
for each row execute function public.apply_completed_vote_totals();

alter table public.users enable row level security;
alter table public.organizers enable row level security;
alter table public.events enable row level security;
alter table public.event_options enable row level security;
alter table public.event_categories enable row level security;
alter table public.votes enable row level security;
alter table public.payment_logs enable row level security;
alter table public.admin_logs enable row level security;
alter table public.withdrawal_requests enable row level security;

drop policy if exists "public can view live events" on public.events;
create policy "public can view live events" on public.events for select using (status = 'live');

drop policy if exists "public can view live event options" on public.event_options;
create policy "public can view live event options" on public.event_options for select using (
  exists (select 1 from public.events e where e.id = event_id and e.status = 'live')
);

drop policy if exists "public can view live event categories" on public.event_categories;
create policy "public can view live event categories" on public.event_categories for select using (
  exists (select 1 from public.events e where e.id = event_id and e.status = 'live')
);

drop policy if exists "voters can create votes" on public.votes;
create policy "voters can create votes" on public.votes for insert with check (
  exists (select 1 from public.events e where e.id = event_id and e.status = 'live')
);

drop policy if exists "organizers own profile" on public.organizers;
create policy "organizers own profile" on public.organizers for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "organizers own events" on public.events;
create policy "organizers own events" on public.events for all using (auth.uid() = organizer_id) with check (auth.uid() = organizer_id);

drop policy if exists "organizers own event options" on public.event_options;
create policy "organizers own event options" on public.event_options for all using (
  exists (select 1 from public.events e where e.id = event_id and e.organizer_id = auth.uid())
) with check (
  exists (select 1 from public.events e where e.id = event_id and e.organizer_id = auth.uid())
);

drop policy if exists "organizers own event categories" on public.event_categories;
create policy "organizers own event categories" on public.event_categories for all using (
  exists (select 1 from public.events e where e.id = event_id and e.organizer_id = auth.uid())
) with check (
  exists (select 1 from public.events e where e.id = event_id and e.organizer_id = auth.uid())
);

drop policy if exists "organizers view own payment logs" on public.payment_logs;
create policy "organizers view own payment logs" on public.payment_logs for select using (
  exists (select 1 from public.events e where e.id = event_id and e.organizer_id = auth.uid())
);

drop policy if exists "organizers own withdrawals" on public.withdrawal_requests;
create policy "organizers own withdrawals" on public.withdrawal_requests for all using (auth.uid() = organizer_id) with check (auth.uid() = organizer_id);

-- Backend service role bypasses RLS. Super admin API should use SUPABASE_SERVICE_ROLE_KEY.

insert into public.users (id, email, password_hash, user_type)
values (
  '00000000-0000-4000-8000-000000000001',
  'admin@astrovotes.com',
  crypt('admin123', gen_salt('bf', 10)),
  'super_admin'
)
on conflict (email) do update set
  password_hash = excluded.password_hash,
  user_type = excluded.user_type,
  updated_at = now();
