-- Activity projects, instructor-authored rubrics, group assignment, and peer evaluation.
create table if not exists public.activity_projects (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.teacher_profiles(user_id) on delete cascade,
  teaching_subject_id uuid not null references public.teaching_subjects(id) on delete cascade,
  title text not null,
  description text,
  year_and_section text not null,
  school_year text not null,
  semester text not null,
  activity_type text not null default 'group' check (activity_type in ('individual','group')),
  status text not null default 'draft' check (status in ('draft','published','closed')),
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists activity_projects_instructor_idx on public.activity_projects(instructor_id, created_at desc);

create table if not exists public.activity_rubric_criteria (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activity_projects(id) on delete cascade,
  title text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.activity_rubric_levels (
  id uuid primary key default gen_random_uuid(),
  criterion_id uuid not null references public.activity_rubric_criteria(id) on delete cascade,
  label text not null,
  points numeric(8,2) not null check (points >= 0),
  description text not null,
  sort_order integer not null default 0
);
create table if not exists public.activity_groups (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activity_projects(id) on delete cascade,
  group_no text not null,
  created_at timestamptz not null default now(),
  unique(activity_id, group_no),
  unique(id, activity_id)
);
create table if not exists public.activity_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.activity_groups(id) on delete cascade,
  student_id bigint not null references public.students(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(group_id, student_id)
);
create table if not exists public.activity_peer_evaluations (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activity_projects(id) on delete cascade,
  evaluator_student_id bigint not null references public.students(id) on delete cascade,
  evaluated_student_id bigint not null references public.students(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  unique(activity_id, evaluator_student_id, evaluated_student_id),
  check (evaluator_student_id <> evaluated_student_id)
);
create table if not exists public.activity_peer_scores (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.activity_peer_evaluations(id) on delete cascade,
  criterion_id uuid not null references public.activity_rubric_criteria(id) on delete cascade,
  level_id uuid not null references public.activity_rubric_levels(id) on delete restrict,
  points numeric(8,2) not null check (points >= 0),
  unique(evaluation_id, criterion_id)
);

alter table public.activity_projects enable row level security;
alter table public.activity_rubric_criteria enable row level security;
alter table public.activity_rubric_levels enable row level security;
alter table public.activity_groups enable row level security;
alter table public.activity_group_members enable row level security;
alter table public.activity_peer_evaluations enable row level security;
alter table public.activity_peer_scores enable row level security;

-- Instructors can manage only their own activity/rubric/group data.
drop policy if exists "Instructor manages own activities" on public.activity_projects;
create policy "Instructor manages own activities" on public.activity_projects for all to authenticated
using (instructor_id = auth.uid()) with check (instructor_id = auth.uid());
drop policy if exists "Activity participants read published activities" on public.activity_projects;
create policy "Activity participants read published activities" on public.activity_projects for select to authenticated
using (status = 'published' and exists (
  select 1 from public.activity_groups g join public.activity_group_members gm on gm.group_id = g.id
  join public.students s on s.id = gm.student_id
  where g.activity_id = activity_projects.id and s.auth_user_id = auth.uid()
));

drop policy if exists "Instructor manages activity criteria" on public.activity_rubric_criteria;
create policy "Instructor manages activity criteria" on public.activity_rubric_criteria for all to authenticated
using (exists(select 1 from public.activity_projects a where a.id = activity_id and a.instructor_id = auth.uid()))
with check (exists(select 1 from public.activity_projects a where a.id = activity_id and a.instructor_id = auth.uid()));
drop policy if exists "Participants read published criteria" on public.activity_rubric_criteria;
create policy "Participants read published criteria" on public.activity_rubric_criteria for select to authenticated
using (exists(select 1 from public.activity_projects a join public.activity_groups g on g.activity_id=a.id join public.activity_group_members gm on gm.group_id=g.id join public.students s on s.id=gm.student_id where a.id=activity_id and a.status='published' and s.auth_user_id=auth.uid()));

drop policy if exists "Instructor manages rubric levels" on public.activity_rubric_levels;
create policy "Instructor manages rubric levels" on public.activity_rubric_levels for all to authenticated
using (exists(select 1 from public.activity_rubric_criteria c join public.activity_projects a on a.id=c.activity_id where c.id=criterion_id and a.instructor_id=auth.uid()))
with check (exists(select 1 from public.activity_rubric_criteria c join public.activity_projects a on a.id=c.activity_id where c.id=criterion_id and a.instructor_id=auth.uid()));
drop policy if exists "Participants read rubric levels" on public.activity_rubric_levels;
create policy "Participants read rubric levels" on public.activity_rubric_levels for select to authenticated
using (exists(select 1 from public.activity_rubric_criteria c join public.activity_projects a on a.id=c.activity_id join public.activity_groups g on g.activity_id=a.id join public.activity_group_members gm on gm.group_id=g.id join public.students s on s.id=gm.student_id where c.id=criterion_id and a.status='published' and s.auth_user_id=auth.uid()));

drop policy if exists "Instructor manages activity groups" on public.activity_groups;
create policy "Instructor manages activity groups" on public.activity_groups for all to authenticated
using (exists(select 1 from public.activity_projects a where a.id=activity_id and a.instructor_id=auth.uid()))
with check (exists(select 1 from public.activity_projects a where a.id=activity_id and a.instructor_id=auth.uid()));
drop policy if exists "Students read own groups" on public.activity_groups;
create policy "Students read own groups" on public.activity_groups for select to authenticated
using (exists(select 1 from public.activity_group_members gm join public.students s on s.id=gm.student_id where gm.group_id=activity_groups.id and s.auth_user_id=auth.uid()));

drop policy if exists "Instructor manages group members" on public.activity_group_members;
create policy "Instructor manages group members" on public.activity_group_members for all to authenticated
using (exists(select 1 from public.activity_groups g join public.activity_projects a on a.id=g.activity_id where g.id=group_id and a.instructor_id=auth.uid()))
with check (exists(select 1 from public.activity_groups g join public.activity_projects a on a.id=g.activity_id where g.id=group_id and a.instructor_id=auth.uid()));
drop policy if exists "Students read group members" on public.activity_group_members;
create policy "Students read group members" on public.activity_group_members for select to authenticated
using (exists(select 1 from public.activity_groups g join public.activity_projects a on a.id=g.activity_id join public.activity_group_members mine on mine.group_id=g.id join public.students s on s.id=mine.student_id where g.id=group_id and a.status='published' and s.auth_user_id=auth.uid()));

drop policy if exists "Students and instructors read peer evaluations" on public.activity_peer_evaluations;
create policy "Students and instructors read peer evaluations" on public.activity_peer_evaluations for select to authenticated
using (
  evaluator_student_id in (select id from public.students where auth_user_id=auth.uid())
  or evaluated_student_id in (select id from public.students where auth_user_id=auth.uid())
  or exists(select 1 from public.activity_projects a where a.id=activity_id and a.instructor_id=auth.uid())
);
drop policy if exists "Students create own peer evaluations" on public.activity_peer_evaluations;
create policy "Students create own peer evaluations" on public.activity_peer_evaluations for insert to authenticated
with check (
  evaluator_student_id in (select id from public.students where auth_user_id=auth.uid())
  and exists(select 1 from public.activity_projects a join public.activity_groups g on g.activity_id=a.id join public.activity_group_members e on e.group_id=g.id join public.activity_group_members t on t.group_id=g.id where a.id=activity_id and a.status='published' and e.student_id=evaluator_student_id and t.student_id=evaluated_student_id)
);
drop policy if exists "Students update own peer evaluations" on public.activity_peer_evaluations;
create policy "Students update own peer evaluations" on public.activity_peer_evaluations for update to authenticated
using (evaluator_student_id in (select id from public.students where auth_user_id=auth.uid()))
with check (evaluator_student_id in (select id from public.students where auth_user_id=auth.uid()));

drop policy if exists "Read peer rubric scores" on public.activity_peer_scores;
create policy "Read peer rubric scores" on public.activity_peer_scores for select to authenticated
using (exists(select 1 from public.activity_peer_evaluations e where e.id=evaluation_id and (e.evaluator_student_id in (select id from public.students where auth_user_id=auth.uid()) or e.evaluated_student_id in (select id from public.students where auth_user_id=auth.uid()) or exists(select 1 from public.activity_projects a where a.id=e.activity_id and a.instructor_id=auth.uid()))));
drop policy if exists "Students manage own peer scores" on public.activity_peer_scores;
create policy "Students manage own peer scores" on public.activity_peer_scores for all to authenticated
using (exists(select 1 from public.activity_peer_evaluations e where e.id=evaluation_id and e.evaluator_student_id in (select id from public.students where auth_user_id=auth.uid())))
with check (exists(select 1 from public.activity_peer_evaluations e join public.activity_rubric_criteria c on c.id=criterion_id join public.activity_rubric_levels l on l.id=level_id and l.criterion_id=c.id where e.id=evaluation_id and e.evaluator_student_id in (select id from public.students where auth_user_id=auth.uid()) and c.activity_id=e.activity_id));
