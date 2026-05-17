-- CribbageClub initial schema (README §7).
-- Append-only migration; the live snapshot of equivalent DDL lives in
-- backend/schema.sql for fresh-project bootstrap.
--
-- Run this in the SQL editor of a fresh Supabase / Postgres project, then
-- enable anonymous sign-ins, then drop your project URL + anon key into
-- .env.local to flip the app from offline (LocalTransport) to multiplayer
-- (ServerTransport).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url text,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- games
-- ---------------------------------------------------------------------------
create type game_status as enum ('waiting', 'playing', 'complete', 'abandoned');

create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  status game_status not null default 'waiting',
  created_by uuid not null references profiles(id) on delete cascade,
  dealer_seat text not null check (dealer_seat in ('player_one', 'player_two')),
  current_phase text not null default 'discard',
  scores jsonb not null default '{"player_one": 0, "player_two": 0}'::jsonb,
  winner text check (winner in ('player_one', 'player_two')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- game_players (unique seat per game, unique user per game)
-- ---------------------------------------------------------------------------
create table if not exists game_players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  seat text not null check (seat in ('player_one', 'player_two')),
  joined_at timestamptz not null default now(),
  unique (game_id, seat),
  unique (game_id, user_id)
);

-- ---------------------------------------------------------------------------
-- game_state — JSON snapshot of the engine GameState + optimistic version.
-- The version field lives HERE, not in the engine (README §5.1).
-- ---------------------------------------------------------------------------
create table if not exists game_state (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null unique references games(id) on delete cascade,
  snapshot jsonb not null,
  version integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- moves — append-only audit log of every applied move.
-- ---------------------------------------------------------------------------
create table if not exists moves (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  by_user_id uuid not null references profiles(id) on delete cascade,
  action_type text not null,
  payload jsonb not null,
  version_before integer not null,
  version_after integer not null,
  client_move_id text not null,
  applied_at timestamptz not null default now(),
  unique (game_id, client_move_id)
);

-- ---------------------------------------------------------------------------
-- game_invites — link-share invites with expiry.
-- ---------------------------------------------------------------------------
create table if not exists game_invites (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references games(id) on delete cascade,
  token text not null unique,
  created_by uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references profiles(id) on delete set null
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger games_touch_updated_at
  before update on games
  for each row execute function touch_updated_at();

create trigger game_state_touch_updated_at
  before update on game_state
  for each row execute function touch_updated_at();

-- ---------------------------------------------------------------------------
-- is_game_member helper + RLS policies
-- ---------------------------------------------------------------------------
create or replace function is_game_member(target_game uuid, candidate uuid)
returns boolean language sql stable as $$
  select exists (
    select 1 from game_players
    where game_id = target_game and user_id = candidate
  );
$$;

alter table profiles enable row level security;
alter table games enable row level security;
alter table game_players enable row level security;
alter table game_state enable row level security;
alter table moves enable row level security;
alter table game_invites enable row level security;

-- Profiles: readable by anyone (display names need to render in invites).
create policy "profiles_read_all" on profiles
  for select using (true);
create policy "profiles_self_upsert" on profiles
  for insert with check (auth.uid() = id);
create policy "profiles_self_update" on profiles
  for update using (auth.uid() = id);

-- Games: members see, creator inserts, members update via server (see below).
create policy "games_member_select" on games
  for select using (is_game_member(id, auth.uid()));
create policy "games_create_self" on games
  for insert with check (created_by = auth.uid());

-- game_players: visible to members; insertions handled by server action.
create policy "game_players_member_select" on game_players
  for select using (is_game_member(game_id, auth.uid()));
create policy "game_players_self_insert" on game_players
  for insert with check (user_id = auth.uid());

-- game_state: members read; ONLY server-side service role writes.
create policy "game_state_member_select" on game_state
  for select using (is_game_member(game_id, auth.uid()));
-- (no insert/update policies for non-service callers)

-- moves: members read (the history log); writes only via server.
create policy "moves_member_select" on moves
  for select using (is_game_member(game_id, auth.uid()));

-- game_invites: anyone with the token can read row by token (used by accept
-- flow); creators can read their own; writes via server.
create policy "game_invites_select_token" on game_invites
  for select using (true);
