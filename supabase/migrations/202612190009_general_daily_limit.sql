-- General subjects meet for at most one hour on any single day.
create or replace function public.validate_teaching_schedule()
returns trigger language plpgsql security definer set search_path=public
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
  v_daily_total numeric;
  v_required_total numeric;
begin
  select ts.user_id,ts.section_id,ts.academic_period_id,coalesce(s.subject_type,'Professional Subject')
    into v_user_id,v_section_id,v_period_id,v_subject_type
  from public.teaching_subjects ts left join public.subjects s on s.id=ts.subject_id
  where ts.id=new.teaching_subject_id;
  if not found then raise exception 'Teaching assignment was not found.'; end if;

  select r.is_active,r.capacity into v_room_active,v_capacity from public.rooms r where r.id=new.room_id;
  if coalesce(v_room_active,false)=false then raise exception 'Choose an active room.'; end if;

  select count(*) into v_enrolled_count from public.classlist_enrollments ce
    where ce.teaching_subject_id=new.teaching_subject_id and ce.enrollment_status='enrolled';
  if v_enrolled_count>v_capacity then raise exception 'Room capacity (%) is lower than current enrollment (%).',v_capacity,v_enrolled_count; end if;

  if exists (
    select 1 from public.teaching_schedules s
    join public.teaching_subjects other_ts on other_ts.id=s.teaching_subject_id
    where s.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid)
      and s.day_of_week=new.day_of_week and new.starts_at<s.ends_at and new.ends_at>s.starts_at
      and (s.room_id=new.room_id or other_ts.user_id=v_user_id
        or (v_section_id is not null and other_ts.section_id=v_section_id and other_ts.academic_period_id=v_period_id)
        or exists(select 1 from public.classlist_enrollments mine
          join public.classlist_enrollments theirs on theirs.student_id=mine.student_id
          where mine.teaching_subject_id=new.teaching_subject_id and mine.enrollment_status='enrolled'
            and theirs.teaching_subject_id=other_ts.id and theirs.enrollment_status='enrolled'))
  ) then raise exception 'Schedule conflict: room, instructor, section, or an enrolled student is already scheduled during this time.'; end if;

  select coalesce(sum(extract(epoch from (s.ends_at-s.starts_at))/3600),0)
    into v_weekly_total from public.teaching_schedules s
    where s.teaching_subject_id=new.teaching_subject_id and s.schedule_type=new.schedule_type
      and s.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid);
  v_weekly_total:=v_weekly_total+extract(epoch from (new.ends_at-new.starts_at))/3600;

  if v_subject_type='General Subject' then
    if new.schedule_type<>'general' then raise exception 'General subjects must use the General schedule type.'; end if;
    select coalesce(sum(extract(epoch from (s.ends_at-s.starts_at))/3600),0)
      into v_daily_total from public.teaching_schedules s
      where s.teaching_subject_id=new.teaching_subject_id and s.schedule_type='general'
        and s.day_of_week=new.day_of_week and s.id<>coalesce(new.id,'00000000-0000-0000-0000-000000000000'::uuid);
    v_daily_total:=v_daily_total+extract(epoch from (new.ends_at-new.starts_at))/3600;
    if v_daily_total>1 then raise exception 'General subjects are limited to one hour per day.'; end if;
    v_required_total:=3;
  elsif new.schedule_type='lecture' then v_required_total:=2;
  elsif new.schedule_type='lab' then v_required_total:=3;
  else raise exception 'Professional subjects require separate Lecture and Laboratory schedule types.'; end if;

  if v_weekly_total>v_required_total then
    raise exception 'Weekly % hours cannot exceed the required % hours for this subject type.',v_weekly_total,v_required_total;
  end if;
  return new;
end; $$;

drop trigger if exists trg_validate_teaching_schedule on public.teaching_schedules;
create trigger trg_validate_teaching_schedule before insert or update on public.teaching_schedules
for each row execute function public.validate_teaching_schedule();
