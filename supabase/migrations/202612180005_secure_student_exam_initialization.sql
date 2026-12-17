-- Restrict legacy identity-only exam initialization RPCs to the trusted Edge Function.
-- The student-auth Edge Function uses the service_role key and calls these RPCs
-- only after resolving auth.uid() to a linked, active student record and checking
-- must_change_password.
do $$
declare
  target record;
begin
  for target in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('verify_student', 'resume_student_attempt')
  loop
    execute format(
      'revoke execute on function %s from public, anon, authenticated',
      target.signature
    );
    execute format(
      'grant execute on function %s to service_role',
      target.signature
    );
  end loop;
end;
$$;

comment on column public.students.must_change_password is
  'Students must change the staff-issued temporary Supabase Auth password before exam initialization.';
