-- Safely expose a class-scoped leaderboard to enrolled students and the assigned instructor.
create or replace function public.get_class_assessment_leaderboard(p_teaching_subject_id uuid)
returns table (
  student_id bigint,
  studentid text,
  firstname text,
  lastname text,
  section text,
  average numeric,
  graded_assessments integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.teaching_subjects ts
    where ts.id=p_teaching_subject_id
      and (
        ts.user_id=auth.uid()
        or exists (
          select 1 from public.classlist_enrollments ce
          join public.students s on s.id=ce.student_id
          where ce.teaching_subject_id=ts.id
            and ce.enrollment_status='enrolled'
            and s.auth_user_id=auth.uid()
        )
      )
  ) then
    raise exception 'You are not authorized to view this class leaderboard.';
  end if;

  return query
  select s.id,s.studentid,s.firstname,s.lastname,s.section,
    round((sum(g.score)/nullif(sum(g.max_score),0))*100,2) as average,
    count(*)::integer as graded_assessments
  from public.activity_assessment_grades g
  join public.activity_projects a on a.id=g.activity_id
  join public.students s on s.id=g.student_id
  join public.classlist_enrollments ce on ce.student_id=s.id
    and ce.teaching_subject_id=p_teaching_subject_id
    and ce.enrollment_status='enrolled'
  where a.teaching_subject_id=p_teaching_subject_id
    and a.status='published'
    and g.status='graded'
  group by s.id,s.studentid,s.firstname,s.lastname,s.section
  order by average desc, s.lastname, s.firstname;
end;
$$;
revoke all on function public.get_class_assessment_leaderboard(uuid) from public;
grant execute on function public.get_class_assessment_leaderboard(uuid) to authenticated;
