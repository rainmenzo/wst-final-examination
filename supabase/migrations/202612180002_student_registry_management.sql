-- Student registry lifecycle fields and a non-login placeholder password for admin-created records.
alter table public.students
  add column if not exists is_active boolean not null default true;

-- The legacy schema requires a password value. Admin-created registry entries receive
-- an unusable random bcrypt value; this is not a student login password.
create extension if not exists pgcrypto;
alter table public.students
  alter column password set default crypt(gen_random_uuid()::text, gen_salt('bf'));

create index if not exists students_active_name_idx
  on public.students (is_active, lastname, firstname);
