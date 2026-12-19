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


-- Break cross-table RLS recursion by moving ownership and published-membership
-- checks into SECURITY DEFINER helpers (which bypass table RLS).
create or replace function public.instructor_owns_activity(p_activity_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.activity_projects ap
    where ap.id = p_activity_id and ap.instructor_id = p_user_id
  );
$$;

create or replace function public.student_can_access_activity(p_activity_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.activity_projects ap
    join public.activity_groups ag on ag.activity_id = ap.id
    join public.activity_group_members gm on gm.group_id = ag.id
    join public.students s on s.id = gm.student_id
    where ap.id = p_activity_id
      and ap.status = 'published'
      and s.auth_user_id = p_user_id
  );
$$;

-- activity_projects: student access no longer queries RLS-protected group tables.
drop policy if exists "Activity participants read published activities" on public.activity_projects;
create policy "Activity participants read published activities"
on public.activity_projects for select to authenticated
using (public.student_can_access_activity(id));

-- Rubric criteria.
drop policy if exists "Instructor manages activity criteria" on public.activity_rubric_criteria;
create policy "Instructor manages activity criteria"
on public.activity_rubric_criteria for all to authenticated
using (public.instructor_owns_activity(activity_id))
with check (public.instructor_owns_activity(activity_id));
drop policy if exists "Participants read published criteria" on public.activity_rubric_criteria;
create policy "Participants read published criteria"
on public.activity_rubric_criteria for select to authenticated
using (public.student_can_access_activity(activity_id));

-- Rubric levels.
drop policy if exists "Instructor manages rubric levels" on public.activity_rubric_levels;
create policy "Instructor manages rubric levels"
on public.activity_rubric_levels for all to authenticated
using (exists (
  select 1 from public.activity_rubric_criteria c
  where c.id = criterion_id and public.instructor_owns_activity(c.activity_id)
))
with check (exists (
  select 1 from public.activity_rubric_criteria c
  where c.id = criterion_id and public.instructor_owns_activity(c.activity_id)
));
drop policy if exists "Participants read rubric levels" on public.activity_rubric_levels;
create policy "Participants read rubric levels"
on public.activity_rubric_levels for select to authenticated
using (exists (
  select 1 from public.activity_rubric_criteria c
  where c.id = criterion_id and public.student_can_access_activity(c.activity_id)
));

-- Groups and membership.
drop policy if exists "Instructor manages activity groups" on public.activity_groups;
create policy "Instructor manages activity groups"
on public.activity_groups for all to authenticated
using (public.instructor_owns_activity(activity_id))
with check (public.instructor_owns_activity(activity_id));
drop policy if exists "Students read own groups" on public.activity_groups;
create policy "Students read own groups"
on public.activity_groups for select to authenticated
using (public.student_is_member_of_activity_group(id));

drop policy if exists "Instructor manages group members" on public.activity_group_members;
create policy "Instructor manages group members"
on public.activity_group_members for all to authenticated
using (exists (
  select 1 from public.activity_groups g
  where g.id = group_id and public.instructor_owns_activity(g.activity_id)
))
with check (exists (
  select 1 from public.activity_groups g
  where g.id = group_id and public.instructor_owns_activity(g.activity_id)
));
drop policy if exists "Students read group members" on public.activity_group_members;
create policy "Students read group members"
on public.activity_group_members for select to authenticated
using (
  public.student_is_member_of_activity_group(group_id)
  and exists (
    select 1 from public.activity_groups g
    where g.id = group_id and public.student_can_access_activity(g.activity_id)
  )
);

-- Evaluations and scores must also avoid direct policy lookups into activity_projects.
drop policy if exists "Students and instructors read peer evaluations" on public.activity_peer_evaluations;
create policy "Students and instructors read peer evaluations"
on public.activity_peer_evaluations for select to authenticated
using (
  evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
  or evaluated_student_id in (select id from public.students where auth_user_id = auth.uid())
  or public.instructor_owns_activity(activity_id)
);
drop policy if exists "Students create own peer evaluations" on public.activity_peer_evaluations;
create policy "Students create own peer evaluations"
on public.activity_peer_evaluations for insert to authenticated
with check (
  evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
  and public.student_can_access_activity(activity_id)
  and public.students_share_activity_group(activity_id, evaluator_student_id, evaluated_student_id)
);
drop policy if exists "Students update own peer evaluations" on public.activity_peer_evaluations;
create policy "Students update own peer evaluations"
on public.activity_peer_evaluations for update to authenticated
using (
  evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
  and public.students_share_activity_group(activity_id, evaluator_student_id, evaluated_student_id)
)
with check (
  evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
  and public.students_share_activity_group(activity_id, evaluator_student_id, evaluated_student_id)
);
drop policy if exists "Read peer rubric scores" on public.activity_peer_scores;
create policy "Read peer rubric scores"
on public.activity_peer_scores for select to authenticated
using (exists (
  select 1 from public.activity_peer_evaluations e
  where e.id = evaluation_id
    and (
      e.evaluator_student_id in (select id from public.students where auth_user_id = auth.uid())
      or e.evaluated_student_id in (select id from public.students where auth_user_id = auth.uid())
      or public.instructor_owns_activity(e.activity_id)
    )
));


-- Explicit table privileges are required in addition to RLS policies.
-- RLS controls which rows are accessible; GRANT controls which operations
-- the authenticated role may attempt.
grant select, insert, update, delete on table
  public.activity_projects,
  public.activity_rubric_criteria,
  public.activity_rubric_levels,
  public.activity_groups,
  public.activity_group_members,
  public.activity_peer_evaluations,
  public.activity_peer_scores
to authenticated;

grant execute on function public.student_is_member_of_activity_group(uuid, uuid) to authenticated;
grant execute on function public.student_is_in_activity_group(uuid, bigint, uuid) to authenticated;
grant execute on function public.students_share_activity_group(uuid, bigint, bigint) to authenticated;
grant execute on function public.instructor_owns_activity(uuid, uuid) to authenticated;
grant execute on function public.student_can_access_activity(uuid, uuid) to authenticated;
