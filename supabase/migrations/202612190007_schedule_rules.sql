-- Add subject classification and enforce weekly schedule requirements.
alter table public.subjects
  add column if not exists subject_type text not null default 'general'
  check (subject_type in ('general','professional'));

create index if not exists teaching_subjects_period_section_idx
  on public.teaching_subjects(academic_period_id, section_id);

create or replace function public.validate_teaching_schedule()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_section_id uuid;
  v_period_id uuid;
  v_subject_type text;
  v_room_active boolean;
  v_duration numeric;
  v_existing_hours numeric;
  v_max_hours numeric;
begin
  select ts.user_id, ts.section_id, ts.academic_period_id, lower(coalesce(s.subject_type,'general'))
    into v_user_id, v_section_id, v_period_id, v_subject_type
  from public.teaching_subjects ts
  join public.subjects s on s.id = ts.subject_id
  where ts.id = new.teaching_subject_id;

  if v_user_id is null then
    raise exception 'Teaching assignment was not found.';
  end if;

  select r.is_active into v_room_active from public.rooms r where r.id = new.room_id;
  if coalesce(v_room_active,false)=false then raise exception 'Choose an active room.'; end if;

  v_duration := extract(epoch from (new.ends_at-new.starts_at))/3600.0;
  if v_subject_type='general' then
    if new.schedule_type <> 'general' then raise exception 'General subjects must use General schedule entries.'; end if;
    if abs(v_duration-1.0)>0.001 then raise exception 'Each general-subject meeting must be exactly 1 hour.'; end if;
    v_max_hours := 3.0;
  else
    if new.schedule_type not in ('lecture','lab') then raise exception 'Professional subjects require Lecture or Laboratory schedule entries.'; end if;
    v_max_hours := case when new.schedule_type='lecture' then 2.0 else 3.0 end;
  end if;

  select coalesce(sum(extract(epoch from (s.ends_at-s.starts_at))/3600.0),0)
    into v_existing_hours
  from public.teaching_schedules s
  where s.teaching_subject_id=new.teaching_subject_id
    and s.schedule_type=new.schedule_type
    and s.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid);

  if v_existing_hours+v_duration>v_max_hours+0.001 then
    raise exception 'Weekly hours exceeded for this schedule type. Required maximum: % hours.',v_max_hours;
  end if;

  if exists (
    select 1
    from public.teaching_schedules s
    join public.teaching_subjects other_ts on other_ts.id=s.teaching_subject_id
    where s.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
      and s.day_of_week=new.day_of_week
      and new.starts_at<s.ends_at and new.ends_at>s.starts_at
      and (
        s.room_id=new.room_id
        or other_ts.user_id=v_user_id
        or (v_section_id is not null and other_ts.section_id=v_section_id
            and other_ts.academic_period_id=v_period_id)
        or exists (
          select 1
          from public.classlist_enrollments ce
          join public.classlist_enrollments other_ce
            on other_ce.student_id=ce.student_id
          where ce.teaching_subject_id=new.teaching_subject_id
            and ce.enrollment_status='enrolled'
            and other_ce.teaching_subject_id=other_ts.id
            and other_ce.enrollment_status='enrolled'
        )
      )
  ) then
    raise exception 'Schedule conflict: the room, instructor, section, or an enrolled student already has a class during this time.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_teaching_schedule on public.teaching_schedules;
create trigger trg_validate_teaching_schedule
before insert or update on public.teaching_schedules
for each row execute function public.validate_teaching_schedule();

-- General-subject three-hour requirement: each meeting is exactly one hour,
-- and no more than three hours may be entered per week.
-- Professional-subject limits: up to two lecture hours and three lab hours.
