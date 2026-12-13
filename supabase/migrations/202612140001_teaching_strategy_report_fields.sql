-- Teaching Strategy Report Generator: structured report fields
-- Run once in the Supabase SQL Editor.

alter table public.teaching_strategies
  add column if not exists year_and_section text,
  add column if not exists caption_is_manual boolean not null default false,
  add column if not exists lesson_ids uuid[] not null default '{}';

create index if not exists teaching_strategies_lesson_ids_gin
  on public.teaching_strategies using gin (lesson_ids);

comment on column public.teaching_strategies.year_and_section is
  'Class/year and section associated with the teaching strategy evidence.';
comment on column public.teaching_strategies.lesson_ids is
  'Selected teaching_lessons UUIDs associated with this report entry.';

comment on column public.teaching_strategies.caption_is_manual is
  'Indicates whether the instructor manually edited the generated caption.';
