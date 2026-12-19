-- Weekly lecture/laboratory schedule records for teaching offerings.
create extension if not exists btree_gist;

create table if not exists public.teaching_schedules (
  id uuid primary key default gen_random_uuid(),
  teaching_subject_id uuid not null references public.teaching_subjects(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete restrict,
  schedule_type text not null check (schedule_type in ('general','lecture','lab')),
  day_of_week smallint not null check (day_of_week between 1 and 7),
  starts_at time not null,
  ends_at time not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teaching_schedule_valid_time check (ends_at > starts_at)
);

create index if not exists teaching_schedules_offering_idx
  on public.teaching_schedules(teaching_subject_id);
create index if not exists teaching_schedules_room_day_idx
  on public.teaching_schedules(room_id, day_of_week);

-- Prevent room, instructor, and same-section student timetable overlaps.
create or replace function public.validate_teaching_schedule()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_section_id uuid;
  v_room_active boolean;
begin
  select ts.user_id, ts.section_id
    into v_user_id, v_section_id
  from public.teaching_subjects ts
  where ts.id = new.teaching_subject_id;

  if v_user_id is null then
    raise exception 'Teaching assignment was not found.';
  end if;

  select r.is_active into v_room_active
  from public.rooms r where r.id = new.room_id;
  if coalesce(v_room_active, false) = false then
    raise exception 'Choose an active room.';
  end if;

  if exists (
    select 1
    from public.teaching_schedules s
    join public.teaching_subjects other_ts on other_ts.id = s.teaching_subject_id
    where s.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and s.day_of_week = new.day_of_week
      and new.starts_at < s.ends_at and new.ends_at > s.starts_at
      and (s.room_id = new.room_id or other_ts.user_id = v_user_id
        or (v_section_id is not null and other_ts.section_id = v_section_id))
  ) then
    raise exception 'Schedule conflict: the room, instructor, or section already has a class during this time.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_teaching_schedule on public.teaching_schedules;
create trigger trg_validate_teaching_schedule
before insert or update on public.teaching_schedules
for each row execute function public.validate_teaching_schedule();

alter table public.teaching_schedules enable row level security;
drop policy if exists "Authenticated users can view teaching schedules" on public.teaching_schedules;
create policy "Authenticated users can view teaching schedules"
  on public.teaching_schedules for select to authenticated using (true);
drop policy if exists "Admins manage teaching schedules" on public.teaching_schedules;
create policy "Admins manage teaching schedules"
  on public.teaching_schedules for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.teaching_schedules to authenticated;
