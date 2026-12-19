-- Enforce room capacity, enrolled-student timetable conflicts, and weekly load rules.
-- One class is the intersection of a teaching offering and its selected subject section.
create or replace function public.validate_teaching_schedule()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  v_user_id uuid;
  v_section_id uuid;
  v_period_id uuid;
  v_subject_type text;
  v_room_active boolean;
  v_capacity integer;
  v_enrolled_count integer;
  v_weekly_total numeric;
  v_required_total numeric;
begin
  select ts.user_id, ts.section_id, ts.academic_period_id, coalesce(s.subject_type,'Professional Subject')
    into v_user_id, v_section_id, v_period_id, v_subject_type
  from public.teaching_subjects ts
  left join public.subjects s on s.id=ts.subject_id
  where ts.id=new.teaching_subject_id;
  if not found then raise exception 'Teaching assignment was not found.'; end if;

  select r.is_active,r.capacity into v_room_active,v_capacity from public.rooms r where r.id=new.room_id;
  if coalesce(v_room_active,false)=false then raise exception 'Choose an active room.'; end if;

  select count(*) into v_enrolled_count from public.classlist_enrollments ce
    where ce.teaching_subject_id=new.teaching_subject_id and ce.enrollment_status='enrolled';
  if v_enrolled_count>v_capacity then
    raise exception 'Room capacity (%) is lower than the current enrolled class size (%).',v_capacity,v_enrolled_count;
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
        or (v_section_id is not null and other_ts.section_id=v_section_id and other_ts.academic_period_id=v_period_id)
        or exists (
          select 1
          from public.classlist_enrollments mine
          join public.classlist_enrollments theirs on theirs.student_id=mine.student_id
          where mine.teaching_subject_id=new.teaching_subject_id and mine.enrollment_status='enrolled'
            and theirs.teaching_subject_id=other_ts.id and theirs.enrollment_status='enrolled'
        )
      )
  ) then
    raise exception 'Schedule conflict: room, instructor, section, or an enrolled student is already scheduled during this time.';
  end if;

  select coalesce(sum(extract(epoch from (s.ends_at-s.starts_at))/3600),0)
    into v_weekly_total
  from public.teaching_schedules s
  where s.teaching_subject_id=new.teaching_subject_id
    and s.schedule_type=new.schedule_type
    and s.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid);

  v_weekly_total:=v_weekly_total+extract(epoch from (new.ends_at-new.starts_at))/3600;
  if v_subject_type='General Subject' then
    if new.schedule_type<>'general' then raise exception 'General subjects must use the General schedule type.'; end if;
    v_required_total:=3;
  elsif new.schedule_type='lecture' then
    v_required_total:=2;
  elsif new.schedule_type='lab' then
    v_required_total:=3;
  else
    raise exception 'Professional subjects require separate Lecture and Laboratory schedule types.';
  end if;
  if v_weekly_total>v_required_total then
    raise exception 'Weekly % hours cannot exceed the required % hours for this subject type.',v_weekly_total,v_required_total;
  end if;
  return new;
end; $$;

drop trigger if exists trg_validate_teaching_schedule on public.teaching_schedules;
create trigger trg_validate_teaching_schedule before insert or update on public.teaching_schedules
for each row execute function public.validate_teaching_schedule();

-- Re-check room capacity when class enrollment changes.
create or replace function public.validate_enrollment_room_capacity()
returns trigger language plpgsql security definer set search_path=public
as $$
declare v_room_id uuid; v_capacity integer; v_count integer;
begin
  if new.enrollment_status<>'enrolled' then return new; end if;
  select s.room_id,r.capacity into v_room_id,v_capacity
  from public.teaching_schedules s join public.rooms r on r.id=s.room_id
  where s.teaching_subject_id=new.teaching_subject_id and r.is_active
  order by s.day_of_week,s.starts_at limit 1;
  if v_room_id is null then return new; end if;
  select count(*) into v_count from public.classlist_enrollments ce
    where ce.teaching_subject_id=new.teaching_subject_id and ce.enrollment_status='enrolled'
      and (tg_op='INSERT' or ce.id<>new.id);
  if v_count+1>v_capacity then raise exception 'Enrollment exceeds room capacity (%).',v_capacity; end if;
  return new;
end; $$;
drop trigger if exists trg_validate_enrollment_room_capacity on public.classlist_enrollments;
create trigger trg_validate_enrollment_room_capacity before insert or update of enrollment_status,teaching_subject_id
on public.classlist_enrollments for each row execute function public.validate_enrollment_room_capacity();

-- If an enrollment is added after schedules already exist, prevent a learner from
-- being placed into two overlapping scheduled classes.
create or replace function public.validate_student_schedule_overlap()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  if new.enrollment_status<>'enrolled' then return new; end if;
  if exists (
    select 1 from public.teaching_schedules mine
    join public.teaching_schedules theirs on theirs.day_of_week=mine.day_of_week
      and mine.starts_at<theirs.ends_at and mine.ends_at>theirs.starts_at
    join public.classlist_enrollments other_enrollment on other_enrollment.teaching_subject_id=theirs.teaching_subject_id
      and other_enrollment.student_id=new.student_id and other_enrollment.enrollment_status='enrolled'
    where mine.teaching_subject_id=new.teaching_subject_id
      and theirs.teaching_subject_id<>new.teaching_subject_id
      and (tg_op='INSERT' or other_enrollment.id<>new.id)
  ) then raise exception 'This student already has another enrolled class during the selected schedule.'; end if;
  return new;
end; $$;
drop trigger if exists trg_validate_student_schedule_overlap on public.classlist_enrollments;
create trigger trg_validate_student_schedule_overlap before insert or update of enrollment_status,teaching_subject_id
on public.classlist_enrollments for each row execute function public.validate_student_schedule_overlap();
