-- Per-subject section catalog for WST Final Examination.
-- Run this script once in Supabase SQL Editor.

create table if not exists public.subject_sections (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  section_name text not null check (length(trim(section_name)) between 1 and 40),
  year_level text check (year_level is null or year_level in ('1st Year','2nd Year','3rd Year','4th Year','5th Year')),
  created_at timestamptz not null default now()
);

create unique index if not exists subject_sections_subject_name_unique
  on public.subject_sections (subject_id, lower(trim(section_name)));

create index if not exists subject_sections_subject_id_idx
  on public.subject_sections (subject_id);

alter table public.subject_sections enable row level security;

drop policy if exists "Authenticated users can view subject sections" on public.subject_sections;
create policy "Authenticated users can view subject sections"
  on public.subject_sections
  for select
  to authenticated
  using (true);

drop policy if exists "Admins manage subject sections" on public.subject_sections;
create policy "Admins manage subject sections"
  on public.subject_sections
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.subject_sections to authenticated;
grant insert, update, delete on public.subject_sections to authenticated;
