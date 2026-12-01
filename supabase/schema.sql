-- Optional PostgreSQL / Supabase Reference Schema with Strict Row Level Security
-- The app works out-of-the-box locally with built-in SQLite (no setup needed).
-- Use this migration if you later deploy to Supabase PostgreSQL.

create extension if not exists "pgcrypto";

create type event_status as enum ('DRAFT', 'SHUFFLED', 'REVEALED');
create type app_theme as enum ('CLASSIC_CHRISTMAS', 'WINTER_WONDERLAND', 'DARK_ELF');

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  budget text,
  exchange_date timestamptz,
  custom_note text,
  status event_status not null default 'DRAFT',
  created_at timestamptz not null default now(),
  shuffled_at timestamptz,
  revealed_at timestamptz
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  email text not null,
  wishlist jsonb not null default '[]'::jsonb,
  avoid_notes text not null default '',
  wishlist_updated_at timestamptz,
  assigned_to_id uuid references public.participants(id) on delete set null,
  access_token text unique,
  acknowledged boolean not null default false,
  acknowledged_at timestamptz,
  last_emailed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(event_id, email)
);

create index if not exists idx_participants_token on public.participants(access_token);

create table if not exists public.exclusions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  participant_a_id uuid not null references public.participants(id) on delete cascade,
  participant_b_id uuid not null references public.participants(id) on delete cascade,
  mutual boolean not null default true,
  unique(event_id, participant_a_id, participant_b_id)
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme app_theme not null default 'CLASSIC_CHRISTMAS',
  snow_enabled boolean not null default true,
  sound_effects boolean not null default true,
  funny_mode boolean not null default true,
  notify_on_acknowledge boolean not null default true
);

-- Blind Organizer Security View: never exposes assigned_to_id until status = 'REVEALED'
create or replace view public.organizer_participants_safe as
select
  p.id,
  p.event_id,
  p.name,
  p.email,
  jsonb_array_length(p.wishlist) as wishlist_count,
  p.acknowledged,
  p.acknowledged_at,
  case when e.status = 'REVEALED' then p.assigned_to_id else null end as assigned_to_id
from public.participants p
join public.events e on e.id = p.event_id;

alter table public.events enable row level security;
alter table public.participants enable row level security;
alter table public.user_settings enable row level security;

create policy "Organizers manage own events"
  on public.events for all
  using (auth.uid() = organizer_id)
  with check (auth.uid() = organizer_id);

create policy "Users manage own settings"
  on public.user_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
