-- Teaching Strategy Report Generator
-- Run in the Supabase SQL Editor after the WST application schema.
-- Each record is scoped to the signed-in instructor (auth.uid()).

create table if not exists public.teaching_subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_code varchar(40) not null,
  year_level varchar(20) not null check (year_level in ('1st Year','2nd Year','3rd Year','4th Year')),
  subject_title varchar(180) not null,
  academic_year varchar(20) not null,
  semester varchar(20) not null check (semester in ('1st Semester','2nd Semester','Summer')),
  term varchar(30) not null check (term in ('Midterm','Final Term','Whole Semester')),
  syllabus_file_path text,
  syllabus_file_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teaching_lessons (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.teaching_subjects(id) on delete cascade,
  lesson_title text not null,
  lesson_order integer not null default 1,
  source varchar(20) not null default 'manual' check (source in ('manual','syllabus')),
  created_at timestamptz not null default now()
);

create table if not exists public.teaching_strategies (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.teaching_subjects(id) on delete cascade,
  strategy_title varchar(180) not null,
  activity_date date not null,
  assessment_type varchar(40) not null check (assessment_type in ('Oral Recitation','Quiz','Activity','Discussion','Laboratory Activity','Other')),
  topics text not null,
  caption text not null default '',
  status varchar(20) not null default 'draft' check (status in ('draft','final')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teaching_strategy_images (
  id uuid primary key default gen_random_uuid(),
  strategy_id uuid not null references public.teaching_strategies(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  sort_order smallint not null default 1 check (sort_order between 1 and 3),
  created_at timestamptz not null default now(),
  unique(strategy_id, sort_order)
);

create index if not exists idx_teaching_subjects_user on public.teaching_subjects(user_id);
create index if not exists idx_teaching_lessons_subject on public.teaching_lessons(subject_id, lesson_order);
create index if not exists idx_teaching_strategies_subject on public.teaching_strategies(subject_id, activity_date);
create index if not exists idx_teaching_strategy_images_strategy on public.teaching_strategy_images(strategy_id);

alter table public.teaching_subjects enable row level security;
alter table public.teaching_lessons enable row level security;
alter table public.teaching_strategies enable row level security;
alter table public.teaching_strategy_images enable row level security;

drop policy if exists "Teachers manage their subjects" on public.teaching_subjects;
create policy "Teachers manage their subjects" on public.teaching_subjects
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Teachers manage lessons for own subjects" on public.teaching_lessons;
create policy "Teachers manage lessons for own subjects" on public.teaching_lessons
for all to authenticated
using (exists (select 1 from public.teaching_subjects s where s.id = subject_id and s.user_id = auth.uid()))
with check (exists (select 1 from public.teaching_subjects s where s.id = subject_id and s.user_id = auth.uid()));

drop policy if exists "Teachers manage strategies for own subjects" on public.teaching_strategies;
create policy "Teachers manage strategies for own subjects" on public.teaching_strategies
for all to authenticated
using (exists (select 1 from public.teaching_subjects s where s.id = subject_id and s.user_id = auth.uid()))
with check (exists (select 1 from public.teaching_subjects s where s.id = subject_id and s.user_id = auth.uid()));

drop policy if exists "Teachers manage images for own strategies" on public.teaching_strategy_images;
create policy "Teachers manage images for own strategies" on public.teaching_strategy_images
for all to authenticated
using (exists (
  select 1 from public.teaching_strategies t
  join public.teaching_subjects s on s.id = t.subject_id
  where t.id = strategy_id and s.user_id = auth.uid()
))
with check (exists (
  select 1 from public.teaching_strategies t
  join public.teaching_subjects s on s.id = t.subject_id
  where t.id = strategy_id and s.user_id = auth.uid()
));

-- Public read allows report previews and exported Word files to display images.
-- Upload/update/delete remain restricted to the owning instructor's folder.
insert into storage.buckets (id, name, public)
values ('teaching-strategy-assets', 'teaching-strategy-assets', false)
on conflict (id) do update set public = false;

drop policy if exists "Teachers upload strategy assets" on storage.objects;
create policy "Teachers upload strategy assets" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'teaching-strategy-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Teachers update strategy assets" on storage.objects;
create policy "Teachers update strategy assets" on storage.objects
for update to authenticated
using (
  bucket_id = 'teaching-strategy-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'teaching-strategy-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Teachers delete strategy assets" on storage.objects;
create policy "Teachers delete strategy assets" on storage.objects
for delete to authenticated
using (
  bucket_id = 'teaching-strategy-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Teachers read their strategy assets" on storage.objects;
create policy "Teachers read their strategy assets" on storage.objects
for select to authenticated
using (
  bucket_id = 'teaching-strategy-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);
