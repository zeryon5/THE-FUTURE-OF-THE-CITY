-- THE FUTURE OF THE CITY: run once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.players (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references auth.users(id) on delete cascade,
 name text not null, class text not null default 'swordsman',
 level integer not null default 1, exp integer not null default 0,
 gold integer not null default 500, gems integer not null default 50,
 stats jsonb not null default '{}'::jsonb, equipment jsonb not null default '{}'::jsonb,
 inventory jsonb not null default '[]'::jsonb, quests jsonb not null default '{}'::jsonb,
 x double precision not null default 0, z double precision not null default 16,
 guild text not null default '', playtime integer not null default 0,
 online boolean not null default true, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.chat (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null, channel text not null default 'world', text text not null,
 guild text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.guilds (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 owner uuid not null references auth.users(id) on delete cascade,
 level integer not null default 1, notice text not null default '',
 members integer not null default 1, created_at timestamptz not null default now()
);
create table if not exists public.admin_logs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 action text not null, note text not null default '', created_at timestamptz not null default now()
);
create index if not exists players_online_idx on public.players(online) where online = true;
create index if not exists chat_created_idx on public.chat(created_at desc);
create index if not exists chat_channel_idx on public.chat(channel, guild);

alter table public.players enable row level security;
alter table public.chat enable row level security;
alter table public.guilds enable row level security;
alter table public.admin_logs enable row level security;

drop policy if exists "players_read_authenticated" on public.players;
drop policy if exists "players_read_own" on public.players;
create policy "players_read_own" on public.players for select to authenticated using (auth.uid() = user_id);

-- Public multiplayer view exposes only non-sensitive character fields.
create or replace view public.online_players as
  select id, user_id, name, class, level, guild, x, z, online
  from public.players where online = true;
drop policy if exists "players_insert_own" on public.players;
create policy "players_insert_own" on public.players for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "players_update_own" on public.players;
create policy "players_update_own" on public.players for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "chat_read_authenticated" on public.chat;
create policy "chat_read_authenticated" on public.chat for select to authenticated using (true);
drop policy if exists "chat_insert_own" on public.chat;
create policy "chat_insert_own" on public.chat for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "guilds_read_authenticated" on public.guilds;
create policy "guilds_read_authenticated" on public.guilds for select to authenticated using (true);
drop policy if exists "guilds_insert_own" on public.guilds;
create policy "guilds_insert_own" on public.guilds for insert to authenticated with check (auth.uid() = owner);
drop policy if exists "guilds_update_owner" on public.guilds;
create policy "guilds_update_owner" on public.guilds for update to authenticated using (auth.uid() = owner) with check (auth.uid() = owner);

drop policy if exists "admin_logs_read_own" on public.admin_logs;
create policy "admin_logs_read_own" on public.admin_logs for select to authenticated using (auth.uid() = user_id);
drop policy if exists "admin_logs_insert_own" on public.admin_logs;
create policy "admin_logs_insert_own" on public.admin_logs for insert to authenticated with check (auth.uid() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update on public.players to authenticated;
grant select on public.online_players to authenticated;
grant select, insert on public.chat to authenticated;
grant select, insert, update on public.guilds to authenticated;
grant select, insert on public.admin_logs to authenticated;
