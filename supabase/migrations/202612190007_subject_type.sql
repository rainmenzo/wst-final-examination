-- Add explicit subject classification for default weekly teaching-hour rules.
alter table public.subjects
  add column if not exists subject_type text not null default 'Professional Subject'
  check (subject_type in ('General Subject', 'Professional Subject'));
