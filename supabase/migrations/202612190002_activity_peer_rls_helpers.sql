-- Remove recursive RLS lookups from student membership policies.
-- SECURITY DEFINER helpers read membership tables without re-entering their RLS policies.
create or replace function public.student_is_member_of_activity_group(p_group_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.activity_group_members gm
    join public.students s on s.id = gm.student_id
    where gm.group_id = p_group_id and s.auth_user_id = p_user_id
  );
$$;

create or replace function public.student_is_in_activity_group(p_activity_id uuid, p_student_id bigint, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.activity_groups g
    join public.activity_group_members gm on gm.group_id = g.id
    join public.students s on s.id = gm.student_id
    where g.activity_id = p_activity_id and gm.student_id = p_student_id and s.auth_user_id = p_user_id
  );
$$;

create or replace function public.students_share_activity_group(p_activity_id uuid, p_student_a bigint, p_student_b bigint)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.activity_groups g
    join public.activity_group_members a on a.group_id = g.id
    join public.activity_group_members b on b.group_id = g.id
    where g.activity_id = p_activity_id and a.student_id = p_student_a and b.student_id = p_student_b
  );
$$;

drop policy if exists "Activity participants read published activities" on public.activity_projects;
create policy "Activity participants read published activities" on public.activity_projects for select to authenticated
using (status = 'published' and exists (
  select 1 from public.activity_groups g
  where g.activity_id = activity_projects.id and public.student_is_member_of_activity_group(g.id)
));

drop policy if exists "Participants read published criteria" on public.activity_rubric_criteria;
create policy "Participants read published criteria" on public.activity_rubric_criteria for select to authenticated
using (exists (
  select 1 from public.activity_projects a
  where a.id = activity_id and a.status = 'published'
  and exists (select 1 from public.activity_groups g where g.activity_id = a.id and public.student_is_member_of_activity_group(g.id))
));

drop policy if exists "Participants read rubric levels" on public.activity_rubric_levels;
create policy "Participants read rubric levels" on public.activity_rubric_levels for select to authenticated
using (exists (
  select 1 from public.activity_rubric_criteria c
  join public.activity_projects a on a.id = c.activity_id
  where c.id = criterion_id and a.status = 'published'
  and exists (select 1 from public.activity_groups g where g.activity_id = a.id and public.student_is_member_of_activity_group(g.id))
));

drop policy if exists "Students read own groups" on public.activity_groups;
create policy "Students read own groups" on public.activity_groups for select to authenticated
using (public.student_is_member_of_activity_group(id));

drop policy if exists "Students read group members" on public.activity_group_members;
create policy "Students read group members" on public.activity_group_members for select to authenticated
using (
  exists (select 1 from public.activity_groups g join public.activity_projects a on a.id = g.activity_id where g.id = group_id and a.status = 'published')
  and public.student_is_member_of_activity_group(group_id)
);

drop policy if exists "Students create own peer evaluations" on public.activity_peer_evaluations;
create policy "Students create own peer evaluations" on public.activity_peer_evaluations for insert to authenticated
with check (
  evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
  and exists (select 1 from public.activity_projects a where a.id = activity_id and a.status = 'published')
  and public.students_share_activity_group(activity_id, evaluator_student_id, evaluated_student_id)
);

drop policy if exists "Students update own peer evaluations" on public.activity_peer_evaluations;
create policy "Students update own peer evaluations" on public.activity_peer_evaluations for update to authenticated
using (
  evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
  and public.students_share_activity_group(activity_id, evaluator_student_id, evaluated_student_id)
)
with check (
  evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
  and public.students_share_activity_group(activity_id, evaluator_student_id, evaluated_student_id)
);
