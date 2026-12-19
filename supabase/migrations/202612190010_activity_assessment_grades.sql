-- Per-student assessment grades for activities/projects. Existing peer-review records remain separate.
create table if not exists public.activity_assessment_grades (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activity_projects(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  score numeric(8,2) not null check (score >= 0),
  max_score numeric(8,2) not null check (max_score > 0 and score <= max_score),
  feedback text,
  status text not null default 'graded' check (status in ('graded','missing','not_complied')),
  graded_by uuid not null references public.teacher_profiles(user_id),
  graded_at timestamptz not null default now(),
  unique(activity_id, student_id)
);
create index if not exists activity_assessment_grades_student_idx
  on public.activity_assessment_grades(student_id, activity_id);
alter table public.activity_assessment_grades enable row level security;
drop policy if exists "Instructors manage grades for own activities" on public.activity_assessment_grades;
create policy "Instructors manage grades for own activities"
on public.activity_assessment_grades for all to authenticated
using (exists(select 1 from public.activity_projects a where a.id=activity_id and a.instructor_id=auth.uid()))
with check (exists(select 1 from public.activity_projects a where a.id=activity_id and a.instructor_id=auth.uid() and graded_by=auth.uid()));
drop policy if exists "Students read own activity grades" on public.activity_assessment_grades;
create policy "Students read own activity grades"
on public.activity_assessment_grades for select to authenticated
using (exists(select 1 from public.students s where s.id=student_id and s.auth_user_id=auth.uid()));

-- Enrolled students can read published activities and rubrics even when individual
-- activities do not use group assignment.
drop policy if exists "Activity participants read published activities" on public.activity_projects;
create policy "Activity participants read published activities" on public.activity_projects for select to authenticated
using (status='published' and exists(
  select 1 from public.classlist_enrollments ce
  join public.students s on s.id=ce.student_id
  where ce.teaching_subject_id=activity_projects.teaching_subject_id
    and ce.enrollment_status='enrolled' and s.auth_user_id=auth.uid()
));
drop policy if exists "Participants read published criteria" on public.activity_rubric_criteria;
create policy "Participants read published criteria" on public.activity_rubric_criteria for select to authenticated
using (exists(select 1 from public.activity_projects a join public.classlist_enrollments ce on ce.teaching_subject_id=a.teaching_subject_id
  join public.students s on s.id=ce.student_id where a.id=activity_id and a.status='published'
  and ce.enrollment_status='enrolled' and s.auth_user_id=auth.uid()));
drop policy if exists "Participants read rubric levels" on public.activity_rubric_levels;
create policy "Participants read rubric levels" on public.activity_rubric_levels for select to authenticated
using (exists(select 1 from public.activity_rubric_criteria c join public.activity_projects a on a.id=c.activity_id
  join public.classlist_enrollments ce on ce.teaching_subject_id=a.teaching_subject_id
  join public.students s on s.id=ce.student_id where c.id=criterion_id and a.status='published'
  and ce.enrollment_status='enrolled' and s.auth_user_id=auth.uid()));
