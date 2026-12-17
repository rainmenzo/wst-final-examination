-- Shared teaching strategy choices managed by administrators.
create table if not exists public.teaching_strategy_options (
  id uuid primary key default gen_random_uuid(),
  strategy_name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists teaching_strategy_options_name_unique
  on public.teaching_strategy_options (lower(strategy_name));

alter table public.teaching_strategy_options enable row level security;

drop policy if exists "Authenticated users can view active teaching strategies" on public.teaching_strategy_options;
create policy "Authenticated users can view active teaching strategies"
  on public.teaching_strategy_options for select to authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role = 'admin'
    )
  );

drop policy if exists "Authenticated users can manage teaching strategies" on public.teaching_strategy_options;
drop policy if exists "Admins can manage teaching strategies" on public.teaching_strategy_options;
create policy "Admins can manage teaching strategies"
  on public.teaching_strategy_options for all to authenticated
  using (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid() and ur.role = 'admin'
    )
  );

insert into public.teaching_strategy_options (strategy_name)
values
  ('Think-Pair-Share'),
  ('Collaborative Learning'),
  ('Group Discussion'),
  ('Lecture-Discussion'),
  ('Demonstration'),
  ('Problem-Based Learning'),
  ('Project-Based Learning'),
  ('Peer Teaching'),
  ('Flipped Classroom'),
  ('Hands-On Activity'),
  ('Guided Practice'),
  ('Other')
on conflict do nothing;
