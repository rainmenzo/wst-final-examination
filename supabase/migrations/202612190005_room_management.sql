-- Room inventory used by teaching schedule and room-conflict validation.
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  room_name text not null,
  building text,
  capacity integer not null default 40 check (capacity > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rooms_active_code_idx on public.rooms (is_active, room_code);
alter table public.rooms enable row level security;
drop policy if exists "Authenticated users can view rooms" on public.rooms;
create policy "Authenticated users can view rooms" on public.rooms for select to authenticated using (true);
drop policy if exists "Admins manage rooms" on public.rooms;
create policy "Admins manage rooms" on public.rooms for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.rooms to authenticated;
