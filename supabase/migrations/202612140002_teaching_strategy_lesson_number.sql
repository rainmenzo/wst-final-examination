-- Add a fixed Lesson 1–8 selector to teaching strategy reports.
alter table public.teaching_strategies
  add column if not exists lesson_number smallint;

alter table public.teaching_strategies
  add constraint teaching_strategies_lesson_number_check
  check (lesson_number is null or lesson_number between 1 and 8);
