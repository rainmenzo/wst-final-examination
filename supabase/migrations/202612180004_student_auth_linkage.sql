-- Link student registry records to Supabase Auth without deleting legacy records.
alter table public.students
  add column if not exists auth_user_id uuid unique
    references auth.users(id) on delete set null,
  add column if not exists must_change_password boolean not null default true;

create index if not exists students_auth_user_id_idx
  on public.students(auth_user_id)
  where auth_user_id is not null;

comment on column public.students.auth_user_id is
  'Supabase Auth user linked to this existing student registry record.';
comment on column public.students.must_change_password is
  'True until the student changes the temporary password supplied by staff.';
